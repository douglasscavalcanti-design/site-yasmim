import { J } from "../base/resposta.js";
import { t2s } from "../base/sessao.js";
import { tsOn, tsOk, linkSite } from "../base/rede.js";
import { cfg, cut, waOk, ATIVO, PRECOS, NOMES } from "../base/regras.js";

/* Rotas públicas do site (sem login). Devolve uma resposta, ou nada para seguir às próximas rotas. */
export async function publicas(c) {
  const {
    req,
    env,
    ctx,
    url,
    p,
    m,
    db,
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
    lembrar,
    saiuEspera,
    catalogo,
    snapDe,
    jsonPost,
    avisarYasmim,
    primeiroNome,
    quandoTxt
  } = c;
  /* V61: texto curto do aviso de pedido novo no celular da Yasmim. */
  const txtPedido = (l, quando, pacSnap, pessoas) => {
    let pk = "";
    try {
      pk = pacSnap ? " · pacote " + (JSON.parse(pacSnap).nome || "") : "";
    } catch (e) {}
    return (
      "Novo pedido: " +
      primeiroNome(l.nome) +
      " · " +
      (NOMES[l.servico] || l.servico || "atendimento") +
      (pessoas === 2 ? " · 2 pessoas" : "") +
      pk +
      (quando ? " · " + quando : "")
    );
  };
  if (p === "/api/track" && m === "POST") {
    if (!jsonPost()) return J({ erro: "requisicao invalida" }, 403);
    /* V70: limite por dia (bloqueado não grava nada) para uma pessoa só não esgotar a cota gratuita de gravações do banco */
    if (!(await rate("track_dia", 300, 864e5)) || !(await rate("track", 30, 60000))) return J({ ok: 1 }, 202);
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
            "SELECT id,nome,whatsapp,servico,endereco,bairro,hdia,hhora,agendado,notas,deslocamento,pessoas FROM leads WHERE status='Agendado' AND (hdia>=? OR substr(agendado,1,10)>=?) ORDER BY id DESC LIMIT 500"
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
        /* V69: atendimento para 2 pessoas ocupa 2 horas na agenda do celular (antes aparecia com 1 e a 2ª hora parecia livre) */
        "DTEND:" + u(t + 36e5 * (Number(l.pessoas) === 2 ? 2 : 1)),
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
              linkSite(url) +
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
        /* V70: faixa de datas (usa o índice) em vez de LIKE (lia a tabela inteira) */
        .prepare("SELECT dia,hora FROM horarios WHERE dia>=? AND dia<=? ORDER BY dia,hora LIMIT 800")
        .bind(mes + "-01", mes + "-31")
        .all()
    ).results;
    const oc = (
      await db
        .prepare(
          "SELECT hdia,hhora,pessoas FROM leads WHERE hdia>=? AND hdia<=? AND status IN " +
            ATIVO +
            " AND NOT(status IN ('Novo','Em contato') AND reserva_expira>0 AND reserva_expira<?)"
        )
        .bind(mes + "-01", mes + "-31", now)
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
      /* V70: só reconhece o envio repetido de quem acabou de pedir (10 min). Antes, qualquer pessoa digitando o WhatsApp
         de outra descobria se ela tinha atendimento marcado naquele horário (resposta "ok" × "horário indisponível"). */
      const ja = await db
        .prepare("SELECT id FROM leads WHERE whatsapp=? AND hdia=? AND hhora=? AND criado>? AND status IN " + ATIVO)
        .bind(l.whatsapp, hz.dia, hz.hora, Date.now() - 600000)
        .first();
      if (ja) {
        const c0 = await agCfg();
        return J({ ok: 1, horario: hz.dia + "T" + hz.hora, prazo_h: c0.prazo_h });
      }
    } else {
      /* V69: só descarta o envio repetido de verdade (mesmo atendimento, mesmo turno, mesma quantidade de pessoas, em 10 min).
         Antes, um 2º pedido do mesmo WhatsApp para outro atendimento ou para um familiar respondia "ok" e sumia. */
      const dup = await db
        .prepare(
          "SELECT id FROM leads WHERE whatsapp=? AND servico=? AND turno=? AND COALESCE(pessoas,1)=? AND criado>?"
        )
        .bind(l.whatsapp, l.servico, l.turno, pessoas, Date.now() - 600000)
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
      if (slotMs(hz.dia, hz.hora) - now < cfg.antecedencia_h * 3600e3) return J({ erro: "horario_indisponivel" }, 409);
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
      ctx.waitUntil(avisarYasmim(txtPedido(l, quandoTxt({ hdia: hz.dia, hhora: hz.hora }), pacSnap, pessoas)));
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
    ctx.waitUntil(avisarYasmim(txtPedido(l, l.turno, pacSnap, pessoas)));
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
      ja = await db.prepare("SELECT id FROM lista_espera WHERE whatsapp=? AND status='aguardando'").bind(wa).first();
    /* V70: quem já está na lista não é alterado por este formulário público. Antes, qualquer visitante que soubesse
       o WhatsApp de alguém trocava o nome e os dados dessa pessoa na lista. Mudanças: pela Yasmim ou pela Área do Paciente. */
    if (!ja) {
      const n = await db.prepare("SELECT COUNT(*) n FROM lista_espera WHERE status='aguardando'").first();
      if (Number(n && n.n) >= 300) return J({ erro: "lista_cheia" }, 409);
      await db
        .prepare(
          "INSERT INTO lista_espera(criado,nome,whatsapp,servico,turno,bairro,obs,status,atualizado) VALUES(?,?,?,?,?,?,?,'aguardando',?)"
        )
        .bind(now, e.nome, wa, e.servico, e.turno, e.bairro, e.obs, now)
        .run();
      ctx.waitUntil(
        avisarYasmim(
          "Lista de espera: " + primeiroNome(e.nome) + " · " + (NOMES[e.servico] || e.servico || "qualquer atendimento")
        )
      );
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
    const cp = cd.length === 10 || cd.length === 11 || ((cd.length === 12 || cd.length === 13) && cd.startsWith("55"));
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
    ctx.waitUntil(avisarYasmim("Nova mensagem de " + primeiroNome(l.nome) + " pelo site"));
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
}
