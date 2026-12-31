// Store source offsets instead of parsed values. A container points at its closing row.
async function jsonLiteModel(raw, stale) {
  JSON.parse(raw);
  const scanner = jsonLiteScanner(raw, true);
  const rows = [];
  const stack = [];
  let key = "", lastYield = performance.now();
  for (let kind = scanner.scan(); kind !== 17; kind = scanner.scan()) {
    if (kind === 5) {
      rows.at(-1).comma = true;
      continue;
    }
    const start = scanner.getTokenOffset(), end = scanner.getPosition();
    // In an object a string before the value is always the member name.
    if (kind === 10 && !key && stack.at(-1)?.kind === 1) {
      key = raw.slice(start, end);
      scanner.scan(); // colon (syntax already validated)
      continue;
    }
    const closing = kind === 2 || kind === 4;
    const opening = kind === 1 || kind === 3;
    const pair = closing ? stack.pop() : null;
    const parent = stack.at(-1);
    const i = rows.length;
    const row = {i, start, end, kind, key, parent, depth: stack.length,
      index: parent && !closing ? parent.count++ : 0, count: 0,
      opening, closing, last: i, comma: false, folded: false};
    if (pair) {
      pair.last = i;
      row.owner = pair;
    }
    rows.push(row);
    if (opening) stack.push(row);
    key = "";
    if (!(i % 8192) && performance.now() - lastYield > 25) {
      await new Promise(resolve => setTimeout(resolve, 0));
      if (stale()) return;
      lastYield = performance.now();
    }
  }

  function path(row) {
    const parts = [];
    for (let cur = row.owner || row; cur.parent; cur = cur.parent) {
      const name = cur.key && JSON.parse(cur.key);
      parts.push(!cur.key ? "[" + cur.index + "]" :
        /^[a-zA-Z_$][\w$]*$/.test(name) ? "." + name : "[" + cur.key + "]");
    }
    return "$" + parts.reverse().join("");
  }
  const token = r => raw.slice(r.start, r.end);
  function format(compact = false, root = rows[0]) {
    const lines = [];
    for (let i = root.i; i <= root.last; i++) {
      const r = rows[i];
      const empty = r.opening && !r.count;
      const value = token(r) + (empty ? token(rows[++i]) : "");
      const indent = compact ? "" : "  ".repeat(Math.min(128, r.depth - root.depth));
      const prefix = r === root || !r.key ? "" : r.key + (compact ? ":" : ": ");
      lines.push(indent + prefix + value + (rows[i].comma && i !== root.last ? "," : ""));
    }
    return lines.join(compact ? "" : "\n");
  }
  return {raw, rows, path, token, format};
}
