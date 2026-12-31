// Static template shared by the extension page and the isolated content script.
// JSON values are always rendered separately as text nodes.
function jsonLiteUI() {
  const symbols = {
    copy:"M9 9h11v12H9z M15 6V3H4v12h2",
    compact:"M3 5h18M3 10h12M3 15h18M3 20h9",
    download:"M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4",
    upload:"M12 16V3m-5 5 5-5 5 5M4 16v4h16v-4",
    panel:"M3 4h18v16H3zM10 4v16",
    raw:"m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16",
    clear:"M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7",
    format:"M3 5h14M8 10h13M8 15h10M3 20h10",
    search:"M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6",
    up:"m6 15 6-6 6 6", down:"m6 9 6 6 6-6", right:"m9 6 6 6-6 6", left:"m15 6-6 6 6 6",
    fold:"m6 3 6 6 6-6M6 21l6-6 6 6", expand:"m6 9 6-6 6 6M6 15l6 6 6-6",
    theme:"M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 3v18a9 9 0 0 0 0-18",
    lock:"M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3",
    path:"M4 3v11q0 4 4 4h12m-4-4 4 4-4 4",
    tree:"M4 3h6v6H4zM7 9v8h7m0-3h6v6h-6z",
    external:"M13 4h7v7m0-7L10 14M9 5H4v15h15v-5"
  };
  const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${symbols[name]}"/></svg>`;
  const btn = (id, name, label, cls = "") =>
    `<button id="${id}" class="${cls}" title="${label}" aria-label="${label}">${icon(name)}<span>${label}</span></button>`;
  return `<style>
  :host {
    color-scheme:light dark;
    --paper:light-dark(#fff,#181c25); --canvas:light-dark(#f6f8fc,#131720);
    --ink:light-dark(#18233a,#e6ebf6); --muted:light-dark(#586781,#abb9cf);
    --rule:light-dark(#dae1ed,#333d4e); --accent:light-dark(#3158ce,#9bb6ff);
    --wash:light-dark(#e8efff,#273857); --green:light-dark(#087459,#68ddbd);
    --code: "SFMono-Regular",Menlo,Consolas,monospace;
    position:fixed;inset:0;display:flex;flex-direction:column;background:var(--paper);
    font:13px/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;
    color:var(--ink);font-variant-numeric:tabular-nums;text-align:left;
  }
  * {box-sizing:border-box;scrollbar-color:var(--rule) transparent;scrollbar-width:thin}
  ::selection {background:var(--wash);color:var(--accent)}
  [hidden],#notice:empty,#error:empty {display:none!important}
  button,input,select,textarea {font:inherit;border:0;color:inherit;background:transparent;caret-color:var(--accent)}
  button,select {cursor:pointer}
  button,header,nav,footer,.tools,.actions,.find,.bottom,.private {display:flex;align-items:center;gap:6px}
  button {height:33px;border-radius:7px;padding:0 10px;justify-content:center;white-space:nowrap;font-weight:500}
  button:disabled,select:disabled {opacity:.48;cursor:default}
  button:enabled:hover,button[aria-pressed=true] {background:var(--wash);color:var(--accent)}
  button:enabled:active {transform:translateY(1px)}
  :focus-visible {outline:2px solid var(--accent);outline-offset:-2px}
  svg {width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;flex:none}
  .only {padding:0;width:32px}
  .only span {display:none}
  .push {margin-left:auto}
  header {padding:11px 20px;border-bottom:1px solid var(--rule);gap:10px;flex-wrap:wrap}
  header strong {font-size:17px;letter-spacing:-.55px;white-space:nowrap}
  .logo {width:34px;height:34px}
  .private {color:var(--green);font-size:12px;margin-left:8px}
  .private svg {width:14px}
  .actions {gap:2px}
  #theme {margin-left:6px}
  #prev,#next {color:var(--muted)}
  #view:focus-visible {outline-offset:-2px}
  #meta {white-space:nowrap}
  @media(max-width:410px) {header #meta {display:none}}
  .actions button:not(#copy,#panel) {color:var(--muted)}
  #copy,#panel,.primary {background:#3158ce;color:white;padding:0 15px}
  #panel {background:var(--wash);color:var(--accent)}
  #copy:enabled:hover,.primary:enabled:hover {background:#2344af;color:white}
  #copy:disabled {background:var(--canvas);color:var(--muted);opacity:1}
  main {display:flex;flex:1;min-height:0}
  aside,section {display:flex;flex-direction:column;min-width:0;min-height:0}
  aside {width:clamp(328px,var(--split,38%),calc(100% - 470px));background:var(--canvas)}
  section {flex:1}
  #split {position:relative;width:1px;background:var(--rule);cursor:col-resize;touch-action:none;z-index:2}
  #split:before {content:"";position:absolute;inset:0 -5px}
  #split:after {content:"";position:absolute;top:48%;width:5px;left:-2px;height:34px;border-radius:5px;background:var(--rule)}
  #split:hover:after,#split:focus:after {background:var(--accent)}
  aside[hidden]+#split {display:none}
  nav,.tools {min-height:55px;padding:9px 16px;border-bottom:1px solid var(--rule);gap:3px;flex-wrap:wrap}
  .tools strong {font-size:14px}
  .tools svg,.bottom svg,footer svg {color:var(--muted)}
  #clear:hover {color:light-dark(#b23439,#ffa6a6)}
  .tools>svg {margin-right:5px;color:var(--accent)}
  textarea {resize:none;flex:1;min-height:0;padding:18px 22px;font:14px/1.8 var(--code);tab-size:2}
  textarea:focus-visible {outline:none}
  aside:focus-within .tools {border-bottom-color:var(--accent)}
  ::placeholder {color:var(--muted);opacity:1}
  #error {padding:12px 18px;color:light-dark(#a12719,#ffa599);overflow-wrap:anywhere;max-height:35%;overflow:auto}
  .bottom,footer {border-top:1px solid var(--rule);padding:9px 16px;min-height:54px;gap:4px}
  #meta,#hits,#page {color:var(--muted);font-size:12px}
  #format svg {color:white}
  kbd {font:12px var(--code);opacity:.9;margin-left:6px}
  .find {border:1px solid var(--rule);padding:0 4px 0 10px;background:var(--canvas);border-radius:8px;color:var(--muted);flex:1;min-width:180px;max-width:520px;gap:2px;margin-right:4px}
  .find:focus-within {border-color:var(--accent)}
  #query {width:0;flex:1;padding:0 6px;height:33px;color:var(--ink);outline:0}
  #scope {border-left:1px solid var(--rule);padding-left:6px;font-size:12px}
  #case {padding:0 6px;height:26px;font-size:13px}
  #hits {white-space:nowrap;padding-right:4px}
  #view {position:relative;overflow:auto;overflow-anchor:none;flex:1;padding:14px 0}
  #space {position:relative;min-width:100%;width:max-content}
  #lines {position:absolute;left:0;min-width:100%;width:max-content}
  .row {height:25px;white-space:pre;font:14px/25px var(--code);cursor:pointer;padding-right:32px}
  .row:hover {background:var(--canvas)}
  .row.selected {background:var(--wash)}
  .num {display:inline-block;width:72px;text-align:right;padding-right:13px;color:var(--muted);font-size:12px;user-select:none;border-right:1px solid var(--rule)}
  .indent {display:inline-block;height:25px;vertical-align:top;background:repeating-linear-gradient(90deg,transparent 0 12px,var(--rule) 12px 13px,transparent 13px 18px);opacity:.65}
  .fold {display:inline-grid;vertical-align:middle;width:25px;height:22px;place-items:center;color:var(--muted);user-select:none}
  .fold svg {width:14px;height:14px;stroke-width:2.4;pointer-events:none}
  .fold:hover {color:var(--accent);background:var(--wash)}
  .count {font-size:12px;color:var(--muted)}
  .key {color:light-dark(#244fbc,#91bdff)}
  .string {color:var(--green)}
  .value {color:light-dark(#ab4319,#ffb482)}
  .literal {color:light-dark(#8539a2,#dcb1ff)}
  mark {background:#ffdb78;color:#342900;border-radius:3px}
  #path {flex:1;min-width:28px;overflow:auto;white-space:nowrap;font:13px var(--code);color:var(--accent)}
  #empty {display:flex;align-items:center;justify-content:center;flex-direction:column;height:100%;min-height:160px;gap:8px;padding:12px;text-align:center;color:var(--muted)}
  #empty strong {font-size:16px;color:var(--ink)}
  #empty svg {width:110px;height:80px;margin-bottom:5px;stroke:none}
  #demo {color:var(--accent);background:var(--wash);margin-top:8px;padding:0 16px}
  #notice {position:fixed;bottom:72px;left:50%;transform:translateX(-50%);background:var(--ink);color:var(--paper);padding:9px 18px;border-radius:8px;z-index:4}
  @media(min-width:1180px) {#fold,#expand {width:auto;padding:0 8px}#fold span,#expand span{display:inline}}
  @media(max-width:1020px) {.private,kbd {display:none}nav,.tools,footer,.bottom{padding-inline:10px}}
  @media(max-width:850px) {
    header {padding:8px 12px;gap:6px}
    .actions button:not(#copy,#panel) span {display:none}
    main {flex-direction:column} aside {height:38%;width:100%;border-bottom:1px solid var(--rule)}
    #split {display:none}nav,.tools,footer,.bottom {min-height:42px;padding:5px 9px}
    textarea {padding:10px 14px}
  }
  @media(max-width:640px) {
    header strong {font-size:14px}.logo{width:27px;height:27px}
    header button,.tools button,footer button {padding:0 6px}
    .actions {width:100%;justify-content:space-between}
    .actions button#raw span {display:inline}
    .find {max-width:none;flex-basis:100%}
    .num {width:44px;padding-right:6px}
    .row {font-size:13px}
    #empty svg {width:75px;height:45px}
    #empty {min-height:128px;gap:4px}
    .bottom {flex-wrap:wrap}
    #page {white-space:nowrap}
    #theme {margin-left:0}
    header button#panel {padding:0 6px}
    footer:has(#page:not([hidden])) button:is(#cp,#node) span {display:none}
  }
  @media(prefers-reduced-motion:no-preference) {button{transition:background-color .12s,color .12s}}
  </style>
  <header>
    <svg class="logo" viewBox="0 0 36 36" aria-hidden="true">
      <rect width="36" height="36" rx="10" fill="#3158ce" stroke="none"/>
      <path d="M13 8q-4 0-4 4v3l-3 3 3 3v3q0 4 4 4M23 8q4 0 4 4v3l3 3-3 3v3q0 4-4 4" stroke="white" stroke-width="2.4"/>
      <path d="M18 13v10" stroke="#87f4cb" stroke-dasharray="1 8" stroke-width="4"/>
    </svg>
    <strong>JSON Viewer Lite</strong>
    <span class="private">${icon("lock")}仅在本地处理</span>
    <div class="actions push">
      ${btn("panel","external","打开工作台")}
      ${btn("source","panel","隐藏输入")}
      ${btn("raw","raw","查看原文")}
      ${btn("min","compact","复制压缩版")}
      ${btn("save","download","下载")}
      ${btn("copy","copy","复制")}
      ${btn("theme","theme","切换明暗主题","only")}
    </div>
  </header>
  <main>
    <aside>
      <div class="tools">
        ${icon("raw")}<strong>输入</strong>
        ${btn("file","upload","导入文件","push")}
        <input type="file" hidden id="pick" accept=".json,.txt,application/json">
        <button id="sample">示例</button>${btn("clear","clear","清空","only")}
      </div>
      <textarea spellcheck="false" aria-label="JSON 输入" placeholder="在这里粘贴 JSON，或导入文件"></textarea>
      <div id="error" role="alert"></div>
      <div class="bottom"><span id="meta"></span>${btn("compact","compact","压缩","push")}
        <button class="primary" id="format" title="⌘ / Ctrl + Enter">${icon("format")}格式化<kbd>⌘ ↵</kbd></button>
      </div>
    </aside>
    <div id="split" tabindex="0" role="separator" aria-orientation="vertical" aria-label="调整输入区宽度"></div>
    <section>
      <nav>
        <div class="find">${icon("search")}
          <input id="query" type="search" placeholder="搜索键或值" aria-label="搜索" title="⌘ / Ctrl + F">
          <span id="hits" aria-live="polite"></span>
          <select id="scope" aria-label="搜索范围"><option>全部</option><option>键</option><option>值</option></select>
          <button id="case" aria-pressed="false" title="区分大小写">Aa</button>
        </div>
        ${btn("prev","up","上一条 Shift + Enter","only")}${btn("next","down","下一条 Enter","only")}
        ${btn("fold","fold","折叠全部","only push")}${btn("expand","expand","展开全部","only")}
      </nav>
      <div id="view">
        <div id="empty">
          <svg viewBox="0 0 112 80" aria-hidden="true">
            <path d="M21 14v47h28M21 37h28" fill="none" stroke="var(--rule)" stroke-width="3"/>
            <g fill="var(--accent)"><rect x="13" y="6" width="16" height="16" rx="5"/><rect x="42" y="31" width="12" height="12" rx="4"/></g>
            <rect x="42" y="55" width="12" height="12" rx="4" fill="var(--green)"/>
            <path d="M38 14h38M64 37h34M64 61h20" stroke="var(--rule)" stroke-width="6"/>
          </svg>
          <strong>在这里查看 JSON 结构</strong>
          <span>输入后点击「格式化」，即可展开节点、搜索和复制路径。</span>
          <button id="demo">试用示例</button>
        </div>
        <div id="space"><div id="lines"></div></div>
      </div>
      <textarea id="original" aria-label="JSON 原文" readonly hidden wrap="off"></textarea>
      <footer>
        ${btn("back","left","上一页","only")}<span id="page"></span>${btn("more","right","下一页","only")}
        ${icon("path")}<code id="path"></code>${btn("cp","copy","复制路径")}${btn("node","tree","复制节点")}
      </footer>
    </section>
  </main><div id="notice" role="status"></div>
  <template id="closed">${icon("right")}</template><template id="opened">${icon("down")}</template>`;
}
