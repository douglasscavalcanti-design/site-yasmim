import { igual, hmac, b32, hotp } from "./cripto.js";

const chave = (env) => String(env.SESSION_SECRET || "");
const ckSet = (t, ms) =>
  "__Host-ya=" + t + "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=" + Math.floor(ms / 1000);
const ckClr = "__Host-ya=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0";
const pckSet = (t, ms) =>
  "__Host-yp=" + t + "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=" + Math.floor(ms / 1000);
const pckClr = "__Host-yp=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0";
const t2s = (env) => String(env.ADMIN_TOTP_SECRET || "").trim() !== "";
const t2Check = async (env, db, code) => {
  const key = b32(env.ADMIN_TOTP_SECRET);
  if (!key) return 0;
  code = String(code || "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) return 0;
  const now = Math.floor(Date.now() / 30000);
  let last = 0;
  try {
    const r = await db.prepare("SELECT v FROM config WHERE k=?").bind("totp_last").first();
    last = r ? Number(JSON.parse(r.v)) || 0 : 0;
  } catch (e) {
    return 0;
  }
  let hit = 0;
  for (const d of [-1, 0, 1]) {
    const st = now + d;
    if ((await igual(code, await hotp(key, st))) && st > last) hit = Math.max(hit, st);
  }
  return hit;
};
const t2Commit = (db, st) =>
  db
    .prepare("INSERT INTO config(k,v) VALUES('totp_last',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v")
    .bind(JSON.stringify(st))
    .run();
const emitir = async (env, ms) => {
  const i = Date.now(),
    e = i + ms;
  return i + "." + e + "." + (await hmac(chave(env), "adm|" + i + "|" + e));
};
const autorizado = async (req, env, db) => {
  if (!env.ADMIN_KEY || !env.ADMIN_USER || String(env.SESSION_SECRET || "").length < 32) return false;
  const a = req.headers.get("cookie") || "";
  const mm = a.match(/(?:^|;\s*)__Host-ya=([A-Za-z0-9._-]{20,300})/);
  if (!mm) return false;
  const z = mm[1].split(".");
  if (z.length !== 3) return false;
  const [i, e, s] = z,
    iat = Number(i),
    exp = Number(e);
  if (
    !Number.isSafeInteger(iat) ||
    !Number.isSafeInteger(exp) ||
    iat > Date.now() + 60000 ||
    exp <= Date.now() ||
    exp - iat > 3 * 864e5 + 60000
  )
    return false;
  if (!s || !(await igual(s, await hmac(chave(env), "adm|" + i + "|" + e))))
    return false; /* assinatura primeiro: cookie forjado nunca chega ao banco */
  let rev = 0;
  try {
    const r = await db.prepare("SELECT v FROM config WHERE k=?").bind("sessions_revoked_before").first();
    rev = r ? Number(JSON.parse(r.v)) || 0 : 0;
  } catch (e) {
    return false;
  }
  return iat > rev;
};

export { chave, ckSet, ckClr, pckSet, pckClr, t2s, t2Check, t2Commit, emitir, autorizado };
