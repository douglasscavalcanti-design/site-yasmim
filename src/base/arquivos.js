import { headersSafe } from "./resposta.js";

const blobBytes = (v) => {
  if (v == null) return null;
  if (v instanceof Uint8Array) return v;
  if (v instanceof ArrayBuffer) return new Uint8Array(v);
  if (ArrayBuffer.isView(v)) return new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
  if (Array.isArray(v)) return Uint8Array.from(v);
  if (typeof v === "object") {
    const k = Object.keys(v);
    if (k.length && k.every((x) => /^\d+$/.test(x)))
      return Uint8Array.from(k.sort((a, b) => /** @type {any} */ (a) - /** @type {any} */ (b)).map((x) => v[x]));
  }
  return null;
};
const toB64 = (u) => {
  let s = "";
  for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
  return btoa(s);
};
const fromB64 = (s) => {
  const b = atob(String(s || "")),
    u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return u;
};
const proofBytes = (f, vp) => {
  let u = null;
  try {
    u = f.arquivo_b64 ? fromB64(f.arquivo_b64) : blobBytes(f.arquivo);
  } catch (e) {
    u = null;
  }
  return u && u.length && vp(u, f.mime) ? u : null;
};
const dispo = (baixar, nome) => {
  let fn = String(nome || "comprovante"),
    u8;
  try {
    u8 = encodeURIComponent(fn).replace(/['()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
  } catch (e) {
    fn = "comprovante";
    u8 = "comprovante";
  }
  const asc = fn.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_") || "comprovante";
  return (baixar ? "attachment" : "inline") + '; filename="' + asc + "\"; filename*=UTF-8''" + u8;
};
const fileResp = (f, bytes, baixar, admin) => {
  const h = headersSafe(
    {
      "Content-Type": f.mime,
      "Content-Length": String(bytes.length),
      "Content-Disposition": dispo(baixar, f.nome),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff"
    },
    admin,
    true
  );
  h.set("Content-Security-Policy", "frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  return new Response(bytes, { status: 200, headers: h });
};
const validProof = (b, m) => {
  if (m === "application/pdf") return b.length >= 5 && String.fromCharCode(...b.slice(0, 5)) === "%PDF-";
  if (m === "image/png")
    return (
      b.length >= 8 &&
      b[0] === 137 &&
      b[1] === 80 &&
      b[2] === 78 &&
      b[3] === 71 &&
      b[4] === 13 &&
      b[5] === 10 &&
      b[6] === 26 &&
      b[7] === 10
    );
  if (m === "image/jpeg") return b.length >= 3 && b[0] === 255 && b[1] === 216 && b[2] === 255;
  if (m === "image/webp")
    return (
      b.length >= 12 &&
      String.fromCharCode(...b.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...b.slice(8, 12)) === "WEBP"
    );
  return false;
};

export { blobBytes, toB64, fromB64, proofBytes, dispo, fileResp, validProof };
