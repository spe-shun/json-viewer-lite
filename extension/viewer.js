(async () => {
  const type = document.contentType;
  const panel = location.protocol === "chrome-extension:" && location.pathname === "/panel.html";
  const plain = type === "text/plain";
  if (!panel && !plain && !/^(application|text)\/(.+\+)?json$/i.test(type)) return;
  let model;
  if (!panel) {
    const source = document.querySelector("body > pre");
    if (!source) return;
    const raw = source.textContent;
    if (plain && !/^\s*[[{]/.test(raw)) return;
    try { model = await jsonLiteModel(raw, () => false); }
    catch { return; }
  }
  const host = document.createElement("div");
  host.id = "json-lite";
  const ui = host.attachShadow({mode:"open"});
  ui.innerHTML = jsonLiteUI();
  document.body.replaceChildren(host);
  const $ = selector => ui.querySelector(selector);
  const input = $("aside textarea"), view = $("#view"), lines = $("#lines");
  const on = (id, fn) => { $("#" + id).onclick = fn; };
  let visible = [], selected = 0, page = 0, matches = [], cursor = -1, query = "";
  let generation = 0, timer, searchTimer;
  const size = 20000, height = 25;
  const notify = text => {
    $("#notice").textContent = text;
    clearTimeout(timer);
    timer = setTimeout(() => $("#notice").textContent = "", 1800);
  };
  $("#panel").hidden = panel;
  $("#source").hidden = $("aside").hidden = !panel;
  on("panel", () => chrome.runtime.sendMessage("open-panel"));
  function label(id, text) {
    const el = $(id);
    el.title = text;
    el.setAttribute("aria-label", text);
    el.querySelector("span").textContent = text;
  }
  if (!panel) $("header").insertBefore($("#meta"), $(".actions"));
  on("source", () => {
    $("aside").hidden = !$("aside").hidden;
    label("#source", $("aside").hidden ? "显示输入" : "隐藏输入");
  });
  on("theme", () => {
    const dark = host.style.colorScheme ? host.style.colorScheme === "dark" :
      matchMedia("(prefers-color-scheme: dark)").matches;
    host.style.colorScheme = dark ? "light" : "dark";
    label("#theme", dark ? "切换到深色" : "切换到浅色");
  });
  const splitter = $("#split");
  function resize(x) {
    const width = Math.max(328, Math.min(innerWidth - 470, x));
    host.style.setProperty("--split", (width / innerWidth * 100) + "%");
  }
  new ResizeObserver(() => {
    splitter.setAttribute("aria-valuenow", Math.round($("aside").offsetWidth / innerWidth * 100));
  }).observe($("aside"));
  splitter.onpointerdown = e => {
    e.preventDefault();
    splitter.setPointerCapture(e.pointerId);
  };
  splitter.onpointermove = e => {
    if (splitter.hasPointerCapture(e.pointerId)) resize(e.clientX);
  };
  splitter.ondblclick = () => host.style.removeProperty("--split");
  splitter.onkeydown = e => {
    if (["ArrowLeft","ArrowRight"].includes(e.key)) {
      e.preventDefault();
      resize($("aside").offsetWidth + (e.key === "ArrowLeft" ? -24 : 24));
    }
  };
  function span(parent, cls, text, highlight = false) {
    const el = document.createElement("span");
    el.className = cls;
    const pos = query && highlight ? normalize(text).indexOf(query) : -1;
    if (pos < 0) el.textContent = text;
    else {
      const mark = document.createElement("mark");
      mark.textContent = text.slice(pos, pos + query.length);
      el.append(text.slice(0, pos), mark, text.slice(pos + query.length));
    }
    parent.append(el);
    return el;
  }
  function render() {
    if (!model) return;
    const first = Math.max(0, Math.floor(view.scrollTop / height) - 8);
    const limit = Math.min(first + Math.ceil(view.clientHeight / height) + 18, size, visible.length - page * size);
    const frag = document.createDocumentFragment();
    lines.style.top = first * height + "px";
    for (let n = first; n < limit; n++) {
      const r = visible[page * size + n];
      const line = document.createElement("div");
      line.className = "row" + (selected === r.i ? " selected" : "");
      span(line, "num", String(r.i + 1));
      if (r.depth) span(line, "indent", "").style.width = Math.min(128, r.depth) * 18 + "px";
      const fold = span(line, "fold", "");
      if (r.opening && r.count) {
        fold.append($(r.folded ? "#closed" : "#opened").content.cloneNode(true));
        fold.title = r.folded ? "展开节点" : "折叠节点";
      }
      if (r.key) {
        span(line, "key", r.key, scope !== 2);
        line.append(": ");
      }
      span(line, r.kind === 10 ? "string" : r.kind === 11 ? "value" : r.kind >= 7 ? "literal" : "", model.token(r), scope !== 1 && r.kind >= 7);
      const collapsed = r.opening && (r.folded || !r.count);
      if (collapsed) {
        if (r.count) span(line, "count", " … " + r.count + " 项 ");
        line.append(model.token(model.rows[r.last]));
      }
      if (model.rows[collapsed ? r.last : r.i].comma) line.append(",");
      line.onclick = e => {
        if (window.getSelection()?.toString() && e.target !== fold) return;
        selected = r.i;
        if (r.opening && r.count && (e.target === fold || r.folded)) {
          r.folded = !r.folded;
          rebuild();
        } else render();
      };
      frag.append(line);
    }
    lines.replaceChildren(frag);
    $("#path").textContent = model.path(model.rows[selected]);
  }
  function showPage(num, offset = 0) {
    const total = Math.ceil(visible.length / size);
    page = Math.max(0, Math.min(num, total - 1));
    $("#space").style.height = Math.min(size, visible.length - page * size) * height + "px";
    $("#page").textContent = (page + 1) + " / " + total;
    for (const id of ["back","page","more"]) $("#" + id).hidden = total <= 1;
    $("#back").disabled = page === 0;
    $("#more").disabled = page + 1 >= total;
    view.scrollTop = offset;
    render();
  }
  function rebuild(jump = false) {
    visible = [];
    let focus = 0;
    for (let i = 0; i < model.rows.length; i++) {
      const r = model.rows[i];
      if (i === selected) focus = visible.length;
      visible.push(r);
      if (r.opening && (!r.count || r.folded)) i = r.last;
    }
    if (jump) showPage(Math.floor(focus / size), Math.max(0, focus % size * height - view.clientHeight / 3));
    else showPage(page, view.scrollTop);
  }
  on("back", () => showPage(page - 1));
  on("more", () => showPage(page + 1));
  view.onscroll = render;
  new ResizeObserver(render).observe(view);
  for (const id of ["fold","expand"]) on(id, () => {
    for (const r of model.rows) if (r.opening) r.folded = id === "fold";
    selected = 0;
    rebuild(true);
  });

  let sensitive = false, scope = 0;
  const normalize = s => sensitive ? s : s.toLowerCase();
  function move(step) {
    if (matches.length) {
      cursor = (cursor + step + matches.length) % matches.length;
      selected = matches[cursor];
      let changed = false;
      for (let r = model.rows[selected].parent; r; r = r.parent) {
        if (r.folded) changed = true;
        r.folded = false;
      }
      if (changed) rebuild(true);
      else {
        const focus = visible.indexOf(model.rows[selected]);
        showPage(Math.floor(focus / size), Math.max(0, focus % size * height - view.clientHeight / 3));
      }
    } else render();
    $("#hits").textContent = query ? (cursor + 1) + " / " + matches.length : "";
  }
  function search() {
    clearTimeout(searchTimer);
    query = normalize($("#query").value);
    scope = $("#scope").selectedIndex;
    matches = [];
    cursor = -1;
    if (!model) return;
    if (query) for (const r of model.rows) {
      if ((scope !== 2 && r.key && normalize(r.key).includes(query)) ||
          (scope !== 1 && r.kind >= 7 && normalize(model.token(r)).includes(query))) matches.push(r.i);
    }
    move(1);
  }
  $("#query").oninput = () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(search, 160);
  };
  $("#scope").onchange = search;
  on("case", () => {
    sensitive = !sensitive;
    $("#case").setAttribute("aria-pressed", sensitive);
    search();
  });
  function navigate(step) {
    if (query !== normalize($("#query").value)) search();
    else move(step);
  }
  on("prev", () => navigate(-1));
  on("next", () => navigate(1));
  $("#query").onkeydown = e => {
    if (e.key === "Enter") { e.preventDefault(); navigate(e.shiftKey ? -1 : 1); }
    if (e.key === "Escape") { $("#query").value = ""; search(); }
  };
  document.addEventListener("keydown", e => {
    if (!e.ctrlKey && !e.metaKey) return;
    if (e.key.toLowerCase() === "f" && model && !view.hidden && ui.activeElement !== input) {
      e.preventDefault();
      $("#query").focus();
      $("#query").select();
    }
    if (panel && e.key === "Enter") { e.preventDefault(); parse(); }
  });

  const current = () => view.hidden ? (model.source ?? model.raw) : model.format();
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); notify("已复制"); }
    catch { notify("浏览器未允许复制，请手动选择文本"); }
  }
  on("copy", () => copy(current()));
  on("min", () => copy(model.format(true)));
  on("cp", () => copy($("#path").textContent));
  on("node", () => {
    const row = model.rows[selected];
    copy(model.format(false, row.owner || row));
  });
  on("save", () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([current()], {type:"application/json"}));
    a.download = "data.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  });
  function original(enabled) {
    $("#original").hidden = !enabled;
    view.hidden = $("nav").hidden = $("footer").hidden = enabled;
    $("#original").value = enabled ? (model.source ?? model.raw) : "";
    label("#raw", enabled ? "格式化" : "查看原文");
  }
  on("raw", () => original(!view.hidden));
  function reset(next) {
    model = next;
    original(false);
    clearTimeout(searchTimer);
    visible = []; matches = []; selected = page = 0;
    query = $("#query").value = $("#hits").textContent = $("#path").textContent = "";
    $("#empty").hidden = !!model;
    $("#demo").hidden = !!input.value;
    $("footer").hidden = !model;
    for (const el of ui.querySelectorAll("nav button,nav input,nav select,#raw,#copy,#min,#save")) el.disabled = !model;
    lines.replaceChildren();
    $("#space").style.height = "0px";
    $("#meta").textContent = model ? (model.source ?? model.raw).length.toLocaleString() + " 字符" : "";
    if (model) rebuild(true);
  }
  async function parse(compact = false, file = null) {
    const id = ++generation;
    $("#error").textContent = "";
    reset(null);
    $("#meta").textContent = "处理中…";
    $("#demo").hidden = true;
    try {
      const raw = file ? await file.text() : input.value;
      if (id !== generation) return;
      if (file) input.value = raw;
      const next = await jsonLiteModel(raw, () => id !== generation);
      if (id !== generation) return;
      if (compact) input.value = next.source = next.format(true);
      reset(next);
    } catch (e) {
      if (id !== generation) return;
      $("#meta").textContent = "";
      $("#error").textContent = "解析失败 · " + e.message;
    }
  }
  on("format", () => parse());
  on("compact", () => parse(true));
  on("file", () => $("#pick").click());
  $("#pick").onchange = e => {
    const file = e.target.files[0];
    if (file) parse(false, file);
    e.target.value = "";
  };
  on("sample", () => {
    input.value = '{"project":"JSON Viewer Lite","users":[{"id":1,"name":"小林"},{"id":2,"name":"小陈"}],"active":true,"note":null}';
    parse();
  });
  on("demo", () => $("#sample").click());
  input.oninput = () => {
    generation++;
    if (model) reset(null);
    $("#demo").hidden = !!input.value;
    $("#meta").textContent = $("#error").textContent = "";
  };
  on("clear", () => { input.value = ""; input.oninput(); input.focus(); });
  reset(model);
  if (panel) input.focus();
})();
