import { hmac } from "./cripto.js";

const netKey = (ip) => {
  ip = String(ip || "unknown")
    .trim()
    .toLowerCase();
  if (!ip.includes(":")) return ip;
  const m4 = ip.match(/(\d+\.\d+\.\d+\.\d+)$/);
  if (m4) return m4[1];
  const hs = ip.split("::"),
    a = hs[0] ? hs[0].split(":") : [],
    b = hs[1] ? hs[1].split(":") : [];
  if (ip.includes("::")) while (a.length + b.length < 8) a.push("0");
  return (
    a
      .concat(b)
      .slice(0, 4)
      .map((x) => x.padStart(4, "0"))
      .join(":") + "::/64"
  );
};
const ipHash = async (req, env) =>
  hmac(String(env.SESSION_SECRET || "ip-salt") + "|ip", "ip|" + netKey(req.headers.get("cf-connecting-ip")));
const lenOk = (req) => {
  const h = req.headers.get("content-length");
  if (h === null || !/^\d{1,9}$/.test(h)) return 411;
  return Number(h) > 1000000 ? 413 : 0;
};
const tsOn = (env) =>
  typeof env.TURNSTILE_SECRET === "string" &&
  env.TURNSTILE_SECRET.trim().length > 0 &&
  typeof env.TURNSTILE_SITEKEY === "string" &&
  env.TURNSTILE_SITEKEY.trim().length > 0;
const tsOk = async (env, token, req, host) => {
  if (!tsOn(env) || typeof token !== "string" || !token || token.length > 2048) return false;
  try {
    const f = new FormData();
    f.append("secret", String(env.TURNSTILE_SECRET));
    f.append("response", token);
    const ip = req.headers.get("cf-connecting-ip");
    if (ip) f.append("remoteip", ip);
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: f,
      signal: AbortSignal.timeout(5000)
    });
    if (!r.ok) return false;
    const d = await r.json();
    return !!d && d.success === true && typeof d.hostname === "string" && d.hostname === host;
  } catch (e) {
    return false;
  }
};
/* Limitador de rajadas em memória do isolate: corta inundações ANTES de gastar leituras/escritas do D1 (que têm cota diária). */
const BUCK = new Map();
const burst = (key, max, ms) => {
  const n = Date.now();
  let b = BUCK.get(key);
  if (!b || b.t < n) {
    if (BUCK.size > 4000) {
      for (const [k, v] of BUCK) if (v.t < n) BUCK.delete(k);
      if (BUCK.size > 4000) BUCK.clear();
    }
    b = { t: n + ms, c: 0 };
    BUCK.set(key, b);
  }
  return ++b.c <= max;
};

export { netKey, ipHash, lenOk, tsOn, tsOk, BUCK, burst };

// V52: links enviados às pacientes (convite / nova senha) saem sempre do endereço oficial,
// nunca de um endereço vindo do pedido. Só o teste local (localhost) usa o próprio endereço.
export const SITE_URL = "https://yasmimaraujointegrativa.com.br";
export const linkSite = (url) => (/^(localhost|127\.0\.0\.1)$/.test(url.hostname) ? url.origin : SITE_URL);
