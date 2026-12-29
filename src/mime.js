// src/mime.js — parser MIME (tanpa dependency), dengan ekstraksi attachment.
// parseEmail(raw) -> { messageId, subject, from, to, date, text, html, attachments[] }
// attachments: [{ filename, mime, bytes: Uint8Array }]

/* ---------- header ---------- */
function splitHeaders(text) {
  const m = text.match(/\r?\n\r?\n/);
  if (!m) return { headerText: text, body: "" };
  return { headerText: text.slice(0, m.index), body: text.slice(m.index + m[0].length) };
}

function parseHeaders(headerText) {
  const unfolded = headerText.replace(/\r?\n[ \t]+/g, " ");
  const out = {};
  for (const line of unfolded.split(/\r?\n/)) {
    const i = line.indexOf(":");
    if (i <= 0) continue;
    const k = line.slice(0, i).trim().toLowerCase();
    const v = line.slice(i + 1).trim();
    out[k] = out[k] ? out[k] + ", " + v : v;
  }
  return out;
}

function param(str, name) {
  if (!str) return "";
  // RFC 5987 ext-value: name*=UTF-8''percent-encoded
  const extRe = new RegExp("(?:^|;\\s*)" + name + "\\*\\s*=\\s*(?:\"([^\"]*)\"|([^;\\s]+))", "i");
  const extM = extRe.exec(str);
  if (extM) {
    const raw = (extM[1] !== undefined ? extM[1] : extM[2]).trim();
    const parts = raw.split("'");
    if (parts.length >= 3) {
      const charset = parts[0] || "utf-8";
      const encoded = parts.slice(2).join("'");
      try {
        const bytes = [];
        for (let i = 0; i < encoded.length; i++) {
          if (encoded[i] === "%" && /^[0-9A-Fa-f]{2}$/.test(encoded.slice(i + 1, i + 3))) {
            bytes.push(parseInt(encoded.slice(i + 1, i + 3), 16));
            i += 2;
          } else {
            bytes.push(encoded.charCodeAt(i));
          }
        }
        return bytesToText(new Uint8Array(bytes), charset);
      } catch {}
    }
  }
  const re = new RegExp("(?:^|;\\s*)" + name + '\\s*=\\s*(?:"([^"]*)"|([^;\\s]+))', "i");
  const m = re.exec(str);
  if (!m) return "";
  return decodeWord(m[1] !== undefined ? m[1] : m[2]);
}

/* ---------- encoding ---------- */
function b64ToBytes(input) {
  const clean = String(input).replace(/[^A-Za-z0-9+/=]/g, "");
  try {
    const bin = atob(clean);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return new Uint8Array(0);
  }
}

function bytesToB64(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function qpToBytes(input) {
  const s = String(input).replace(/=\r?\n/g, "");
  let buf = new Uint8Array(s.length);
  let w = 0;
  const ensure = (need) => {
    if (w + need <= buf.length) return;
    const next = new Uint8Array(Math.max(buf.length * 2, w + need + 64));
    next.set(buf.subarray(0, w));
    buf = next;
  };
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "=" && /^[0-9A-Fa-f]{2}$/.test(s.slice(i + 1, i + 3))) {
      ensure(1);
      buf[w++] = parseInt(s.slice(i + 1, i + 3), 16);
      i += 2;
    } else {
      const code = s.charCodeAt(i);
      if (code <= 0xff) {
        ensure(1);
        buf[w++] = code;
      } else {
        const enc = new TextEncoder().encode(s[i]);
        ensure(enc.length);
        buf.set(enc, w);
        w += enc.length;
      }
    }
  }
  return buf.subarray(0, w);
}

const SAFE_CID_IMAGE_RE = /^image\/(?:png|jpe?g|gif|webp|avif|bmp|x-icon)$/i;

function decodeToBytes(body, cte) {
  const enc = (cte || "").toLowerCase().trim();
  if (enc === "base64") return b64ToBytes(body);
  if (enc === "quoted-printable") return qpToBytes(body);
  const out = new Uint8Array(body.length);
  for (let i = 0; i < body.length; i++) out[i] = body.charCodeAt(i) & 0xff;
  return out;
}

function bytesToText(bytes, charset) {
  try { return new TextDecoder(charset || "utf-8", { fatal: false }).decode(bytes); }
  catch { return new TextDecoder("utf-8", { fatal: false }).decode(bytes); }
}

