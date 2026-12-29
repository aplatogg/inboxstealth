// src/webauthn.js — Zero-dependency WebCrypto WebAuthn / Passkey verification (ES256 P-256 & RS256)

export function b64uToBytes(str) {
  const clean = String(str || "").replace(/-/g, "+").replace(/_/g, "/");
  const pad = clean.length % 4 === 0 ? "" : "=".repeat(4 - (clean.length % 4));
  const bin = atob(clean + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function bytesToB64u(bytes) {
  const u = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = "";
  for (let i = 0; i < u.length; i++) bin += String.fromCharCode(u[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function rpIdFor(request) {
  return new URL(request.url).hostname.toLowerCase().replace(/^www\./, "");
}

export function derToP1363(derBytes) {
  const u = derBytes instanceof Uint8Array ? derBytes : new Uint8Array(derBytes);
  if (u.length < 8 || u[0] !== 0x30) return null;
  let off = 1;
  let seqLen = u[off++];
  if (seqLen & 0x80) {
    const n = seqLen & 0x7f;
    if (n !== 1 || off >= u.length) return null;
    seqLen = u[off++];
  }
  if (off + seqLen !== u.length) return null;

  const readInt = () => {
    if (off + 2 > u.length || u[off++] !== 0x02) return null;
    const len = u[off++];
    if (len < 1 || off + len > u.length) return null;
    let slice = u.slice(off, off + len);
    off += len;
    while (slice.length > 32 && slice[0] === 0x00) slice = slice.slice(1);
    if (slice.length > 32) return null;
    const out = new Uint8Array(32);
    out.set(slice, 32 - slice.length);
    return out;
  };

  const r = readInt();
  const s = readInt();
  if (!r || !s || off !== u.length) return null;
  const sig = new Uint8Array(64);
  sig.set(r, 0);
  sig.set(s, 32);
  return sig;
}

export function verifyClientData(clientDataBytes, expectedType, expectedChallenge, allowedOrigins, rpId = "") {
  let obj;
  try {
    obj = JSON.parse(new TextDecoder().decode(clientDataBytes));
  } catch {
    return { ok: false, error: "invalid_client_data" };
  }
  if (!obj || obj.type !== expectedType) return { ok: false, error: "invalid_type" };
  if (obj.crossOrigin === true) return { ok: false, error: "cross_origin_not_allowed" };
  if (obj.challenge !== expectedChallenge) return { ok: false, error: "challenge_mismatch" };
  const origin = String(obj.origin || "");
  if (allowedOrigins && allowedOrigins.has(origin)) return { ok: true, origin };
  if (rpId === "localhost" || rpId === "127.0.0.1") {
    try {
      const oh = new URL(origin).hostname.toLowerCase();
      if (oh === "localhost" || oh === "127.0.0.1") return { ok: true, origin };
    } catch {}
  }
  return { ok: false, error: "origin_mismatch" };
}

export async function verifyAuthenticatorData(
  authDataBytes,
  expectedRpId,
  expectedCredIdBytes = null,
  options = {},
) {
  const u = authDataBytes instanceof Uint8Array ? authDataBytes : new Uint8Array(authDataBytes);
  if (u.length < 37) return { ok: false, error: "auth_data_too_short" };
  const expectedRpHash = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(expectedRpId))
  );
  let diff = 0;
  for (let i = 0; i < 32; i++) diff |= u[i] ^ expectedRpHash[i];
  if (diff !== 0) return { ok: false, error: "rp_id_mismatch" };

  const flags = u[32];
  if ((flags & 0x01) === 0) return { ok: false, error: "user_not_present" };
  if (options && options.requireUV && (flags & 0x04) === 0) {
    return { ok: false, error: "user_not_verified" };
  }

  const view = new DataView(u.buffer, u.byteOffset, u.byteLength);
  const signCount = view.getUint32(33, false);

  if (expectedCredIdBytes) {
    if ((flags & 0x40) === 0 || u.length < 55) return { ok: false, error: "missing_attested_cred" };
    const credIdLen = (u[53] << 8) | u[54];
    if (u.length < 55 + credIdLen) return { ok: false, error: "truncated_cred_id" };
    const embeddedId = u.slice(55, 55 + credIdLen);
    if (embeddedId.length !== expectedCredIdBytes.length) return { ok: false, error: "cred_id_mismatch" };
    let cdiff = 0;
    for (let i = 0; i < embeddedId.length; i++) cdiff |= embeddedId[i] ^ expectedCredIdBytes[i];
    if (cdiff !== 0) return { ok: false, error: "cred_id_mismatch" };
    if (options && options.expectedSpkiB64u) {
      const coseBytes = u.subarray(55 + credIdLen);
      if (!coseBytes.length) return { ok: false, error: "missing_cose_key" };
      const spki = b64uToBytes(options.expectedSpkiB64u);
      const hasSubseq = (hay, needle) => {
        if (!needle.length || hay.length < needle.length) return false;
        outer: for (let i = 0; i <= hay.length - needle.length; i++) {
          for (let j = 0; j < needle.length; j++) {
            if (hay[i + j] !== needle[j]) continue outer;
          }
          return true;
        }
        return false;
      };
      if (options.alg === -7) {
        if (spki.length < 65 || spki[spki.length - 65] !== 0x04) {
          return { ok: false, error: "invalid_spki_key" };
        }
        const x = spki.subarray(spki.length - 64, spki.length - 32);
        const y = spki.subarray(spki.length - 32);
        if (!hasSubseq(coseBytes, x) || !hasSubseq(coseBytes, y)) {
          return { ok: false, error: "cose_key_mismatch" };
        }
      } else if (options.alg === -257) {
        const readDerTlv = (buf, off) => {
          if (off >= buf.length) return null;
          const tag = buf[off++];
          if (off >= buf.length) return null;
          let len = buf[off++];
          if (len & 0x80) {
            const numBytes = len & 0x7f;
            if (numBytes === 0 || numBytes > 4 || off + numBytes > buf.length) return null;
            len = 0;
            for (let i = 0; i < numBytes; i++) len = (len << 8) | buf[off++];
          }
          if (off + len > buf.length) return null;
          return { tag, start: off, end: off + len, value: buf.subarray(off, off + len) };
        };
        const spkiSeq = readDerTlv(spki, 0);
        const algSeq = spkiSeq && spkiSeq.tag === 0x30 ? readDerTlv(spkiSeq.value, 0) : null;
        const bitStr = algSeq && algSeq.tag === 0x30 ? readDerTlv(spkiSeq.value, algSeq.end) : null;
        if (!bitStr || bitStr.tag !== 0x03 || bitStr.value.length < 2 || bitStr.value[0] !== 0x00) {
          return { ok: false, error: "invalid_spki_key" };
        }
        const rsaSeq = readDerTlv(bitStr.value.subarray(1), 0);
        const modInt = rsaSeq && rsaSeq.tag === 0x30 ? readDerTlv(rsaSeq.value, 0) : null;
        if (!modInt || modInt.tag !== 0x02) {
          return { ok: false, error: "invalid_spki_key" };
        }
        let modulus = modInt.value;
        while (modulus.length > 1 && modulus[0] === 0x00) modulus = modulus.subarray(1);
        if (modulus.length < 128) {
          return { ok: false, error: "invalid_spki_key" };
        }
        if (!hasSubseq(coseBytes, modulus)) {
          return { ok: false, error: "cose_key_mismatch" };
        }
      }
    }
  }

  return { ok: true, signCount, flags };
}

export async function importSpkiKey(spkiB64u, alg) {
  const spki = b64uToBytes(spkiB64u);
  if (alg === -7) {
    return crypto.subtle.importKey("spki", spki, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
  }
  if (alg === -257) {
    return crypto.subtle.importKey("spki", spki, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  }
  throw new Error("unsupported_alg");
}

export async function verifyAssertionSignature(spkiB64u, alg, authDataBytes, clientDataBytes, sigBytes) {
  const key = await importSpkiKey(spkiB64u, alg);
  const auth = authDataBytes instanceof Uint8Array ? authDataBytes : new Uint8Array(authDataBytes);
  const clientHash = new Uint8Array(await crypto.subtle.digest("SHA-256", clientDataBytes));
  const signedData = new Uint8Array(auth.length + clientHash.length);
  signedData.set(auth, 0);
  signedData.set(clientHash, auth.length);

  if (alg === -7) {
    const p1363 = derToP1363(sigBytes);
    if (!p1363) return false;
    return crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, p1363, signedData);
  }
  if (alg === -257) {
    return crypto.subtle.verify({ name: "RSASSA-PKCS1-v1_5" }, key, sigBytes, signedData);
  }
  return false;
}
