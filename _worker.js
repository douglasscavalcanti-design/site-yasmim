const cfg = async (db, k) => {
  try {
    const r = await db.prepare("SELECT v FROM config WHERE k=?").bind(k).first();
    return r ? JSON.parse(r.v) : null;
  } catch (e) {
    return null;
  }
};
const SEC = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "X-Permitted-Cross-Domain-Policies": "none",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self'; frame-src https://challenges.cloudflare.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'; worker-src 'self'; manifest-src 'self'; upgrade-insecure-requests"
};
const headersSafe = (headers, admin = false, api = false) => {
  const h = new Headers(headers);
  for (const [k, v] of Object.entries(SEC)) h.set(k, v);
  h.set("Strict-Transport-Security", "max-age=31536000");
  if (admin) h.set("Cache-Control", "no-store");
  if (admin || api) h.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  if (api) h.set("Cross-Origin-Resource-Policy", "same-origin");
  return h;
};
const J = (d, s = 200, x) =>
  new Response(JSON.stringify(d), {
    status: s,
    headers: headersSafe(
      Object.assign({ "content-type": "application/json;charset=utf-8", "cache-control": "no-store" }, x || {}),
      false,
      true
    )
  });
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
const chave = (env) => String(env.SESSION_SECRET || "");
const ckSet = (t, ms) =>
  "__Host-ya=" + t + "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=" + Math.floor(ms / 1000);
const ckClr = "__Host-ya=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0";
const pckSet = (t, ms) =>
  "__Host-yp=" + t + "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=" + Math.floor(ms / 1000);
