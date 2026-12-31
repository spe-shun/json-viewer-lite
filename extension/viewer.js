(() => {
  const type = document.contentType;
  const plain = type === "text/plain";
  if (!plain && !/^(application|text)\/(.+\+)?json$/i.test(type)) return;

  const source = document.querySelector("body > pre");
  if (!source) return;
  const raw = source.textContent;
  // Avoid building a large highlighted DOM for logs or oversized responses.
  if (raw.length > 1_000_000 || (plain && !/^\s*[\[{]/.test(raw))) return;
  try {
    JSON.parse(raw);
  } catch {
    return;
  }

  // Format the original tokens to preserve large integers, duplicate keys and escapes.
  const pretty = document.createElement("pre");
  const tokens = raw.match(/"(?:\\.|[^"\\])*"|[^\s"{}[\],:]+|[{}[\],:]/g);
  if (tokens.length > 50000) return;
  let depth = 0;
  const newline = () => "\n" + "  ".repeat(depth);
  for (const [i, token] of tokens.entries()) {
    const next = tokens[i + 1];
    if (token === "{" || token === "[") {
      pretty.append(token);
      if (next !== "}" && next !== "]") {
        if (++depth > 100) return;
        pretty.append(newline());
      }
    } else if (token === "}" || token === "]") {
      if (tokens[i - 1] !== "{" && tokens[i - 1] !== "[") {
        depth--;
        pretty.append(newline());
      }
      pretty.append(token);
    } else if (token === "," || token === ":") {
      pretty.append(token === "," ? "," + newline() : ": ");
    } else {
      const span = document.createElement("span");
      span.className = next === ":" ? "key" : token.startsWith('"') ? "string" : "value";
      span.textContent = token;
      pretty.append(span);
    }
  }

  const style = document.createElement("style");
  style.textContent = `
    :root { color-scheme: light dark }
    body { margin:0; font:14px system-ui; background:Canvas; color:CanvasText }
    header { position:sticky; top:0; background:Canvas; display:flex; gap:8px;
      align-items:center; padding:12px 20px; border-bottom:1px solid #8885 }
    strong { margin-right:auto; letter-spacing:.04em }
    button { font:inherit; color:inherit; background:transparent; border:1px solid #8887;
      border-radius:6px; padding:5px 12px; cursor:pointer }
    button:hover { background:#8882 }
    body > pre { margin:20px; font:14px/1.65 ui-monospace,Consolas,monospace;
      white-space:pre-wrap; overflow-wrap:anywhere; unicode-bidi:plaintext }
    .key { color:light-dark(#2257ac,#91bdff) }
    .string { color:light-dark(#087451,#83dbb6) }
    .value { color:light-dark(#a43813,#ffac81) }
  `;
  const bar = document.createElement("header");
  const title = document.createElement("strong");
  title.textContent = "JSON";
  const toggle = document.createElement("button");
  const copy = document.createElement("button");
  toggle.textContent = "查看原文";
  copy.textContent = "复制";
  let original = false;
  toggle.onclick = () => {
    original = !original;
    (original ? pretty : source).replaceWith(original ? source : pretty);
    toggle.textContent = original ? "格式化" : "查看原文";
    window.scrollTo(0, 0);
  };
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(original ? raw : pretty.textContent);
      copy.textContent = "已复制";
    } catch {
      copy.textContent = "请手动复制";
    }
    setTimeout(() => { copy.textContent = "复制"; }, 1500);
  };
  bar.append(title, toggle, copy);
  document.head.append(style);
  document.body.replaceChildren(bar, pretty);
})();
