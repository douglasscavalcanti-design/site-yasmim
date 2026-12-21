const enc = new TextEncoder();
const hx = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (s) => new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(String(s))));
const igual = async (a, b) => {
  const x = await sha(a),
    y = await sha(b);
  let d = 0;
  for (let i = 0; i < 32; i++) d |= x[i] ^ y[i];
  return d === 0;
};
const hmac = async (k, m) => {
  const key = await crypto.subtle.importKey("raw", enc.encode(k), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hx(await crypto.subtle.sign("HMAC", key, enc.encode(m)));
};
const passHash = async (password, salt) => {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  return hx(
    await crypto.subtle.deriveBits(
      { name: "PBKDF2", salt: enc.encode(salt), iterations: 100000, hash: "SHA-256" },
      key,
      256
    )
  );
};
const token = () => {
  const a = crypto.getRandomValues(new Uint8Array(32));
  return [...a].map((x) => x.toString(16).padStart(2, "0")).join("");
};
const b32 = (s) => {
  s = String(s || "")
    .replace(/[\s=-]/g, "")
    .toUpperCase();
  if (!/^[A-Z2-7]{16,}$/.test(s)) return null;
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0,
    v = 0;
  const o = [];
  for (const c of s) {
    v = ((v << 5) | A.indexOf(c)) & 4095;
    bits += 5;
    if (bits >= 8) {
      o.push((v >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(o);
};
const hotp = async (key, n) => {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const b = new ArrayBuffer(8),
    dv = new DataView(b);
  dv.setUint32(0, Math.floor(n / 4294967296));
  dv.setUint32(4, n >>> 0);
  const h = new Uint8Array(await crypto.subtle.sign("HMAC", k, b)),
    o = h[19] & 15,
    c = (((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1000000;
  return String(c).padStart(6, "0");
};

export { enc, hx, sha, igual, hmac, passHash, token, b32, hotp };
