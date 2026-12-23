/* V65: passkeys (WebAuthn) sem biblioteca externa.
   Criar: lê o attestationObject (CBOR), confere desafio, origem, domínio e verificação do usuário (digital/rosto/PIN),
   e guarda a chave pública (JWK). Entrar: confere a assinatura com WebCrypto (ES256 ou RS256). */
import { enc, sha } from "./cripto.js";

const b64u = (b) => {
  let t = "";
  for (const x of new Uint8Array(b)) t += String.fromCharCode(x);
  return btoa(t).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const deB64u = (s) => {
  s = String(s || "");
  if (!/^[A-Za-z0-9_-]*$/.test(s) || s.length > 8192) throw new Error("b64");
  const t = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
  const o = new Uint8Array(t.length);
  for (let i = 0; i < t.length; i++) o[i] = t.charCodeAt(i);
  return o;
};

/* CBOR mínimo: inteiros, bytes, texto, listas, mapas, true/false/null. */
function cbor(buf) {
  let i = 0;
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const tam = (ai) => {
    if (ai < 24) return ai;
    if (ai === 24) return buf[i++];
    if (ai === 25) {
      const v = dv.getUint16(i);
      i += 2;
      return v;
    }
    if (ai === 26) {
      const v = dv.getUint32(i);
      i += 4;
      return v;
    }
    throw new Error("cbor");
  };
  const item = (prof) => {
    if (prof > 8 || i >= buf.length) throw new Error("cbor");
    const b = buf[i++],
      mt = b >> 5,
      ai = b & 31;
    if (mt === 7) {
      if (ai === 20) return false;
      if (ai === 21) return true;
      if (ai === 22) return null;
      throw new Error("cbor");
    }
    const n = tam(ai);
    if (mt === 0) return n;
    if (mt === 1) return -1 - n;
    if (mt === 2 || mt === 3) {
      if (i + n > buf.length) throw new Error("cbor");
      const v = buf.slice(i, i + n);
      i += n;
      return mt === 2 ? v : new TextDecoder().decode(v);
    }
    if (mt === 4) {
      const a = [];
      for (let k = 0; k < n; k++) a.push(item(prof + 1));
      return a;
    }
    if (mt === 5) {
      const m = new Map();
      for (let k = 0; k < n; k++) {
        const key = item(prof + 1);
        m.set(key, item(prof + 1));
      }
      return m;
    }
    throw new Error("cbor");
  };
  const v = item(0);
  return { v, fim: i };
}

const rpDe = (url) => String(url.hostname || "").replace(/^www\./, "");
const origemOk = (o, url) => {
  const rp = rpDe(url);
  if (url.hostname === "localhost" || url.hostname === "127.0.0.1") return o === url.origin;
  return o === "https://" + rp || o === "https://www." + rp;
};

/* Lê clientDataJSON e confere tipo, desafio e origem. Devolve o desafio (texto) ou null. */
function lerCliente(cdj, tipo, url) {
  let c;
  try {
    c = JSON.parse(new TextDecoder().decode(cdj));
  } catch (e) {
    return null;
  }
  if (!c || c.type !== tipo || typeof c.challenge !== "string" || !origemOk(c.origin, url)) return null;
  if (c.crossOrigin === true) return null;
  return c.challenge;
}

/* authenticatorData: hash do domínio (32) + flags (1) + contador (4) [+ dados da credencial] */
async function lerAuth(ad, url, criar) {
  if (!ad || ad.length < 37) return null;
  const rph = await sha(rpDe(url));
  for (let k = 0; k < 32; k++) if (ad[k] !== rph[k]) return null;
  const fl = ad[32];
  if (!(fl & 1) || !(fl & 4)) return null; /* presença e verificação do usuário (digital, rosto ou PIN) */
  const cont = new DataView(ad.buffer, ad.byteOffset + 33, 4).getUint32(0);
  if (!criar) return { cont };
  if (!(fl & 64) || ad.length < 55) return null;
  const n = (ad[53] << 8) | ad[54];
  if (n < 16 || n > 1023 || ad.length < 55 + n) return null;
  const cred = ad.slice(55, 55 + n);
  const { v: cose } = cbor(ad.slice(55 + n));
  return { cont, cred, cose };
}

function coseJwk(cose) {
  if (!(cose instanceof Map)) return null;
  const kty = cose.get(1),
    alg = cose.get(3);
  if (kty === 2 && alg === -7 && cose.get(-1) === 1) {
    const x = cose.get(-2),
      y = cose.get(-3);
    if (!(x instanceof Uint8Array) || !(y instanceof Uint8Array) || x.length !== 32 || y.length !== 32) return null;
    return { alg: -7, jwk: { kty: "EC", crv: "P-256", x: b64u(x), y: b64u(y) } };
  }
  if (kty === 3 && alg === -257) {
    const n = cose.get(-1),
      e = cose.get(-2);
    if (!(n instanceof Uint8Array) || !(e instanceof Uint8Array) || n.length < 256) return null;
    return { alg: -257, jwk: { kty: "RSA", n: b64u(n), e: b64u(e) } };
  }
  return null;
}

/* Confere o cadastro de uma passkey. Devolve { cred, chave, alg, cont, desafio } ou null. */
async function conferirCriacao(b, url) {
  try {
    const cdj = deB64u(b.clientDataJSON),
      ao = deB64u(b.attestationObject);
    const desafio = lerCliente(cdj, "webauthn.create", url);
    if (!desafio) return null;
    const { v: att } = cbor(ao);
    if (!(att instanceof Map) || !(att.get("authData") instanceof Uint8Array)) return null;
    const a = await lerAuth(att.get("authData"), url, true);
    if (!a) return null;
    if (b64u(a.cred) !== String(b.id || "")) return null;
    const k = coseJwk(a.cose);
    if (!k) return null;
    /* confere que a chave importa */
    await importar(k.jwk, k.alg);
    return { cred: b64u(a.cred), chave: JSON.stringify(k.jwk), alg: k.alg, cont: a.cont, desafio };
  } catch (e) {
    return null;
  }
}

function importar(jwk, alg) {
  return alg === -7
    ? crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"])
    : crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
}

/* Assinatura ECDSA vem em DER; o WebCrypto quer r||s (64 bytes). */
function derRaw(sig) {
  if (sig[0] !== 0x30) return null;
  let i = 2;
  const parte = () => {
    if (sig[i++] !== 0x02) return null;
    const n = sig[i++];
    let v = sig.slice(i, i + n);
    i += n;
    while (v.length > 32 && v[0] === 0) v = v.slice(1);
    if (v.length > 32) return null;
    const o = new Uint8Array(32);
    o.set(v, 32 - v.length);
    return o;
  };
  const r = parte(),
    s = parte();
  if (!r || !s) return null;
  const o = new Uint8Array(64);
  o.set(r);
  o.set(s, 32);
  return o;
}

/* Lê só o desafio de um pedido de entrada (para achar o desafio guardado antes de conferir a assinatura). */
function desafioEntrada(b, url) {
  try {
    return lerCliente(deB64u(b.clientDataJSON), "webauthn.get", url);
  } catch (e) {
    return null;
  }
}

/* Confere a entrada com uma passkey guardada {chave, alg, contador}. Devolve { cont } ou null. */
async function conferirEntrada(b, url, pk) {
  try {
    const cdj = deB64u(b.clientDataJSON),
      ad = deB64u(b.authenticatorData),
      sig = deB64u(b.signature);
    if (!lerCliente(cdj, "webauthn.get", url)) return null;
    const a = await lerAuth(ad, url, false);
    if (!a) return null;
    const ch = new Uint8Array(await crypto.subtle.digest("SHA-256", cdj)),
      dados = new Uint8Array(ad.length + 32);
    dados.set(ad);
    dados.set(ch, ad.length);
    const alg = Number(pk.alg),
      key = await importar(JSON.parse(pk.chave), alg);
    let ok;
    if (alg === -7) {
      const raw = derRaw(sig);
      ok = !!raw && (await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, raw, dados));
    } else ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, sig, dados);
    if (!ok) return null;
    /* aparelho clonado: o contador não pode voltar (passkeys sincronizadas mandam sempre 0) */
    const ant = Number(pk.contador) || 0;
    if (ant > 0 && a.cont <= ant) return null;
    return { cont: a.cont };
  } catch (e) {
    return null;
  }
}

const novoDesafio = () => b64u(crypto.getRandomValues(new Uint8Array(32)));

export { b64u, deB64u, rpDe, novoDesafio, conferirCriacao, conferirEntrada, desafioEntrada, enc };
