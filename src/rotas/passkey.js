import { J } from "../base/resposta.js";
import { hx, sha, enc } from "../base/cripto.js";
import { b64u, rpDe, novoDesafio, conferirCriacao, conferirEntrada, desafioEntrada } from "../base/passkey.js";

/* V65: rotas de passkey, iguais para o painel (area "admin") e a Área do Paciente (area "paciente").
   entrarRotas: antes do login (pedir desafio e entrar). contaRotas: depois do login (criar, listar, remover).
   abrir(dono, b) devolve a resposta com o cookie da sessão; dono é "admin" ou "p:<id do paciente>". */
const MAX_POR_DONO = 10,
  VALIDADE = 5 * 60000;

async function guardarDesafio(db, area, tipo, dono) {
  const d = novoDesafio(),
    now = Date.now();
  await db.prepare("DELETE FROM passkey_desafios WHERE expira<?").bind(now).run();
  await db
    .prepare("INSERT INTO passkey_desafios(hash,area,tipo,dono,expira) VALUES(?,?,?,?,?)")
    .bind(hx(await sha(d)), area, tipo, dono, now + VALIDADE)
    .run();
  return d;
}
/* uso único: o desafio só vale se ainda existir e for apagado agora */
async function gastarDesafio(db, d, area, tipo, dono) {
  if (!d) return false;
  const r = await db
    .prepare("DELETE FROM passkey_desafios WHERE hash=? AND area=? AND tipo=? AND dono=? AND expira>?")
    .bind(hx(await sha(d)), area, tipo, dono, Date.now())
    .run();
  return !!(r.meta && r.meta.changes === 1);
}

/* V70: "marca" = impressão da senha atual do dono. A passkey guarda a marca de quando foi criada;
   se a senha mudar, a marca muda e a passkey antiga deixa de valer. Passkey antiga sem marca ganha a marca no 1º uso. */
export async function passkeyEntrar(c, area, abrir, donoValido, marcaDe) {
  const { p, m, db, url, body, rate, jsonPost } = c;
  const base = "/api/" + area + "/passkey/";
  if (!p.startsWith(base) || m !== "POST") return null;
  if (p === base + "opcoes-entrar") {
    if (!jsonPost()) return J({ erro: "requisicao_invalida" }, 403);
    if (!(await rate(area + "_pk_desafio", 30, 60000))) return J({ erro: "muitas_tentativas" }, 429);
    return J({ desafio: await guardarDesafio(db, area, "entrar", ""), rpId: rpDe(url) });
  }
  if (p === base + "entrar") {
    if (!jsonPost()) return J({ erro: "requisicao_invalida" }, 403);
    if (!(await rate(area + "_pk_entrar", 12, 60000))) return J({ erro: "muitas_tentativas" }, 429);
    const b = await body();
    if (!b || typeof b.id !== "string" || b.id.length > 1400) return J({ erro: "passkey_invalida" }, 400);
    if (!(await gastarDesafio(db, desafioEntrada(b, url), area, "entrar", "")))
      return J({ erro: "passkey_invalida" }, 401);
    const pk = await db.prepare("SELECT * FROM passkeys WHERE cred=? AND area=?").bind(b.id, area).first();
    if (!pk) return J({ erro: "passkey_desconhecida" }, 401);
    /* trava extra contra conta trocada: o aparelho devolve a identidade gravada quando a passkey foi criada
       (área + dono). Ela precisa ser exatamente a do dono desta passkey no banco. */
    if (typeof b.userHandle !== "string" || b.userHandle !== b64u(enc.encode(area + "|" + pk.dono)))
      return J({ erro: "passkey_invalida" }, 401);
    const ok = await conferirEntrada(b, url, pk);
    if (!ok || !(await donoValido(pk.dono))) return J({ erro: "passkey_invalida" }, 401);
    const marca = await marcaDe(pk.dono);
    if (!marca || (pk.marca && pk.marca !== marca)) return J({ erro: "passkey_senha_trocada" }, 401);
    await db
      .prepare("UPDATE passkeys SET contador=?, ultimo=?, marca=? WHERE id=?")
      .bind(ok.cont, Date.now(), marca, pk.id)
      .run();
    return abrir(pk.dono, b);
  }
  return null;
}

/* V70: criar passkey pede a senha de novo (seg.conferir) e grava a marca da senha (seg.marca). */
export async function passkeyConta(c, area, dono, nomeUsuario, seg) {
  const { p, m, db, url, body, rate } = c;
  if (p === "/api/" + area + "/passkeys" && m === "GET") {
    const r = await db
      .prepare("SELECT id,nome,criado,ultimo FROM passkeys WHERE area=? AND dono=? ORDER BY id")
      .bind(area, dono)
      .all();
    return J({ passkeys: r.results || [] }, 200, { "Cache-Control": "no-store" });
  }
  const base = "/api/" + area + "/passkey/";
  if (!p.startsWith(base) || m !== "POST") return null;
  if (p === base + "opcoes-criar") {
    const bs = await body();
    const senha = String((bs && bs.senha) || "");
    if (!senha || senha.length > 128) return J({ erro: "senha_necessaria" }, 400);
    if (!(await rate(area + "_pk_senha", 6, 15 * 60000))) return J({ erro: "muitas_tentativas" }, 429);
    if (!(await seg.conferir(senha))) return J({ erro: "senha_incorreta" }, 401);
    const r = await db.prepare("SELECT cred FROM passkeys WHERE area=? AND dono=?").bind(area, dono).all();
    const ja = (r.results || []).map((x) => x.cred);
    if (ja.length >= MAX_POR_DONO) return J({ erro: "limite_de_passkeys" }, 409);
    return J({
      desafio: await guardarDesafio(db, area, "criar", dono),
      rpId: rpDe(url),
      usuario: { id: b64u(enc.encode(area + "|" + dono)), nome: nomeUsuario, exibir: nomeUsuario },
      excluir: ja
    });
  }
  if (p === base + "criar") {
    const b = await body();
    if (!b) return J({ erro: "dados_invalidos" }, 400);
    const v = await conferirCriacao(b, url);
    if (!v || !(await gastarDesafio(db, v.desafio, area, "criar", dono))) return J({ erro: "passkey_invalida" }, 400);
    const nome = String(b.nome || "")
      .replace(/[\u0000-\u001f<>]/g, "")
      .trim()
      .slice(0, 60);
    try {
      await db
        .prepare(
          "INSERT INTO passkeys(area,dono,cred,chave,alg,contador,nome,criado,marca) SELECT ?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM passkeys WHERE area=? AND dono=?)<?"
        )
        .bind(
          area,
          dono,
          v.cred,
          v.chave,
          v.alg,
          v.cont,
          nome || "Passkey",
          Date.now(),
          await seg.marca(),
          area,
          dono,
          MAX_POR_DONO
        )
        .run();
    } catch (e) {
      if (/unique|constraint/i.test(String((e && e.message) || e))) return J({ erro: "passkey_ja_cadastrada" }, 409);
      throw e;
    }
    return J({ ok: 1 });
  }
  if (p === base + "remover") {
    const b = await body();
    const id = Number(b && b.id);
    if (!Number.isSafeInteger(id) || id <= 0) return J({ erro: "id" }, 400);
    const r = await db.prepare("DELETE FROM passkeys WHERE id=? AND area=? AND dono=?").bind(id, area, dono).run();
    return r.meta && r.meta.changes ? J({ ok: 1 }) : J({ erro: "nao_encontrada" }, 404);
  }
  return null;
}