function decodeWord(input) {
  if (!input) return "";
  let s = String(input);
  if (/[\x80-\xff]/.test(s)) {
    const raw = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) raw[i] = s.charCodeAt(i) & 0xff;
    s = bytesToText(raw, "utf-8");
  }
  // Merge adjacent RFC 2047 encoded-words separated only by linear whitespace
  const joined = s.replace(/\?=\s+=\?/g, "?==?");
  return joined.replace(/=\?([^?]+)\?([BbQq])\?([^?]+)\?=/g, (_, charset, enc, text) => {
    try {
      if (enc.toUpperCase() === "B") return bytesToText(b64ToBytes(text), charset);
      const q = text.replace(/_/g, " ");
      const bytes = [];
      for (let i = 0; i < q.length; i++) {
        if (q[i] === "=" && /^[0-9A-Fa-f]{2}$/.test(q.slice(i + 1, i + 3))) {
          bytes.push(parseInt(q.slice(i + 1, i + 3), 16));
          i += 2;
        } else {
          const code = q.charCodeAt(i);
          if (code < 128) bytes.push(code);
          else {
            for (const b of new TextEncoder().encode(q[i])) bytes.push(b);
          }
        }
      }
      return bytesToText(new Uint8Array(bytes), charset);
    } catch { return text; }
  });
}

/* ---------- multipart ---------- */
function boundaryOf(contentType) {
  const b = param(contentType || "", "boundary");
  return b || null;
}

function splitParts(body, boundary, maxParts = MAX_MIME_PARTS) {
  const delim = "--" + boundary;
  const endDelim = delim + "--";
  const parts = [];
  let partStart = -1;
  let pos = 0;
  const len = body.length;
  while (pos <= len) {
    let nl = body.indexOf("\n", pos);
    if (nl === -1) nl = len;
    const lineEnd = (nl > pos && body.charCodeAt(nl - 1) === 13) ? nl - 1 : nl;
    const trimmed = body.slice(pos, lineEnd).trim();
    if (trimmed === delim || trimmed === endDelim) {
      if (partStart !== -1) {
        const sliceEnd = pos > partStart && body.charCodeAt(pos - 1) === 10
          ? (pos - 1 > partStart && body.charCodeAt(pos - 2) === 13 ? pos - 2 : pos - 1)
          : pos;
        parts.push(body.slice(partStart, Math.max(partStart, sliceEnd)));
        if (parts.length >= maxParts || trimmed === endDelim) {
          partStart = -1;
          break;
        }
      }
      if (trimmed === endDelim) {
        partStart = -1;
        break;
      }
      partStart = nl + 1;
    }
    if (nl === len) break;
    pos = nl + 1;
  }
  if (partStart !== -1 && partStart <= len && parts.length < maxParts) {
    parts.push(body.slice(partStart));
  }
  return parts;
}

function parseAddress(input) {
  const s = String(input || "").slice(0, 1000).trim();
  const lt = s.indexOf("<");
  if (lt !== -1) {
    const gt = s.indexOf(">", lt + 1);
    if (gt !== -1) {
      const name = s.slice(0, lt).trim().replace(/^"+|"+$/g, "").trim();
      const address = s.slice(lt + 1, gt).trim();
      return { name, address };
    }
  }
  return { name: "", address: s };
}

export function stripHtmlLinear(input, maxChars = 500000) {
  if (!input) return "";
  const s = String(input).slice(0, maxChars);
  const lower = s.toLowerCase();
  const lastCommentEnd = s.lastIndexOf("-->");
  const lastGt = s.lastIndexOf(">");
  const lastBlockEnd = {
    "</style>": lower.lastIndexOf("</style>"),
    "</script>": lower.lastIndexOf("</script>"),
    "</head>": lower.lastIndexOf("</head>"),
  };
  const out = [];
  let i = 0;
  const n = s.length;
  while (i < n) {
    if (s.startsWith("<!--", i)) {
      const end = i + 4 <= lastCommentEnd ? s.indexOf("-->", i + 4) : -1;
      out.push(" ");
      i = end === -1 ? i + 4 : end + 3;
      continue;
    }
    if (s[i] === "<") {
      let blockEndTag = null;
      for (const tag of ["<style", "<script", "<head"]) {
        if (lower.startsWith(tag, i)) {
          const ch = lower[i + tag.length] || "";
          if (ch === ">" || ch === "/" || ch === " " || ch === "\t" || ch === "\r" || ch === "\n") {
            blockEndTag = `</${tag.slice(1)}>`;
            break;
          }
        }
      }
      if (blockEndTag) {
        const end = i + 2 <= lastBlockEnd[blockEndTag] ? lower.indexOf(blockEndTag, i + 2) : -1;
        if (end !== -1) {
          out.push(" ");
          i = end + blockEndTag.length;
          continue;
        }
        const gt = i < lastGt ? s.indexOf(">", i + 1) : -1;
        out.push(" ");
        i = gt === -1 ? i + 1 : gt + 1;
        continue;
      }
      const gt = i < lastGt ? s.indexOf(">", i + 1) : -1;
      if (gt === -1) {
        i += 1;
        continue;
      }
      out.push(" ");
      i = gt + 1;
      continue;
    }
    const nextLt = s.indexOf("<", i);
    if (nextLt === -1) {
      out.push(s.slice(i));
      break;
    }
    out.push(s.slice(i, nextLt));
    i = nextLt;
  }
  return out
    .join("")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#(\d+);/g, (_, code) => {
      const num = Number(code);
      return Number.isFinite(num) && num >= 0 && num <= 0x10ffff ? String.fromCodePoint(num) : " ";
    })
    .replace(/\s+/g, " ")
    .trim();
}

