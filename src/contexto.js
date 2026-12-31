import { token } from "./base/cripto.js";
import { ipHash } from "./base/rede.js";
import { proofBytes, validProof } from "./base/arquivos.js";
import { cfg, PRECOS, NOMES, PLANOS, CATPAD } from "./base/regras.js";
import { cancelarCobrancas, reativarCobranca, cancelarCobrancasOrfas } from "./servicos/cobrancas.js";

/* Contador do limpador de registros antigos (um por isolate). */
let cleanupTick = 0;

/* Funções que dependem do pedido (req, env, banco). Antes ficavam dentro do fetch; o código é o mesmo. */
export function criarContexto({ req, env, ctx, url, p, m, db }) {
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
  /* V71: além de existir no calendário, a data precisa estar entre 2020 e 2100 (9999-12-31 era aceita) */
  const validDia = (d) =>
    /^(20[2-9]\d|2100)-\d{2}-\d{2}$/.test(d) &&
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
    /* V67: a cobrança do pedido expirado é cancelada junto, no mesmo lote (antes ficava aberta e a paciente podia pagar por um horário já liberado) */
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
      ...ex.map((x) => hist(x.id, "sistema", "reserva_expirada", x.hdia + " " + x.hhora)),
      ...ex.map((x) => cancelarCobrancas(db, x.id, { seStatus: "Cancelado" })),
      cancelarCobrancasOrfas(db)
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
          await db.prepare("UPDATE leads SET lembrete=? WHERE id=? AND COALESCE(lembrete,0)=0").bind(-1, l.id).run();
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
        /* V71: se gravar o aviso falhar, o lembrete volta para a fila (antes ficava marcado como enviado);
           se não chegar a nenhum celular, fica marcado -2 e a Yasmim vê no painel que precisa lembrar pelo WhatsApp. */
        try {
          await avisar(
            l.paciente_id,
            l.id,
            "Lembrete: seu atendimento" +
              (l.servico ? " de " + (NOMES[l.servico] || l.servico) : "") +
              " é " +
              qd +
              " às " +
              h +
              ". Se precisar remarcar, fale com a Yasmim o quanto antes.",
            false
          );
        } catch (e) {
          await db.prepare("UPDATE leads SET lembrete=0 WHERE id=? AND lembrete=?").bind(l.id, now).run();
          continue;
        }
        const chegou = await empurrar(l.paciente_id);
        if (!chegou) {
          await db.prepare("UPDATE leads SET lembrete=-2 WHERE id=? AND lembrete=?").bind(l.id, now).run();
          const pn = await db.prepare("SELECT nome FROM pacientes WHERE id=?").bind(l.paciente_id).first();
          await avisarYasmim(
            "Lembrete não chegou ao celular de " +
              primeiroNome(pn && pn.nome) +
              " (" +
              qd +
              " às " +
              h +
              "): avise pelo WhatsApp."
          );
        }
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
    if (pc) await db.prepare("UPDATE leads SET paciente_id=? WHERE id=? AND paciente_id IS NULL").bind(pc.id, id).run();
  };
  const cobrar = async (id) => {
    await vincular(id);
    const l = await db
      .prepare(
        "SELECT id,paciente_id,pacote_id,servico,valor,status,hdia,hhora,agendado,deslocamento,pessoas FROM leads WHERE id=?"
      )
      .bind(id)
      .first();
    /* V71: também ao concluir direto (pedido que estava em "Novo" e foi marcado como realizado) */
    if (!l || !l.paciente_id || !["Agendado", "Concluído"].includes(l.status)) return;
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
    if (l.pacote_id) await reativarCobranca(db, id, 0).run();
    else {
      const v = Number(l.valor) > 0 ? Number(l.valor) : (PRECOS[l.servico] || 0) * (Number(l.pessoas) === 2 ? 2 : 1);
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
        /* V67: pedido cancelado e confirmado de novo: a cobrança antiga (cancelada) volta a valer, em vez de o atendimento ficar sem cobrança */
        await reativarCobranca(db, id, v).run();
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
      if (d > 0) await db.prepare("UPDATE lancamentos SET valor=?,atualizado=? WHERE id=?").bind(d, now, ex.id).run();
      else await db.prepare("UPDATE lancamentos SET status='cancelado',atualizado=? WHERE id=?").bind(now, ex.id).run();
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
      const kp = /** @type {CryptoKeyPair} */ (
        await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"])
      );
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
  /* V61: o envio serve aos aparelhos das pacientes (push_inscricoes) e aos da Yasmim (admin_push). */
  const empurrar = async (pid) => {
    try {
      const subs = (
        await db.prepare("SELECT id,endpoint FROM push_inscricoes WHERE paciente_id=? LIMIT 5").bind(pid).all()
      ).results;
      return await enviarPush(subs, "push_inscricoes");
    } catch (e) {
      return 0;
    }
  };
  /* V71: devolve quantos aparelhos receberam (0 = não chegou a nenhum) */
  const enviarPush = async (subs, tabela) => {
    let chegou = 0;
    try {
      if (!subs.length) return 0;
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
          await db
            .prepare("DELETE FROM " + tabela + " WHERE id=?")
            .bind(sb.id)
            .run();
        else if (r && r.ok) {
          chegou++;
          await db
            .prepare("UPDATE " + tabela + " SET ultimo=? WHERE id=?")
            .bind(Date.now(), sb.id)
            .run();
        }
      }
    } catch (e) {}
    return chegou;
  };
  /* V61: aviso no celular da Yasmim (pedido novo, comprovante, mensagem, lista de espera).
     Como para as pacientes, a notificação sai vazia; o texto é buscado pelo aparelho dela, com a sessão do painel.
     Nunca atrapalha o pedido: qualquer falha aqui é ignorada. */
  const primeiroNome = (n) =>
    String(n || "")
      .trim()
      .split(/\s+/)[0] || "Alguém";
  const avisarYasmim = async (texto) => {
    try {
      const subs =
        (await db.prepare("SELECT id,endpoint FROM admin_push ORDER BY id DESC LIMIT 5").all()).results || [];
      if (!subs.length) return;
      await db
        .prepare("INSERT INTO admin_avisos(texto,criado,entregue) VALUES(?,?,0)")
        .bind(String(texto).slice(0, 200), Date.now())
        .run();
      await db
        .prepare("DELETE FROM admin_avisos WHERE id NOT IN (SELECT id FROM admin_avisos ORDER BY id DESC LIMIT 50)")
        .run();
      ctx.waitUntil(enviarPush(subs, "admin_push"));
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
      .prepare("SELECT pk.*," + CONS + " consumidas," + RES(Date.now()) + " reservadas FROM pacotes pk WHERE pk.id=?")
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
    const u = await db.prepare("UPDATE leads SET pacote_id=? WHERE id=? AND pacote_id IS NULL").bind(pk.id, id).run();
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
  return {
    ARQ,
    guardaArq,
    lerProva,
    chavesDe,
    soltarArq,
    body,
    dia,
    rate,
    REC,
    slotMs,
    validDia,
    validHora,
    hmin,
    agCfg,
    hist,
    varrer,
    inicioLead,
    JANELA_LEMBRETE,
    lembrar,
    vincular,
    cobrar,
    b64u,
    vapid,
    PUSH_HOSTS,
    empurrar,
    avisar,
    avisarYasmim,
    primeiroNome,
    saiuEspera,
    quandoTxt,
    plural,
    reais,
    hojeR,
    somaDias,
    catPadrao,
    catalogo,
    snapDe,
    lerSnap,
    CONS,
    RES,
    PKST,
    PKT,
    pkSit,
    pkLer,
    pkVer,
    pkHist,
    pkMover,
    LT,
    LZ,
    pkSync,
    posConsumo,
    varrerPacotes,
    criarPacoteDoLead,
    liberarReservas,
    cancelarPacote,
    calcDevolucao,
    novoHorarioDia,
    sameOrigin,
    jsonPost
  };
}