const pckClr = "__Host-yp=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0";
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
const t2s = (env) => String(env.ADMIN_TOTP_SECRET || "").trim() !== "";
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
const blobBytes = (v) => {
  if (v == null) return null;
  if (v instanceof Uint8Array) return v;
  if (v instanceof ArrayBuffer) return new Uint8Array(v);
  if (ArrayBuffer.isView(v)) return new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
  if (Array.isArray(v)) return Uint8Array.from(v);
  if (typeof v === "object") {
    const k = Object.keys(v);
    if (k.length && k.every((x) => /^\d+$/.test(x))) return Uint8Array.from(k.sort((a, b) => a - b).map((x) => v[x]));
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
const lenOk = (req) => {
  const h = req.headers.get("content-length");
  if (h === null || !/^\d{1,9}$/.test(h)) return 411;
  return Number(h) > 1000000 ? 413 : 0;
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
const cut = (v, n) => {
  if (typeof v !== "string" && typeof v !== "number") return "";
  return String(v)
    .replace(/[<>]/g, "")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "")
    .trim()
    .slice(0, n);
};
const waOk = (w) => {
  let d = String(w);
  if (d.length >= 12 && d.startsWith("55")) d = d.slice(2);
  return (d.length === 10 || d.length === 11) && /^[1-9][1-9]/.test(d) && (d.length === 10 || d[2] === "9");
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
const ST = ["Novo", "Em contato", "Agendado", "Concluído", "Cancelado", "Não compareceu"];
const ATIVO = "('Novo','Em contato','Agendado')";
/* V30: preços avulsos e catálogo padrão de pacotes (a Yasmim pode editar no painel: menu Pacotes). */
const PRECOS = {
  "Massagem relaxante + Ventosaterapia": 60,
  "Liberação miofascial + Ventosaterapia": 80,
  "Ventosa + Liberação + Dry needling": 120
};
/* V38 — Ficha de saúde: as 10 situações de "Quem não pode fazer?" (mesma ordem do site). */
const FICHA_COND = [
  "gestante",
  "pressao",
  "diabetes",
  "medicamento",
  "anticoagulante",
  "alergia_pele",
  "lesao_pele",
  "cirurgia",
  "febre",
  "outra"
];
const fichaLimpa = (b) => {
  const c = Array.isArray(b.condicoes)
      ? [...new Set(b.condicoes.map(String).filter((x) => FICHA_COND.includes(x)))]
      : [],
    d = Number(b.dor);
  return {
    condicoes: c,
    queixa: cut(b.queixa, 500),
    regioes: cut(b.regioes, 200),
    medicamentos: cut(b.medicamentos, 300),
    alergias: cut(b.alergias, 200),
    cirurgias: cut(b.cirurgias, 300),
    outras: cut(b.outras, 500),
    emergencia: cut(b.emergencia, 120),
    dor: b.dor !== "" && b.dor != null && Number.isInteger(d) && d >= 0 && d <= 10 ? d : null
  };
};
const googleOk = (u) => {
  try {
    const x = new URL(String(u || ""));
    return (
      x.protocol === "https:" &&
      String(u).length <= 300 &&
      /^(g\.page|maps\.app\.goo\.gl|goo\.gl|(www\.|search\.|maps\.)?google\.com(\.br)?)$/.test(x.hostname)
    );
  } catch (e) {
    return false;
  }
};
const NOMES = {
  "Massagem relaxante + Ventosaterapia": "Relaxamento Terapêutico",
  "Liberação miofascial + Ventosaterapia": "Alívio e Recuperação",
  "Ventosa + Liberação + Dry needling": "Recuperação Integrada"
};
const PLANOS = [
  ["essencial", "Essencial", 4, 45],
  ["equilibrio", "Equilíbrio", 8, 90],
  ["completo", "Completo", 12, 120]
];
const CATPAD = {
  "Massagem relaxante + Ventosaterapia": [220, 420, 600],
  "Liberação miofascial + Ventosaterapia": [300, 590, 870],
  "Ventosa + Liberação + Dry needling": [460, 900, 1320]
};
const SQL = [
  "CREATE TABLE IF NOT EXISTS push_inscricoes(id INTEGER PRIMARY KEY AUTOINCREMENT,paciente_id INTEGER NOT NULL,endpoint TEXT NOT NULL UNIQUE,criado INTEGER,ultimo INTEGER)",
  "CREATE TABLE IF NOT EXISTS portal_avisos(id INTEGER PRIMARY KEY AUTOINCREMENT,paciente_id INTEGER NOT NULL,lead_id INTEGER,texto TEXT NOT NULL,criado INTEGER NOT NULL,entregue INTEGER DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS horarios(dia TEXT NOT NULL,hora TEXT NOT NULL,criado INTEGER,PRIMARY KEY(dia,hora))",
  "CREATE TABLE IF NOT EXISTS agenda_historico(id INTEGER PRIMARY KEY AUTOINCREMENT,lead_id INTEGER,quem TEXT,acao TEXT,detalhe TEXT,ts INTEGER)",
  "CREATE TABLE IF NOT EXISTS leads(id INTEGER PRIMARY KEY AUTOINCREMENT,criado INTEGER,nome TEXT,whatsapp TEXT,endereco TEXT,bairro TEXT,servico TEXT,turno TEXT,obs TEXT,status TEXT DEFAULT 'Novo',agendado TEXT DEFAULT '',notas TEXT DEFAULT '',pacote_id INTEGER,valor REAL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS reviews(id INTEGER PRIMARY KEY AUTOINCREMENT,criado INTEGER,nota INTEGER,nome TEXT,atendimento TEXT,comentario TEXT,aprovada INTEGER DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS visitas(dia TEXT,uid TEXT,views INTEGER DEFAULT 0,wa INTEGER DEFAULT 0,PRIMARY KEY(dia,uid))",
  "CREATE TABLE IF NOT EXISTS mensagens(id INTEGER PRIMARY KEY AUTOINCREMENT,criado INTEGER,nome TEXT,contato TEXT,mensagem TEXT,lida INTEGER DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS config(k TEXT PRIMARY KEY,v TEXT)",
  "CREATE TABLE IF NOT EXISTS fichas_saude(paciente_id INTEGER PRIMARY KEY,dados TEXT NOT NULL DEFAULT '{}',aceite INTEGER DEFAULT 0,criado INTEGER,atualizado INTEGER)",
  "CREATE TABLE IF NOT EXISTS lista_espera(id INTEGER PRIMARY KEY AUTOINCREMENT,criado INTEGER,nome TEXT,whatsapp TEXT,servico TEXT DEFAULT '',turno TEXT DEFAULT '',bairro TEXT DEFAULT '',obs TEXT DEFAULT '',paciente_id INTEGER,status TEXT DEFAULT 'aguardando',avisado INTEGER DEFAULT 0,atualizado INTEGER)",
  "CREATE TABLE IF NOT EXISTS tentativas(ip TEXT,ts INTEGER)",
  "CREATE TABLE IF NOT EXISTS rate_events(ip TEXT,scope TEXT,ts INTEGER)",
  "CREATE INDEX IF NOT EXISTS idx_rate_events_lookup ON rate_events(ip,scope,ts)",
  "CREATE INDEX IF NOT EXISTS idx_tentativas_lookup ON tentativas(ip,ts)",
  "CREATE TABLE IF NOT EXISTS indicacoes(codigo TEXT PRIMARY KEY,nome TEXT,whatsapp TEXT,criado INTEGER)",
  "CREATE TABLE IF NOT EXISTS pacientes(id INTEGER PRIMARY KEY AUTOINCREMENT,criado INTEGER,nome TEXT,whatsapp TEXT,endereco TEXT,bairro TEXT,obs TEXT)",
  "CREATE TABLE IF NOT EXISTS pacotes(id INTEGER PRIMARY KEY AUTOINCREMENT,paciente_id INTEGER,criado INTEGER,nome TEXT,total INTEGER,valor REAL,ativo INTEGER DEFAULT 1,servico TEXT DEFAULT '')",
  "CREATE TABLE IF NOT EXISTS sessoes(id INTEGER PRIMARY KEY AUTOINCREMENT,paciente_id INTEGER,pacote_id INTEGER,data TEXT,servico TEXT,valor REAL,pago INTEGER DEFAULT 0,criado INTEGER,lead_id INTEGER)",
  "CREATE TABLE IF NOT EXISTS portal_convites(id INTEGER PRIMARY KEY AUTOINCREMENT,paciente_id INTEGER NOT NULL,token_hash TEXT NOT NULL UNIQUE,expira INTEGER NOT NULL,usado INTEGER DEFAULT 0,criado INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS portal_contas(paciente_id INTEGER PRIMARY KEY,salt TEXT NOT NULL,senha_hash TEXT NOT NULL,criado INTEGER NOT NULL,alterado INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS portal_sessoes(id INTEGER PRIMARY KEY AUTOINCREMENT,paciente_id INTEGER NOT NULL,token_hash TEXT NOT NULL UNIQUE,expira INTEGER NOT NULL,criado INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS portal_rate(ip TEXT,acao TEXT,ts INTEGER)",
  "CREATE TABLE IF NOT EXISTS portal_eventos(id INTEGER PRIMARY KEY AUTOINCREMENT,paciente_id INTEGER NOT NULL,acao TEXT NOT NULL,criado INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS lancamentos(id INTEGER PRIMARY KEY AUTOINCREMENT,paciente_id INTEGER NOT NULL,criado INTEGER NOT NULL,descricao TEXT NOT NULL,tipo TEXT NOT NULL,valor REAL NOT NULL,status TEXT NOT NULL DEFAULT 'pendente',pacote_id INTEGER,servico TEXT DEFAULT '',sessoes INTEGER DEFAULT 0,referencia TEXT UNIQUE,origem TEXT DEFAULT '',forma_pagamento TEXT DEFAULT '',atualizado INTEGER)",
  "CREATE INDEX IF NOT EXISTS idx_lancamentos_paciente ON lancamentos(paciente_id,criado DESC)",
  "CREATE TABLE IF NOT EXISTS comprovantes(id INTEGER PRIMARY KEY AUTOINCREMENT,lancamento_id INTEGER NOT NULL,paciente_id INTEGER NOT NULL,nome TEXT NOT NULL,mime TEXT NOT NULL,tamanho INTEGER NOT NULL,arquivo BLOB NOT NULL,enviado_por TEXT NOT NULL,criado INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS idx_comprovantes_lancamento ON comprovantes(lancamento_id,criado DESC)",
  "CREATE TABLE IF NOT EXISTS pacote_historico(id INTEGER PRIMARY KEY AUTOINCREMENT,pacote_id INTEGER NOT NULL,quem TEXT,acao TEXT,detalhe TEXT,ts INTEGER)"
];
let initPromise = null,
  cleanupTick = 0;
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
/* Arquivos que viajam no ZIP mas NUNCA devem ser públicos (testes, documentação, notas internas, backups, dotfiles). */
const privado = (p) => {
  let d = p;
  try {
    d = decodeURIComponent(p);
  } catch (_) {}
  d = d
    .toLowerCase()
    .replace(/\\/g, "/")
    .replace(/\/{2,}/g, "/")
    .replace(/\/\.\//g, "/");
  if (/^\/(docs|testes|_gerar|node_modules)(?:[\/.]|$)/.test(d)) return true;
  if (/\/\.(?!well-known(?:\/|$))/.test(d)) return true;
  if (/\/(?:leia-me|readme|changelog|license)[^\/]*$/.test(d)) return true;
  if (
    /\.(?:mjs|cjs|ts|tsx|jsx|md|py|sh|zip|gz|tgz|tar|7z|rar|sql|sqlite|db|env|log|bak|old|orig|swp|map|docx|pdf|csv|json|yml|yaml|toml)$/.test(
      d
    )
  )
    return true;
  if (/\.txt$/.test(d) && d !== "/robots.txt") return true;
  return false;
};
const NF = () =>
  new Response("Não encontrado", {
    status: 404,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow",
      "x-content-type-options": "nosniff"
    }
  });
export default {
  async fetch(req, env, ctx) {
    try {
      const url = new URL(req.url),
        p = url.pathname,
        m = req.method;
      /* V36: domínio próprio. O endereço antigo (pages.dev) e o www levam ao domínio principal; as APIs continuam respondendo nos dois. */
      if (
        (url.hostname === "yasmim-araujo.pages.dev" || url.hostname === "www.yasmimaraujointegrativa.com.br") &&
        (m === "GET" || m === "HEAD") &&
        !p.startsWith("/api/") &&
        !privado(p)
      )
        return new Response(null, {
          status: 301,
          headers: {
            "Location": "https://yasmimaraujointegrativa.com.br" + p + url.search,
            "Cache-Control": "public, max-age=3600"
          }
        });
      if (!p.startsWith("/api/")) {
        if (privado(p)) return NF();
        const r = await env.ASSETS.fetch(req),
          admin =
            p === "/admin.html" ||
            p === "/admin" ||
            p === "/admin.js" ||
            p === "/admin-ui.js" ||
            p === "/admin-ui.css" ||
            p === "/paciente.html" ||
            p === "/paciente" ||
            p === "/paciente/";
        const sh = headersSafe(r.headers, admin, false);
        if (r.status === 200) {
          const TY = {
            "/favicon.ico": "image/x-icon",
            "/favicon.svg": "image/svg+xml",
            "/sitemap.xml": "application/xml; charset=utf-8",
            "/robots.txt": "text/plain; charset=utf-8",
            "/apple-touch-icon.png": "image/png",
            "/og.png": "image/png"
          };
          if (TY[p]) sh.set("Content-Type", TY[p]);
        }
        return new Response(r.body, { status: r.status, statusText: r.statusText, headers: sh });
      }
      {
        const k = netKey(req.headers.get("cf-connecting-ip"));
        if (
          !burst("api|" + k, 240, 60000) ||
          (p === "/api/track" && !burst("trk|" + k, 90, 60000)) ||
          (/^\/api\/(admin\/login|paciente\/(login|ativar))$/.test(p) && !burst("aut|" + k, 30, 60000))
        )
          return J({ erro: "muitas_requisicoes" }, 429, { "Retry-After": "30" });
      }
      const MT = {
        "/api/track": "POST",
        "/api/public": "GET",
        "/api/reviews": "GET, POST",
        "/api/lead": "POST",
        "/api/agenda": "GET",
        "/api/paciente/avisos": "GET",
        "/api/paciente/push": "GET, POST",
        "/api/contato": "POST",
        "/api/admin/login": "POST",
        "/api/admin/logout": "POST",
        "/api/admin/dados": "GET",
        "/api/admin/comprovante": "POST",
        "/api/admin/lancamento": "POST",
        "/api/lembretes": "GET, POST"
      };
      const need =
        MT[p] ||
        (/^\/api\/admin\/(lead|review|msg|indicacao|beneficio|paciente|pacote|sessao|pix|convite|redefinir-senha|lancamento|comprovante|horarios|agenda-celular|catalogo|copia|arquivos)$/.test(
          p
        )
          ? "POST"
          : /^\/api\/admin\/comprovante\/\d+$/.test(p)
            ? "GET"
            : "");
      if (need && !need.split(", ").includes(m)) {
        const r = J({ erro: "metodo nao permitido" }, 405);
        r.headers.set("Allow", need);
        return r;
      }
      if (p.startsWith("/api/admin/")) {
        const sf = req.headers.get("sec-fetch-site"),
          og = req.headers.get("origin");
        if ((sf && sf !== "same-origin") || (og && og !== url.origin)) return J({ erro: "requisicao invalida" }, 403);
      }
      if (!env.DB) return J({ erro: "Banco D1 nao configurado" }, 503);
      const db = env.DB;
      if (!initPromise) {
        initPromise = (async () => {
          await db.batch(SQL.map((s) => db.prepare(s)));
          for (const q of [
            "ALTER TABLE comprovantes ADD COLUMN arquivo_b64 TEXT DEFAULT ''",
            "ALTER TABLE leads ADD COLUMN origem TEXT DEFAULT ''",
            "ALTER TABLE leads ADD COLUMN aceite INTEGER DEFAULT 0",
            "ALTER TABLE leads ADD COLUMN ref TEXT DEFAULT ''",
            "ALTER TABLE visitas ADD COLUMN origem TEXT DEFAULT ''",
            "ALTER TABLE leads ADD COLUMN paciente_id INTEGER",
            "ALTER TABLE leads ADD COLUMN pacote_id INTEGER",
            "ALTER TABLE leads ADD COLUMN valor REAL DEFAULT 0",
            "ALTER TABLE sessoes ADD COLUMN lead_id INTEGER",
            "ALTER TABLE lancamentos ADD COLUMN forma_pagamento TEXT DEFAULT ''",
            "ALTER TABLE pacotes ADD COLUMN servico TEXT DEFAULT ''",
            "ALTER TABLE leads ADD COLUMN hdia TEXT DEFAULT ''",
            "ALTER TABLE leads ADD COLUMN hhora TEXT DEFAULT ''",
            "ALTER TABLE leads ADD COLUMN deslocamento REAL DEFAULT 0",
            "ALTER TABLE leads ADD COLUMN reserva_expira INTEGER DEFAULT 0",
            "ALTER TABLE leads ADD COLUMN lembrete INTEGER DEFAULT 0",
            "ALTER TABLE leads ADD COLUMN pac_item TEXT DEFAULT ''",
            "ALTER TABLE leads ADD COLUMN pac_snap TEXT DEFAULT ''",
            "ALTER TABLE leads ADD COLUMN consome INTEGER DEFAULT 0",
            "ALTER TABLE leads ADD COLUMN motivo TEXT DEFAULT ''",
            "ALTER TABLE pacotes ADD COLUMN status TEXT DEFAULT ''",
            "ALTER TABLE pacotes ADD COLUMN validade INTEGER DEFAULT 0",
            "ALTER TABLE pacotes ADD COLUMN vence TEXT DEFAULT ''",
            "ALTER TABLE pacotes ADD COLUMN prorrogado INTEGER DEFAULT 0",
            "ALTER TABLE pacotes ADD COLUMN lead_id INTEGER",
            "ALTER TABLE pacotes ADD COLUMN avulso REAL DEFAULT 0",
            "ALTER TABLE pacotes ADD COLUMN plano TEXT DEFAULT ''",
            "ALTER TABLE pacotes ADD COLUMN pago_em INTEGER DEFAULT 0",
            "ALTER TABLE pacotes ADD COLUMN devolucao REAL DEFAULT 0",
            "ALTER TABLE pacotes ADD COLUMN aviso_venc INTEGER DEFAULT 0",
            "ALTER TABLE pacotes ADD COLUMN aviso_renov INTEGER DEFAULT 0",
            "ALTER TABLE pacotes ADD COLUMN ref TEXT DEFAULT ''",
            "ALTER TABLE comprovantes ADD COLUMN lote TEXT DEFAULT ''",
            "ALTER TABLE lancamentos ADD COLUMN motivo TEXT DEFAULT ''",
            "ALTER TABLE comprovantes ADD COLUMN chave TEXT DEFAULT ''",
            "ALTER TABLE leads ADD COLUMN pessoas INTEGER DEFAULT 1",
            "ALTER TABLE leads ADD COLUMN pessoa2 TEXT DEFAULT ''",
            "ALTER TABLE reviews ADD COLUMN lead_id INTEGER",
            "ALTER TABLE reviews ADD COLUMN paciente_id INTEGER"
          ]) {
            try {
              await db.prepare(q).run();
            } catch (e) {
              if (!/duplicate column/i.test(String((e && e.message) || e))) throw e;
            }
          }
          await db
            .prepare(
              "CREATE UNIQUE INDEX IF NOT EXISTS ux_leads_horario ON leads(hdia,hhora) WHERE hdia<>'' AND status IN ('Novo','Em contato','Agendado')"
            )
            .run();
          await db
            .prepare(
              "INSERT OR IGNORE INTO lancamentos(paciente_id,criado,descricao,tipo,valor,status,pacote_id,servico,sessoes,referencia,origem,atualizado) SELECT paciente_id,criado,'Sessão avulsa — '||servico,'avulso',COALESCE(valor,0),CASE WHEN pago=1 THEN 'pago' ELSE 'pendente' END,NULL,servico,1,'sessao:'||id,'migracao',criado FROM sessoes WHERE pacote_id IS NULL"
            )
            .run();
          await db
            .prepare(
              "INSERT OR IGNORE INTO lancamentos(paciente_id,criado,descricao,tipo,valor,status,pacote_id,servico,sessoes,referencia,origem,atualizado) SELECT paciente_id,criado,'Pacote: '||nome||' — '||total||' sessões'||CASE WHEN COALESCE(servico,'')<>'' THEN ' · '||servico ELSE '' END,'pacote',COALESCE(valor,0),'sem_status',id,COALESCE(servico,''),total,'pacote:'||id,'migracao',criado FROM pacotes"
            )
            .run();
          await db.batch(
            [
              "CREATE INDEX IF NOT EXISTS idx_leads_ref ON leads(ref)",
              "CREATE INDEX IF NOT EXISTS idx_leads_whatsapp ON leads(whatsapp)",
              "CREATE INDEX IF NOT EXISTS idx_leads_paciente ON leads(paciente_id)",
              "CREATE UNIQUE INDEX IF NOT EXISTS idx_sessoes_lead_unique ON sessoes(lead_id) WHERE lead_id IS NOT NULL",
              "CREATE INDEX IF NOT EXISTS idx_portal_sessoes_pac ON portal_sessoes(paciente_id)",
              "CREATE INDEX IF NOT EXISTS idx_portal_convites_pac ON portal_convites(paciente_id)",
              "CREATE INDEX IF NOT EXISTS idx_portal_rate_lookup ON portal_rate(ip,acao,ts)",
              "CREATE INDEX IF NOT EXISTS idx_portal_eventos_pac ON portal_eventos(paciente_id)",
              "CREATE UNIQUE INDEX IF NOT EXISTS ux_pacotes_ref ON pacotes(ref) WHERE ref<>''",
              "CREATE INDEX IF NOT EXISTS idx_leads_pacote ON leads(pacote_id)",
              "CREATE INDEX IF NOT EXISTS idx_sessoes_pacote ON sessoes(pacote_id)",
              "CREATE INDEX IF NOT EXISTS idx_pacote_hist ON pacote_historico(pacote_id)",
              "CREATE INDEX IF NOT EXISTS idx_comprovantes_lote ON comprovantes(lote)",
              "CREATE INDEX IF NOT EXISTS idx_comprovantes_chave ON comprovantes(chave)",
              "CREATE UNIQUE INDEX IF NOT EXISTS ux_reviews_lead ON reviews(lead_id) WHERE lead_id IS NOT NULL",
              "CREATE INDEX IF NOT EXISTS idx_espera_status ON lista_espera(status)"
            ].map((s) => db.prepare(s))
          );
          /* V30: pedidos avulsos já feitos guardam o preço da época (R$ 50 no Relaxamento), antes da troca para R$ 60. Roda uma vez. */ if (
            !(await db.prepare("SELECT 1 FROM config WHERE k='v30_precos'").first())
          ) {
            await db.batch([
              db.prepare(
                "UPDATE leads SET valor=50 WHERE COALESCE(valor,0)=0 AND pacote_id IS NULL AND servico='Massagem relaxante + Ventosaterapia' AND status IN ('Novo','Em contato','Agendado')"
              ),
              db.prepare(
                "UPDATE leads SET valor=80 WHERE COALESCE(valor,0)=0 AND pacote_id IS NULL AND servico='Liberação miofascial + Ventosaterapia' AND status IN ('Novo','Em contato','Agendado')"
              ),
              db.prepare(
                "UPDATE leads SET valor=100 WHERE COALESCE(valor,0)=0 AND pacote_id IS NULL AND servico='Ventosa + Liberação + Dry needling' AND status IN ('Novo','Em contato','Agendado')"
              ),
              db.prepare("INSERT OR IGNORE INTO config(k,v) VALUES('v30_precos','1')")
            ]);
          }
        })().catch((e) => {
          initPromise = null;
          throw e;
        });
      }
      await initPromise;
      /* V31 — Comprovantes no armazenamento de arquivos do Cloudflare (R2, ligação "ARQ"). Sem a ligação, tudo continua
     gravado no banco como antes. "chave" aponta para o arquivo no R2; um arquivo pode servir a vários lançamentos (mesmo lote). */
      const ARQ = env.ARQ && typeof env.ARQ.put === "function" && typeof env.ARQ.get === "function" ? env.ARQ : null;
      const guardaArq = async (pid, bytes, mime) => {
        if (!ARQ) return "";
        const k = "comprovantes/" + Number(pid) + "/" + Date.now() + "-" + token().slice(0, 20);
        await ARQ.put(k, bytes, { httpMetadata: { contentType: mime } });
        return k;
      };
      const lerProva = async (f) => {
        if (f && f.chave) {
          if (!ARQ) return null;
          try {
            const o = await ARQ.get(f.chave);
            if (!o) return null;
            const u = new Uint8Array(await o.arrayBuffer());
            return u.length && validProof(u, f.mime) ? u : null;
          } catch (e) {
            return null;
          }
        }
        return proofBytes(f, validProof);
      };
      const chavesDe = async (onde, arg) =>
        (
          await db
            .prepare("SELECT DISTINCT chave FROM comprovantes WHERE " + onde + " AND chave<>''")
            .bind(arg)
            .all()
        ).results.map((r) => String(r.chave));
      const soltarArq = async (ks) => {
        if (!ARQ) return;
        for (const k of ks) {
          const u = await db.prepare("SELECT 1 FROM comprovantes WHERE chave=? LIMIT 1").bind(k).first();
          if (!u) {
            try {
              await ARQ.delete(k);
            } catch (e) {}
          }
        }
      };
      const body = async () => {
        try {
          const len = Number(req.headers.get("content-length") || 0);
          if (len > 12000) return null;
          const rd = req.body && req.body.getReader();
          if (!rd) return null;
          let n = 0;
          const ch = [];
          for (;;) {
            const { done, value } = await rd.read();
            if (done) break;
            n += value.length;
            if (n > 12000) {
              try {
                await rd.cancel();
              } catch (e) {}
              return null;
            }
            ch.push(value);
          }
          const all = new Uint8Array(n);
          let o = 0;
          for (const c of ch) {
            all.set(c, o);
            o += c.length;
          }
          const x = JSON.parse(new TextDecoder().decode(all));
          return x && typeof x === "object" && !Array.isArray(x) ? x : null;
        } catch {
          return null;
        }
      };
      const dia = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
      const rate = async (scope, max, windowMs) => {
        const ip = await ipHash(req, env),
          now = Date.now();
        const r = await db
          .prepare(
            "INSERT INTO rate_events(ip,scope,ts) SELECT ?,?,? WHERE (SELECT COUNT(*) FROM rate_events WHERE ip=? AND scope=? AND ts>?)<?"
          )
          .bind(ip, scope, now, ip, scope, now - windowMs, max)
          .run();
        const allowed = !!(r.meta && r.meta.changes > 0);
        if (++cleanupTick % 100 === 0) {
          await db
            .prepare("DELETE FROM rate_events WHERE ts<?")
            .bind(now - 86400000)
            .run();
          await db.batch([
            db.prepare("DELETE FROM portal_sessoes WHERE expira<?").bind(now),
            db.prepare("DELETE FROM portal_convites WHERE expira<?").bind(now - 7 * 864e5),
            db.prepare("DELETE FROM portal_rate WHERE ts<?").bind(now - 86400000),
            db.prepare("DELETE FROM portal_eventos WHERE criado<?").bind(now - 365 * 864e5)
          ]);
          await db
            .prepare("DELETE FROM visitas WHERE dia<?")
            .bind(new Date(now - 365 * 864e5).toISOString().slice(0, 10))
            .run();
        }
        return allowed;
      };
      const REC = () => {
        const f = new Intl.DateTimeFormat("en-CA", {
          timeZone: "America/Recife",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          hourCycle: "h23"
        }).formatToParts(new Date());
        const g = (t) => f.find((x) => x.type === t).value;
        return { dia: g("year") + "-" + g("month") + "-" + g("day"), hora: g("hour") + ":" + g("minute") };
      };
      const slotMs = (d, h) => Date.parse(d + "T" + h + ":00-03:00");
      const validDia = (d) =>
        /^\d{4}-\d{2}-\d{2}$/.test(d) &&
        !Number.isNaN(Date.parse(d + "T00:00:00Z")) &&
        new Date(d + "T00:00:00Z").toISOString().slice(0, 10) === d;
      const validHora = (h) => /^([01]\d|2[0-3]):[0-5]\d$/.test(h);
      const hmin = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
      const agCfg = async () => {
        let c = {};
        try {
          const r = await db.prepare("SELECT v FROM config WHERE k='agenda'").first();
          if (r) c = JSON.parse(r.v) || {};
        } catch (e) {}
        const n = (x, d, a, b) => {
          x = Number(x);
          return Number.isFinite(x) ? Math.min(b, Math.max(a, Math.round(x))) : d;
        };
        return {
          intervalo: n(c.intervalo, 30, 0, 240),
          antecedencia_h: n(c.antecedencia_h, 12, 0, 720),
          prazo_h: n(c.prazo_h, 12, 1, 168)
        };
      };
      const hist = (id, quem, acao, det) =>
        db
          .prepare("INSERT INTO agenda_historico(lead_id,quem,acao,detalhe,ts) VALUES(?,?,?,?,?)")
          .bind(id, quem, acao, String(det || "").slice(0, 200), Date.now());
      const varrer = async () => {
        const now = Date.now(),
          ex = (
            await db
              .prepare(
                "SELECT id,hdia,hhora,paciente_id FROM leads WHERE hdia<>'' AND status IN ('Novo','Em contato') AND reserva_expira>0 AND reserva_expira<?"
              )
              .bind(now)
              .all()
          ).results;
        if (!ex.length) return;
        for (const x of ex)
          if (x.paciente_id)
            await avisar(
              x.paciente_id,
              x.id,
              "Seu pedido para " +
                quandoTxt(x) +
                " não foi confirmado a tempo e o horário foi liberado. Você pode escolher outro horário na Área do Paciente."
            );
        await db.batch([
          db
            .prepare(
              "UPDATE leads SET status='Cancelado' WHERE hdia<>'' AND status IN ('Novo','Em contato') AND reserva_expira>0 AND reserva_expira<?"
            )
            .bind(now),
          ...ex.map((x) => hist(x.id, "sistema", "reserva_expirada", x.hdia + " " + x.hhora))
        ]);
      };
      /* V28.5: lembrete automático ao paciente (aviso na Área do Paciente + notificação no celular) cerca de 1 dia antes do atendimento confirmado. Roda no máximo a cada 5 minutos, disparado pelo agendador do GitHub e pelo uso do painel/portal. */
      const inicioLead = (l) => {
        if (l.hdia && l.hhora) return slotMs(l.hdia, l.hhora);
        const a = String(l.agendado || "");
        return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(a) ? Date.parse(a.slice(0, 16) + ":00-03:00") : 0;
      };
      const JANELA_LEMBRETE = 26 * 3600e3;
      const lembrar = async (forcar) => {
        try {
          const now = Date.now();
          if (!forcar) {
            const u = await db.prepare("SELECT v FROM config WHERE k='lembretes_ultimo'").first();
            if (u && now - Number(u.v) < 5 * 60e3) return 0;
          }
          await db
            .prepare("INSERT INTO config(k,v) VALUES('lembretes_ultimo',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v")
            .bind(String(now))
            .run();
          const ls = (
            await db
              .prepare(
                "SELECT id,paciente_id,servico,hdia,hhora,agendado FROM leads WHERE status='Agendado' AND paciente_id IS NOT NULL AND COALESCE(lembrete,0)=0 LIMIT 200"
              )
              .all()
          ).results;
          let n = 0;
          const hoje = REC().dia;
          for (const l of ls) {
            const t = inicioLead(l);
            if (!t || t <= now) {
              await db
                .prepare("UPDATE leads SET lembrete=? WHERE id=? AND COALESCE(lembrete,0)=0")
                .bind(-1, l.id)
                .run();
              continue;
            }
            if (t - now > JANELA_LEMBRETE) continue;
            const r = await db
              .prepare("UPDATE leads SET lembrete=? WHERE id=? AND COALESCE(lembrete,0)=0")
              .bind(now, l.id)
              .run();
            if (!(r.meta && r.meta.changes)) continue;
            const d = l.hdia || String(l.agendado).slice(0, 10),
              h = l.hhora || String(l.agendado).slice(11, 16),
              qd = d === hoje ? "hoje" : "amanhã (" + d.split("-").reverse().slice(0, 2).join("/") + ")";
            await avisar(
              l.paciente_id,
              l.id,
              "Lembrete: seu atendimento" +
                (l.servico ? " de " + (NOMES[l.servico] || l.servico) : "") +
                " é " +
                qd +
                " às " +
                h +
                ". Se precisar remarcar, fale com a Yasmim o quanto antes."
            );
            n++;
          }
          return n;
        } catch (e) {
          return 0;
        }
      };
      /* Liga a solicitação ao paciente cadastrado (mesmo WhatsApp) e, se confirmada, gera as cobranças: atendimento e deslocamento (Pix só depois da confirmação). */
      const vincular = async (id) => {
        const l = await db.prepare("SELECT id,whatsapp,paciente_id FROM leads WHERE id=?").bind(id).first();
        if (!l || l.paciente_id) return;
        const w = String(l.whatsapp || "");
        if (!w) return;
        const w2 = w.startsWith("55") && w.length >= 12 ? w.slice(2) : "55" + w;
        const pc = await db
          .prepare("SELECT id FROM pacientes WHERE whatsapp IN (?,?) ORDER BY id LIMIT 1")
          .bind(w, w2)
          .first();
        if (pc)
          await db.prepare("UPDATE leads SET paciente_id=? WHERE id=? AND paciente_id IS NULL").bind(pc.id, id).run();
      };
      const cobrar = async (id) => {
        await vincular(id);
        const l = await db
          .prepare(
            "SELECT id,paciente_id,pacote_id,servico,valor,status,hdia,hhora,agendado,deslocamento,pessoas FROM leads WHERE id=?"
          )
          .bind(id)
          .first();
        if (!l || !l.paciente_id || l.status !== "Agendado") return;
        const now = Date.now(),
          quando = l.hdia
            ? l.hdia.split("-").reverse().join("/") + " " + l.hhora
            : String(l.agendado || "").replace("T", " ");
        if (l.pacote_id)
          await db
            .prepare(
              "INSERT OR IGNORE INTO lancamentos(paciente_id,criado,descricao,tipo,valor,status,pacote_id,servico,sessoes,referencia,origem,atualizado) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)"
            )
            .bind(
              l.paciente_id,
              now,
              "Utilização do pacote",
              "pacote_sessao",
              0,
              "incluido_no_pacote",
              l.pacote_id,
              l.servico,
              1,
              "lead:" + id,
              "admin",
              now
            )
            .run();
        else {
          const v =
            Number(l.valor) > 0 ? Number(l.valor) : (PRECOS[l.servico] || 0) * (Number(l.pessoas) === 2 ? 2 : 1);
          if (v > 0) {
            await db
              .prepare(
                "INSERT OR IGNORE INTO lancamentos(paciente_id,criado,descricao,tipo,valor,status,servico,sessoes,referencia,origem,atualizado) VALUES(?,?,?,?,?,?,?,?,?,?,?)"
              )
              .bind(
                l.paciente_id,
                now,
                (NOMES[l.servico] || l.servico) +
                  (Number(l.pessoas) === 2 ? " · 2 pessoas" : "") +
                  (quando ? " – " + quando : ""),
                "avulso",
                v,
                "pendente",
                l.servico,
                1,
                "lead:" + id,
                "admin",
                now
              )
              .run();
            if (!(Number(l.valor) > 0)) await db.prepare("UPDATE leads SET valor=? WHERE id=?").bind(v, id).run();
          }
        }
        const d = Number(l.deslocamento) || 0,
          ex = await db
            .prepare("SELECT id,status FROM lancamentos WHERE referencia=?")
            .bind("desl:" + id)
            .first();
        if (d > 0 && !ex)
          await db
            .prepare(
              "INSERT INTO lancamentos(paciente_id,criado,descricao,tipo,valor,status,servico,sessoes,referencia,origem,atualizado) VALUES(?,?,?,?,?,?,?,?,?,?,?)"
            )
            .bind(
              l.paciente_id,
              now,
              "Deslocamento" + (quando ? " – " + quando : ""),
              "avulso",
              d,
              "pendente",
              "Deslocamento",
              0,
              "desl:" + id,
              "admin",
              now
            )
            .run();
        else if (ex && ex.status === "pendente") {
          if (d > 0)
            await db.prepare("UPDATE lancamentos SET valor=?,atualizado=? WHERE id=?").bind(d, now, ex.id).run();
          else
            await db
              .prepare("UPDATE lancamentos SET status='cancelado',atualizado=? WHERE id=?")
              .bind(now, ex.id)
              .run();
        } else if (ex && ex.status === "cancelado" && d > 0)
          await db
            .prepare("UPDATE lancamentos SET status='pendente',valor=?,atualizado=? WHERE id=?")
            .bind(d, now, ex.id)
            .run();
        /* V40: se o horário mudou, a descrição das cobranças deste pedido passa a mostrar a data nova (antes ficava a data antiga no financeiro e na Área do Paciente). */
        if (quando && !l.pacote_id)
          await db.batch([
            db
              .prepare("UPDATE lancamentos SET descricao=? WHERE referencia=? AND tipo='avulso' AND descricao<>?")
              .bind(
                (NOMES[l.servico] || l.servico) + (Number(l.pessoas) === 2 ? " · 2 pessoas" : "") + " – " + quando,
                "lead:" + id,
                (NOMES[l.servico] || l.servico) + (Number(l.pessoas) === 2 ? " · 2 pessoas" : "") + " – " + quando
              ),
            db
              .prepare("UPDATE lancamentos SET descricao=? WHERE referencia=? AND descricao<>?")
              .bind("Deslocamento – " + quando, "desl:" + id, "Deslocamento – " + quando)
          ]);
        else if (quando)
          await db
            .prepare("UPDATE lancamentos SET descricao=? WHERE referencia=? AND descricao<>?")
            .bind("Deslocamento – " + quando, "desl:" + id, "Deslocamento – " + quando)
            .run();
      };
      /* Avisos ao paciente + notificação no celular (Web Push sem conteúdo: o texto só é buscado pelo próprio aparelho, com a sessão do paciente). */
      const b64u = (u) =>
        btoa(String.fromCharCode(...new Uint8Array(u)))
          .replace(/\+/g, "-")
          .replace(/\//g, "_")
          .replace(/=+$/, "");
      const vapid = async () => {
        let r = await db.prepare("SELECT v FROM config WHERE k='vapid'").first();
        if (!r) {
          const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
          const v = {
            jwk: await crypto.subtle.exportKey("jwk", kp.privateKey),
            pub: b64u(await crypto.subtle.exportKey("raw", kp.publicKey))
          };
          await db.prepare("INSERT OR IGNORE INTO config(k,v) VALUES('vapid',?)").bind(JSON.stringify(v)).run();
          r = await db.prepare("SELECT v FROM config WHERE k='vapid'").first();
        }
        return JSON.parse(r.v);
      };
      const PUSH_HOSTS =
        /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com|[a-z0-9.-]+\.push\.apple\.com)$/;
      const empurrar = async (pid) => {
        try {
          const subs = (
            await db.prepare("SELECT id,endpoint FROM push_inscricoes WHERE paciente_id=? LIMIT 5").bind(pid).all()
          ).results;
          if (!subs.length) return;
          const v = await vapid(),
            key = await crypto.subtle.importKey("jwk", v.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]),
            enc = new TextEncoder();
          for (const sb of subs) {
            let u;
            try {
              u = new URL(sb.endpoint);
            } catch (e) {
              continue;
            }
            if (u.protocol !== "https:" || !PUSH_HOSTS.test(u.hostname)) continue;
            const hd = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" }))),
              cl = b64u(
                enc.encode(
                  JSON.stringify({ aud: u.origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: url.origin })
                )
              ),
              sg = b64u(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(hd + "." + cl)));
            const r = await fetch(sb.endpoint, {
              method: "POST",
              headers: {
                TTL: "86400",
                Urgency: "normal",
                "Content-Length": "0",
                Authorization: "vapid t=" + hd + "." + cl + "." + sg + ", k=" + v.pub
              }
            }).catch(() => null);
            if (r && (r.status === 404 || r.status === 410))
              await db.prepare("DELETE FROM push_inscricoes WHERE id=?").bind(sb.id).run();
            else if (r && r.ok)
              await db.prepare("UPDATE push_inscricoes SET ultimo=? WHERE id=?").bind(Date.now(), sb.id).run();
          }
        } catch (e) {}
      };
      const avisar = async (pid, leadId, texto, push = true) => {
        if (!pid) return;
        await db
          .prepare("INSERT INTO portal_avisos(paciente_id,lead_id,texto,criado) VALUES(?,?,?,?)")
          .bind(pid, leadId || null, String(texto).slice(0, 300), Date.now())
          .run();
        if (push) ctx.waitUntil(empurrar(pid));
      };
      /* V38: quem agenda sai da lista de espera. */
      const saiuEspera = async (wa, pid) => {
        try {
          const w = String(wa || "").replace(/\D/g, ""),
            bs = w.startsWith("55") && w.length >= 12 ? w.slice(2) : w;
          await db
            .prepare(
              "UPDATE lista_espera SET status='agendou',atualizado=? WHERE status='aguardando' AND (whatsapp IN (?,?) OR (?>0 AND paciente_id=?))"
            )
            .bind(Date.now(), bs, "55" + bs, pid || 0, pid || 0)
            .run();
        } catch (e) {}
      };
      const quandoTxt = (l) =>
        l && l.hdia
          ? l.hdia.split("-").reverse().join("/").slice(0, 5) + " às " + l.hhora
          : l && l.agendado
            ? String(l.agendado).slice(8, 10) +
              "/" +
              String(l.agendado).slice(5, 7) +
              (String(l.agendado).length > 10 ? " às " + String(l.agendado).slice(11, 16) : "")
            : "";
      const plural = (n, um, varios) => {
        n = Number(n) || 0;
        return n + " " + (n === 1 ? um : varios);
      };
      const reais = (v) =>
        "R$ " +
        Number(v || 0)
          .toFixed(2)
          .replace(".", ",");
      /* ===== V30: pacotes — catálogo, saldo e máquinas de estado (fonte única de verdade, no servidor) ===== */
      const hojeR = () => REC().dia;
      const somaDias = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
      const catPadrao = () => {
        const o = [];
        Object.keys(CATPAD).forEach((s, i) =>
          PLANOS.forEach((p, j) =>
            o.push({
              id: "s" + (i + 1) + "-" + p[0],
              servico: s,
              atendimento: NOMES[s],
              plano: p[0],
              nome: p[1],
              sessoes: p[2],
              valor: CATPAD[s][j],
              validade: p[3],
              ativo: 1,
              destaque: p[0] === "equilibrio" ? 1 : 0,
              avulso: PRECOS[s]
            })
          )
        );
        return o;
      };
      const catalogo = async () => {
        const pad = catPadrao(),
          c = await cfg(db, "pacotes_catalogo");
        if (!Array.isArray(c)) return pad;
        return pad.map((x) => {
          const y = c.find((z) => z && z.id === x.id);
          return y
            ? {
                ...x,
                valor: Number(y.valor),
                sessoes: Number(y.sessoes),
                validade: Number(y.validade),
                ativo: y.ativo ? 1 : 0
              }
            : x;
        });
      };
      const snapDe = (it) =>
        JSON.stringify({
          item: it.id,
          servico: it.servico,
          atendimento: it.atendimento,
          plano: it.plano,
          nome: it.nome,
          sessoes: it.sessoes,
          valor: it.valor,
          validade: it.validade,
          avulso: it.avulso
        });
      const lerSnap = (s) => {
        try {
          const o = JSON.parse(s || "");
          return o && o.sessoes ? o : null;
        } catch (e) {
          return null;
        }
      };
      /* SALDO = total − consumidas − reservadas. Consumida: sessão realizada (tabela sessoes), falta, ou cancelamento do paciente com menos de 12h. Reservada: pedido aberto ou confirmado que ainda não aconteceu. */
      const CONS =
        "((SELECT COUNT(*) FROM sessoes s WHERE s.pacote_id=pk.id)+(SELECT COUNT(*) FROM leads lc WHERE lc.pacote_id=pk.id AND (lc.status='Não compareceu' OR (lc.status='Cancelado' AND COALESCE(lc.consome,0)=1))))";
      const RES = (now) =>
        "(SELECT COUNT(*) FROM leads lr WHERE lr.pacote_id=pk.id AND lr.status IN ('Novo','Em contato','Agendado') AND NOT(lr.status IN ('Novo','Em contato') AND lr.reserva_expira>0 AND lr.reserva_expira<" +
        Number(now) +
        "))";
      const PKST = {
        "aguardando_pagamento": "Aguardando pagamento",
        "em_conferencia": "Em conferência",
        "ativo": "Ativo",
        "concluido": "Concluído",
        "vencido": "Vencido",
        "cancelado": "Cancelado",
        "encerrado_devolucao": "Encerrado com devolução"
      };
      const PKT = {
        "aguardando_pagamento": ["em_conferencia", "ativo", "cancelado"],
        "em_conferencia": ["aguardando_pagamento", "ativo", "cancelado"],
        "ativo": ["concluido", "vencido", "encerrado_devolucao"],
        "vencido": ["ativo", "encerrado_devolucao", "concluido"],
        "concluido": [],
        "cancelado": [],
        "encerrado_devolucao": []
      };
      const pkSit = (k) => k.status || (Number(k.ativo) === 1 ? "legado" : "arquivado");
      const pkLer = async (id) =>
        db
          .prepare(
            "SELECT pk.*," + CONS + " consumidas," + RES(Date.now()) + " reservadas FROM pacotes pk WHERE pk.id=?"
          )
          .bind(id)
          .first();
      const pkVer = (k) => {
        if (!k) return k;
        k.consumidas = Number(k.consumidas) || 0;
        k.reservadas = Number(k.reservadas) || 0;
        k.saldo = Math.max(0, Number(k.total) - k.consumidas - k.reservadas);
        k.situacao = pkSit(k);
        k.situacao_txt = PKST[k.situacao] || (k.situacao === "legado" ? "Ativo" : "Arquivado");
        return k;
      };
      const pkHist = (id, quem, acao, det) =>
        db
          .prepare("INSERT INTO pacote_historico(pacote_id,quem,acao,detalhe,ts) VALUES(?,?,?,?,?)")
          .bind(id, quem, acao, String(det || "").slice(0, 240), Date.now())
          .run();
      /* Transição atômica: só muda se o estado atual for um dos permitidos para chegar ao novo. Devolve true/false. */
      const pkMover = async (id, para, extra, quem, det) => {
        const de = Object.keys(PKT).filter((s) => PKT[s].includes(para));
        if (!de.length) return false;
        const sets = ["status=?"],
          args = [para];
        for (const [k, v] of Object.entries(extra || {})) {
          sets.push(k + "=?");
          args.push(v);
        }
        const r = await db
          .prepare(
            "UPDATE pacotes SET " + sets.join(",") + " WHERE id=? AND status IN (" + de.map(() => "?").join(",") + ")"
          )
          .bind(...args, id, ...de)
          .run();
        const ok = !!(r.meta && r.meta.changes);
        if (ok) await pkHist(id, quem || "sistema", "status", (PKST[para] || para) + (det ? " · " + det : ""));
        return ok;
      };
      const LT = {
        "Novo": ["Em contato", "Agendado", "Cancelado"],
        "Em contato": ["Novo", "Agendado", "Cancelado"],
        "Agendado": ["Concluído", "Não compareceu", "Cancelado"],
        "Concluído": [],
        "Cancelado": [],
        "Não compareceu": []
      };
      const LZ = {
        "pendente": ["comprovante_enviado", "pago", "cancelado"],
        "comprovante_enviado": ["pago", "pendente", "cancelado"],
        "pago": ["estornado", "pendente"],
        "sem_status": ["pago", "pendente", "cancelado"],
        "cancelado": [],
        "estornado": [],
        "incluido_no_pacote": []
      };
      /* O pagamento do pacote comanda o estado do pacote enquanto ele ainda não está ativo. */
      const pkSync = async (pkId, quem) => {
        const k = await db
          .prepare("SELECT id,paciente_id,status,validade,nome,servico,total FROM pacotes WHERE id=?")
          .bind(pkId)
          .first();
        if (!k || !["aguardando_pagamento", "em_conferencia"].includes(k.status)) return;
        const lc = await db
          .prepare("SELECT status FROM lancamentos WHERE referencia=?")
          .bind("pacote:" + pkId)
          .first();
        if (!lc) return;
        if (lc.status === "comprovante_enviado" && k.status === "aguardando_pagamento")
          await pkMover(pkId, "em_conferencia", null, quem, "comprovante enviado");
        else if (lc.status === "pendente" && k.status === "em_conferencia")
          await pkMover(pkId, "aguardando_pagamento", null, quem, "comprovante recusado");
        else if (lc.status === "pago") {
          const hoje = hojeR(),
            vence = Number(k.validade) > 0 ? somaDias(hoje, Number(k.validade)) : "";
          if (
            await pkMover(
              pkId,
              "ativo",
              { pago_em: Date.now(), vence },
              quem,
              "pagamento confirmado" + (vence ? "; válido até " + vence.split("-").reverse().join("/") : "")
            )
          )
            await avisar(
              k.paciente_id,
              null,
              "Pagamento confirmado. Seu pacote " +
                k.nome +
                " (" +
                (NOMES[k.servico] || k.servico) +
                ", " +
                k.total +
                " sessões) está ativo" +
                (vence ? " e vale até " + vence.split("-").reverse().join("/") : "") +
                ". Agende as próximas sessões pela Área do paciente."
            );
        }
      };
      /* Depois de consumir uma sessão: conclui o pacote no saldo 0 e avisa na penúltima. */
      const posConsumo = async (pkId) => {
        const k = pkVer(await pkLer(pkId));
        if (!k || !k.status) return;
        const t = Number(k.total);
        if (k.consumidas >= t && ["ativo", "vencido"].includes(k.status)) {
          if (!(await pkMover(pkId, "concluido", null, "sistema", "todas as sessões usadas"))) return;
          await avisar(
            k.paciente_id,
            null,
            "Você usou todas as sessões do pacote " +
              k.nome +
              ". Obrigada! Para continuar, renove o pacote na Área do paciente."
          );
          return;
        }
        if (t >= 2 && k.consumidas === t - 1 && !Number(k.aviso_renov)) {
          const r = await db
            .prepare("UPDATE pacotes SET aviso_renov=1 WHERE id=? AND COALESCE(aviso_renov,0)=0")
            .bind(pkId)
            .run();
          if (r.meta && r.meta.changes)
            await avisar(
              k.paciente_id,
              null,
              "Falta 1 sessão no seu pacote " +
                k.nome +
                ". Renove agora e mantenha o mesmo valor: abra a Área do paciente e toque em Renovar pacote."
            );
        }
      };
      /* Vencimento e aviso de 7 dias (varredura, como a das reservas). */
      const varrerPacotes = async () => {
        try {
          const hoje = hojeR(),
            now = Date.now();
          const ven = (
            await db
              .prepare(
                "SELECT id,paciente_id,nome FROM pacotes WHERE status='ativo' AND COALESCE(vence,'')<>'' AND vence<? LIMIT 100"
              )
              .bind(hoje)
              .all()
          ).results;
          for (const k of ven) {
            if (await pkMover(k.id, "vencido", null, "sistema", "validade terminou"))
              await avisar(
                k.paciente_id,
                null,
                "A validade do seu pacote " +
                  k.nome +
                  " terminou. Sessões já confirmadas continuam valendo; para novas sessões, fale com a Yasmim."
              );
          }
          const quase = (
            await db
              .prepare(
                "SELECT pk.id,pk.paciente_id,pk.nome,pk.vence,pk.total," +
                  CONS +
                  " c," +
                  RES(now) +
                  " r FROM pacotes pk WHERE pk.status='ativo' AND COALESCE(pk.vence,'')<>'' AND pk.vence<=? AND COALESCE(pk.aviso_venc,0)=0 LIMIT 100"
              )
              .bind(somaDias(hoje, 7))
              .all()
          ).results;
          for (const k of quase) {
            if (Number(k.total) - Number(k.c) - Number(k.r) <= 0) continue;
            const r = await db
              .prepare("UPDATE pacotes SET aviso_venc=1 WHERE id=? AND COALESCE(aviso_venc,0)=0")
              .bind(k.id)
              .run();
            if (r.meta && r.meta.changes)
              await avisar(
                k.paciente_id,
                null,
                "Seu pacote " +
                  k.nome +
                  " vence em " +
                  k.vence.split("-").reverse().join("/") +
                  " e ainda tem " +
                  plural(Number(k.total) - Number(k.c) - Number(k.r), "sessão", "sessões") +
                  ". Agende pela Área do paciente."
              );
          }
        } catch (e) {}
      };
      /* P2: cria (uma vez só) o paciente, o pacote, a cobrança do pacote e liga a 1ª sessão. Referência única por pedido: dois cliques não duplicam. */
      const criarPacoteDoLead = async (id) => {
        let l = await db.prepare("SELECT * FROM leads WHERE id=?").bind(id).first();
        const sn = l && lerSnap(l.pac_snap);
        if (!l || !sn) return 0;
        if (!l.paciente_id) {
          await vincular(id);
          l = await db.prepare("SELECT * FROM leads WHERE id=?").bind(id).first();
        }
        if (!l.paciente_id) {
          const w = String(l.whatsapp || ""),
            w2 = w.startsWith("55") && w.length >= 12 ? w.slice(2) : "55" + w;
          let pc = await db
            .prepare("SELECT id FROM pacientes WHERE whatsapp IN (?,?) ORDER BY id LIMIT 1")
            .bind(w, w2)
            .first();
          if (!pc) {
            const r = await db
              .prepare("INSERT INTO pacientes(criado,nome,whatsapp,endereco,bairro,obs) VALUES(?,?,?,?,?,?)")
              .bind(Date.now(), l.nome, w, l.endereco || "", l.bairro || "", "")
              .run();
            pc = { id: r.meta.last_row_id };
          }
          await db.prepare("UPDATE leads SET paciente_id=? WHERE id=? AND paciente_id IS NULL").bind(pc.id, id).run();
          l.paciente_id = pc.id;
        }
        if (l.pacote_id) return l.pacote_id;
        const now = Date.now();
        await db
          .prepare(
            "INSERT OR IGNORE INTO pacotes(paciente_id,criado,nome,total,valor,ativo,servico,status,validade,avulso,plano,lead_id,ref) VALUES(?,?,?,?,?,1,?,'aguardando_pagamento',?,?,?,?,?)"
          )
          .bind(
            l.paciente_id,
            now,
            sn.nome,
            sn.sessoes,
            sn.valor,
            sn.servico,
            sn.validade,
            sn.avulso,
            sn.plano,
            id,
            "lead:" + id
          )
          .run();
        const pk = await db
          .prepare("SELECT id FROM pacotes WHERE ref=?")
          .bind("lead:" + id)
          .first();
        await db
          .prepare(
            "INSERT OR IGNORE INTO lancamentos(paciente_id,criado,descricao,tipo,valor,status,pacote_id,servico,sessoes,referencia,origem,atualizado) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)"
          )
          .bind(
            l.paciente_id,
            now,
            "Pacote " + sn.nome + " — " + sn.sessoes + " sessões · " + (sn.atendimento || sn.servico),
            "pacote",
            sn.valor,
            "pendente",
            pk.id,
            sn.servico,
            sn.sessoes,
            "pacote:" + pk.id,
            "site",
            now
          )
          .run();
        const u = await db
          .prepare("UPDATE leads SET pacote_id=? WHERE id=? AND pacote_id IS NULL")
          .bind(pk.id, id)
          .run();
        if (u.meta && u.meta.changes)
          await pkHist(
            pk.id,
            "admin",
            "criado",
            "Criado na confirmação do pedido #" +
              id +
              " · " +
              sn.nome +
              " · " +
              sn.sessoes +
              " sessões · " +
              reais(sn.valor)
          );
        return pk.id;
      };
      /* P10/P11: libera horários ainda reservados do pacote (pedidos abertos ou confirmados no futuro). */
      const liberarReservas = async (pkId, quem) => {
        const ls = (
          await db
            .prepare("SELECT id,status FROM leads WHERE pacote_id=? AND status IN ('Novo','Em contato','Agendado')")
            .bind(pkId)
            .all()
        ).results;
        for (const x of ls) {
          await db
            .prepare(
              "UPDATE leads SET status='Cancelado',reserva_expira=0 WHERE id=? AND status IN ('Novo','Em contato','Agendado')"
            )
            .bind(x.id)
            .run();
          await hist(x.id, quem, "status", x.status + " → Cancelado (pacote encerrado)").run();
          await db
            .prepare(
              "UPDATE lancamentos SET status='cancelado',atualizado=? WHERE referencia IN (?,?) AND status IN ('pendente','comprovante_enviado')"
            )
            .bind(Date.now(), "lead:" + x.id, "desl:" + x.id)
            .run();
        }
        return ls.length;
      };
      const cancelarPacote = async (pkId, quem, motivo) => {
        const k = await db.prepare("SELECT id,paciente_id,nome,status FROM pacotes WHERE id=?").bind(pkId).first();
        if (!k) return 404;
        if (!(await pkMover(pkId, "cancelado", null, quem, motivo || "cancelado antes do pagamento"))) return 409;
        await db
          .prepare(
            "UPDATE lancamentos SET status='cancelado',atualizado=? WHERE referencia=? AND status IN ('pendente','comprovante_enviado')"
          )
          .bind(Date.now(), "pacote:" + pkId)
          .run();
        await liberarReservas(pkId, quem);
        await avisar(
          k.paciente_id,
          null,
          "O pacote " +
            k.nome +
            " foi cancelado antes do pagamento. Nada foi cobrado." +
            (motivo ? " Motivo: " + motivo : "")
        );
        return 200;
      };
      const calcDevolucao = async (pkId) => {
        const k = pkVer(await pkLer(pkId));
        if (!k) return null;
        const pg = await db
            .prepare(
              "SELECT COALESCE(SUM(valor),0) v FROM lancamentos WHERE pacote_id=? AND tipo='pacote' AND status='pago'"
            )
            .bind(pkId)
            .first(),
          pago = Number(pg && pg.v) || 0,
          avulso = Number(k.avulso) || PRECOS[k.servico] || 0,
          usado = k.consumidas * avulso;
        return {
          pacote: k,
          pago,
          consumidas: k.consumidas,
          avulso,
          usado,
          devolucao: Math.max(0, Math.round((pago - usado) * 100) / 100)
        };
      };
      const novoHorarioDia = (b) => {
        const mm = /^(\d{4}-\d{2}-\d{2})T/.exec(String((b && b.horario) || ""));
        return mm ? mm[1] : "";
      };
      const sameOrigin = () => {
        const o = req.headers.get("origin"),
          sf = req.headers.get("sec-fetch-site");
        if (sf && sf !== "same-origin" && sf !== "none") return false;
        return !o || o === url.origin;
      };
      const jsonPost = () => {
        const ct = req.headers.get("content-type") || "";
        return ct.toLowerCase().includes("application/json") && sameOrigin();
      };
      if (p === "/api/track" && m === "POST") {
        if (!jsonPost()) return J({ erro: "requisicao invalida" }, 403);
        if (!(await rate("track", 120, 60000))) return J({ ok: 1 }, 202);
        const b = await body();
        if (!b) return J({ erro: "dados invalidos" }, 400);
        const uid = String(b.uid || "").toLowerCase();
        if (!/^[a-z0-9]{8,40}$/.test(uid)) return J({ ok: 1 });
        if (!["visit", "wa", "org"].includes(b.tipo)) return J({ ok: 1 });
        const wa = b.tipo === "wa" ? 1 : 0,
          org = b.tipo === "org",
          v = wa || org ? 0 : 1,
          og = String(cut(b.origem, 40));
        await db
          .prepare(
            "INSERT INTO visitas(dia,uid,views,wa,origem) VALUES(?,?,?,?,?) ON CONFLICT(dia,uid) DO UPDATE SET views=views+?,wa=wa+?,origem=CASE WHEN ?<>'' THEN ? ELSE origem END"
          )
          .bind(dia, uid, v, wa, og, v, wa, og, og)
          .run();
        return J({ ok: 1 });
      }
      /* V28.5: chamado pelo agendador (GitHub Actions). Não devolve dados pessoais; só envia lembretes que estão no prazo, cada um uma vez. */
      /* V28.5: agenda da Yasmim no celular (assinatura de calendário). Só quem tem o link secreto vê; o link pode ser trocado no painel. */
      if (p.startsWith("/api/agenda-celular/") && m === "GET") {
        const tk = p.slice(20).replace(/\.ics$/, ""),
          c = await cfg(db, "agenda_ics");
        if (!/^[0-9a-f]{64}$/.test(tk) || !c || !c.t || c.t.length !== tk.length) {
          return new Response("Link inválido ou desativado.", { status: 404 });
        }
        let dif = 0;
        for (let i = 0; i < tk.length; i++) dif |= tk.charCodeAt(i) ^ c.t.charCodeAt(i);
        if (dif) return new Response("Link inválido ou desativado.", { status: 404 });
        const desde = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10),
          ls = (
            await db
              .prepare(
                "SELECT id,nome,whatsapp,servico,endereco,bairro,hdia,hhora,agendado,notas,deslocamento FROM leads WHERE status='Agendado' AND (hdia>=? OR substr(agendado,1,10)>=?) ORDER BY id DESC LIMIT 500"
              )
              .bind(desde, desde)
              .all()
          ).results;
        const esc = (v) =>
            String(v || "")
              .replace(/[\\;,]/g, (c) => "\\" + c)
              .replace(/\r?\n/g, "\\n"),
          u = (t) =>
            new Date(t)
              .toISOString()
              .replace(/[-:]/g, "")
              .replace(/\.\d{3}/, ""),
          fold = (l) => {
            let o = "",
              x = l;
            while (x.length > 73) {
              o += x.slice(0, 73) + "\r\n ";
              x = x.slice(73);
            }
            return o + x;
          };
        const L = [
          "BEGIN:VCALENDAR",
          "VERSION:2.0",
          "PRODID:-//Yasmim Araujo//Painel//PT",
          "CALSCALE:GREGORIAN",
          "METHOD:PUBLISH",
          "X-WR-CALNAME:Atendimentos (Yasmim)",
          "X-WR-TIMEZONE:America/Recife",
          "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
          "X-PUBLISHED-TTL:PT1H"
        ];
        for (const l of ls) {
          const t = inicioLead(l);
          if (!t) continue;
          const w = String(l.whatsapp || "").replace(/\D/g, ""),
            tel = w ? (w.startsWith("55") ? w : "55" + w) : "";
          L.push(
            "BEGIN:VEVENT",
            "UID:lead-" + l.id + "@yasmim-araujo",
            "DTSTAMP:" + u(Date.now()),
            "DTSTART:" + u(t),
            "DTEND:" + u(t + 36e5),
            "SUMMARY:" +
              esc(
                "Atendimento: " +
                  String(l.nome || "")
                    .split(" ")
                    .slice(0, 2)
                    .join(" ") +
                  (l.servico ? " – " + (NOMES[l.servico] || l.servico) : "")
              )
          );
          const loc = [l.endereco, l.bairro].filter(Boolean).join(" – ");
          if (loc) L.push("LOCATION:" + esc(loc));
          L.push(
            "DESCRIPTION:" +
              esc(
                (tel ? "WhatsApp: https://wa.me/" + tel + "\n" : "") +
                  (Number(l.deslocamento) > 0
                    ? "Deslocamento: R$ " + Number(l.deslocamento).toFixed(2).replace(".", ",") + "\n"
                    : "") +
                  (l.notas ? "Anotações: " + l.notas + "\n" : "") +
                  "Painel: " +
                  url.origin +
                  "/admin"
              ),
            "BEGIN:VALARM",
            "ACTION:DISPLAY",
            "DESCRIPTION:Atendimento em 2 horas",
            "TRIGGER:-PT2H",
            "END:VALARM",
            "BEGIN:VALARM",
            "ACTION:DISPLAY",
            "DESCRIPTION:Atendimento amanhã",
            "TRIGGER:-P1D",
            "END:VALARM",
            "END:VEVENT"
          );
        }
        L.push("END:VCALENDAR");
        return new Response(L.map(fold).join("\r\n") + "\r\n", {
          headers: {
            "content-type": "text/calendar; charset=utf-8",
            "cache-control": "no-store",
            "x-robots-tag": "noindex"
          }
        });
      }
      if (p === "/api/lembretes") {
        if (!(await rate("lembretes", 30, 3600e3))) return J({ erro: "muitas_tentativas" }, 429);
        const n = await lembrar();
        return J({ ok: 1, enviados: n });
      }
      if (p === "/api/public" && m === "GET") {
        const c = await db.prepare("SELECT COUNT(*) n FROM leads WHERE status='Concluído'").first();
        const r = await db.prepare("SELECT COUNT(*) n,AVG(nota) a FROM reviews WHERE aprovada=1").first();
        const bn = await cfg(db, "beneficio");
        return J({
          concluidos: c.n,
          avaliacoes: r.n,
          media: r.a,
          beneficio: bn && bn.ativo && bn.texto ? bn.texto : "",
          google: (await cfg(db, "google_avaliar")) || "",
          ts: tsOn(env) ? String(env.TURNSTILE_SITEKEY) : "",
          t2: t2s(env) ? 1 : 0,
          precos: PRECOS,
          catalogo: (await catalogo()).filter((x) => x.ativo)
        });
      }
      if (p === "/api/reviews" && m === "GET") {
        const { results } = await db
          .prepare("SELECT nota,nome,atendimento,comentario FROM reviews WHERE aprovada=1 ORDER BY id DESC LIMIT 20")
          .all();
        return J(results);
      }
      if (p === "/api/reviews" && m === "POST") {
        if (!jsonPost()) return J({ erro: "requisicao invalida" }, 403);
        if (!(await rate("reviews", 3, 60000))) return J({ erro: "aguarde" }, 429, { "Retry-After": "60" });
        const b = await body();
        if (!b) return J({ erro: "dados invalidos" }, 400);
        if (b.hp) return J({ ok: 1 });
        if (b.consent !== true) return J({ erro: "consentimento" }, 400);
        const nota = Number(b.nota);
        if (!Number.isInteger(nota) || nota < 1 || nota > 5) return J({ erro: "nota" }, 400);
        if (!(await tsOk(env, b.cf, req, url.hostname))) return J({ erro: "verificacao" }, 403);
        await db
          .prepare("INSERT INTO reviews(criado,nota,nome,atendimento,comentario) VALUES(?,?,?,?,?)")
          .bind(Date.now(), nota, cut(b.nome, 60) || "Anônimo", cut(b.atendimento, 80), cut(b.comentario, 600))
          .run();
        return J({ ok: 1 });
      }
      if (p === "/api/agenda" && m === "GET") {
        const mes = url.searchParams.get("mes") || REC().dia.slice(0, 7),
          np = url.searchParams.get("pessoas") === "2" ? 2 : 1;
        if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) return J({ erro: "mes" }, 400);
        const cfg = await agCfg(),
          now = Date.now();
        const ab = (
          await db
            .prepare("SELECT dia,hora FROM horarios WHERE dia LIKE ? ORDER BY dia,hora LIMIT 800")
            .bind(mes + "-%")
            .all()
        ).results;
        const oc = (
          await db
            .prepare(
              "SELECT hdia,hhora,pessoas FROM leads WHERE hdia LIKE ? AND status IN " +
                ATIVO +
                " AND NOT(status IN ('Novo','Em contato') AND reserva_expira>0 AND reserva_expira<?)"
            )
            .bind(mes + "-%", now)
            .all()
        ).results;
        const dias = {};
        for (const x of ab) {
          if (slotMs(x.dia, x.hora) - now < cfg.antecedencia_h * 3600e3) continue;
          if (
            oc.some(
              (o) =>
                o.hdia === x.dia &&
                hmin(o.hhora) < hmin(x.hora) + 60 * np + cfg.intervalo &&
                hmin(x.hora) < hmin(o.hhora) + 60 * (Number(o.pessoas) || 1) + cfg.intervalo
            )
          )
            continue;
          (dias[x.dia] = dias[x.dia] || []).push(x.hora);
        }
        const r = J({ mes, dias, duracao: 60, fuso: "America/Recife" });
        r.headers.set("Cache-Control", "no-store");
        return r;
      }
      if (p === "/api/lead" && m === "POST") {
        if (!jsonPost()) return J({ erro: "requisicao invalida" }, 403);
        if (!(await rate("lead", 5, 60000))) return J({ erro: "aguarde" }, 429, { "Retry-After": "60" });
        const b = await body();
        if (!b) return J({ erro: "dados invalidos" }, 400);
        if (b.hp) return J({ ok: 1 });
        const l = {
          nome: cut(b.nome, 80),
          whatsapp: String(b.whatsapp || "").replace(/\D/g, ""),
          endereco: cut(b.endereco, 200),
          bairro: cut(b.bairro, 80),
          servico: cut(b.servico, 80),
          turno: cut(b.turno, 20),
          obs: cut(b.obs, 500),
          origem: cut(b.origem, 40),
          ref: String(cut(b.ref, 20)).toUpperCase()
        };
        let hz = null;
        if (b.horario != null && b.horario !== "") {
          const mm = /^(\d{4}-\d{2}-\d{2})T([0-2]\d:[0-5]\d)$/.exec(String(b.horario));
          if (!mm || !validDia(mm[1]) || !validHora(mm[2])) return J({ erro: "horario" }, 400);
          hz = { dia: mm[1], hora: mm[2] };
          if (!l.turno) {
            const hh = Number(hz.hora.slice(0, 2));
            l.turno = hh < 12 ? "Manhã" : hh < 18 ? "Tarde" : "Noite";
          }
        }
        const pessoas = Number(b.pessoas) === 2 ? 2 : 1,
          pessoa2 = pessoas === 2 ? cut(b.pessoa2, 80) : "";
        if (pessoas === 2 && !pessoa2) return J({ erro: "pessoa2" }, 400);
        if (pessoas === 2 && b.pacote) return J({ erro: "pacote_uma_pessoa" }, 400);
        if (!l.nome) return J({ erro: "nome" }, 400);
        if (!waOk(l.whatsapp)) return J({ erro: "whatsapp" }, 400);
        if (!l.endereco) return J({ erro: "endereco" }, 400);
        if (!l.bairro) return J({ erro: "bairro" }, 400);
        if (!l.turno && !hz) return J({ erro: "turno" }, 400);
        if (b.consent !== true) return J({ erro: "consentimento" }, 400);
        if (!(await tsOk(env, b.cf, req, url.hostname))) return J({ erro: "verificacao" }, 403);
        if (hz) {
          const ja = await db
            .prepare("SELECT id FROM leads WHERE whatsapp=? AND hdia=? AND hhora=? AND status IN " + ATIVO)
            .bind(l.whatsapp, hz.dia, hz.hora)
            .first();
          if (ja) {
            const c0 = await agCfg();
            return J({ ok: 1, horario: hz.dia + "T" + hz.hora, prazo_h: c0.prazo_h });
          }
        } else {
          const dup = await db
            .prepare("SELECT id FROM leads WHERE whatsapp=? AND criado>?")
            .bind(l.whatsapp, Date.now() - 600000)
            .first();
          if (dup) return J({ ok: 1 });
        }
        /* V30: escolha de pacote. O pedido guarda uma CÓPIA do pacote (preço, sessões, validade): mudar o catálogo depois não muda pedidos já feitos. */
        let pacItem = "",
          pacSnap = "",
          valorPed = (PRECOS[l.servico] || 0) * pessoas;
        if (b.pacote) {
          const it = (await catalogo()).find((x) => x.id === String(b.pacote));
          if (!it || !it.ativo || it.servico !== l.servico) return J({ erro: "pacote_indisponivel" }, 400);
          pacItem = it.id;
          pacSnap = snapDe(it);
          valorPed = it.valor;
        }
        let rf = "";
        if (l.ref) {
          const x = await db.prepare("SELECT codigo FROM indicacoes WHERE codigo=?").bind(l.ref).first();
          if (x) rf = x.codigo;
        }
        if (rf && !l.origem) l.origem = "Indicação de amigo ou familiar";
        if (hz) {
          const cfg = await agCfg(),
            now = Date.now();
          await varrer();
          ctx.waitUntil(lembrar());
          if (slotMs(hz.dia, hz.hora) - now < cfg.antecedencia_h * 3600e3)
            return J({ erro: "horario_indisponivel" }, 409);
          let ch = 0;
          try {
            const r = await db
              .prepare(
                "INSERT INTO leads(criado,nome,whatsapp,endereco,bairro,servico,turno,obs,origem,aceite,ref,hdia,hhora,reserva_expira,valor,pac_item,pac_snap,pessoas,pessoa2) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM horarios WHERE dia=? AND hora=?) AND NOT EXISTS(SELECT 1 FROM leads WHERE hdia=? AND status IN " +
                  ATIVO +
                  " AND (CAST(substr(hhora,1,2) AS INTEGER)*60+CAST(substr(hhora,4,2) AS INTEGER))<?+? AND ?<(CAST(substr(hhora,1,2) AS INTEGER)*60+CAST(substr(hhora,4,2) AS INTEGER))+60*COALESCE(pessoas,1)+?)"
              )
              .bind(
                now,
                l.nome,
                l.whatsapp,
                l.endereco,
                l.bairro,
                l.servico,
                l.turno,
                l.obs,
                l.origem,
                now,
                rf,
                hz.dia,
                hz.hora,
                now + cfg.prazo_h * 3600e3,
                valorPed,
                pacItem,
                pacSnap,
                pessoas,
                pessoa2,
                hz.dia,
                hz.hora,
                hz.dia,
                hmin(hz.hora),
                60 * pessoas + cfg.intervalo,
                hmin(hz.hora),
                cfg.intervalo
              )
              .run();
            ch = (r.meta && r.meta.changes) || 0;
          } catch (e) {
            if (/unique|constraint/i.test(String((e && e.message) || e))) ch = 0;
            else throw e;
          }
          if (!ch) return J({ erro: "horario_indisponivel" }, 409);
          const nl = await db
            .prepare("SELECT id FROM leads WHERE hdia=? AND hhora=? AND whatsapp=? ORDER BY id DESC LIMIT 1")
            .bind(hz.dia, hz.hora, l.whatsapp)
            .first();
          if (nl) await hist(nl.id, "paciente", "reservou", hz.dia + " " + hz.hora).run();
          await saiuEspera(l.whatsapp, 0);
          if (/^https:\/\//.test(String(env.SHEETS_URL || "")))
            ctx.waitUntil(
              fetch(env.SHEETS_URL, {
                method: "POST",
                headers: { "content-type": "text/plain" },
                body: JSON.stringify({ ...l, horario: hz.dia + " " + hz.hora })
              }).catch(() => {})
            );
          return J({ ok: 1, horario: hz.dia + "T" + hz.hora, prazo_h: cfg.prazo_h });
        }
        await db
          .prepare(
            "INSERT INTO leads(criado,nome,whatsapp,endereco,bairro,servico,turno,obs,origem,aceite,ref,valor,pac_item,pac_snap,pessoas,pessoa2) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)"
          )
          .bind(
            Date.now(),
            l.nome,
            l.whatsapp,
            l.endereco,
            l.bairro,
            l.servico,
            l.turno,
            l.obs,
            l.origem,
            Date.now(),
            rf,
            valorPed,
            pacItem,
            pacSnap,
            pessoas,
            pessoa2
          )
          .run();
        await saiuEspera(l.whatsapp, 0);
        if (/^https:\/\//.test(String(env.SHEETS_URL || "")))
          ctx.waitUntil(
            fetch(env.SHEETS_URL, {
              method: "POST",
              headers: { "content-type": "text/plain" },
              body: JSON.stringify(l)
            }).catch(() => {})
          );
        return J({ ok: 1 });
      }
      /* V38 — Lista de espera pelo site: quando não há horário que sirva. Mesmas proteções do pedido (Turnstile, limite, consentimento). */
      if (p === "/api/espera" && m === "POST") {
        if (!jsonPost()) return J({ erro: "requisicao invalida" }, 403);
        if (!(await rate("espera", 4, 60000))) return J({ erro: "aguarde" }, 429, { "Retry-After": "60" });
        const b = await body();
        if (!b) return J({ erro: "dados invalidos" }, 400);
        if (b.hp) return J({ ok: 1 });
        const w0 = String(b.whatsapp || "").replace(/\D/g, ""),
          wa = w0.startsWith("55") && w0.length >= 12 ? w0.slice(2) : w0,
          e = {
            nome: cut(b.nome, 80),
            servico: cut(b.servico, 80),
            turno: cut(b.turno, 40),
            bairro: cut(b.bairro, 80),
            obs: cut(b.obs, 300)
          };
        if (!e.nome) return J({ erro: "nome" }, 400);
        if (!waOk(wa)) return J({ erro: "whatsapp" }, 400);
        if (b.consent !== true) return J({ erro: "consentimento" }, 400);
        if (!(await tsOk(env, b.cf, req, url.hostname))) return J({ erro: "verificacao" }, 403);
        const now = Date.now(),
          ja = await db
            .prepare("SELECT id FROM lista_espera WHERE whatsapp=? AND status='aguardando'")
            .bind(wa)
            .first();
        if (ja)
          await db
            .prepare("UPDATE lista_espera SET nome=?,servico=?,turno=?,bairro=?,obs=?,atualizado=? WHERE id=?")
            .bind(e.nome, e.servico, e.turno, e.bairro, e.obs, now, ja.id)
            .run();
        else {
          const n = await db.prepare("SELECT COUNT(*) n FROM lista_espera WHERE status='aguardando'").first();
          if (Number(n && n.n) >= 300) return J({ erro: "lista_cheia" }, 409);
          await db
            .prepare(
              "INSERT INTO lista_espera(criado,nome,whatsapp,servico,turno,bairro,obs,status,atualizado) VALUES(?,?,?,?,?,?,?,'aguardando',?)"
            )
            .bind(now, e.nome, wa, e.servico, e.turno, e.bairro, e.obs, now)
            .run();
        }
        return J({ ok: 1 });
      }
      if (p === "/api/contato" && m === "POST") {
        if (!jsonPost()) return J({ erro: "requisicao invalida" }, 403);
        if (!(await rate("contato", 5, 60000))) return J({ erro: "aguarde" }, 429, { "Retry-After": "60" });
        const b = await body();
        if (!b) return J({ erro: "dados invalidos" }, 400);
        if (b.hp) return J({ ok: 1 });
        if (b.consent !== true) return J({ erro: "consentimento" }, 400);
        const l = {
          tipo: "mensagem",
          nome: cut(b.nome, 80),
          contato: cut(b.contato, 120),
          mensagem: cut(b.mensagem, 1000)
        };
        if (!l.nome) return J({ erro: "nome" }, 400);
        if (!l.contato) return J({ erro: "contato" }, 400);
        const cd = l.contato.replace(/\D/g, "");
        const ce = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(l.contato);
        const cp =
          cd.length === 10 || cd.length === 11 || ((cd.length === 12 || cd.length === 13) && cd.startsWith("55"));
        if (!ce && !cp) return J({ erro: "contato" }, 400);
        if (!l.mensagem || l.mensagem.length < 5) return J({ erro: "mensagem" }, 400);
        if (!(await tsOk(env, b.cf, req, url.hostname))) return J({ erro: "verificacao" }, 403);
        const dm = await db
          .prepare("SELECT id FROM mensagens WHERE contato=? AND mensagem=? AND criado>?")
          .bind(l.contato, l.mensagem, Date.now() - 600000)
          .first();
        if (dm) return J({ ok: 1 });
        await db
          .prepare("INSERT INTO mensagens(criado,nome,contato,mensagem) VALUES(?,?,?,?)")
          .bind(Date.now(), l.nome, l.contato, l.mensagem)
          .run();
        if (/^https:\/\//.test(String(env.SHEETS_URL || "")))
          ctx.waitUntil(
            fetch(env.SHEETS_URL, {
              method: "POST",
              headers: { "content-type": "text/plain" },
              body: JSON.stringify(l)
            }).catch(() => {})
          );
        return J({ ok: 1 });
      }
      const patientId = async () => {
        const c = req.headers.get("cookie") || "",
          m = c.match(/(?:^|;\s*)__Host-yp=([a-f0-9]{64})/);
        if (!m) return 0;
        const h = await sha(m[1]);
        const row = await db
          .prepare("SELECT paciente_id,expira FROM portal_sessoes WHERE token_hash=?")
          .bind(hx(h))
          .first();
        if (!row || row.expira < Date.now()) return 0;
        return Number(row.paciente_id) || 0;
      };
      if (p === "/api/paciente/ativar" && m === "POST") {
        if (!jsonPost() || !(await rate("portal_activate", 8, 3600000)))
          return J({ erro: "requisicao invalida_ou_limite" }, 429);
        const b = await body();
        if (!b) return J({ erro: "dados_invalidos" }, 400);
        const t = String(b.token || ""),
          pw = String(b.senha || "");
        if (!/^[a-f0-9]{64}$/.test(t) || pw.length < 10 || pw.length > 128)
          return J({ erro: "convite_ou_senha_invalida" }, 400);
        const th = hx(await sha(t)),
          iv = await db
            .prepare("SELECT id,paciente_id,expira,usado FROM portal_convites WHERE token_hash=?")
            .bind(th)
            .first();
        if (!iv || iv.usado || iv.expira < Date.now()) return J({ erro: "convite_expirado_ou_utilizado" }, 400);
        const salt = token().slice(0, 32),
          ph = await passHash(pw, salt);
        const claim = await db
          .prepare("UPDATE portal_convites SET usado=1 WHERE id=? AND usado=0 AND expira>?")
          .bind(iv.id, Date.now())
          .run();
        if (!(claim.meta && claim.meta.changes > 0)) return J({ erro: "convite_expirado_ou_utilizado" }, 400);
        const ins = await db
          .prepare(
            "INSERT INTO portal_contas(paciente_id,salt,senha_hash,criado,alterado) VALUES(?,?,?,?,?) ON CONFLICT(paciente_id) DO NOTHING"
          )
          .bind(iv.paciente_id, salt, ph, Date.now(), Date.now())
          .run();
        if (!(ins.meta && ins.meta.changes > 0)) return J({ erro: "nao_foi_possivel_ativar" }, 409);
        const st = token(),
          exp = Date.now() + 8 * 3600000;
        await db
          .prepare("INSERT INTO portal_sessoes(paciente_id,token_hash,expira,criado) VALUES(?,?,?,?)")
          .bind(iv.paciente_id, hx(await sha(st)), exp, Date.now())
          .run();
        return J({ ok: 1 }, 200, { "Set-Cookie": pckSet(st, 8 * 3600000) });
      }
      if (p === "/api/paciente/login" && m === "POST") {
        if (!jsonPost()) return J({ erro: "requisicao_invalida" }, 403);
        if (!(await rate("portal_login", 8, 900000))) return J({ erro: "muitas_tentativas" }, 429);
        const b = await body();
        if (!b) return J({ erro: "dados_invalidos" }, 400);
        const wa = String(b.whatsapp || "").replace(/\D/g, "");
        const pw = String(b.senha || "");
        if (!wa || pw.length > 128) return J({ erro: "credenciais_invalidas" }, 401);
        const base = wa.startsWith("55") && wa.length >= 12 ? wa.slice(2) : wa,
          waAlt = "55" + base,
          acct = "wa:" + (await hmac(String(env.SESSION_SECRET || "x") + "|acct", base)).slice(0, 32),
          now0 = Date.now();
        const fails = await db
          .prepare("SELECT COUNT(*) n FROM portal_rate WHERE ip=? AND acao='login_fail' AND ts>?")
          .bind(acct, now0 - 3600000)
          .first();
        if (fails && fails.n >= 10) return J({ erro: "muitas_tentativas" }, 429, { "Retry-After": "3600" });
        const rows = await db
          .prepare(
            "SELECT p.id,c.salt,c.senha_hash FROM pacientes p JOIN portal_contas c ON c.paciente_id=p.id WHERE p.whatsapp IN (?,?) LIMIT 5"
          )
          .bind(base, waAlt)
          .all();
        let r = null,
          hits = 0;
        for (const x of rows.results || []) {
          if (await igual(await passHash(pw, x.salt), x.senha_hash)) {
            r = x;
            hits++;
          }
        }
        if (!rows.results || !rows.results.length) await passHash(pw, "0".repeat(32));
        if (!r || hits !== 1) {
          await db.prepare("INSERT INTO portal_rate(ip,acao,ts) VALUES(?,'login_fail',?)").bind(acct, now0).run();
          return J({ erro: "credenciais_invalidas" }, 401);
        }
        await db.prepare("DELETE FROM portal_rate WHERE ip=? AND acao='login_fail'").bind(acct).run();
        const st = token(),
          exp = Date.now() + 8 * 3600000;
        await db
          .prepare("INSERT INTO portal_sessoes(paciente_id,token_hash,expira,criado) VALUES(?,?,?,?)")
          .bind(r.id, hx(await sha(st)), exp, Date.now())
          .run();
        return J({ ok: 1 }, 200, { "Set-Cookie": pckSet(st, 8 * 3600000) });
      }
      if (p === "/api/paciente/sair" && m === "POST") {
        const id = await patientId();
        const c = req.headers.get("cookie") || "",
          m2 = c.match(/(?:^|;\s*)__Host-yp=([a-f0-9]{64})/);
        if (m2)
          await db
            .prepare("DELETE FROM portal_sessoes WHERE token_hash=?")
            .bind(hx(await sha(m2[1])))
            .run();
        return J({ ok: 1 }, 200, { "Set-Cookie": pckClr });
      }
      if (p.startsWith("/api/paciente/")) {
        const pid = await patientId();
        if (!pid) return J({ erro: "nao_autorizado" }, 401, { "Set-Cookie": pckClr });
        if (p === "/api/paciente/avisos" && m === "GET") {
          const novos = (
            await db
              .prepare(
                "SELECT id,texto,criado FROM portal_avisos WHERE paciente_id=? AND entregue=0 ORDER BY id DESC LIMIT 5"
              )
              .bind(pid)
              .all()
          ).results;
          if (novos.length)
            await db.prepare("UPDATE portal_avisos SET entregue=1 WHERE paciente_id=? AND entregue=0").bind(pid).run();
          const r = J({ novos });
          r.headers.set("Cache-Control", "no-store");
          return r;
        }
        if (p === "/api/paciente/push" && m === "GET") {
          const v = await vapid(),
            n = await db.prepare("SELECT COUNT(*) n FROM push_inscricoes WHERE paciente_id=?").bind(pid).first();
          return J({ chave: v.pub, inscricoes: Number(n && n.n) || 0 });
        }
        if (p === "/api/paciente/push" && m === "POST") {
          if (!jsonPost()) return J({ erro: "requisicao_invalida" }, 403);
          const b = await body();
          if (!b) return J({ erro: "dados_invalidos" }, 400);
          const ep = String(b.endpoint || "");
          let u = null;
          try {
            u = new URL(ep);
          } catch (e) {}
          if (!u || ep.length > 800 || u.protocol !== "https:" || !PUSH_HOSTS.test(u.hostname))
            return J({ erro: "endpoint_invalido" }, 400);
          if (b.ativo === false) {
            await db.prepare("DELETE FROM push_inscricoes WHERE endpoint=? AND paciente_id=?").bind(ep, pid).run();
            return J({ ok: 1 });
          }
          await db
            .prepare(
              "INSERT INTO push_inscricoes(paciente_id,endpoint,criado,ultimo) VALUES(?,?,?,0) ON CONFLICT(endpoint) DO UPDATE SET paciente_id=excluded.paciente_id,criado=excluded.criado"
            )
            .bind(pid, ep, Date.now())
            .run();
          await db
            .prepare(
              "DELETE FROM push_inscricoes WHERE paciente_id=? AND id NOT IN (SELECT id FROM push_inscricoes WHERE paciente_id=? ORDER BY id DESC LIMIT 5)"
            )
            .bind(pid, pid)
            .run();
          await avisar(pid, null, "Notificações ativadas. Você vai receber aqui as novidades dos seus agendamentos.");
          return J({ ok: 1 });
        }
        if (p === "/api/paciente/dados" && m === "GET") {
          ctx.waitUntil(lembrar());
          const paciente = await db
            .prepare("SELECT id,nome,whatsapp,endereco,bairro FROM pacientes WHERE id=?")
            .bind(pid)
            .first();
          if (!paciente) return J({ erro: "nao_encontrado" }, 404);
          await varrerPacotes();
          const pacotes = (
            await db
              .prepare(
                "SELECT pk.id,pk.nome,pk.total,pk.valor,pk.criado,pk.ativo,pk.servico,pk.status,pk.validade,pk.vence,pk.prorrogado,pk.avulso,pk.plano,pk.lead_id,pk.pago_em,pk.devolucao," +
                  CONS +
                  " consumidas," +
                  RES(Date.now()) +
                  " reservadas,COALESCE((SELECT l.status FROM lancamentos l WHERE l.pacote_id=pk.id AND l.tipo='pacote' ORDER BY l.id DESC LIMIT 1),'sem_lancamento') pagamento_status,COALESCE((SELECT l.motivo FROM lancamentos l WHERE l.pacote_id=pk.id AND l.tipo='pacote' ORDER BY l.id DESC LIMIT 1),'') pagamento_motivo FROM pacotes pk WHERE pk.paciente_id=? ORDER BY pk.id DESC"
              )
              .bind(pid)
              .all()
          ).results.map(pkVer);
          const sessoes = (
            await db
              .prepare(
                "SELECT id,pacote_id,data,servico,valor,pago FROM sessoes WHERE paciente_id=? ORDER BY data DESC,id DESC LIMIT 300"
              )
              .bind(pid)
              .all()
          ).results;
          const solicitacoes = (
            await db
              .prepare(
                "SELECT id,criado,servico,turno,status,agendado,obs,pacote_id,valor,hdia,hhora,deslocamento,reserva_expira,pac_snap,consome,pessoas,pessoa2 FROM leads WHERE paciente_id=? ORDER BY id DESC LIMIT 100"
              )
              .bind(pid)
              .all()
          ).results;
          const lancamentos = (
            await db
              .prepare(
                "SELECT id,criado,descricao,tipo,valor,status,pacote_id,servico,sessoes,origem,forma_pagamento,atualizado,referencia,motivo FROM lancamentos WHERE paciente_id=? ORDER BY criado DESC,id DESC LIMIT 300"
              )
              .bind(pid)
              .all()
          ).results;
          const comprovantes = (
            await db
              .prepare(
                "SELECT id,lancamento_id,nome,mime,tamanho,enviado_por,criado FROM comprovantes WHERE paciente_id=? ORDER BY criado DESC LIMIT 200"
              )
              .bind(pid)
              .all()
          ).results;
          const agenda_historico = (
            await db
              .prepare(
                "SELECT h.lead_id,h.acao,h.detalhe,h.ts,h.quem FROM agenda_historico h JOIN leads l ON l.id=h.lead_id WHERE l.paciente_id=? ORDER BY h.id DESC LIMIT 100"
              )
              .bind(pid)
              .all()
          ).results;
          const avisos = (
            await db
              .prepare("SELECT id,texto,criado FROM portal_avisos WHERE paciente_id=? ORDER BY id DESC LIMIT 10")
              .bind(pid)
              .all()
          ).results;
          /* V38: lista de espera, atendimentos concluídos ainda sem avaliação (últimos 60 dias). */
          const espera = await db
            .prepare(
              "SELECT id,servico,turno,obs,criado FROM lista_espera WHERE paciente_id=? AND status='aguardando' ORDER BY id DESC LIMIT 1"
            )
            .bind(pid)
            .first();
          const avaliar = (
            await db
              .prepare(
                "SELECT l.id,l.servico,l.hdia,l.agendado FROM leads l WHERE l.paciente_id=? AND l.status='Concluído' AND l.criado>? AND NOT EXISTS(SELECT 1 FROM reviews r WHERE r.lead_id=l.id) AND NOT EXISTS(SELECT 1 FROM reviews r2 WHERE r2.paciente_id=l.paciente_id AND r2.criado>?) ORDER BY l.id DESC LIMIT 1"
              )
              .bind(pid, Date.now() - 90 * 864e5, Date.now() - 30 * 864e5)
              .all()
          ).results;
          return J({
            espera: espera || null,
            avaliar,
            google: (await cfg(db, "google_avaliar")) || "",
            paciente,
            pacotes,
            sessoes,
            solicitacoes,
            agenda_historico,
            avisos,
            lancamentos,
            comprovantes,
            pix: (await cfg(db, "pix")) || { chave: "", nome: "" },
            precos: PRECOS,
            catalogo: (await catalogo()).filter((x) => x.ativo),
            hoje: hojeR()
          });
        }
        /* V38 — Lista de espera pela Área do Paciente. */
        if (p === "/api/paciente/espera" && m === "POST") {
          if (!jsonPost()) return J({ erro: "requisicao_invalida" }, 403);
          if (!(await rate("portal_espera", 10, 3600000))) return J({ erro: "limite" }, 429, { "Retry-After": "3600" });
          const b = await body();
          if (!b) return J({ erro: "dados_invalidos" }, 400);
          const now = Date.now();
          if (b.acao === "sair") {
            await db
              .prepare("UPDATE lista_espera SET status='saiu',atualizado=? WHERE paciente_id=? AND status='aguardando'")
              .bind(now, pid)
              .run();
            return J({ ok: 1 });
          }
          const pc = await db.prepare("SELECT nome,whatsapp,bairro FROM pacientes WHERE id=?").bind(pid).first();
          if (!pc) return J({ erro: "nao_encontrado" }, 404);
          const w0 = String(pc.whatsapp || "").replace(/\D/g, ""),
            wa = w0.startsWith("55") && w0.length >= 12 ? w0.slice(2) : w0,
            sv = cut(b.servico, 80),
            tn = cut(b.turno, 40),
            ob = cut(b.obs, 300);
          const ja = await db
            .prepare("SELECT id FROM lista_espera WHERE status='aguardando' AND (paciente_id=? OR whatsapp=?)")
            .bind(pid, wa)
            .first();
          if (ja)
            await db
              .prepare("UPDATE lista_espera SET paciente_id=?,servico=?,turno=?,obs=?,atualizado=? WHERE id=?")
              .bind(pid, sv, tn, ob, now, ja.id)
              .run();
          else
            await db
              .prepare(
                "INSERT INTO lista_espera(criado,nome,whatsapp,servico,turno,bairro,obs,paciente_id,status,atualizado) VALUES(?,?,?,?,?,?,?,?,'aguardando',?)"
              )
              .bind(now, pc.nome, wa, sv, tn, pc.bairro || "", ob, pid, now)
              .run();
          return J({ ok: 1 });
        }
        /* V38 — Avaliação depois do atendimento: só de um atendimento concluído do próprio paciente, uma por atendimento.
       Entra para aprovação da Yasmim, como as do site. Com nota 4 ou 5 e o link do Google salvo, a tela oferece avaliar lá também. */
        if (p === "/api/paciente/avaliacao" && m === "POST") {
          if (!jsonPost()) return J({ erro: "requisicao_invalida" }, 403);
          if (!(await rate("portal_avaliacao", 6, 3600000)))
            return J({ erro: "limite" }, 429, { "Retry-After": "3600" });
          const b = await body();
          if (!b) return J({ erro: "dados_invalidos" }, 400);
          const lid = Number(b.lead_id),
            nota = Number(b.nota);
          if (!Number.isSafeInteger(lid) || lid <= 0) return J({ erro: "atendimento_invalido" }, 400);
          if (!Number.isInteger(nota) || nota < 1 || nota > 5) return J({ erro: "nota" }, 400);
          if (b.consent !== true) return J({ erro: "consentimento" }, 400);
          const l = await db
            .prepare("SELECT id,servico,status FROM leads WHERE id=? AND paciente_id=?")
            .bind(lid, pid)
            .first();
          if (!l || l.status !== "Concluído") return J({ erro: "atendimento_invalido" }, 404);
          const pc = await db.prepare("SELECT nome FROM pacientes WHERE id=?").bind(pid).first(),
            nm =
              cut(b.nome, 60) ||
              (b.anonimo === true
                ? "Anônimo"
                : String((pc && pc.nome) || "")
                    .trim()
                    .split(/\s+/)[0]) ||
              "Anônimo";
          try {
            await db
              .prepare(
                "INSERT INTO reviews(criado,nota,nome,atendimento,comentario,lead_id,paciente_id) VALUES(?,?,?,?,?,?,?)"
              )
              .bind(Date.now(), nota, nm, NOMES[l.servico] || cut(l.servico, 80), cut(b.comentario, 600), lid, pid)
              .run();
          } catch (e) {
            if (/unique|constraint/i.test(String((e && e.message) || e))) return J({ erro: "ja_avaliado" }, 409);
            throw e;
          }
          const g = (await cfg(db, "google_avaliar")) || "";
          return J({ ok: 1, google: nota >= 4 && googleOk(g) ? g : "" });
        }
        /* V30 P11: o paciente pode cancelar um pacote antes de pagar. Só o próprio pacote (IDOR: paciente_id da sessão). */
        if (p === "/api/paciente/pacote" && m === "POST") {
          if (!jsonPost()) return J({ erro: "requisicao_invalida" }, 403);
          const b = await body();
          if (!b) return J({ erro: "dados_invalidos" }, 400);
          const id = Number(b.id);
          if (!Number.isSafeInteger(id) || id <= 0) return J({ erro: "pacote_invalido" }, 400);
          const k = await db
            .prepare("SELECT id,status FROM pacotes WHERE id=? AND paciente_id=?")
            .bind(id, pid)
            .first();
          if (!k) return J({ erro: "pacote_nao_encontrado" }, 404);
          if (b.acao !== "cancelar") return J({ erro: "acao_invalida" }, 400);
          if (k.status !== "aguardando_pagamento") return J({ erro: "transicao_invalida" }, 409);
          const r = await cancelarPacote(id, "paciente", "cancelado pelo paciente antes do pagamento");
          return r === 200 ? J({ ok: 1 }) : J({ erro: "transicao_invalida" }, r);
        }
        if (p === "/api/paciente/agendar" && m === "POST") {
          if (!jsonPost() || !(await rate("portal_booking", 5, 3600000)))
            return J({ erro: "limite_de_solicitacoes" }, 429);
          const b = await body();
          if (!b) return J({ erro: "dados_invalidos" }, 400);
          const pessoas = Number(b.pessoas) === 2 ? 2 : 1,
            pessoa2 = pessoas === 2 ? cut(b.pessoa2, 80) : "";
          if (pessoas === 2 && !pessoa2) return J({ erro: "pessoa2" }, 400);
          if (pessoas === 2 && (b.pacote || b.pacote_id)) return J({ erro: "pacote_uma_pessoa" }, 400);
          let servico = cut(b.servico, 80),
            turnoBase = cut(b.turno, 20),
            obs = cut(b.obs, 400),
            data = /^\d{4}-\d{2}-\d{2}$/.test(b.data) ? b.data : "",
            pacoteId = Number(b.pacote_id) || 0,
            hz = null;
          if (b.horario != null && b.horario !== "") {
            const mm = /^(\d{4}-\d{2}-\d{2})T([0-2]\d:[0-5]\d)$/.exec(String(b.horario));
            if (!mm || !validDia(mm[1]) || !validHora(mm[2])) return J({ erro: "horario" }, 400);
            hz = { dia: mm[1], hora: mm[2] };
            data = hz.dia;
            const hh = Number(hz.hora.slice(0, 2));
            turnoBase = hh < 12 ? "Manhã" : hh < 18 ? "Tarde" : "Noite";
          }
          if (!servico || !turnoBase || !data || data < dia)
            return J({ erro: "informe_servico_data_turno_validos" }, 400);
          const turno = data + " · " + turnoBase;
          const paciente = await db
            .prepare("SELECT nome,whatsapp,endereco,bairro FROM pacientes WHERE id=?")
            .bind(pid)
            .first();
          if (!paciente) return J({ erro: "nao_encontrado" }, 404);
          let valor = 0,
            descricao = servico,
            tipo = "avulso",
            ref = "",
            pack = null,
            pacItem = "",
            pacSnap = "";
          if (pacoteId) {
            pack = await db
              .prepare(
                "SELECT id,nome,total,valor,ativo,servico,status,vence FROM pacotes WHERE id=? AND paciente_id=?"
              )
              .bind(pacoteId, pid)
              .first();
            if (!pack) return J({ erro: "pacote_indisponivel" }, 400);
            if (pack.status) {
              if (pack.status === "vencido") return J({ erro: "pacote_vencido" }, 409);
              if (pack.status !== "ativo") return J({ erro: "pacote_nao_ativo" }, 409);
              if (pack.servico && pack.servico !== servico) return J({ erro: "pacote_nao_cobre_servico" }, 409);
              if (pack.vence && data > pack.vence) return J({ erro: "data_fora_da_validade" }, 409);
            } else {
              if (Number(pack.ativo) !== 1) return J({ erro: "pacote_indisponivel" }, 400);
              if (pack.servico && pack.servico !== servico) return J({ erro: "pacote_nao_cobre_servico" }, 409);
              const pg = await db
                .prepare("SELECT status FROM lancamentos WHERE pacote_id=? AND tipo='pacote' ORDER BY id DESC LIMIT 1")
                .bind(pacoteId)
                .first();
              if (pg && !["pago", "sem_status"].includes(pg.status))
                return J({ erro: "pacote_pendente_pagamento" }, 409);
            }
            tipo = "pacote_sessao";
            descricao = "Utilização do pacote: " + pack.nome;
            ref = "booking:" + pid + ":" + Date.now();
          } else {
            if (!Object.prototype.hasOwnProperty.call(PRECOS, servico)) return J({ erro: "servico_indisponivel" }, 400);
            valor = PRECOS[servico] * pessoas;
            if (b.pacote) {
              const it = (await catalogo()).find((x) => x.id === String(b.pacote));
              if (!it || !it.ativo || it.servico !== servico) return J({ erro: "pacote_indisponivel" }, 400);
              pacItem = it.id;
              pacSnap = snapDe(it);
              valor = it.valor;
            }
          }
          /* Saldo conferido na MESMA instrução que grava o pedido: duas abas nunca usam a mesma sessão. */
          const saldoOk =
            "(?=0 OR EXISTS(SELECT 1 FROM pacotes pk WHERE pk.id=? AND pk.paciente_id=? AND (pk.status='' OR (pk.status='ativo' AND (COALESCE(pk.vence,'')='' OR pk.vence>=?))) AND pk.total-" +
            CONS +
            "-" +
            RES(Date.now()) +
            ">0))";
          let lead;
          if (hz) {
            const c2 = await agCfg(),
              now = Date.now();
            await varrer();
            if (slotMs(hz.dia, hz.hora) - now < c2.antecedencia_h * 3600e3)
              return J({ erro: "horario_indisponivel" }, 409);
            let ch = 0;
            try {
              lead = await db
                .prepare(
                  "INSERT INTO leads(criado,nome,whatsapp,endereco,bairro,servico,turno,obs,status,origem,aceite,paciente_id,pacote_id,valor,hdia,hhora,reserva_expira,pac_item,pac_snap,pessoas,pessoa2) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM horarios WHERE dia=? AND hora=?) AND NOT EXISTS(SELECT 1 FROM leads WHERE hdia=? AND status IN " +
                    ATIVO +
                    " AND (CAST(substr(hhora,1,2) AS INTEGER)*60+CAST(substr(hhora,4,2) AS INTEGER))<?+? AND ?<(CAST(substr(hhora,1,2) AS INTEGER)*60+CAST(substr(hhora,4,2) AS INTEGER))+60*COALESCE(pessoas,1)+?) AND " +
                    saldoOk
                )
                .bind(
                  now,
                  paciente.nome,
                  paciente.whatsapp,
                  paciente.endereco || "",
                  paciente.bairro || "",
                  servico,
                  turno,
                  obs,
                  "Novo",
                  "Área do paciente",
                  now,
                  pid,
                  pacoteId || null,
                  valor,
                  hz.dia,
                  hz.hora,
                  now + c2.prazo_h * 3600e3,
                  pacItem,
                  pacSnap,
                  pessoas,
                  pessoa2,
                  hz.dia,
                  hz.hora,
                  hz.dia,
                  hmin(hz.hora),
                  60 * pessoas + c2.intervalo,
                  hmin(hz.hora),
                  c2.intervalo,
                  pacoteId,
                  pacoteId,
                  pid,
                  hz.dia
                )
                .run();
              ch = (lead.meta && lead.meta.changes) || 0;
            } catch (e) {
              if (/unique|constraint/i.test(String((e && e.message) || e))) ch = 0;
              else throw e;
            }
            if (!ch) return J({ erro: pacoteId ? "horario_ou_saldo_indisponivel" : "horario_indisponivel" }, 409);
          } else {
            lead = await db
              .prepare(
                "INSERT INTO leads(criado,nome,whatsapp,endereco,bairro,servico,turno,obs,status,origem,aceite,paciente_id,pacote_id,valor,pac_item,pac_snap,pessoas,pessoa2) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE " +
                  saldoOk
              )
              .bind(
                Date.now(),
                paciente.nome,
                paciente.whatsapp,
                paciente.endereco || "",
                paciente.bairro || "",
                servico,
                turno,
                obs,
                "Novo",
                "Área do paciente",
                Date.now(),
                pid,
                pacoteId || null,
                valor,
                pacItem,
                pacSnap,
                pessoas,
                pessoa2,
                pacoteId,
                pacoteId,
                pid,
                data
              )
              .run();
            if (!(lead.meta && lead.meta.changes)) return J({ erro: "pacote_sem_sessoes" }, 409);
          }
          const leadId = Number(lead.meta && lead.meta.last_row_id) || 0;
          try {
            if (pacoteId) {
              await db
                .prepare(
                  "INSERT INTO lancamentos(paciente_id,criado,descricao,tipo,valor,status,pacote_id,servico,sessoes,referencia,origem,atualizado) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)"
                )
                .bind(
                  pid,
                  Date.now(),
                  descricao,
                  tipo,
                  0,
                  "incluido_no_pacote",
                  pacoteId,
                  servico,
                  1,
                  "lead:" + leadId,
                  "paciente",
                  Date.now()
                )
                .run();
            } else if (!pacSnap) {
              await db
                .prepare(
                  "INSERT INTO lancamentos(paciente_id,criado,descricao,tipo,valor,status,servico,sessoes,referencia,origem,atualizado) VALUES(?,?,?,?,?,?,?,?,?,?,?)"
                )
                .bind(
                  pid,
                  Date.now(),
                  servico + (pessoas === 2 ? " · 2 pessoas" : ""),
                  "avulso",
                  valor,
                  "pendente",
                  servico,
                  1,
                  "lead:" + leadId,
                  "paciente",
                  Date.now()
                )
                .run();
            }
          } catch (e) {
            await db.prepare("DELETE FROM leads WHERE id=? AND paciente_id=?").bind(leadId, pid).run();
            throw e;
          }
          if (hz) await hist(leadId, "paciente", "reservou", hz.dia + " " + hz.hora).run();
          await saiuEspera(paciente.whatsapp, pid);
          await avisar(
            pid,
            leadId,
            "Agendamento solicitado" +
              (hz ? " para " + quandoTxt({ hdia: hz.dia, hhora: hz.hora }) : "") +
              ". Aguardando a confirmação da Yasmim.",
            false
          );
          return J({
            ok: 1,
            solicitacao_id: leadId,
            valor,
            pacote_id: pacoteId || null,
            horario: hz ? hz.dia + "T" + hz.hora : null
          });
        }
        if (p === "/api/paciente/comprovante" && m === "POST") {
          if (!sameOrigin()) return J({ erro: "requisicao_invalida" }, 403);
          {
            const lo = lenOk(req);
            if (lo) return J({ erro: lo === 411 ? "tamanho_obrigatorio" : "arquivo_muito_grande" }, lo);
          }
          if (!(await rate("portal_upload", 10, 3600000)))
            return J({ erro: "limite_de_envios" }, 429, { "Retry-After": "3600" });
          const f = await req.formData(),
            id = Number(f.get("lancamento_id")),
            file = f.get("arquivo");
          if (!Number.isSafeInteger(id) || id <= 0 || !file || typeof file.arrayBuffer !== "function")
            return J({ erro: "arquivo_ou_lancamento_invalido" }, 400);
          /* V30: um comprovante pode quitar várias cobranças do mesmo paciente (ex.: pacote + deslocamento da 1ª sessão). */
          const ids = [id];
          for (const x of String(f.get("tambem") || "").split(",")) {
            const n = Number(x);
            if (Number.isSafeInteger(n) && n > 0 && !ids.includes(n) && ids.length < 4) ids.push(n);
          }
          const lancs = [];
          for (const lid of ids) {
            const lanc = await db
              .prepare("SELECT id,status,referencia,tipo,pacote_id FROM lancamentos WHERE id=? AND paciente_id=?")
              .bind(lid, pid)
              .first();
            if (!lanc) return J({ erro: "lancamento_nao_encontrado" }, 404);
            {
              const mr = /^(?:lead|desl):(\d+)$/.exec(String(lanc.referencia || ""));
              if (mr) {
                const ld = await db.prepare("SELECT status FROM leads WHERE id=?").bind(Number(mr[1])).first();
                if (ld && ["Novo", "Em contato"].includes(ld.status)) return J({ erro: "aguardando_confirmacao" }, 409);
              }
            }
            if (["pago", "incluido_no_pacote", "cancelado", "estornado"].includes(lanc.status))
              return J({ erro: "lancamento_nao_aceita_comprovante" }, 409);
            if (lanc.tipo === "pacote" && lanc.pacote_id) {
              const pk = await db.prepare("SELECT status FROM pacotes WHERE id=?").bind(lanc.pacote_id).first();
              if (pk && pk.status && !["aguardando_pagamento", "em_conferencia"].includes(pk.status))
                return J({ erro: "pacote_nao_aceita_pagamento" }, 409);
            }
            lancs.push(lanc);
          }
          {
            const nc = await db
              .prepare("SELECT COUNT(*) n FROM comprovantes WHERE lancamento_id=? AND enviado_por='paciente'")
              .bind(id)
              .first();
            if (Number(nc && nc.n) >= 5) return J({ erro: "limite_de_comprovantes_por_cobranca" }, 409);
          }
          const mime = String(file.type || "").toLowerCase(),
            allowed = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
          if (!allowed.includes(mime) || file.size > 900000 || file.size < 1)
            return J({ erro: "arquivo_invalido_limite_900kb_pdf_ou_imagem" }, 400);
          const bytes = new Uint8Array(await file.arrayBuffer()),
            name = cut(file.name || "comprovante", 120) || "comprovante";
          if (!validProof(bytes, mime)) return J({ erro: "conteudo_do_arquivo_invalido" }, 400);
          const lote = token().slice(0, 24),
            chave = await guardaArq(pid, bytes, mime),
            b64 = chave ? "" : toB64(bytes),
            agora = Date.now();
          try {
            await db.batch(
              lancs.flatMap((lc) => [
                db
                  .prepare(
                    "INSERT INTO comprovantes(lancamento_id,paciente_id,nome,mime,tamanho,arquivo,arquivo_b64,enviado_por,criado,lote,chave) VALUES(?,?,?,?,?,X'',?,?,?,?,?)"
                  )
                  .bind(lc.id, pid, name, mime, bytes.length, b64, "paciente", agora, lote, chave),
                db
                  .prepare(
                    "UPDATE lancamentos SET status='comprovante_enviado',motivo='',atualizado=? WHERE id=? AND paciente_id=? AND status IN ('pendente','comprovante_enviado','sem_status')"
                  )
                  .bind(agora, lc.id, pid)
              ])
            );
          } catch (e) {
            if (chave) await soltarArq([chave]);
            throw e;
          }
          for (const lc of lancs) if (lc.tipo === "pacote" && lc.pacote_id) await pkSync(lc.pacote_id, "paciente");
          return J({ ok: 1, quitando: lancs.length });
        }
        const patientFile = p.match(/^\/api\/paciente\/comprovante\/(\d+)$/);
        if (patientFile && m === "GET") {
          const fid = Number(patientFile[1]),
            file = await db
              .prepare("SELECT nome,mime,arquivo,arquivo_b64,chave FROM comprovantes WHERE id=? AND paciente_id=?")
              .bind(fid, pid)
              .first();
          if (!file) return J({ erro: "comprovante_nao_encontrado" }, 404);
          const bytes = await lerProva(file);
          if (!bytes) return J({ erro: "arquivo_ilegivel_anexe_novamente" }, 422);
          return fileResp(file, bytes, url.searchParams.get("baixar") === "1", false);
        }
        if (p === "/api/paciente/solicitacao" && m === "POST") {
          if (!jsonPost()) return J({ erro: "requisicao_invalida" }, 403);
          const b = await body();
          if (!b) return J({ erro: "dados_invalidos" }, 400);
          const id = Number(b.id);
          if (!Number.isSafeInteger(id) || id <= 0) return J({ erro: "solicitacao_invalida" }, 400);
          const item = await db
            .prepare("SELECT id,status,pacote_id,hdia,hhora,agendado FROM leads WHERE id=? AND paciente_id=?")
            .bind(id, pid)
            .first();
          if (!item) return J({ erro: "solicitacao_nao_encontrada" }, 404);
          if (!["Novo", "Em contato", "Agendado"].includes(item.status))
            return J({ erro: "solicitacao_nao_pode_ser_cancelada" }, 409);
          /* V30: sessão de pacote confirmada e cancelada pelo paciente com menos de 12h gasta a sessão. Avisa antes (ciente:true confirma). */
          let consome = 0,
            pkPre = null;
          if (item.pacote_id) {
            pkPre = await db.prepare("SELECT id,status,lead_id FROM pacotes WHERE id=?").bind(item.pacote_id).first();
            const ini = inicioLead(item);
            if (
              item.status === "Agendado" &&
              pkPre &&
              ["ativo", "vencido"].includes(pkPre.status) &&
              ini &&
              ini - Date.now() < 12 * 3600e3
            ) {
              if (b.ciente !== true) return J({ erro: "cancelamento_tardio", consome: 1 }, 409);
              consome = 1;
            }
          }
          const up = await db
            .prepare(
              "UPDATE leads SET status='Cancelado',consome=? WHERE id=? AND paciente_id=? AND status IN ('Novo','Em contato','Agendado')"
            )
            .bind(consome, id, pid)
            .run();
          if (!(up.meta && up.meta.changes)) return J({ erro: "solicitacao_nao_pode_ser_cancelada" }, 409);
          if (pkPre && pkPre.lead_id === id && ["aguardando_pagamento", "em_conferencia"].includes(pkPre.status))
            await cancelarPacote(pkPre.id, "paciente", "pedido cancelado pelo paciente");
          if (consome) await posConsumo(item.pacote_id);
          await hist(id, "paciente", "status", item.status + " → Cancelado").run();
          await db
            .prepare(
              "UPDATE lancamentos SET status='cancelado',atualizado=? WHERE paciente_id=? AND referencia IN (?,?) AND status IN ('pendente','comprovante_enviado')"
            )
            .bind(Date.now(), pid, "lead:" + id, "desl:" + id)
            .run();
          await db
            .prepare("INSERT INTO portal_eventos(paciente_id,acao,criado) VALUES(?,?,?)")
            .bind(pid, "solicitacao_cancelada", Date.now())
            .run();
          return J({ ok: 1 });
        }
        if (p === "/api/paciente/perfil" && m === "POST") {
          if (!jsonPost()) return J({ erro: "requisicao_invalida" }, 403);
          const b = await body();
          if (!b) return J({ erro: "dados_invalidos" }, 400);
          const nome = cut(b.nome, 80);
          if (!nome) return J({ erro: "nome_invalido" }, 400);
          await db
            .prepare("UPDATE pacientes SET nome=?,endereco=?,bairro=? WHERE id=?")
            .bind(nome, cut(b.endereco, 200), cut(b.bairro, 80), pid)
            .run();
          await db
            .prepare("INSERT INTO portal_eventos(paciente_id,acao,criado) VALUES(?,?,?)")
            .bind(pid, "perfil_atualizado", Date.now())
            .run();
          return J({ ok: 1 });
        }
        if (p === "/api/paciente/senha" && m === "POST") {
          if (!jsonPost()) return J({ erro: "requisicao_invalida" }, 403);
          if (!(await rate("portal_senha", 6, 900000)))
            return J({ erro: "muitas_tentativas" }, 429, { "Retry-After": "900" });
          const b = await body();
          if (!b) return J({ erro: "dados_invalidos" }, 400);
          const atual = String(b.atual || ""),
            nova = String(b.nova || "");
          if (atual.length > 128 || nova.length < 10 || nova.length > 128) return J({ erro: "senha_invalida" }, 400);
          const conta = await db
            .prepare("SELECT salt,senha_hash FROM portal_contas WHERE paciente_id=?")
            .bind(pid)
            .first();
          if (!conta || !(await igual(await passHash(atual, conta.salt), conta.senha_hash)))
            return J({ erro: "senha_atual_incorreta" }, 400);
          const c = req.headers.get("cookie") || "",
            mm = c.match(/(?:^|;\s*)__Host-yp=([a-f0-9]{64})/);
          if (!mm) return J({ erro: "sessao_expirada" }, 401);
          const salt = token().slice(0, 32),
            hash = await passHash(nova, salt),
            agora = Date.now();
          await db
            .prepare("UPDATE portal_contas SET salt=?,senha_hash=?,alterado=? WHERE paciente_id=?")
            .bind(salt, hash, agora, pid)
            .run();
          await db
            .prepare("DELETE FROM portal_sessoes WHERE paciente_id=? AND token_hash<>?")
            .bind(pid, hx(await sha(mm[1])))
            .run();
          await db
            .prepare("INSERT INTO portal_eventos(paciente_id,acao,criado) VALUES(?,?,?)")
            .bind(pid, "senha_alterada", agora)
            .run();
          return J({ ok: 1 });
        }
        return J({ erro: "nao_encontrado" }, 404);
      }
      if (p === "/api/admin/login" && m === "POST") {
        if (!jsonPost()) return J({ erro: "requisicao invalida" }, 403);
        const b = await body();
        if (!b) return J({ erro: "dados invalidos" }, 400);
        if (!(await rate("admin_login", 12, 60000))) return J({ erro: "muitas" }, 429, { "Retry-After": "60" });
        if (!(await tsOk(env, b.cf, req, url.hostname))) return J({ erro: "verificacao" }, 403);
        const ip = await ipHash(req, env),
          now = Date.now();
        const rc = await db
          .prepare("SELECT COUNT(*) n FROM tentativas WHERE ip=? AND ts>?")
          .bind(ip, now - 900000)
          .first();
        if (rc.n >= 8) return J({ erro: "muitas" }, 429, { "Retry-After": "900" });
        const configured =
          !!env.ADMIN_USER &&
          !!env.ADMIN_KEY &&
          String(env.ADMIN_KEY).length >= 16 &&
          String(env.SESSION_SECRET || "").length >= 32 &&
          (!t2s(env) || !!b32(env.ADMIN_TOTP_SECRET));
        const okU =
          configured &&
          (await igual(
            String(b.usuario || "")
              .trim()
              .toLowerCase(),
            String(env.ADMIN_USER).trim().toLowerCase()
          ));
        const okS = configured && (await igual(String(b.senha || ""), String(env.ADMIN_KEY)));
        const t2 = t2s(env),
          th = t2 ? (configured ? await t2Check(env, db, b.totp) : 0) : 1;
        if (!(okU && okS && th)) {
          await db.prepare("INSERT INTO tentativas(ip,ts) VALUES(?,?)").bind(ip, now).run();
          await db
            .prepare("DELETE FROM tentativas WHERE ts<?")
            .bind(now - 86400000)
            .run();
          return J({ erro: "invalido" }, 401);
        }
        await db.prepare("DELETE FROM tentativas WHERE ip=?").bind(ip).run();
        if (t2) await t2Commit(db, th);
        const ms = b.manter ? 3 * 864e5 : 8 * 3600e3,
          tk = await emitir(env, ms);
        return J({ ok: 1 }, 200, { "Set-Cookie": ckSet(tk, ms) });
      }
      if (p === "/api/admin/logout" && m === "POST") {
        if (!jsonPost()) return J({ erro: "requisicao invalida" }, 403);
        if (!(await autorizado(req, env, db))) return J({ erro: "nao autorizado" }, 401, { "Set-Cookie": ckClr });
        await db
          .prepare(
            "INSERT INTO config(k,v) VALUES('sessions_revoked_before',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v"
          )
          .bind(JSON.stringify(Date.now()))
          .run();
        return J({ ok: 1 }, 200, { "Set-Cookie": ckClr });
      }
      if (!(await autorizado(req, env, db))) return J({ erro: "nao autorizado" }, 401);
      if (m === "POST" && !jsonPost() && p !== "/api/admin/comprovante") return J({ erro: "requisicao invalida" }, 403);
      if (p === "/api/admin/dados") {
        await varrer();
        await varrerPacotes();
        ctx.waitUntil(lembrar());
        const leads = (await db.prepare("SELECT * FROM leads ORDER BY id DESC LIMIT 1000").all()).results;
        const reviews = (await db.prepare("SELECT * FROM reviews ORDER BY id DESC LIMIT 300").all()).results;
        const vis = (
          await db
            .prepare(
              "SELECT dia,COUNT(*) unicos,SUM(views) views,SUM(wa) wa FROM visitas GROUP BY dia ORDER BY dia DESC LIMIT 90"
            )
            .all()
        ).results;
        const tot = await db
          .prepare("SELECT COUNT(DISTINCT uid) unicos,COALESCE(SUM(views),0) views,COALESCE(SUM(wa),0) wa FROM visitas")
          .first();
        const mensagens = (await db.prepare("SELECT * FROM mensagens ORDER BY id DESC LIMIT 300").all()).results;
        const pacientes = (await db.prepare("SELECT * FROM pacientes ORDER BY nome LIMIT 2000").all()).results,
          pacotes = (
            await db
              .prepare(
                "SELECT pk.*," +
                  CONS +
                  " consumidas," +
                  RES(Date.now()) +
                  " reservadas FROM pacotes pk ORDER BY pk.id DESC LIMIT 2000"
              )
              .all()
          ).results.map(pkVer),
          sessoes = (await db.prepare("SELECT * FROM sessoes ORDER BY data DESC,id DESC LIMIT 5000").all()).results,
          origens = (
            await db
              .prepare(
                "SELECT dia,origem,COUNT(*) v FROM visitas WHERE origem<>'' GROUP BY dia,origem ORDER BY dia DESC LIMIT 2000"
              )
              .all()
          ).results;
        const indicacoes = (
          await db
            .prepare(
              "SELECT i.*,(SELECT COUNT(*) FROM leads WHERE ref=i.codigo) n,(SELECT COUNT(*) FROM leads WHERE ref=i.codigo AND status='Concluído') c FROM indicacoes i ORDER BY i.criado DESC LIMIT 500"
            )
            .all()
        ).results;
        const contas = (await db.prepare("SELECT paciente_id FROM portal_contas").all()).results.map((r) =>
          Number(r.paciente_id)
        );
        const lancamentos = (
          await db
            .prepare(
              "SELECT id,paciente_id,criado,descricao,tipo,valor,status,pacote_id,servico,sessoes,origem,forma_pagamento,atualizado,referencia,motivo FROM lancamentos ORDER BY criado DESC,id DESC LIMIT 5000"
            )
            .all()
        ).results;
        const comprovantes = (
          await db
            .prepare(
              "SELECT id,lancamento_id,paciente_id,nome,mime,tamanho,enviado_por,criado,lote FROM comprovantes ORDER BY criado DESC LIMIT 2000"
            )
            .all()
        ).results;
        const pacote_historico = (
          await db
            .prepare("SELECT id,pacote_id,quem,acao,detalhe,ts FROM pacote_historico ORDER BY id DESC LIMIT 1000")
            .all()
        ).results;
        const horarios = (
            await db
              .prepare("SELECT dia,hora FROM horarios WHERE dia>=date(?,'-7 days') ORDER BY dia,hora LIMIT 1500")
              .bind(REC().dia)
              .all()
          ).results,
          agenda_cfg = await agCfg(),
          agenda_hist = (
            await db
              .prepare(
                "SELECT h.id,h.lead_id,h.quem,h.acao,h.detalhe,h.ts,l.nome FROM agenda_historico h LEFT JOIN leads l ON l.id=h.lead_id ORDER BY h.id DESC LIMIT 200"
              )
              .all()
          ).results;
        return J({
          horarios,
          agenda_cfg,
          agenda_hist,
          agora_recife: REC(),
          leads,
          reviews,
          vis,
          tot,
          mensagens,
          hoje: dia,
          contas,
          pacientes,
          pacotes,
          sessoes,
          lancamentos,
          comprovantes,
          origens,
          pix: (await cfg(db, "pix")) || { chave: "", nome: "" },
          agenda_link: await (async () => {
            const c = await cfg(db, "agenda_ics");
            return c && c.t ? url.origin + "/api/agenda-celular/" + c.t + ".ics" : "";
          })(),
          indicacoes,
          beneficio: (await cfg(db, "beneficio")) || { ativo: 0, texto: "" },
          catalogo: await catalogo(),
          precos: PRECOS,
          pacote_historico,
          pacote_status: PKST,
          copia_ultima: Number(await cfg(db, "copia_ultima")) || 0,
          armazenamento: !!ARQ,
          fichas: (await db.prepare("SELECT paciente_id,atualizado FROM fichas_saude LIMIT 3000").all()).results,
          espera: (await db.prepare("SELECT * FROM lista_espera WHERE status='aguardando' ORDER BY id LIMIT 300").all())
            .results,
          google_avaliar: (await cfg(db, "google_avaliar")) || ""
        });
      }
      /* V31 — Cópia de segurança pelo painel. "dados": todas as tabelas, menos o que só serve para login e segurança
     (sessões, convites, senhas, tentativas, inscrições de aviso) e chaves internas. "comprovantes": os arquivos de um mês,
     em partes (cursor "apos"), para não estourar a memória. Nada aqui altera dados, salvo a data da última cópia. */
      if (p === "/api/admin/copia" && m === "POST") {
        const b = await body();
        if (!b) return J({ erro: "dados_invalidos" }, 400);
        if (!burst("copia|" + netKey(req.headers.get("cf-connecting-ip")), 40, 600000))
          return J({ erro: "muitas_requisicoes" }, 429, { "Retry-After": "60" });
        if (b.parte === "dados") {
          const FORA = new Set([
              "portal_sessoes",
              "portal_rate",
              "rate_events",
              "tentativas",
              "portal_convites",
              "push_inscricoes",
              "portal_contas"
            ]),
            CFG_FORA = ["vapid", "totp_last", "sessions_revoked_before", "agenda_ics"];
          const nomes = (
            await db
              .prepare(
                "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name NOT LIKE 'd1_%' ORDER BY name"
              )
              .all()
          ).results
            .map((r) => String(r.name))
            .filter((t) => /^[a-z_]+$/.test(t) && !FORA.has(t));
          const tabelas = {},
            contagem = {};
          for (const t of nomes) {
            const cols =
                t === "comprovantes"
                  ? "id,lancamento_id,paciente_id,nome,mime,tamanho,enviado_por,criado,lote,chave"
                  : "*",
              onde = t === "config" ? " WHERE k NOT IN (" + CFG_FORA.map(() => "?").join(",") + ")" : "";
            const linhas = [];
            for (let off = 0; ; off += 2000) {
              let q = db.prepare("SELECT " + cols + " FROM " + t + onde + " ORDER BY rowid LIMIT 2000 OFFSET " + off);
              if (onde) q = q.bind(...CFG_FORA);
              const r = (await q.all()).results;
              linhas.push(...r);
              if (r.length < 2000) break;
            }
            tabelas[t] = linhas;
            contagem[t] = linhas.length;
          }
          const agora = Date.now();
          await db
            .prepare("INSERT INTO config(k,v) VALUES('copia_ultima',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v")
            .bind(JSON.stringify(agora))
            .run();
          return J({ tipo: "copia-yasmim", formato: 1, gerado: agora, contagem, tabelas, fora: [...FORA] });
        }
        if (b.parte === "comprovantes") {
          const mes = String(b.mes || ""),
            apos = Math.max(0, Number(b.apos) || 0);
          if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) return J({ erro: "mes_invalido" }, 400);
          const [y, mo] = mes.split("-").map(Number),
            ini = Date.UTC(y, mo - 1, 1) + 3 * 3600e3,
            fim = Date.UTC(y, mo, 1) + 3 * 3600e3;
          const rows = (
            await db
              .prepare(
                "SELECT id,lancamento_id,paciente_id,nome,mime,tamanho,enviado_por,criado,lote,chave,arquivo,arquivo_b64 FROM comprovantes WHERE criado>=? AND criado<? AND id>? ORDER BY id LIMIT 60"
              )
              .bind(ini, fim, apos)
              .all()
          ).results;
          const arquivos = [];
          let total = 0,
            ultimo = 0,
            proximo = 0;
          for (const r of rows) {
            if (total > 8e6) {
              proximo = ultimo;
              break;
            }
            const u = await lerProva(r);
            const d = u ? toB64(u) : "";
            total += d.length;
            ultimo = Number(r.id);
            arquivos.push({
              id: r.id,
              lancamento_id: r.lancamento_id,
              paciente_id: r.paciente_id,
              nome: r.nome,
              mime: r.mime,
              tamanho: r.tamanho,
              enviado_por: r.enviado_por,
              criado: r.criado,
              lote: r.lote || "",
              chave: r.chave || "",
              dados: d,
              ilegivel: u ? 0 : 1
            });
          }
          if (!proximo && rows.length === 60) proximo = ultimo;
          return J({ tipo: "copia-yasmim-comprovantes", formato: 1, mes, gerado: Date.now(), arquivos, proximo });
        }
        return J({ erro: "parte_invalida" }, 400);
      }
      /* V31 — Onde ficam os comprovantes: situação e mudança gradual (8 por vez) do banco para o armazenamento de arquivos. */
      if (p === "/api/admin/arquivos" && m === "POST") {
        const b = await body();
        if (!b) return J({ erro: "dados_invalidos" }, 400);
        const sit = async () => {
          const t = await db
              .prepare(
                "SELECT COUNT(*) n,COALESCE(SUM(CASE WHEN chave<>'' THEN 1 ELSE 0 END),0) r2,COALESCE(SUM(CASE WHEN chave='' THEN tamanho ELSE 0 END),0) bb FROM comprovantes"
              )
              .first(),
            r = await db.prepare("SELECT 1").run(),
            n = Number(t && t.n) || 0,
            r2 = Number(t && t.r2) || 0;
          return {
            armazenamento: !!ARQ,
            total: n,
            no_arquivo: r2,
            no_banco: n - r2,
            bytes_no_banco: Number(t && t.bb) || 0,
            banco_bytes: Number(r && r.meta && r.meta.size_after) || 0,
            copia_ultima: Number(await cfg(db, "copia_ultima")) || 0
          };
        };
        if (b.acao === "situacao") return J(await sit());
        if (b.acao === "mover") {
          if (!ARQ) return J({ erro: "armazenamento_nao_configurado" }, 409);
          const pula = Math.max(0, Number(b.apos) || 0),
            rows = (
              await db
                .prepare(
                  "SELECT id,paciente_id,mime,lote,arquivo,arquivo_b64 FROM comprovantes WHERE chave='' AND id>? ORDER BY id LIMIT 8"
                )
                .bind(pula)
                .all()
            ).results;
          let movidos = 0,
            ilegiveis = 0,
            ultimo = pula;
          for (const r of rows) {
            ultimo = Number(r.id);
            let k = "";
            if (r.lote) {
              const o = await db
                .prepare("SELECT chave FROM comprovantes WHERE lote=? AND chave<>'' LIMIT 1")
                .bind(r.lote)
                .first();
              if (o) k = String(o.chave);
            }
            if (!k) {
              const u = proofBytes(r, validProof);
              if (!u) {
                ilegiveis++;
                continue;
              }
              k = await guardaArq(r.paciente_id, u, r.mime);
              if (!(await ARQ.head(k))) return J({ erro: "falha_ao_gravar_arquivo" }, 502);
            }
            await db
              .prepare("UPDATE comprovantes SET chave=?,arquivo_b64='',arquivo=X'' WHERE id=? AND chave=''")
              .bind(k, r.id)
              .run();
            movidos++;
          }
          return J(Object.assign({ movidos, ilegiveis, apos: ultimo, fim: rows.length < 8 }, await sit()));
        }
        return J({ erro: "acao_invalida" }, 400);
      }
      /* V30: catálogo de pacotes editável (menu Pacotes). Só muda pedidos FUTUROS: cada pedido guarda sua cópia. */
      if (p === "/api/admin/catalogo" && m === "POST") {
        const b = await body();
        if (!b || !Array.isArray(b.itens)) return J({ erro: "dados_invalidos" }, 400);
        const pad = catPadrao(),
          out = [];
        for (const x of b.itens.slice(0, 30)) {
          const base = pad.find((z) => z.id === String(x && x.id));
          if (!base) return J({ erro: "item_invalido" }, 400);
          const v = Number(x.valor),
            n = Number(x.sessoes),
            d = Number(x.validade);
          if (
            !Number.isFinite(v) ||
            v <= 0 ||
            v > 100000 ||
            !Number.isInteger(n) ||
            n < 1 ||
            n > 100 ||
            !Number.isInteger(d) ||
            d < 1 ||
            d > 730
          )
            return J({ erro: "valores_invalidos", id: base.id }, 400);
          out.push({ id: base.id, valor: Math.round(v * 100) / 100, sessoes: n, validade: d, ativo: x.ativo ? 1 : 0 });
        }
        const atual = (await cfg(db, "pacotes_catalogo")) || [],
          mix = pad.map((z) => out.find((o) => o.id === z.id) || atual.find((o) => o && o.id === z.id)).filter(Boolean);
        await db
          .prepare("INSERT INTO config(k,v) VALUES('pacotes_catalogo',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v")
          .bind(JSON.stringify(mix))
          .run();
        return J({ ok: 1, catalogo: await catalogo() });
      }
      if (p === "/api/admin/lead" && m === "POST") {
        const b = await body();
        if (!b) return J({ erro: "dados invalidos" }, 400);
        const id = Number(b.id);
        if (!Number.isSafeInteger(id) || id <= 0) return J({ erro: "id" }, 400);
        if (b.apagar) {
          await db
            .prepare(
              "UPDATE lancamentos SET status='cancelado',atualizado=? WHERE referencia IN (?,?) AND status IN ('pendente','comprovante_enviado')"
            )
            .bind(Date.now(), "lead:" + id, "desl:" + id)
            .run();
          await db.prepare("DELETE FROM leads WHERE id=?").bind(id).run();
          return J({ ok: 1 });
        }
        if (!ST.includes(b.status)) return J({ erro: "status" }, 400);
        const ag = String(b.agendado == null ? "" : b.agendado).trim();
        if (
          ag &&
          (!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2})?)?$/.test(ag) ||
            Number.isNaN(Date.parse(ag.slice(0, 10) + "T00:00:00Z")))
        )
          return J({ erro: "data_invalida" }, 400);
        /* Pedido do site só entra na ficha do paciente por ação da Yasmim: ao confirmar (cobrar) ou ao concluir direto, que também registra o atendimento. */
        if (b.status === "Concluído") await vincular(id);
        const lead = await db
          .prepare(
            "SELECT id,paciente_id,pacote_id,valor,servico,status,hdia,hhora,pac_snap,pessoas FROM leads WHERE id=?"
          )
          .bind(id)
          .first();
        if (!lead) return J({ erro: "solicitacao_nao_encontrada" }, 404);
        /* V30: máquina de estados da solicitação. Qualquer seta fora do desenho é recusada. */
        /* Vale para pedidos de pacote (saldo e dinheiro em jogo). Nos avulsos, as correções que o formulário Editar já permitia continuam (ficam no histórico). */
        const pkDoLead = lead.pacote_id
          ? await db.prepare("SELECT status FROM pacotes WHERE id=?").bind(lead.pacote_id).first()
          : null;
        if (
          b.status !== lead.status &&
          (lerSnap(lead.pac_snap) || (pkDoLead && pkDoLead.status)) &&
          !(LT[lead.status] || []).includes(b.status)
        )
          return J({ erro: "transicao_invalida", de: lead.status, para: b.status }, 409);
        if (b.status === "Agendado" && lead.status !== "Agendado" && lead.pacote_id) {
          const pk = await db
            .prepare("SELECT id,status,lead_id,vence FROM pacotes WHERE id=?")
            .bind(lead.pacote_id)
            .first();
          if (pk && pk.status && pk.lead_id !== id) {
            if (pk.status === "vencido") return J({ erro: "pacote_vencido" }, 409);
            if (pk.status !== "ativo") return J({ erro: "pacote_nao_ativo" }, 409);
            const dd = novoHorarioDia(b) || lead.hdia;
            if (pk.vence && dd && dd > pk.vence) return J({ erro: "data_fora_da_validade" }, 409);
          }
        }
        let desl = null;
        if (b.deslocamento !== undefined && b.deslocamento !== null && b.deslocamento !== "") {
          desl = Number(String(b.deslocamento).replace(",", "."));
          if (!Number.isFinite(desl) || desl < 0 || desl > 500) return J({ erro: "deslocamento_invalido" }, 400);
          desl = Math.round(desl * 100) / 100;
        }
        let novoH = null;
        if (b.horario != null && b.horario !== "") {
          const mm = /^(\d{4}-\d{2}-\d{2})T([0-2]\d:[0-5]\d)$/.exec(String(b.horario));
          if (!mm || !validDia(mm[1]) || !validHora(mm[2])) return J({ erro: "horario" }, 400);
          novoH = { dia: mm[1], hora: mm[2] };
        }
        if (novoH) {
          const c2 = await agCfg();
          let ok = 0;
          try {
            const r = await db
              .prepare(
                "UPDATE leads SET hdia=?,hhora=?,reserva_expira=CASE WHEN status IN ('Novo','Em contato') THEN ? ELSE 0 END WHERE id=? AND status IN " +
                  ATIVO +
                  " AND EXISTS(SELECT 1 FROM horarios WHERE dia=? AND hora=?) AND NOT EXISTS(SELECT 1 FROM leads WHERE id<>? AND hdia=? AND status IN " +
                  ATIVO +
                  " AND (CAST(substr(hhora,1,2) AS INTEGER)*60+CAST(substr(hhora,4,2) AS INTEGER))<?+? AND ?<(CAST(substr(hhora,1,2) AS INTEGER)*60+CAST(substr(hhora,4,2) AS INTEGER))+60*COALESCE(pessoas,1)+?)"
              )
              .bind(
                novoH.dia,
                novoH.hora,
                Date.now() + c2.prazo_h * 3600e3,
                id,
                novoH.dia,
                novoH.hora,
                id,
                novoH.dia,
                hmin(novoH.hora),
                60 * (Number(lead.pessoas) || 1) + c2.intervalo,
                hmin(novoH.hora),
                c2.intervalo
              )
              .run();
            ok = (r.meta && r.meta.changes) || 0;
          } catch (e) {
            if (!/unique|constraint/i.test(String((e && e.message) || e))) throw e;
          }
          if (!ok) return J({ erro: "horario_indisponivel" }, 409);
          await hist(
            id,
            "admin",
            "remarcou",
            (lead.hdia ? lead.hdia + " " + lead.hhora + " → " : "") + novoH.dia + " " + novoH.hora
          ).run();
          lead.hdia = novoH.dia;
          lead.hhora = novoH.hora;
        }
        /* V30 P2: ao confirmar um pedido de pacote, cria paciente (se faltar), pacote, cobrança e liga a 1ª sessão — uma vez só. */
        if (b.status === "Agendado" && lead.status !== "Agendado" && lerSnap(lead.pac_snap) && !lead.pacote_id) {
          lead.pacote_id = await criarPacoteDoLead(id);
          const l2 = await db.prepare("SELECT paciente_id FROM leads WHERE id=?").bind(id).first();
          lead.paciente_id = l2 && l2.paciente_id;
        }
        if (b.status === "Concluído" && lead.status !== "Concluído" && lead.paciente_id) {
          const existing = await db.prepare("SELECT id FROM sessoes WHERE lead_id=?").bind(id).first();
          if (!existing) {
            if (lead.pacote_id) {
              const pk0 = await pkLer(lead.pacote_id);
              if (pk0 && pk0.status) {
                if (!["aguardando_pagamento", "em_conferencia", "ativo", "vencido"].includes(pk0.status))
                  return J({ erro: "pacote_indisponivel_para_conclusao" }, 409);
                if (Number(pk0.consumidas) >= Number(pk0.total))
                  return J({ erro: "pacote_sem_sessoes_para_conclusao" }, 409);
              } else {
                const pack = await db
                  .prepare("SELECT id,total,ativo,servico FROM pacotes WHERE id=? AND paciente_id=?")
                  .bind(lead.pacote_id, lead.paciente_id)
                  .first();
                if (!pack || Number(pack.ativo) !== 1) return J({ erro: "pacote_indisponivel_para_conclusao" }, 409);
                if (pack.servico && pack.servico !== lead.servico) return J({ erro: "pacote_nao_cobre_servico" }, 409);
                const pg = await db
                  .prepare(
                    "SELECT status FROM lancamentos WHERE pacote_id=? AND tipo='pacote' ORDER BY id DESC LIMIT 1"
                  )
                  .bind(lead.pacote_id)
                  .first();
                if (pg && !["pago", "sem_status"].includes(pg.status))
                  return J({ erro: "pacote_pendente_pagamento" }, 409);
                const used = await db
                  .prepare("SELECT COUNT(*) n FROM sessoes WHERE pacote_id=?")
                  .bind(lead.pacote_id)
                  .first();
                if (Number(used && used.n) >= Number(pack.total))
                  return J({ erro: "pacote_sem_sessoes_para_conclusao" }, 409);
              }
            }
            const sessionDate = ag.slice(0, 10) || String(lead.hdia || "").slice(0, 10) || dia,
              now = Date.now(),
              charge = await db
                .prepare("SELECT status FROM lancamentos WHERE referencia=?")
                .bind("lead:" + id)
                .first(),
              sessionPaid = lead.pacote_id ? 1 : charge && charge.status === "pago" ? 1 : 0;
            await db
              .prepare(
                "INSERT INTO sessoes(paciente_id,pacote_id,data,servico,valor,pago,criado,lead_id) VALUES(?,?,?,?,?,?,?,?)"
              )
              .bind(
                lead.paciente_id,
                lead.pacote_id || null,
                sessionDate,
                lead.servico,
                lead.pacote_id ? 0 : Number(lead.valor) || 0,
                sessionPaid,
                now,
                id
              )
              .run();
          }
        }
        let ag2 = ag;
        if (b.status === "Agendado" && !ag2 && lead.hdia) ag2 = lead.hdia + "T" + lead.hhora;
        if (novoH && b.status === "Agendado") ag2 = novoH.dia + "T" + novoH.hora;
        try {
          await db
            .prepare(
              "UPDATE leads SET status=?,agendado=?,notas=?,deslocamento=COALESCE(?,deslocamento),reserva_expira=CASE WHEN ? IN ('Novo','Em contato') THEN reserva_expira ELSE 0 END WHERE id=?"
            )
            .bind(b.status, ag2, cut(b.notas, 500), desl, b.status, id)
            .run();
        } catch (e) {
          if (/unique|constraint/i.test(String((e && e.message) || e))) return J({ erro: "horario_indisponivel" }, 409);
          throw e;
        }
        if (b.status !== lead.status)
          await hist(
            id,
            "admin",
            "status",
            lead.status +
              " → " +
              b.status +
              (desl !== null && b.status === "Agendado" ? " (deslocamento R$ " + desl.toFixed(2) + ")" : "")
          ).run();
        if (b.status === "Cancelado")
          await db
            .prepare(
              "UPDATE lancamentos SET status='cancelado',atualizado=? WHERE referencia IN (?,?) AND status IN ('pendente','comprovante_enviado')"
            )
            .bind(Date.now(), "lead:" + id, "desl:" + id)
            .run();
        const motivo = cut(b.motivo, 200);
        if (b.status === "Cancelado" && lead.status !== "Cancelado" && motivo)
          await db.prepare("UPDATE leads SET motivo=? WHERE id=?").bind(motivo, id).run();
        /* V30 P2b/P11: recusar ou cancelar o pedido que originou um pacote ainda não pago cancela o pacote e as cobranças. */
        if (b.status === "Cancelado" && lead.status !== "Cancelado" && lead.pacote_id) {
          const pk = await db.prepare("SELECT id,status,lead_id FROM pacotes WHERE id=?").bind(lead.pacote_id).first();
          if (pk && pk.lead_id === id && ["aguardando_pagamento", "em_conferencia"].includes(pk.status))
            await cancelarPacote(pk.id, "admin", motivo || "pedido cancelado pela Yasmim");
        }
        if ((b.status === "Concluído" || b.status === "Não compareceu") && lead.status !== b.status && lead.pacote_id)
          await posConsumo(lead.pacote_id);
        if (b.status === "Agendado") await cobrar(id);
        if (b.status !== lead.status || novoH) {
          const L2 = await db
            .prepare("SELECT id,paciente_id,hdia,hhora,agendado FROM leads WHERE id=?")
            .bind(id)
            .first();
          if (L2 && L2.paciente_id) {
            const q = quandoTxt(L2);
            let t = "";
            if (b.status === "Agendado" && lead.status !== "Agendado") {
              const pk1 = lead.pacote_id
                  ? await db
                      .prepare("SELECT id,lead_id,nome,total FROM pacotes WHERE id=?")
                      .bind(lead.pacote_id)
                      .first()
                  : null,
                primeira = pk1 && pk1.lead_id === id;
              const pend = await db
                .prepare(
                  "SELECT COALESCE(SUM(valor),0) v,COUNT(*) n FROM lancamentos WHERE referencia IN (?,?,?) AND status='pendente'"
                )
                .bind("lead:" + id, "desl:" + id, primeira ? "pacote:" + pk1.id : "-")
                .first();
              t =
                (primeira
                  ? "Agendamento confirmado: 1ª sessão do pacote " +
                    pk1.nome +
                    " (" +
                    pk1.total +
                    " sessões) em " +
                    q +
                    ". A validade começa a contar depois do pagamento. "
                  : "Agendamento confirmado: " + q + ". ") +
                (Number(pend && pend.n)
                  ? "Aguardando pagamento de " +
                    reais(pend.v) +
                    " por Pix" +
                    (primeira ? " (total a pagar agora: pacote + deslocamento da 1ª sessão)" : "") +
                    ". Pague e anexe o comprovante na Área do Paciente."
                  : "Nada a pagar agora.");
            } else if (novoH) t = "Seu horário foi alterado para " + q + ".";
            else if (b.status === "Cancelado")
              t =
                "Seu agendamento" +
                (q ? " de " + q : "") +
                " foi cancelado" +
                (lead.status === "Agendado" ? "" : " pela Yasmim") +
                "." +
                (motivo ? " Motivo: " + motivo + "." : "") +
                (lead.status !== "Agendado" ? " Nada foi cobrado." : "") +
                " Fale com a Yasmim se quiser remarcar.";
            else if (b.status === "Concluído")
              t =
                "Atendimento concluído. Obrigada pela confiança! Conte como foi: na Área do Paciente, toque em Avaliar (leva 1 minuto).";
            else if (b.status === "Não compareceu")
              t =
                "O atendimento" +
                (q ? " de " + q : "") +
                " foi registrado como não realizado. Fale com a Yasmim para remarcar.";
            if (t) await avisar(L2.paciente_id, id, t);
          }
        }
        if (b.status === "Agendado" && (lead.status !== "Agendado" || novoH)) {
          const L3 = await db.prepare("SELECT hdia,hhora,agendado FROM leads WHERE id=?").bind(id).first(),
            t3 = L3 ? inicioLead(L3) : 0;
          await db
            .prepare("UPDATE leads SET lembrete=? WHERE id=?")
            .bind(t3 && t3 - Date.now() <= JANELA_LEMBRETE ? Date.now() : 0, id)
            .run();
        }
        return J({ ok: 1 });
      }
      if (p === "/api/admin/horarios" && m === "POST") {
        const b = await body();
        if (!b) return J({ erro: "dados invalidos" }, 400);
        const now = Date.now();
        const itens = Array.isArray(b.itens) ? b.itens.slice(0, 300) : [];
        const okIt = itens.every((x) => x && validDia(String(x.dia)) && validHora(String(x.hora)));
        const semana = async (de, fn) => {
          if (!validDia(String(de))) return null;
          return fn(String(de));
        };
        if (b.acao === "abrir") {
          if (!itens.length || !okIt) return J({ erro: "itens" }, 400);
          await db.batch(
            itens.map((x) =>
              db.prepare("INSERT OR IGNORE INTO horarios(dia,hora,criado) VALUES(?,?,?)").bind(x.dia, x.hora, now)
            )
          );
          /* V38: quem está na lista de espera e tem Área do Paciente recebe um aviso (no máximo 1 a cada 12 horas). */
          const esp = (
            await db
              .prepare("SELECT id,paciente_id,avisado FROM lista_espera WHERE status='aguardando' LIMIT 300")
              .all()
          ).results;
          let avisados = 0;
          for (const e of esp) {
            if (e.paciente_id && now - (Number(e.avisado) || 0) > 12 * 3600e3) {
              await avisar(
                e.paciente_id,
                null,
                "Abriram novos horários na agenda da Yasmim. Se ainda quiser, agende pela Área do Paciente."
              );
              await db.prepare("UPDATE lista_espera SET avisado=? WHERE id=?").bind(now, e.id).run();
              avisados++;
            }
          }
          return J({ ok: 1, abertos: itens.length, espera: esp.length, espera_avisados: avisados });
        }
        if (b.acao === "fechar") {
          if (!itens.length || !okIt) return J({ erro: "itens" }, 400);
          const res = [];
          for (const x of itens) {
            const r = await db
              .prepare("SELECT id,nome FROM leads WHERE hdia=? AND hhora=? AND status IN " + ATIVO)
              .bind(x.dia, x.hora)
              .first();
            if (r) res.push({ dia: x.dia, hora: x.hora, nome: r.nome, id: r.id });
          }
          await db.batch(
            itens.map((x) => db.prepare("DELETE FROM horarios WHERE dia=? AND hora=?").bind(x.dia, x.hora))
          );
          return J({ ok: 1, reservados: res });
        }
        if (b.acao === "repetir") {
          const r = await semana(b.de, async (de) => {
            const x = await db
              .prepare(
                "INSERT OR IGNORE INTO horarios(dia,hora,criado) SELECT date(dia,'+7 days'),hora,? FROM horarios WHERE dia>=? AND dia<date(?,'+7 days')"
              )
              .bind(now, de, de)
              .run();
            return (x.meta && x.meta.changes) || 0;
          });
          if (r === null) return J({ erro: "data" }, 400);
          return J({ ok: 1, copiados: r });
        }
        if (b.acao === "fechar-semana") {
          const r = await semana(b.de, async (de) => {
            const res = (
              await db
                .prepare(
                  "SELECT l.id,l.nome,l.hdia dia,l.hhora hora FROM leads l WHERE l.hdia>=? AND l.hdia<date(?,'+7 days') AND l.status IN " +
                    ATIVO
                )
                .bind(de, de)
                .all()
            ).results;
            await db.prepare("DELETE FROM horarios WHERE dia>=? AND dia<date(?,'+7 days')").bind(de, de).run();
            return res;
          });
          if (r === null) return J({ erro: "data" }, 400);
          return J({ ok: 1, reservados: r });
        }
        if (b.acao === "cfg") {
          const n = (x, a, c) => {
            x = Number(x);
            return Number.isFinite(x) && x >= a && x <= c ? Math.round(x) : null;
          };
          const iv = n(b.intervalo, 0, 240),
            an = n(b.antecedencia_h, 0, 720),
            pz = n(b.prazo_h, 1, 168);
          if (iv === null || an === null || pz === null) return J({ erro: "configuracao" }, 400);
          await db
            .prepare("INSERT INTO config(k,v) VALUES('agenda',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v")
            .bind(JSON.stringify({ intervalo: iv, antecedencia_h: an, prazo_h: pz }))
            .run();
          return J({ ok: 1, agenda_cfg: await agCfg() });
        }
        return J({ erro: "acao" }, 400);
      }
      if (p === "/api/admin/review" && m === "POST") {
        const b = await body();
        if (!b) return J({ erro: "dados invalidos" }, 400);
        const id = Number(b.id);
        if (!Number.isSafeInteger(id) || id <= 0) return J({ erro: "id" }, 400);
        if (b.acao === "apagar") await db.prepare("DELETE FROM reviews WHERE id=?").bind(id).run();
        else
          await db
            .prepare("UPDATE reviews SET aprovada=? WHERE id=?")
            .bind(b.acao === "aprovar" ? 1 : 0, id)
            .run();
        return J({ ok: 1 });
      }
      if (p === "/api/admin/msg" && m === "POST") {
        const b = await body();
        if (!b) return J({ erro: "dados invalidos" }, 400);
        const id = Number(b.id);
        if (!Number.isSafeInteger(id) || id <= 0) return J({ erro: "id" }, 400);
        if (b.apagar) await db.prepare("DELETE FROM mensagens WHERE id=?").bind(id).run();
        else await db.prepare("UPDATE mensagens SET lida=1 WHERE id=?").bind(id).run();
        return J({ ok: 1 });
      }
      if (p === "/api/admin/indicacao" && m === "POST") {
        const b = await body();
        if (!b) return J({ erro: "dados invalidos" }, 400);
        if (b.apagar) {
          const cod = String(b.codigo || "")
            .trim()
            .toUpperCase();
          if (!/^[A-Z]{1,6}-[A-Z2-9]{3,6}$/.test(cod)) return J({ erro: "codigo" }, 400);
          const r = await db.prepare("DELETE FROM indicacoes WHERE codigo=?").bind(cod).run();
          if (!r.meta.changes) return J({ erro: "codigo nao encontrado" }, 404);
          return J({ ok: 1, apagada: 1 });
        }
        const nome = String(b.nome || "")
            .trim()
            .slice(0, 60),
          wa = String(b.whatsapp || "")
            .replace(/\D/g, "")
            .slice(0, 15);
        if (!nome) return J({ erro: "nome" }, 400);
        const base =
            nome
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .split(" ")[0]
              .toUpperCase()
              .replace(/[^A-Z]/g, "")
              .slice(0, 6) || "AMIGO",
          al = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
        for (let t = 0; t < 8; t++) {
          let s = "";
          for (const x of crypto.getRandomValues(new Uint8Array(5))) s += al[x % al.length];
          const cod = base + "-" + s;
          try {
            await db
              .prepare("INSERT INTO indicacoes(codigo,nome,whatsapp,criado) VALUES(?,?,?,?)")
              .bind(cod, nome, wa, Date.now())
              .run();
            return J({ codigo: cod });
          } catch (e) {}
        }
        return J({ erro: "falha" }, 500);
      }
      if (p === "/api/admin/beneficio" && m === "POST") {
        const b = await body();
        if (!b) return J({ erro: "dados invalidos" }, 400);
        await db
          .prepare("INSERT INTO config(k,v) VALUES('beneficio',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v")
          .bind(JSON.stringify({ ativo: b.ativo ? 1 : 0, texto: String(b.texto || "").slice(0, 300) }))
          .run();
        return J({ ok: 1 });
      }
      if (p === "/api/admin/convite" && m === "POST") {
        const b = await body();
        if (!b) return J({ erro: "dados_invalidos" }, 400);
        const pid = Number(b.paciente_id);
        if (!Number.isSafeInteger(pid) || pid <= 0) return J({ erro: "paciente" }, 400);
        const patient = await db.prepare("SELECT id FROM pacientes WHERE id=?").bind(pid).first();
        if (!patient) return J({ erro: "paciente" }, 404);
        const conta = await db.prepare("SELECT paciente_id FROM portal_contas WHERE paciente_id=?").bind(pid).first();
        if (conta) return J({ erro: "conta_ja_ativa" }, 409);
        const raw = token(),
          exp = Date.now() + 48 * 3600000;
        await db
          .prepare("INSERT INTO portal_convites(paciente_id,token_hash,expira,usado,criado) VALUES(?,?,?,0,?)")
          .bind(pid, hx(await sha(raw)), exp, Date.now())
          .run();
        await db
          .prepare("UPDATE portal_convites SET usado=1 WHERE paciente_id=? AND token_hash<>? AND usado=0")
          .bind(pid, hx(await sha(raw)))
          .run();
        return J({ ok: 1, url: url.origin + "/paciente?ativar=" + raw, expira: exp });
      }
      if (p === "/api/admin/redefinir-senha" && m === "POST") {
        const b = await body();
        if (!b) return J({ erro: "dados_invalidos" }, 400);
        const pid = Number(b.paciente_id);
        if (!Number.isSafeInteger(pid) || pid <= 0) return J({ erro: "paciente" }, 400);
        if (!(await db.prepare("SELECT id FROM pacientes WHERE id=?").bind(pid).first()))
          return J({ erro: "paciente" }, 404);
        const tinhaSenha = !!(await db
          .prepare("SELECT paciente_id FROM portal_contas WHERE paciente_id=?")
          .bind(pid)
          .first());
        const raw = token(),
          agora = Date.now(),
          exp = agora + 24 * 3600000;
        // Tudo em um único batch (transação no D1): a senha antiga cai, as sessões abertas caem,
        // convites pendentes são cancelados e o novo convite passa a ser o único válido.
        await db.batch([
          db.prepare("DELETE FROM portal_contas WHERE paciente_id=?").bind(pid),
          db.prepare("DELETE FROM portal_sessoes WHERE paciente_id=?").bind(pid),
          db.prepare("UPDATE portal_convites SET usado=1 WHERE paciente_id=? AND usado=0").bind(pid),
          db
            .prepare("INSERT INTO portal_convites(paciente_id,token_hash,expira,usado,criado) VALUES(?,?,?,0,?)")
            .bind(pid, hx(await sha(raw)), exp, agora),
          db
            .prepare("INSERT INTO portal_eventos(paciente_id,acao,criado) VALUES(?,?,?)")
            .bind(pid, tinhaSenha ? "redefinicao_senha" : "novo_convite", agora)
        ]);
        return J({ ok: 1, url: url.origin + "/paciente?ativar=" + raw, expira: exp, redefinido: tinhaSenha });
      }
      if (p === "/api/admin/paciente" && m === "POST") {
        const b = await body();
        if (!b) return J({ erro: "dados invalidos" }, 400);
        if (b.apagar) {
          const id = Number(b.id);
          if (!Number.isSafeInteger(id) || id <= 0) return J({ erro: "id" }, 400);
          const pc = await db.prepare("SELECT whatsapp FROM pacientes WHERE id=?").bind(id).first();
          const w = pc && pc.whatsapp ? String(pc.whatsapp) : "",
            w2 = w.startsWith("55") && w.length >= 12 ? w.slice(2) : "55" + w;
          const soltar = await chavesDe("paciente_id=?", id);
          const ops = [
            db.prepare("DELETE FROM comprovantes WHERE paciente_id=?").bind(id),
            db.prepare("DELETE FROM lancamentos WHERE paciente_id=?").bind(id),
            db.prepare("DELETE FROM portal_sessoes WHERE paciente_id=?").bind(id),
            db.prepare("DELETE FROM push_inscricoes WHERE paciente_id=?").bind(id),
            db.prepare("DELETE FROM portal_avisos WHERE paciente_id=?").bind(id),
            db.prepare("DELETE FROM portal_convites WHERE paciente_id=?").bind(id),
            db.prepare("DELETE FROM portal_contas WHERE paciente_id=?").bind(id),
            db.prepare("DELETE FROM sessoes WHERE paciente_id=?").bind(id),
            db.prepare("DELETE FROM pacotes WHERE paciente_id=?").bind(id),
            db.prepare("DELETE FROM pacientes WHERE id=?").bind(id)
          ];
          if (w) {
            ops.push(
              db.prepare("DELETE FROM leads WHERE whatsapp IN (?,?)").bind(w, w2),
              db.prepare("DELETE FROM indicacoes WHERE whatsapp IN (?,?)").bind(w, w2)
            );
          }
          await db.batch(ops);
          await soltarArq(soltar);
          return J({ ok: 1 });
        }
        const nome = String(cut(b.nome, 80)),
          wa = String(b.whatsapp || "")
            .replace(/\D/g, "")
            .slice(0, 15);
        if (!nome || !wa) return J({ erro: "dados" }, 400);
        /* WhatsApp é o login: o mesmo número (com ou sem 55) nunca fica em duas fichas. */
        const waAlt = wa.startsWith("55") && wa.length >= 12 ? wa.slice(2) : "55" + wa;
        if (b.id) {
          const id = Number(b.id);
          if (!Number.isSafeInteger(id) || id <= 0) return J({ erro: "id" }, 400);
          const dono = await db
            .prepare("SELECT id FROM pacientes WHERE whatsapp IN (?,?) AND id<>? LIMIT 1")
            .bind(wa, waAlt, id)
            .first();
          if (dono) return J({ erro: "whatsapp_em_uso", id: dono.id }, 409);
          await db
            .prepare("UPDATE pacientes SET nome=?,whatsapp=?,endereco=?,bairro=?,obs=? WHERE id=?")
            .bind(nome, wa, cut(b.endereco, 200), cut(b.bairro, 60), cut(b.obs, 500), id)
            .run();
          const ls0 = (
            await db
              .prepare("SELECT id FROM leads WHERE paciente_id IS NULL AND whatsapp IN (?,?)")
              .bind(wa, waAlt)
              .all()
          ).results;
          for (const x of ls0) await cobrar(x.id).catch(() => {});
          return J({ id });
        }
        const ex = await db
          .prepare("SELECT id FROM pacientes WHERE whatsapp IN (?,?) ORDER BY id LIMIT 1")
          .bind(wa, waAlt)
          .first();
        if (ex) return J({ id: ex.id });
        const r = await db
          .prepare("INSERT INTO pacientes(criado,nome,whatsapp,endereco,bairro,obs) VALUES(?,?,?,?,?,?)")
          .bind(Date.now(), nome, wa, cut(b.endereco, 200), cut(b.bairro, 60), cut(b.obs, 500))
          .run();
        {
          const w2 = wa.startsWith("55") && wa.length >= 12 ? wa.slice(2) : "55" + wa;
          const ls = (
            await db.prepare("SELECT id FROM leads WHERE paciente_id IS NULL AND whatsapp IN (?,?)").bind(wa, w2).all()
          ).results;
          for (const x of ls) await cobrar(x.id).catch(() => {});
          if (ls.length)
            await db
              .prepare("UPDATE leads SET paciente_id=? WHERE paciente_id IS NULL AND whatsapp IN (?,?)")
              .bind(r.meta.last_row_id, wa, w2)
              .run();
        }
        return J({ id: r.meta.last_row_id });
      }
      if (p === "/api/admin/pacote" && m === "POST") {
        const b = await body();
        if (!b) return J({ erro: "dados_invalidos" }, 400);
        const id = Number(b.id);
        /* V30: ações do pacote pela máquina de estados. */
        if (b.acao) {
          if (!Number.isSafeInteger(id) || id <= 0) return J({ erro: "id_invalido" }, 400);
          const k = await db.prepare("SELECT * FROM pacotes WHERE id=?").bind(id).first();
          if (!k) return J({ erro: "pacote_nao_encontrado" }, 404);
          if (b.acao === "prorrogar") {
            if (!["ativo", "vencido"].includes(k.status)) return J({ erro: "transicao_invalida" }, 409);
            if (Number(k.prorrogado)) return J({ erro: "ja_prorrogado" }, 409);
            if (!k.vence) return J({ erro: "pacote_sem_validade" }, 409);
            const nv = somaDias(k.vence, 15),
              hoje = hojeR();
            const r = await db
              .prepare(
                "UPDATE pacotes SET vence=?,prorrogado=1,aviso_venc=0 WHERE id=? AND COALESCE(prorrogado,0)=0 AND status IN ('ativo','vencido')"
              )
              .bind(nv, id)
              .run();
            if (!(r.meta && r.meta.changes)) return J({ erro: "ja_prorrogado" }, 409);
            await pkHist(
              id,
              "admin",
              "prorrogado",
              "+15 dias: " + k.vence.split("-").reverse().join("/") + " → " + nv.split("-").reverse().join("/")
            );
            if (k.status === "vencido" && nv >= hoje)
              await pkMover(id, "ativo", null, "admin", "reativado pela prorrogação");
            await avisar(
              k.paciente_id,
              null,
              "A Yasmim prorrogou seu pacote " +
                k.nome +
                " por mais 15 dias. Nova validade: " +
                nv.split("-").reverse().join("/") +
                "."
            );
            return J({ ok: 1, vence: nv });
          }
          if (b.acao === "encerrar") {
            const st = k.status || (Number(k.ativo) === 1 ? "legado" : "arquivado");
            if (!["ativo", "vencido", "legado"].includes(st)) return J({ erro: "transicao_invalida" }, 409);
            const c = await calcDevolucao(id);
            if (b.previa)
              return J({
                ok: 1,
                previa: 1,
                pago: c.pago,
                consumidas: c.consumidas,
                avulso: c.avulso,
                usado: c.usado,
                devolucao: c.devolucao
              });
            const ok =
              st === "legado"
                ? !!(
                    await db
                      .prepare(
                        "UPDATE pacotes SET status='encerrado_devolucao',devolucao=? WHERE id=? AND COALESCE(status,'')=''"
                      )
                      .bind(c.devolucao, id)
                      .run()
                  ).meta.changes
                : await pkMover(
                    id,
                    "encerrado_devolucao",
                    { devolucao: c.devolucao },
                    "admin",
                    "devolução de " + reais(c.devolucao)
                  );
            if (!ok) return J({ erro: "transicao_invalida" }, 409);
            if (st === "legado") await pkHist(id, "admin", "status", "Encerrado com devolução · " + reais(c.devolucao));
            await db
              .prepare(
                "INSERT OR IGNORE INTO lancamentos(paciente_id,criado,descricao,tipo,valor,status,pacote_id,servico,sessoes,referencia,origem,atualizado) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)"
              )
              .bind(
                k.paciente_id,
                Date.now(),
                "Devolução do pacote " +
                  k.nome +
                  " (" +
                  reais(c.pago) +
                  " pagos − " +
                  c.consumidas +
                  " × " +
                  reais(c.avulso) +
                  ")",
                "devolucao",
                c.devolucao,
                "estornado",
                id,
                k.servico,
                0,
                "devol:" + id,
                "admin",
                Date.now()
              )
              .run();
            const lib = await liberarReservas(id, "admin");
            await avisar(
              k.paciente_id,
              null,
              "Seu pacote " +
                k.nome +
                " foi encerrado. Devolução: " +
                reais(c.devolucao) +
                " (" +
                reais(c.pago) +
                " pagos menos " +
                plural(c.consumidas, "sessão usada", "sessões usadas") +
                " pelo preço avulso de " +
                reais(c.avulso) +
                "). A Yasmim faz o Pix da devolução."
            );
            return J({ ok: 1, devolucao: c.devolucao, liberados: lib });
          }
          if (b.acao === "cancelar") {
            const r = await cancelarPacote(id, "admin", cut(b.motivo, 200));
            return r === 200 ? J({ ok: 1 }) : J({ erro: "transicao_invalida" }, r);
          }
          return J({ erro: "acao_invalida" }, 400);
        }
        if (b.apagar) {
          if (!Number.isSafeInteger(id) || id <= 0) return J({ erro: "id_invalido" }, 400);
          const pacote = await db.prepare("SELECT id FROM pacotes WHERE id=?").bind(id).first();
          if (!pacote) return J({ erro: "pacote_nao_encontrado" }, 404);
          {
            const lg = await db
              .prepare("SELECT COUNT(*) n FROM leads WHERE pacote_id=? AND status IN " + ATIVO)
              .bind(id)
              .first();
            if (Number(lg && lg.n)) return J({ erro: "pacote_com_agendamentos_abertos" }, 409);
          }
          const uso = await db.prepare("SELECT COUNT(*) n FROM sessoes WHERE pacote_id=?").bind(id).first(),
            n = Number(uso && uso.n) || 0;
          const fin = await db
            .prepare("SELECT id,status FROM lancamentos WHERE pacote_id=? AND tipo='pacote' ORDER BY id DESC LIMIT 1")
            .bind(id)
            .first();
          const provas = fin
            ? await db.prepare("SELECT COUNT(*) n FROM comprovantes WHERE lancamento_id=?").bind(fin.id).first()
            : { n: 0 };
          if (
            n > 0 ||
            (fin && (["pago", "comprovante_enviado"].includes(fin.status) || Number(provas && provas.n) > 0))
          ) {
            const r = await db.prepare("UPDATE pacotes SET ativo=0 WHERE id=?").bind(id).run();
            if (!(r.meta && r.meta.changes)) return J({ erro: "nao_foi_possivel_arquivar" }, 500);
            return J({ ok: 1, acao: "arquivado", sessoes: n });
          }
          if (fin) {
            const soltar = await chavesDe("lancamento_id=?", fin.id);
            await db.prepare("DELETE FROM comprovantes WHERE lancamento_id=?").bind(fin.id).run();
            await soltarArq(soltar);
            await db.prepare("DELETE FROM lancamentos WHERE id=?").bind(fin.id).run();
          }
          const r = await db
            .prepare("DELETE FROM pacotes WHERE id=? AND NOT EXISTS(SELECT 1 FROM sessoes WHERE pacote_id=?)")
            .bind(id, id)
            .run();
          if (r.meta && r.meta.changes) return J({ ok: 1, acao: "excluido" });
          await db.prepare("UPDATE pacotes SET ativo=0 WHERE id=?").bind(id).run();
          return J({ ok: 1, acao: "arquivado", sessoes: 1 });
        }
        if (b.ativo !== undefined) {
          if (!Number.isSafeInteger(id) || id <= 0) return J({ erro: "id_invalido" }, 400);
          {
            const k = await db.prepare("SELECT status FROM pacotes WHERE id=?").bind(id).first();
            if (k && k.status) return J({ erro: "use_as_acoes_do_pacote" }, 409);
          }
          const r = await db
            .prepare("UPDATE pacotes SET ativo=? WHERE id=?")
            .bind(b.ativo ? 1 : 0, id)
            .run();
          if (!(r.meta && r.meta.changes)) return J({ erro: "pacote_nao_encontrado" }, 404);
          return J({ ok: 1, ativo: b.ativo ? 1 : 0 });
        }
        if (b.editar) {
          if (!Number.isSafeInteger(id) || id <= 0) return J({ erro: "id_invalido" }, 400);
          const nome = cut(b.nome, 80),
            t = parseInt(b.total, 10),
            v = Number(b.valor),
            servico = cut(b.servico, 80);
          if (!nome || !Number.isInteger(t) || t < 1 || t > 100 || !Number.isFinite(v) || v < 0 || v > 1000000)
            return J({ erro: "dados_do_pacote_invalidos" }, 400);
          const atual = await db.prepare("SELECT id,status FROM pacotes WHERE id=?").bind(id).first();
          if (!atual) return J({ erro: "pacote_nao_encontrado" }, 404);
          if (atual.status && atual.status !== "aguardando_pagamento")
            return J({ erro: "pacote_so_editavel_antes_do_pagamento" }, 409);
          const uso = await db.prepare("SELECT COUNT(*) n FROM sessoes WHERE pacote_id=?").bind(id).first();
          if (t < Number(uso && uso.n)) return J({ erro: "quantidade_menor_que_sessoes_utilizadas" }, 409);
          const r = await db
            .prepare("UPDATE pacotes SET nome=?,total=?,valor=?,servico=? WHERE id=?")
            .bind(nome, t, v, servico, id)
            .run();
          if (!(r.meta && r.meta.changes)) return J({ erro: "pacote_nao_atualizado" }, 500);
          await db
            .prepare(
              "UPDATE lancamentos SET descricao=?,valor=?,sessoes=?,atualizado=? WHERE pacote_id=? AND tipo='pacote' AND status<>'pago'"
            )
            .bind(
              "Pacote: " +
                nome +
                " — " +
                plural(t, "sessão", "sessões") +
                (servico ? " · " + (NOMES[servico] || servico) : ""),
              v,
              t,
              Date.now(),
              id
            )
            .run();
          return J({ ok: 1 });
        }
        let pid = Number(b.paciente_id),
          t = parseInt(b.total, 10),
          valor = Number(b.valor || 0),
          nome = cut(b.nome, 80),
          servico = cut(b.servico, 80),
          validade = Math.max(0, Math.min(730, parseInt(b.validade, 10) || 0)),
          plano = "",
          avulso = PRECOS[servico] || 0;
        if (
          !Number.isSafeInteger(pid) ||
          pid <= 0 ||
          !(await db.prepare("SELECT id FROM pacientes WHERE id=?").bind(pid).first())
        )
          return J({ erro: "paciente_invalido" }, 400);
        /* V30: criação manual na ficha pode partir do catálogo (copia preço, sessões e validade). */
        if (b.item) {
          const it = (await catalogo()).find((x) => x.id === String(b.item));
          if (!it) return J({ erro: "item_invalido" }, 400);
          nome = nome || it.nome;
          t = it.sessoes;
          valor = Number.isFinite(Number(b.valor)) && b.valor !== "" && b.valor != null ? Number(b.valor) : it.valor;
          servico = it.servico;
          validade = it.validade;
          plano = it.plano;
          avulso = it.avulso;
        }
        if (
          !nome ||
          !Number.isInteger(t) ||
          t < 1 ||
          t > 100 ||
          !Number.isFinite(valor) ||
          valor < 0 ||
          valor > 1000000
        )
          return J({ erro: "dados_do_pacote_invalidos" }, 400);
        /* Sem item do catálogo, a criação manual continua exatamente como antes (pacote livre). Com item, segue a máquina de estados. */
        const novo = !!b.item,
          criado = Date.now(),
          r = await db
            .prepare(
              "INSERT INTO pacotes(paciente_id,criado,nome,total,valor,ativo,servico,status,validade,avulso,plano) VALUES(?,?,?,?,?,1,?,?,?,?,?)"
            )
            .bind(pid, criado, nome, t, valor, servico, novo ? "aguardando_pagamento" : "", validade, avulso, plano)
            .run(),
          packId = Number(r.meta && r.meta.last_row_id) || 0;
        try {
          await db
            .prepare(
              "INSERT INTO lancamentos(paciente_id,criado,descricao,tipo,valor,status,pacote_id,servico,sessoes,referencia,origem,atualizado) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)"
            )
            .bind(
              pid,
              criado,
              "Pacote: " +
                nome +
                " — " +
                plural(t, "sessão", "sessões") +
                (servico ? " · " + (NOMES[servico] || servico) : ""),
              "pacote",
              valor,
              novo && !(valor > 0) ? "pago" : "pendente",
              packId,
              novo ? servico : nome,
              t,
              "pacote:" + packId,
              "administracao",
              criado
            )
            .run();
        } catch (e) {
          await db.prepare("DELETE FROM pacotes WHERE id=?").bind(packId).run();
          throw e;
        }
        await pkHist(
          packId,
          "admin",
          "criado",
          "Criado na ficha · " + nome + " · " + plural(t, "sessão", "sessões") + " · " + reais(valor)
        );
        if (novo && !(valor > 0)) await pkSync(packId, "admin");
        return J({ ok: 1, id: packId });
      }
      if (p === "/api/admin/sessao" && m === "POST") {
        const b = await body();
        if (!b) return J({ erro: "dados invalidos" }, 400);
        if (b.apagar) {
          const id = Number(b.id);
          if (!Number.isSafeInteger(id) || id <= 0) return J({ erro: "id" }, 400);
          const s0 = await db.prepare("SELECT pacote_id FROM sessoes WHERE id=?").bind(id).first();
          const r = await db.prepare("DELETE FROM sessoes WHERE id=?").bind(id).run();
          if (!r.meta.changes) return J({ erro: "sessao nao encontrada" }, 404);
          await db
            .prepare("DELETE FROM lancamentos WHERE referencia=?")
            .bind("sessao:" + id)
            .run();
          /* V40: a sessão excluída volta ao saldo; se o pacote tinha sido dado como concluído, ele volta a ficar ativo (ou vencido, se a validade já passou). */
          if (s0 && s0.pacote_id) {
            const k = pkVer(await pkLer(Number(s0.pacote_id)));
            if (k && k.status === "concluido" && k.consumidas < Number(k.total)) {
              const para = k.vence && k.vence < dia ? "vencido" : "ativo";
              const u = await db
                .prepare("UPDATE pacotes SET status=? WHERE id=? AND status='concluido'")
                .bind(para, k.id)
                .run();
              if (u.meta && u.meta.changes)
                await pkHist(
                  k.id,
                  "admin",
                  "status",
                  (PKST[para] || para) + " · atendimento excluído, a sessão voltou ao saldo"
                );
            }
          }
          return J({ ok: 1, apagada: 1 });
        }
        if (b.id) {
          const id = Number(b.id);
          if (!Number.isSafeInteger(id) || id <= 0) return J({ erro: "id" }, 400);
          const r = await db
            .prepare("UPDATE sessoes SET pago=? WHERE id=?")
            .bind(b.pago ? 1 : 0, id)
            .run();
          if (!r.meta.changes) return J({ erro: "sessao nao encontrada" }, 404);
          const ss = await db.prepare("SELECT id,pago,lead_id FROM sessoes WHERE id=?").bind(id).first();
          await db
            .prepare("UPDATE lancamentos SET status=?,atualizado=? WHERE referencia=?")
            .bind(ss.pago ? "pago" : "pendente", Date.now(), "sessao:" + id)
            .run();
          /* V40: atendimento que veio de um pedido do site: a cobrança do pedido acompanha (antes a ficha dizia "Pago" e o Financeiro e a Área do Paciente continuavam "a pagar"). */
          if (ss.pago && ss.lead_id) {
            const lc = await db
              .prepare(
                "SELECT id,paciente_id,valor,descricao FROM lancamentos WHERE referencia=? AND status IN ('pendente','comprovante_enviado')"
              )
              .bind("lead:" + ss.lead_id)
              .first();
            if (lc) {
              await db
                .prepare(
                  "UPDATE lancamentos SET status='pago',atualizado=? WHERE id=? AND status IN ('pendente','comprovante_enviado')"
                )
                .bind(Date.now(), lc.id)
                .run();
              await avisar(
                lc.paciente_id,
                null,
                "Pagamento de " +
                  reais(lc.valor) +
                  " confirmado pela Yasmim (" +
                  String(lc.descricao || "").split(" – ")[0] +
                  "). Obrigada!"
              );
            }
          }
          return J({ ok: 1 });
        }
        const pid = Number(b.paciente_id),
          d = /^\d{4}-\d{2}-\d{2}$/.test(b.data) ? b.data : dia;
        if (
          !Number.isSafeInteger(pid) ||
          pid <= 0 ||
          !(await db.prepare("SELECT id FROM pacientes WHERE id=?").bind(pid).first())
        )
          return J({ erro: "paciente" }, 400);
        if (b.pacote_id) {
          const pkx = pkVer(await pkLer(Number(b.pacote_id)));
          if (pkx && pkx.status) {
            if (Number(pkx.paciente_id) !== pid) return J({ erro: "pacote_inativo_ou_invalido" }, 400);
            if (!["ativo", "vencido"].includes(pkx.status)) return J({ erro: "pacote_nao_ativo" }, 409);
            if (pkx.saldo <= 0) return J({ erro: "pacote_sem_sessoes" }, 409);
          } else {
            const pack = await db
              .prepare("SELECT id,total,ativo,servico FROM pacotes WHERE id=? AND paciente_id=?")
              .bind(Number(b.pacote_id), pid)
              .first();
            if (!pack || Number(pack.ativo) !== 1) return J({ erro: "pacote_inativo_ou_invalido" }, 400);
            if (pack.servico && pack.servico !== cut(b.servico, 80))
              return J({ erro: "pacote_nao_cobre_servico" }, 409);
            const pg = await db
              .prepare("SELECT status FROM lancamentos WHERE pacote_id=? AND tipo='pacote' ORDER BY id DESC LIMIT 1")
              .bind(Number(b.pacote_id))
              .first();
            if (pg && !["pago", "sem_status"].includes(pg.status)) return J({ erro: "pacote_pendente_pagamento" }, 409);
            const used = await db
              .prepare("SELECT COUNT(*) n FROM sessoes WHERE pacote_id=?")
              .bind(Number(b.pacote_id))
              .first();
            if (Number(used && used.n) >= Number(pack.total)) return J({ erro: "pacote_sem_sessoes" }, 409);
          }
        }
        const serv = cut(b.servico, 80),
          val = Math.max(0, Math.min(1000000, +b.valor || 0)),
          now = Date.now(),
          sess = await db
            .prepare("INSERT INTO sessoes(paciente_id,pacote_id,data,servico,valor,pago,criado) VALUES(?,?,?,?,?,?,?)")
            .bind(pid, b.pacote_id ? Number(b.pacote_id) : null, d, serv, val, b.pago ? 1 : 0, now)
            .run();
        if (b.pacote_id) await posConsumo(Number(b.pacote_id));
        if (!b.pacote_id) {
          await db
            .prepare(
              "INSERT INTO lancamentos(paciente_id,criado,descricao,tipo,valor,status,servico,sessoes,referencia,origem,atualizado) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(referencia) DO NOTHING"
            )
            .bind(
              pid,
              now,
              "Sessão avulsa — " + (NOMES[serv] || serv),
              "avulso",
              val,
              b.pago ? "pago" : "pendente",
              serv,
              1,
              "sessao:" + sess.meta.last_row_id,
              "administracao",
              now
            )
            .run();
        }
        return J({ ok: 1, id: sess.meta.last_row_id });
      }
      if (p === "/api/admin/lancamento" && m === "POST") {
        const b = await body();
        if (!b) return J({ erro: "dados_invalidos" }, 400);
        const id = Number(b.id);
        if (b.criar) {
          const pid = Number(b.paciente_id),
            valor = Number(b.valor),
            descricao = cut(b.descricao, 180),
            tipo = cut(b.tipo || "avulso", 30),
            qtd = Math.max(0, Math.min(100, Number(b.sessoes) || 0));
          if (
            !Number.isSafeInteger(pid) ||
            pid <= 0 ||
            !(await db.prepare("SELECT id FROM pacientes WHERE id=?").bind(pid).first()) ||
            !descricao ||
            !Number.isFinite(valor) ||
            valor < 0 ||
            valor > 1000000
          )
            return J({ erro: "dados_lancamento_invalidos" }, 400);
          const r = await db
            .prepare(
              "INSERT INTO lancamentos(paciente_id,criado,descricao,tipo,valor,status,pacote_id,servico,sessoes,referencia,origem,forma_pagamento,atualizado) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)"
            )
            .bind(
              pid,
              Date.now(),
              descricao,
              tipo,
              valor,
              b.pago ? "pago" : "pendente",
              Number(b.pacote_id) || null,
              cut(b.servico, 80),
              qtd,
              "manual:" + token(),
              "administracao",
              cut(b.forma_pagamento, 40),
              Date.now()
            )
            .run();
          return J({ ok: 1, id: r.meta.last_row_id });
        }
        if (!Number.isSafeInteger(id) || id <= 0) return J({ erro: "id_invalido" }, 400);
        const item = await db
          .prepare("SELECT id,paciente_id,referencia,tipo,status,pacote_id FROM lancamentos WHERE id=?")
          .bind(id)
          .first();
        if (!item) return J({ erro: "lancamento_nao_encontrado" }, 404);
        if (b.apagar) {
          if (item.status === "incluido_no_pacote") return J({ erro: "registro_automatico_do_pacote" }, 409);
          if (item.tipo === "pacote" && item.pacote_id) {
            const pk = await db.prepare("SELECT ativo FROM pacotes WHERE id=?").bind(Number(item.pacote_id)).first();
            if (pk && Number(pk.ativo) === 1) return J({ erro: "lancamento_de_pacote_ativo" }, 409);
          }
          if (item.status === "pago" && b.confirmar_pago !== true)
            return J({ erro: "confirme_exclusao_de_pagamento" }, 409);
          {
            const soltar = await chavesDe("lancamento_id=?", id);
            await db.batch([
              db.prepare("DELETE FROM comprovantes WHERE lancamento_id=?").bind(id),
              db.prepare("DELETE FROM lancamentos WHERE id=?").bind(id)
            ]);
            await soltarArq(soltar);
          }
          return J({ ok: 1, apagado: 1 });
        }
        /* V30: aprovar ou recusar o comprovante enviado pelo paciente. Um comprovante pode quitar várias cobranças (mesmo lote). */
        if (b.acao === "aprovar" || b.acao === "recusar") {
          const cp = await db
            .prepare(
              "SELECT lote FROM comprovantes WHERE lancamento_id=? AND enviado_por='paciente' ORDER BY id DESC LIMIT 1"
            )
            .bind(id)
            .first();
          const ids =
            cp && cp.lote
              ? (
                  await db.prepare("SELECT DISTINCT lancamento_id i FROM comprovantes WHERE lote=?").bind(cp.lote).all()
                ).results.map((x) => x.i)
              : [id];
          const alvo = (
            await db
              .prepare(
                "SELECT id,paciente_id,tipo,pacote_id,valor,descricao,referencia FROM lancamentos WHERE id IN (" +
                  ids.map(() => "?").join(",") +
                  ") AND status='comprovante_enviado'"
              )
              .bind(...ids)
              .all()
          ).results;
          if (!alvo.length) return J({ erro: "transicao_invalida" }, 409);
          const motivo = cut(b.motivo, 200),
            agora = Date.now(),
            para = b.acao === "aprovar" ? "pago" : "pendente";
          await db.batch(
            alvo.map((x) =>
              db
                .prepare(
                  "UPDATE lancamentos SET status=?,motivo=?,forma_pagamento=CASE WHEN ?='pago' THEN 'Pix' ELSE forma_pagamento END,atualizado=? WHERE id=? AND status='comprovante_enviado'"
                )
                .bind(para, b.acao === "recusar" ? motivo : "", para, agora, x.id)
            )
          );
          for (const x of alvo) {
            const ref = String(x.referencia || "");
            if (para === "pago") {
              if (/^lead:\d+$/.test(ref))
                await db
                  .prepare("UPDATE sessoes SET pago=1 WHERE lead_id=?")
                  .bind(Number(ref.slice(5)))
                  .run();
              else if (/^sessao:\d+$/.test(ref))
                await db
                  .prepare("UPDATE sessoes SET pago=1 WHERE id=?")
                  .bind(Number(ref.slice(7)))
                  .run();
            }
            if (x.tipo === "pacote" && x.pacote_id) await pkSync(x.pacote_id, "admin");
          }
          const tot = alvo.reduce((a, x) => a + Number(x.valor || 0), 0),
            pac = alvo[0].paciente_id;
          if (para === "pago")
            await avisar(pac, null, "Pagamento de " + reais(tot) + " confirmado pela Yasmim. Obrigada!");
          else
            await avisar(
              pac,
              null,
              "O comprovante de " +
                reais(tot) +
                " não foi aceito" +
                (motivo ? ": " + motivo : "") +
                ". Confira e envie de novo na Área do paciente."
            );
          return J({ ok: 1, itens: alvo.length, status: para });
        }
        const status = ["pendente", "comprovante_enviado", "pago", "cancelado", "estornado"].includes(b.status)
          ? b.status
          : "";
        if (!status) return J({ erro: "status_invalido" }, 400);
        /* V30: máquina de estados do lançamento. */
        if (status !== item.status && !(LZ[item.status] || []).includes(status))
          return J({ erro: "transicao_invalida", de: item.status, para: status }, 409);
        if (item.tipo === "pacote" && item.pacote_id && item.status === "pago" && status === "pendente") {
          const k = pkVer(await pkLer(item.pacote_id));
          if (k && k.status && (k.consumidas > 0 || !["ativo"].includes(k.status)))
            return J({ erro: "pacote_ja_em_uso" }, 409);
          if (k && k.status === "ativo") {
            await db
              .prepare(
                "UPDATE pacotes SET status='aguardando_pagamento',vence='',pago_em=0 WHERE id=? AND status='ativo'"
              )
              .bind(item.pacote_id)
              .run();
            await pkHist(item.pacote_id, "admin", "status", "Aguardando pagamento · confirmação desfeita");
          }
        }
        if (status === "estornado" && item.tipo === "pacote") return J({ erro: "use_encerrar_com_devolucao" }, 409);
        await db
          .prepare(
            "UPDATE lancamentos SET status=?,forma_pagamento=CASE WHEN ?<>'' THEN ? ELSE forma_pagamento END,atualizado=? WHERE id=?"
          )
          .bind(status, cut(b.forma_pagamento, 40), cut(b.forma_pagamento, 40), Date.now(), id)
          .run();
        if (status === "pago" && item.status !== "pago" && item.paciente_id) {
          const vv = await db.prepare("SELECT valor,descricao FROM lancamentos WHERE id=?").bind(id).first();
          await avisar(
            item.paciente_id,
            null,
            "Pagamento de " +
              reais(vv && vv.valor) +
              " confirmado pela Yasmim (" +
              String((vv && vv.descricao) || "").split(" – ")[0] +
              "). Obrigada!"
          );
        }
        if (item.tipo === "pacote" && item.pacote_id) await pkSync(item.pacote_id, "admin");
        const ref = String(item.referencia || ""),
          pago = status === "pago" ? 1 : 0;
        if (/^lead:\d+$/.test(ref))
          await db
            .prepare("UPDATE sessoes SET pago=? WHERE lead_id=?")
            .bind(pago, Number(ref.slice(5)))
            .run();
        else if (/^sessao:\d+$/.test(ref))
          await db
            .prepare("UPDATE sessoes SET pago=? WHERE id=?")
            .bind(pago, Number(ref.slice(7)))
            .run();
        return J({ ok: 1 });
      }
      if (p === "/api/admin/comprovante" && m === "POST") {
        if (!sameOrigin()) return J({ erro: "requisicao_invalida" }, 403);
        {
          const lo = lenOk(req);
          if (lo) return J({ erro: lo === 411 ? "tamanho_obrigatorio" : "arquivo_muito_grande" }, lo);
        }
        const f = await req.formData(),
          id = Number(f.get("lancamento_id")),
          file = f.get("arquivo");
        if (!Number.isSafeInteger(id) || id <= 0 || !file || typeof file.arrayBuffer !== "function")
          return J({ erro: "arquivo_ou_lancamento_invalido" }, 400);
        const lanc = await db
          .prepare("SELECT id,paciente_id,status,referencia,tipo,pacote_id FROM lancamentos WHERE id=?")
          .bind(id)
          .first();
        if (!lanc) return J({ erro: "lancamento_nao_encontrado" }, 404);
        if (lanc.status !== "pago" && !(LZ[lanc.status] || []).includes("pago"))
          return J({ erro: "transicao_invalida" }, 409);
        const mime = String(file.type || "").toLowerCase(),
          allowed = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
        if (!allowed.includes(mime) || file.size > 900000 || file.size < 1)
          return J({ erro: "arquivo_invalido_limite_900kb_pdf_ou_imagem" }, 400);
        const bytes = new Uint8Array(await file.arrayBuffer()),
          name = cut(file.name || "comprovante", 120) || "comprovante";
        if (!validProof(bytes, mime)) return J({ erro: "conteudo_do_arquivo_invalido" }, 400);
        {
          const chave = await guardaArq(lanc.paciente_id, bytes, mime);
          try {
            await db
              .prepare(
                "INSERT INTO comprovantes(lancamento_id,paciente_id,nome,mime,tamanho,arquivo,arquivo_b64,enviado_por,criado,chave) VALUES(?,?,?,?,?,X'',?,?,?,?)"
              )
              .bind(
                id,
                lanc.paciente_id,
                name,
                mime,
                bytes.length,
                chave ? "" : toB64(bytes),
                "administracao",
                Date.now(),
                chave
              )
              .run();
          } catch (e) {
            if (chave) await soltarArq([chave]);
            throw e;
          }
        }
        await db.prepare("UPDATE lancamentos SET status='pago',atualizado=? WHERE id=?").bind(Date.now(), id).run();
        const ref = String(lanc.referencia || "");
        if (/^lead:\d+$/.test(ref))
          await db
            .prepare("UPDATE sessoes SET pago=1 WHERE lead_id=?")
            .bind(Number(ref.slice(5)))
            .run();
        else if (/^sessao:\d+$/.test(ref))
          await db
            .prepare("UPDATE sessoes SET pago=1 WHERE id=?")
            .bind(Number(ref.slice(7)))
            .run();
        if (lanc.tipo === "pacote" && lanc.pacote_id) await pkSync(lanc.pacote_id, "admin");
        return J({ ok: 1 });
      }
      const adminFile = p.match(/^\/api\/admin\/comprovante\/(\d+)$/);
      if (adminFile && m === "GET") {
        const fid = Number(adminFile[1]),
          file = await db
            .prepare("SELECT nome,mime,arquivo,arquivo_b64,chave FROM comprovantes WHERE id=?")
            .bind(fid)
            .first();
        if (!file) return J({ erro: "comprovante_nao_encontrado" }, 404);
        const bytes = await lerProva(file);
        if (!bytes) return J({ erro: "arquivo_ilegivel_peca_para_anexar_novamente" }, 422);
        return fileResp(file, bytes, url.searchParams.get("baixar") === "1", true);
      }
      if (p === "/api/admin/agenda-celular" && m === "POST") {
        const b = await body();
        if (!b) return J({ erro: "dados invalidos" }, 400);
        if (b.desligar) {
          await db.prepare("DELETE FROM config WHERE k='agenda_ics'").run();
          return J({ ok: 1, link: "" });
        }
        const t = token();
        await db
          .prepare("INSERT INTO config(k,v) VALUES('agenda_ics',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v")
          .bind(JSON.stringify({ t }))
          .run();
        return J({ ok: 1, link: url.origin + "/api/agenda-celular/" + t + ".ics" });
      }
      /* V38 — Ficha de saúde: só a Yasmim preenche e lê, pelo painel. Dado sensível (LGPD art. 11): exige a marcação de que o paciente
     autorizou o registro; é lida uma por vez (nunca vai na lista geral) e pode ser apagada a pedido do paciente. O paciente não vê. */
      if (p === "/api/admin/ficha" && m === "POST") {
        const b = await body();
        if (!b) return J({ erro: "dados_invalidos" }, 400);
        const id = Number(b.paciente_id);
        if (!Number.isSafeInteger(id) || id <= 0) return J({ erro: "paciente_invalido" }, 400);
        if (b.acao === "apagar") {
          await db.prepare("DELETE FROM fichas_saude WHERE paciente_id=?").bind(id).run();
          return J({ ok: 1 });
        }
        if (b.acao === "salvar") {
          if (b.aceite !== true) return J({ erro: "consentimento" }, 400);
          if (!(await db.prepare("SELECT 1 FROM pacientes WHERE id=?").bind(id).first()))
            return J({ erro: "paciente_nao_encontrado" }, 404);
          const f = fichaLimpa(b),
            now = Date.now();
          await db
            .prepare(
              "INSERT INTO fichas_saude(paciente_id,dados,aceite,criado,atualizado) VALUES(?,?,1,?,?) ON CONFLICT(paciente_id) DO UPDATE SET dados=excluded.dados,aceite=1,atualizado=excluded.atualizado"
            )
            .bind(id, JSON.stringify(f), now, now)
            .run();
          return J({ ok: 1, atualizado: now });
        }
        const r = await db
          .prepare("SELECT dados,criado,atualizado FROM fichas_saude WHERE paciente_id=?")
          .bind(id)
          .first();
        if (!r) return J({ ficha: null });
        let d = {};
        try {
          d = JSON.parse(r.dados);
        } catch (e) {}
        const x = J({ ficha: { dados: d, criado: r.criado, atualizado: r.atualizado } });
        x.headers.set("Cache-Control", "no-store");
        return x;
      }
      if (p === "/api/admin/espera" && m === "POST") {
        const b = await body();
        if (!b) return J({ erro: "dados_invalidos" }, 400);
        const id = Number(b.id);
        if (!Number.isSafeInteger(id) || id <= 0) return J({ erro: "id" }, 400);
        const st = { remover: "removido", agendou: "agendou" }[b.acao];
        if (!st) return J({ erro: "acao_invalida" }, 400);
        await db.prepare("UPDATE lista_espera SET status=?,atualizado=? WHERE id=?").bind(st, Date.now(), id).run();
        return J({ ok: 1 });
      }
      /* V38 — Link de avaliação do Google (perfil da empresa). Vazio desliga. */
      if (p === "/api/admin/google" && m === "POST") {
        const b = await body();
        if (!b) return J({ erro: "dados_invalidos" }, 400);
        const u = String(b.url || "").trim();
        if (u && !googleOk(u)) return J({ erro: "link_invalido" }, 400);
        await db
          .prepare("INSERT INTO config(k,v) VALUES('google_avaliar',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v")
          .bind(JSON.stringify(u))
          .run();
        return J({ ok: 1 });
      }
      if (p === "/api/admin/pix" && m === "POST") {
        const b = await body();
        if (!b) return J({ erro: "dados invalidos" }, 400);
        const chave = cut(b.chave, 100).trim(),
          nome = cut(b.nome, 60).trim();
        if (!chave || !nome) return J({ erro: "chave_ou_nome" }, 400);
        if (chave.length < 5 || chave.length > 100) return J({ erro: "chave_invalida" }, 400);
        if (
          !(
            /^\+55\d{10,11}$/.test(chave) ||
            /^\d{11}$/.test(chave) ||
            /^\d{14}$/.test(chave) ||
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(chave) ||
            /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(chave)
          )
        )
          return J({ erro: "chave_invalida" }, 400);
        await db
          .prepare("INSERT INTO config(k,v) VALUES('pix',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v")
          .bind(JSON.stringify({ chave, nome }))
          .run();
        return J({ ok: 1 });
      }
      return J({ erro: "nao encontrado" }, 404);
    } catch (e) {
      console.error("Worker request failed", e);
      return J({ erro: "servico temporariamente indisponivel" }, 503);
    }
  }
};
