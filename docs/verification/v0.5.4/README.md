# v0.5.4 验收记录

- 包：`dsh-image-tools@0.5.4`
- 类型：**DSH 0.4.0-rc.1 兼容性修复**（恢复整会话图片索引）
- 结论：通过（隔离 0.4 与当前 0.3 的真实 Web 实例均验收）

## 根因与改动

- DSH 0.4.0-rc.1 移除了 `ChatSnapshot.legacy`。旧版 `client.js` 两处只读 `chat.legacy.nodes`，在 0.4 中静默得到 `undefined`；基础画廊仍显示，但整会话翻页退化为当前图片组 / 当前 Markdown 块。
- 新版快照的 `chat.nodes` 不是旧的扁平 `ConversationNode`：用户/注入消息在 `data.content`，助手在 `assistant-step.data.finalNode.blocks`，已完成的工具结果在 `tool-call.data.root.content`。
- 新增 `conversationNodesFromChat(chat)`：旧版仍原样使用 `chat.legacy.nodes`；无 legacy 时按 `chat.order` + `chat.nodes.get(key)` 只投影最终的图片/文本承载节点，再交给既有收集、去重、预览逻辑。运行中/隐藏的助手与工具尝试不会被误计入。
- 未改任何 slot、样式、缩放/平移、复制、下载、Markdown 点击桥接代码。

## 自动检查

| 检查 | 结果 |
|---|---|
| `node --check index.js` / `node --check client.js` | 通过 |
| `scripts/check-manifest.mjs` | `manifest ok: dsh-image-tools@0.5.4` |
| `node --test` | **9 / 9 通过**（原 6 个 smoke + 新 3 个快照兼容测试） |
| 0.3 legacy snapshot 回归 | 原样返回 `legacy.nodes`，不读取 keyed 路径 |
| 0.4 keyed snapshot 节点投影 | 用户、运行中/已完成助手、隐藏行、运行中/已完成工具、尾部行顺序与过滤断言通过 |
| 混合来源索引 | 用户附件 + 用户 Markdown + 助手附件 + 助手 Markdown 重复/忽略 reasoning + 工具附件/文本 + 跨轮附件，顺序、类型、按 ID/URL 去重全部符合预期 |
| 空 / 畸形快照 | 不抛异常，返回空或 `undefined` |

## 真实界面验收（隔离 profile）

使用 DSH 官方 `@deepseek-ai/dsh-llm-mock` 确定性回复（两张 480×300 的本地 HTTP 测试图），Chromium 1440×900；真实粘贴上传两张不同的 PNG，发送两轮，不使用任何私人会话或凭据。

| 断言 | 0.4.0-rc.1 修复前 | 0.4.0-rc.1 修复后 | 0.3.0-rc.5 修复后 |
|---|---|---|---|
| 六个槽位注入 | 全部 true | 全部 true | 全部 true |
| 实际渲染：第一轮 | 1 个附件缩略图 + 2 张 Markdown 图 | 同左 | 同左 |
| 诊断索引：第一轮 | `total: 0` | `attachment:1, markdown:2, total:3` | `1 / 2 / 3` |
| 点击用户附件 1 | 单图、无翻页 | `第 1 / 3 张`，3 张缩略图 | `第 1 / 3 张`，3 张 |
| 点击 Markdown A | `第 1 / 2 张`（仅当前块） | `第 2 / 3 张`；下一张 → `第 3 / 3 张` | 同修复后 |
| 第二轮后诊断 | `total: 0` | `attachment:2, markdown:2, total:4` | `2 / 2 / 4` |
| 第二轮后点击 Markdown A | `第 1 / 2 张` | `第 2 / 4 张`，4 张缩略图 | 同修复后 |
| 点击第二轮用户附件（跨轮、经 bridge loader） | 单图、无翻页 | `第 4 / 4 张`，橙图真实显示（480×300） | 同修复后 |
| 浏览器 console error / page error | 仅测试服务器缺 CORS；与插件无关 | **0 / 0** | **0 / 0** |

「修复前」实测直接证明：不是加载失败，而是索引静默为空；「修复后」0.4 与 0.3 的真实页面读数一致。

## 边界

- 索引仍覆盖 DSH 当前已加载的会话窗口；更早的历史需先加载。
- 只读并适配 DSH 公开的 ChatSnapshot；Markdown 点击桥仍依赖官方图片按钮的 DOM 外观，0.4 当前构建已实测仍命中，未来改版若失配会退回官方灯箱（旧有降级设计）。
- 未改两个在 0.3 旧主题中也不存在的失败缩略图占位 token（既有低风险样式问题，非 0.4 回归）。
