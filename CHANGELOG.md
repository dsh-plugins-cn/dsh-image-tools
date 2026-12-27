# Changelog

## 0.5.4

- DSH 0.4.0-rc.1 compatibility: restore the conversation-wide image index
  after `ChatSnapshot.legacy` was removed. The plugin now reads the public
  keyed `ChatSnapshot` (`chat.order` + `chat.nodes`) when the legacy slice is
  absent, projecting finalized user/steering/context messages, settled or
  interrupted assistant replies and settled tool results before running the
  existing image collector. DSH 0.3 keeps using `chat.legacy.nodes` unchanged.
- This fixes both entry points: clicking a user-attached image or a Markdown
  image now pages across all loaded images of the conversation again, including
  earlier and later turns. Same-message sibling recovery for single-image user
  slots also works on DSH 0.4.
- No DOM, slot, styling, copy/download or zoom/pan behavior changed. Verified
  against real DSH 0.4.0-rc.1 in an isolated profile, with both uploaded
  attachment images and Markdown images rendered across multiple turns.

## 0.5.3

- Keep the preview toolbar stable while paging: reserved fixed widths for the
  page counter (76px), file name block (226px, ellipsized with full-name
  tooltip) and zoom percentage (56px). Buttons no longer shift horizontally
  when the file name or digit count changes.
- Layout-only change; paging, zoom, pan, copy and download behavior unchanged.

## 0.5.2

- Fix broken trailing thumbnails/pages in conversations whose Markdown images
  use relative file paths (for example `.artifacts/...`): the conversation
  index was using the raw path as an image URL, producing 404s.
- Rendered Markdown images are now remapped to the browser-resolved `src`
  (`/api/file?...`) before building the preview index; unrendered relative-path
  images are omitted instead of appearing as broken thumbnails/pages.
- Failed thumbnails no longer render a broken-image icon (neutral placeholder).

## 0.5.1

- Display metadata refresh only — no behavior change.
- Plugin title is now **图片预览工具 / Image Preview Tools** (was 图片复制与下载 /
  Image Tools), covering preview, zoom, pan, conversation-wide paging and
  copy/download instead of only copy/download.
- Locale descriptions, `package.json` description/keywords and the README
  opening now describe the full feature set.
- `client.js` is byte-identical to 0.5.0; only metadata files changed.

## 0.5.0

- **Paging now spans the whole conversation, across turns.** A session-wide
  image index is built from the loaded ChatSnapshot in transcript order:
  user-content images, assistant structured images, assistant Markdown images
  (`![..](..)` in text), and tool-result images. Clicking any image opens the
  pager on that image with `n / total` covering every turn.
- Dedupe by attachment id / absolute URL so an echoed screenshot is paged once.
- Markdown click bridge now opens the same session-wide index instead of only
  the images of one markdown block.
- The thumbnail strip mounts a nine-thumbnail window around the current image,
  so a long conversation index does not load every thumbnail at once.
- Scope note: the index covers the session window DSH has loaded; older turns
  appear after the transcript loads them.

## 0.4.0

- **Markdown images now use the plugin preview too.** Assistant text and tool
  output can embed images through Markdown (`![..](..)`); those are rendered by
  the shipped markdown renderer with the official lightbox and have no Slot.
  A click bridge now opens the plugin preview (zoom/pan, copy, download,
  paging across the images of the same markdown block) instead.
- The bridge reads only the clicked image and the image buttons of its own
  markdown block at click time; it never edits the shipped DOM and lets the
  click through when the pattern is absent, so a newer DSH keeps the official
  preview instead of breaking.
- Focus returns to the clicked markdown image button on close.

## 0.3.0

- **Same-message image paging.** When a message holds several images the
  preview grows a pager (‹ n / total ›), a filmstrip of thumbnails, ←/→
  keys and click-to-jump; changing images returns to fit.
- User messages render one image slot per attachment, so a single-image slot
  recovers its siblings from the conversation snapshot by attachment id
  (ChatSnapshot.legacy.nodes -> user content / assistant blocks / tool
  result content). If the snapshot cannot supply the siblings the preview
  degrades to the old single-image behaviour.
- Filmstrip hidden below 760px; pager hidden for single-image messages.
- Toolbar group order stays zoom, copy, download, close; page counter is
  announced politely for screen readers.
## 0.2.0

- Preview gains wheel/pinch zoom (25%–800%), drag-to-pan once enlarged, double
  click to toggle fit/100%, `+`/`-`/`0` shortcuts, and a zoom group in the
  toolbar.
- **Preview chrome moved to the bottom.** The old top-right close button sat in
  the Windows caption band and overlapped the native window close button; the
  new toolbar has no control inside the 40px caption strip. The image stage
  clears DSH's own `--dsh-frame-overlay-top` safe inset, so Windows, macOS,
  full-screen, narrow windows and the web profile share one layout.
- Toolbar rebuilt: fit/percentage controls, copy, download, close, Esc hint;
  collapses to icon-only controls on narrow windows.
- Keyboard and focus handling: `Esc`, `+`/`-`/`0`, Tab cycling inside the
  preview, focus restored to the thumbnail on close; menu keeps its own keys.
- Preview stays anchored to the image when zooming (pointer-anchored), clamps
  panning to the image edges, and resets to fit when the image changes.
## 0.1.0

- First release: message images can be copied or downloaded from a right-click
  menu, hover actions on thumbnails, and a full-screen preview toolbar.
- Takes over `conversation.chat.user.images`, `conversation.chat.message.images`,
  `tool.call.images` and `conversation.trajectory.images` at priority 10.
- Overlay surfaces live in `shell.overlay`; no DOM scraping, no `document.body`
  appends, no Client package imports.