const MAX_MIME_PARTS = 100;
const MAX_MIME_ATTACHMENTS = 20;
const MAX_MIME_CIDS = 30;

/* ---------- walk ---------- */
function walk(headerText, body, out, depth, limits = { parts: 0, cids: 0 }) {
  limits.parts += 1;
  if (limits.parts > MAX_MIME_PARTS) return;

  const h = parseHeaders(headerText);
  const ct = h["content-type"] || "text/plain; charset=utf-8";
  const type = ct.split(";")[0].trim().toLowerCase();
  const boundary = boundaryOf(ct);

  if (boundary && depth < 5) {
    const maxParts = Math.max(1, MAX_MIME_PARTS - limits.parts + 1);
    for (const part of splitParts(body, boundary, maxParts)) {
      if (limits.parts >= MAX_MIME_PARTS) break;
      const sp = splitHeaders(part);
      walk(sp.headerText, sp.body, out, depth + 1, limits);
    }
    return;
  }

  const disp = h["content-disposition"] || "";
  const isAttachment = /^\s*attachment\b/i.test(disp);
  const filename = param(disp, "filename") || param(ct, "name") || "";
  const cid = (h["content-id"] || "").trim().replace(/^<|>$/g, "");
  const isNeededCid = Boolean(cid && SAFE_CID_IMAGE_RE.test(type) && limits.cids < MAX_MIME_CIDS);

  if ((isAttachment || filename) && !isNeededCid && out.attachments.length >= MAX_MIME_ATTACHMENTS) {
    return;
  }

  const cte = h["content-transfer-encoding"] || "7bit";
  const charset = param(ct, "charset") || "utf-8";
  const bytes = decodeToBytes(body, cte);

  if (isNeededCid && bytes.length > 0 && bytes.length <= 1024 * 1024) {
    limits.cids += 1;
    const dataUri = `data:${type};base64,${bytesToB64(bytes)}`;
    out.cids[cid] = dataUri;
    const shortCid = cid.split("@")[0];
    if (shortCid) out.cids[shortCid] = dataUri;
    if (filename) out.cids[filename] = dataUri;
  }

  if (!isAttachment && type === "text/plain" && out.text === null) {
    out.text = bytesToText(bytes, charset);
    return;
  }
  if (!isAttachment && type === "text/html" && out.html === null) {
    out.html = bytesToText(bytes, charset);
    return;
  }
  if (isAttachment || filename) {
    if (bytes.length && out.attachments.length < MAX_MIME_ATTACHMENTS) {
      out.attachments.push({ filename: filename || "lampiran", mime: type || "application/octet-stream", bytes });
    }
    return;
  }
  if (type === "text/plain" && out.text === null) out.text = bytesToText(bytes, charset);
  else if (type === "text/html" && out.html === null) out.html = bytesToText(bytes, charset);
}

export function parseEmail(raw) {
  const { headerText, body } = splitHeaders(raw);
  const h = parseHeaders(headerText);

  const out = {
    messageId: (h["message-id"] || "").trim() || null,
    subject: decodeWord(h["subject"] || ""),
    from: parseAddress(decodeWord(h["from"] || "")),
    to: decodeWord(h["to"] || ""),
    date: h["date"] || null,
    text: null,
    html: null,
    attachments: [],
    cids: Object.create(null),
    headers: {
      authResults: h["authentication-results"] || "",
      listUnsub: h["list-unsubscribe"] || "",
      precedence: h["precedence"] || "",
      spamFlag: h["x-spam-flag"] || "",
      spamScore: h["x-spam-score"] || "",
      injected: /^(?:1|true)$/i.test(String(h["x-menyurat-injected"] || "").trim()),
    },
  };

  walk(headerText, body, out, 0);

  if (out.html && Object.keys(out.cids).length) {
    let expandedBytes = 0;
    const MAX_CID_EXPAND = 512 * 1024;
    out.html = out.html.replace(/\b(src\s*=\s*["'])cid:([^"'>\s]+)(["'])/gi, (full, pre, rawCid, post) => {
      let clean = rawCid.trim().replace(/^<|>$/g, "");
      try { clean = decodeURIComponent(clean); } catch {}
      const dataUri = out.cids[clean] || out.cids[clean.split("@")[0]];
      if (!dataUri) return full;
      if (expandedBytes + dataUri.length > MAX_CID_EXPAND) return full;
      expandedBytes += dataUri.length;
      return pre + dataUri + post;
    });
  }

  if (!out.text && out.html) {
    out.text = stripHtmlLinear(out.html);
  }
  if (out.text === null) out.text = "";
  return out;
}
