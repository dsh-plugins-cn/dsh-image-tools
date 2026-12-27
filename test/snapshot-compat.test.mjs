// DSH 0.4 removed ChatSnapshot.legacy. These tests run the real browser bundle
// in a minimal VM, obtain the shipped diagnostics surface, and feed it both
// snapshot generations. No DOM or Client package import is needed for the
// pure image-index path.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'client.js'), 'utf8')

function loadDiagnostics() {
  let definition
  const sandbox = {
    window: { __ModuleLoader__: { load(value) { definition = value } } },
    document: { baseURI: 'http://localhost/' },
    console,
    URL,
    URLSearchParams,
    Blob,
    setTimeout,
    clearTimeout,
  }
  vm.runInNewContext(source, sandbox, { filename: 'dsh-image-tools/client.js' })
  assert.equal(definition.id, 'dsh-image-tools')
  const React = {
    createElement() { return null },
    useCallback(fn) { return fn },
    useEffect() {},
    useRef(value) { return { current: value } },
    useState(value) { return [value, () => {}] },
    useSyncExternalStore() { return undefined },
  }
  const plugin = definition.factory((name) => {
    if (name === 'react') return React
    throw new Error(`unexpected module: ${name}`)
  })
  const ctx = {
    get() { return undefined },
    inject() { return () => {} },
    // Deliberately do not execute effects in this data-only harness: styles and
    // the Markdown click bridge need a browser document.
    effect() { return () => {} },
    locale: { register() { return () => {} }, bind() { return (key) => key } },
    slots: { inject() { return () => {} }, register() { return () => {} } },
  }
  plugin.apply(ctx)
  assert.ok(sandbox.__DSH_IMAGE_TOOLS__, 'apply() must publish the diagnostics surface')
  return sandbox.__DSH_IMAGE_TOOLS__
}

const diagnostics = loadDiagnostics()

test('DSH 0.3 legacy snapshot still feeds the index unchanged', () => {
  const legacyNodes = [{ kind: 'user', content: [] }]
  const snapshot = { legacy: { nodes: legacyNodes }, order: ['ignored'], nodes: { get() { throw new Error('must not read keyed nodes when legacy exists') } } }
  assert.equal(diagnostics.conversationNodesFromChat(snapshot), legacyNodes)
})

test('DSH 0.4 keyed ChatSnapshot projects finalized content in transcript order', () => {
  const attA = { attachmentId: 'att-a', name: 'a.png', mediaType: 'image/png' }
  const attB = { attachmentId: 'att-b', name: 'b.png', mediaType: 'image/png' }
  const attC = { attachmentId: 'att-c', name: 'c.png', mediaType: 'image/png' }
  const attD = { attachmentId: 'att-d', name: 'd.png', mediaType: 'image/png' }
  const attHidden = { attachmentId: 'att-hidden', name: 'hidden.png', mediaType: 'image/png' }
  const user1 = { kind: 'user', content: [
    { type: 'image', attachment: attA },
    { type: 'text', text: 'inline ![U](https://example.test/u.png)' },
  ] }
  const assistant = {
    kind: 'assistant', seq: 5, blocks: [
      { kind: 'image', attachment: attB },
      { kind: 'text', text: 'first ![M1](https://example.test/m1.png) second ![M1](https://example.test/m1.png) third ![M2](https://example.test/m2.png)' },
      { kind: 'reasoning', text: '![reasoning-not-visible](https://example.test/reasoning.png)' },
    ],
  }
  const tool = {
    kind: 'tool-result', seq: 7, callId: 'call-1', content: [
      { type: 'image', attachment: attA },
      { type: 'text', text: 'tool output ![T](https://example.test/t.png)' },
      { type: 'image', attachment: attC },
    ],
  }
  const user2 = { kind: 'user', content: [
    { type: 'image', attachment: attD },
    { type: 'text', text: 'repeat ![M1](https://example.test/m1.png)' },
  ] }
  const views = new Map([
    ['user-1', { key: 'user-1', kind: 'user', visibility: 'visible', data: user1 }],
    ['assistant-running', { key: 'assistant-running', kind: 'assistant-step', visibility: 'visible', data: { status: 'running', blocks: [{ kind: 'image', attachment: { attachmentId: 'running-only' } }] } }],
    ['assistant-settled', { key: 'assistant-settled', kind: 'assistant-step', visibility: 'visible', data: { status: 'settled', blocks: assistant.blocks, finalNode: assistant } }],
    ['assistant-hidden', { key: 'assistant-hidden', kind: 'assistant-step', visibility: 'hidden', data: { status: 'settled', finalNode: { kind: 'assistant', blocks: [{ kind: 'image', attachment: attHidden }] } } }],
    ['tool-running', { key: 'tool-running', kind: 'tool-call', visibility: 'visible', data: { root: { phase: 'start', callId: 'call-running', content: [{ type: 'image', attachment: { attachmentId: 'running-tool' } }] } } }],
    ['tool-settled', { key: 'tool-settled', kind: 'tool-call', visibility: 'visible', data: { root: tool } }],
    ['turn-tail', { key: 'turn-tail', kind: 'turn-tail', visibility: 'visible', data: { closing: assistant } }],
    ['user-2', { key: 'user-2', kind: 'user', visibility: 'visible', data: user2 }],
  ])
  const snapshot = {
    order: ['user-1', 'assistant-running', 'assistant-settled', 'assistant-hidden', 'tool-running', 'tool-settled', 'turn-tail', 'user-2'],
    nodes: { get(key) { return views.get(key) } },
  }
  assert.equal('legacy' in snapshot, false)

  const projected = diagnostics.conversationNodesFromChat(snapshot)
  assert.equal(projected.length, 4)
  assert.equal(projected[0], user1)
  assert.equal(projected[1], assistant)
  assert.equal(projected[2], tool)
  assert.equal(projected[3], user2)
  const images = diagnostics.collectConversationImages(projected)
  assert.deepEqual(Array.from(images, (entry) => entry.kind === 'attachment' ? `attachment:${entry.attachment.attachmentId}` : `markdown:${entry.url}`), [
    'attachment:att-a',
    'markdown:https://example.test/u.png',
    'attachment:att-b',
    'markdown:https://example.test/m1.png',
    'markdown:https://example.test/m2.png',
    'markdown:https://example.test/t.png',
    'attachment:att-c',
    'attachment:att-d',
  ])
})

test('keyed projection fails closed for absent or malformed snapshots', () => {
  assert.equal(diagnostics.conversationNodesFromChat(undefined), undefined)
  assert.equal(diagnostics.conversationNodesFromChat(null), undefined)
  assert.equal(diagnostics.conversationNodesFromChat({}), undefined)
  assert.equal(diagnostics.conversationNodesFromChat({ order: ['x'], nodes: {} }), undefined)
  assert.equal(diagnostics.conversationNodesFromChat({ order: [], nodes: { get() {} } }).length, 0)
  assert.equal(diagnostics.conversationNodesFromChat({ order: ['missing', 'null-data'], nodes: { get(key) { return key === 'missing' ? undefined : { kind: 'user', data: null } } } }).length, 0)
})
