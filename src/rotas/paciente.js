import { J } from "../base/resposta.js";
import { hx, sha, igual, hmac, token, passHash } from "../base/cripto.js";
import { pckSet, pckClr } from "../base/sessao.js";
import { lenOk } from "../base/rede.js";
import { toB64, fileResp, validProof } from "../base/arquivos.js";
import { passkeyEntrar, passkeyConta } from "./passkey.js";
import { cfg, cut, ATIVO, PRECOS, googleOk, NOMES } from "../base/regras.js";
import { cancelarCobrancas } from "../servicos/cobrancas.js";
import { bloqueioCancelarPaciente, bloqueioCancelarPacote } from "../regras/pedido.js";

/* Rotas da Área do Paciente. Devolve uma resposta, ou nada para seguir às próximas rotas. */
export async function paciente(c) {
  const {
    req,
    env,
    ctx,
    url,
    p,
    m,
    db,
    guardaArq,
    lerProva,
    soltarArq,
    body,
    dia,
    rate,
    slotMs,
    validDia,
    validHora,
    hmin,
    agCfg,
    hist,
    varrer,
    inicioLead,
    lembrar,
    vapid,
    PUSH_HOSTS,
    avisar,
    avisarYasmim,
    primeiroNome,
    saiuEspera,
    quandoTxt,
    hojeR,
    catalogo,
    snapDe,
    CONS,
    RES,
    pkVer,
    pkSync,
    posConsumo,
    varrerPacotes,
    cancelarPacote,
    sameOrigin,
    jsonPost
  } = c;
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
  /* V65: entrar na Área do Paciente com passkey (sem digitar WhatsApp e senha). */
  /* V70: impressão da senha atual da paciente (muda quando ela troca a senha ou a Yasmim redefine) */
  const marcaPaciente = async (id) => {
    const ct = await db.prepare("SELECT senha_hash FROM portal_contas WHERE paciente_id=?").bind(id).first();
    return ct && ct.senha_hash ? hx(await sha("pk-marca|" + ct.senha_hash)).slice(0, 32) : "";
  };
  const pkE = await passkeyEntrar(
    c,
    "paciente",
    async (dono) => {
      const st = token(),
        exp = Date.now() + 8 * 3600000;
      await db
        .prepare("INSERT INTO portal_sessoes(paciente_id,token_hash,expira,criado) VALUES(?,?,?,?)")
        .bind(Number(dono.slice(2)), hx(await sha(st)), exp, Date.now())
        .run();
      const pc = await db
        .prepare("SELECT nome FROM pacientes WHERE id=?")
        .bind(Number(dono.slice(2)))
        .first();
      return J({ ok: 1, nome: String((pc && pc.nome) || "") }, 200, { "Set-Cookie": pckSet(st, 8 * 3600000) });
    },
    async (dono) => {
      const id = Number(String(dono).slice(2));
      if (!/^p:\d+$/.test(dono) || !Number.isSafeInteger(id)) return false;
      return !!(await db.prepare("SELECT paciente_id FROM portal_contas WHERE paciente_id=?").bind(id).first());
    },
    (dono) => marcaPaciente(Number(String(dono).slice(2)))
  );
  if (pkE) return pkE;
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
    if (p === "/api/paciente/passkeys" || p.startsWith("/api/paciente/passkey/")) {
      if (m === "POST" && !jsonPost()) return J({ erro: "requisicao_invalida" }, 403);
      const pc = await db.prepare("SELECT nome,whatsapp FROM pacientes WHERE id=?").bind(pid).first();
      const pt = String((pc && pc.nome) || "Paciente")
          .trim()
          .split(/\s+/),
        fim = String((pc && pc.whatsapp) || "")
          .replace(/\D/g, "")
          .slice(-4);
      /* aparece na lista do celular: com inicial do sobrenome e final do WhatsApp, duas pessoas no mesmo aparelho não se confundem */
      const nm =
        pt[0] +
        (pt.length > 1 ? " " + pt[pt.length - 1][0] + "." : "") +
        (fim ? " · final " + fim : "") +
        " - Área do Paciente";
      const pkC = await passkeyConta(c, "paciente", "p:" + pid, nm, {
        conferir: async (senha) => {
          const ct = await db
            .prepare("SELECT salt,senha_hash FROM portal_contas WHERE paciente_id=?")
            .bind(pid)
            .first();
          return !!ct && (await igual(await passHash(senha, ct.salt), ct.senha_hash));
        },
        marca: () => marcaPaciente(pid)
      });
      if (pkC) return pkC;
    }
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
      ctx.waitUntil(
        avisarYasmim("Lista de espera: " + primeiroNome(pc.nome) + " · " + (NOMES[sv] || sv || "qualquer atendimento"))
      );
      return J({ ok: 1 });
    }
    /* V38 — Avaliação depois do atendimento: só de um atendimento concluído do próprio paciente, uma por atendimento.
       Entra para aprovação da Yasmim, como as do site. Com nota 4 ou 5 e o link do Google salvo, a tela oferece avaliar lá também. */
    if (p === "/api/paciente/avaliacao" && m === "POST") {
      if (!jsonPost()) return J({ erro: "requisicao_invalida" }, 403);
      if (!(await rate("portal_avaliacao", 6, 3600000))) return J({ erro: "limite" }, 429, { "Retry-After": "3600" });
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
      const k = await db.prepare("SELECT id,status FROM pacotes WHERE id=? AND paciente_id=?").bind(id, pid).first();
      if (!k) return J({ erro: "pacote_nao_encontrado" }, 404);
      if (b.acao !== "cancelar") return J({ erro: "acao_invalida" }, 400);
      {
        const usadas = await db.prepare("SELECT COUNT(*) n FROM sessoes WHERE pacote_id=?").bind(id).first();
        const bloqueio = bloqueioCancelarPacote(k, Number(usadas && usadas.n) || 0);
        if (bloqueio) return J({ erro: bloqueio }, 409);
      }
      const r = await cancelarPacote(id, "paciente", "cancelado pelo paciente antes do pagamento");
      return r === 200 ? J({ ok: 1 }) : J({ erro: "transicao_invalida" }, r);
    }
    if (p === "/api/paciente/agendar" && m === "POST") {
      if (!jsonPost() || !(await rate("portal_booking", 5, 3600000))) return J({ erro: "limite_de_solicitacoes" }, 429);
      const b = await body();
      if (!b) return J({ erro: "dados_invalidos" }, 400);
      const pessoas = Number(b.pessoas) === 2 ? 2 : 1,
        pessoa2 = pessoas === 2 ? cut(b.pessoa2, 80) : "";
      if (pessoas === 2 && !pessoa2) return J({ erro: "pessoa2" }, 400);
      if (pessoas === 2 && (b.pacote || b.pacote_id)) return J({ erro: "pacote_uma_pessoa" }, 400);
      if (b.data && !validDia(String(b.data))) return J({ erro: "data_invalida" }, 400);
      let servico = cut(b.servico, 80),
        turnoBase = cut(b.turno, 20),
        obs = cut(b.obs, 400),
        data = b.data && validDia(String(b.data)) ? String(b.data) : "",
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
      if (!servico || !turnoBase || !data || data < dia) return J({ erro: "informe_servico_data_turno_validos" }, 400);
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
          .prepare("SELECT id,nome,total,valor,ativo,servico,status,vence FROM pacotes WHERE id=? AND paciente_id=?")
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
          if (pg && !["pago", "sem_status"].includes(pg.status)) return J({ erro: "pacote_pendente_pagamento" }, 409);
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
        if (slotMs(hz.dia, hz.hora) - now < c2.antecedencia_h * 3600e3) return J({ erro: "horario_indisponivel" }, 409);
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
      {
        let pk = pacoteId ? " · sessão do pacote" : "";
        try {
          if (pacSnap) pk = " · pacote " + (JSON.parse(pacSnap).nome || "");
        } catch (e) {}
        ctx.waitUntil(
          avisarYasmim(
            "Novo pedido (Área do Paciente): " +
              primeiroNome(paciente.nome) +
              " · " +
              (NOMES[servico] || servico) +
              (pessoas === 2 ? " · 2 pessoas" : "") +
              pk +
              " · " +
              (hz ? quandoTxt({ hdia: hz.dia, hhora: hz.hora }) : turno)
          )
        );
      }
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
      /* V51: envio fora do formato de arquivo é pedido inválido (400), não falha do servidor */
      const f = await req.formData().catch(() => null);
      if (!f) return J({ erro: "arquivo_ou_lancamento_invalido" }, 400);
      const id = Number(f.get("lancamento_id")),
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
          .prepare("SELECT id,status,referencia,tipo,pacote_id,valor FROM lancamentos WHERE id=? AND paciente_id=?")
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
      ctx.waitUntil(
        (async () => {
          const pn = await db.prepare("SELECT nome FROM pacientes WHERE id=?").bind(pid).first(),
            tot = lancs.reduce((a, x) => a + (Number(x.valor) || 0), 0);
          await avisarYasmim(
            "Comprovante recebido: " +
              primeiroNome(pn && pn.nome) +
              (tot > 0 ? " · R$ " + tot.toLocaleString("pt-BR", { minimumFractionDigits: 2 }) : "") +
              ". Confira no Financeiro."
          );
        })().catch(() => {})
      );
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
      {
        const bloqueio = bloqueioCancelarPaciente(item, inicioLead(item), Date.now());
        if (bloqueio) return J({ erro: bloqueio }, 409);
      }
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
      /* V67: pacote com sessão já feita não é cancelado junto (a cobrança dele continua valendo) */
      if (pkPre && pkPre.lead_id === id && ["aguardando_pagamento", "em_conferencia"].includes(pkPre.status)) {
        const usadas = await db.prepare("SELECT COUNT(*) n FROM sessoes WHERE pacote_id=?").bind(pkPre.id).first();
        if (!Number(usadas && usadas.n)) await cancelarPacote(pkPre.id, "paciente", "pedido cancelado pelo paciente");
      }
      if (consome) await posConsumo(item.pacote_id);
      await hist(id, "paciente", "status", item.status + " → Cancelado").run();
      /* V67: só a cobrança pendente é cancelada; a que já tem comprovante fica para a Yasmim conferir (devolver ou aprovar) */
      await cancelarCobrancas(db, id).run();
      await db
        .prepare("INSERT INTO portal_eventos(paciente_id,acao,criado) VALUES(?,?,?)")
        .bind(pid, "solicitacao_cancelada", Date.now())
        .run();
      /* V67: a tela diz que a Yasmim é avisada; agora ela é mesmo (no painel e no celular, se ativou) */
      {
        const pc = await db.prepare("SELECT nome FROM pacientes WHERE id=?").bind(pid).first();
        const lx = await db.prepare("SELECT servico,hdia,hhora,agendado FROM leads WHERE id=?").bind(id).first();
        await avisarYasmim(
          "Cancelamento: " +
            primeiroNome((pc && pc.nome) || "Paciente") +
            (lx && lx.servico ? " · " + (NOMES[lx.servico] || lx.servico) : "") +
            (lx ? " · " + quandoTxt(lx) : "")
        );
      }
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
      const conta = await db.prepare("SELECT salt,senha_hash FROM portal_contas WHERE paciente_id=?").bind(pid).first();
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
      /* V70: trocar a senha cancela as passkeys (quem pegou o celular por um minuto perde o acesso) */
      await db
        .prepare("DELETE FROM passkeys WHERE area='paciente' AND dono=?")
        .bind("p:" + pid)
        .run();
      await db
        .prepare("INSERT INTO portal_eventos(paciente_id,acao,criado) VALUES(?,?,?)")
        .bind(pid, "senha_alterada", agora)
        .run();
      return J({ ok: 1 });
    }
    return J({ erro: "nao_encontrado" }, 404);
  }
}
