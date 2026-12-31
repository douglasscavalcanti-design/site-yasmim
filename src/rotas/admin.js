import { J } from "../base/resposta.js";
import { hx, sha, igual, hmac, token, b32 } from "../base/cripto.js";
import { ckSet, ckClr, t2s, t2Check, t2Commit, emitir, autorizado } from "../base/sessao.js";
import { netKey, ipHash, burst, lenOk, tsOk, linkSite } from "../base/rede.js";
import { toB64, proofBytes, fileResp, validProof } from "../base/arquivos.js";
import { passkeyEntrar, passkeyConta } from "./passkey.js";
import { cfg, cut, ST, ATIVO, PRECOS, fichaLimpa, googleOk, NOMES } from "../base/regras.js";
import { cancelarCobrancas } from "../servicos/cobrancas.js";

/* Rotas do painel da Yasmim (login e tudo que exige login). Devolve uma resposta, ou nada para seguir às próximas rotas. */
export async function admin(c) {
  const { req, env, ctx, url, p, m, db, ARQ, guardaArq, lerProva, chavesDe, soltarArq, body, dia, rate, REC, validDia, validHora, hmin, agCfg, hist, varrer, inicioLead, JANELA_LEMBRETE, lembrar, vincular, cobrar, avisar, vapid, PUSH_HOSTS, quandoTxt, plural, reais, hojeR, somaDias, catPadrao, catalogo, lerSnap, CONS, RES, PKST, pkLer, pkVer, pkHist, pkMover, LT, LZ, pkSync, posConsumo, varrerPacotes, criarPacoteDoLead, liberarReservas, cancelarPacote, calcDevolucao, novoHorarioDia, sameOrigin, jsonPost } = c;
      /* V70: impressão da senha do painel (muda se a senha ADMIN_KEY for trocada no Cloudflare) */
      const marcaAdmin = async () =>
        env.ADMIN_KEY && env.SESSION_SECRET
          ? (await hmac(String(env.SESSION_SECRET), "pk-marca|" + String(env.ADMIN_KEY))).slice(0, 32)
          : "";
      /* V65: entrar no painel com passkey (digital, rosto ou PIN do aparelho). Vale como login completo:
         a passkey já exige o aparelho e a verificação da pessoa. */
      const pkE = await passkeyEntrar(
        c,
        "admin",
        async (dono, b) => {
          const ms = b.manter ? 3 * 864e5 : 8 * 3600e3,
            tk = await emitir(env, ms);
          return J({ ok: 1 }, 200, { "Set-Cookie": ckSet(tk, ms) });
        },
        async (dono) =>
          dono === "admin" &&
          !!env.ADMIN_USER &&
          !!env.ADMIN_KEY &&
          String(env.ADMIN_KEY).length >= 16 &&
          String(env.SESSION_SECRET || "").length >= 32,
        marcaAdmin
      );
      if (pkE) return pkE;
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
      const pkC = await passkeyConta(c, "admin", "admin", "Painel - Yasmim Araújo", {
        conferir: async (senha) => !!env.ADMIN_KEY && (await igual(senha, String(env.ADMIN_KEY))),
        marca: marcaAdmin
      });
      if (pkC) return pkC;
      /* V61: notificações no celular da Yasmim. O aparelho guarda só o endereço do serviço de avisos (Google/Apple);
         o texto é buscado em /api/admin/avisos pelo próprio aparelho, com a sessão do painel. */
      if (p === "/api/admin/push" && m === "GET") {
        const v = await vapid(),
          n = await db.prepare("SELECT COUNT(*) n FROM admin_push").first();
        return J({ chave: v.pub, inscricoes: Number(n && n.n) || 0 });
      }
      if (p === "/api/admin/push" && m === "POST") {
        const b = await body();
        if (!b) return J({ erro: "dados invalidos" }, 400);
        const ep = String(b.endpoint || "");
        let u = null;
        try {
          u = new URL(ep);
        } catch (e) {}
        if (!u || ep.length > 800 || u.protocol !== "https:" || !PUSH_HOSTS.test(u.hostname))
          return J({ erro: "endpoint invalido" }, 400);
        if (b.ativo === false) {
          await db.prepare("DELETE FROM admin_push WHERE endpoint=?").bind(ep).run();
          return J({ ok: 1 });
        }
        await db
          .prepare(
            "INSERT INTO admin_push(endpoint,criado,ultimo) VALUES(?,?,0) ON CONFLICT(endpoint) DO UPDATE SET criado=excluded.criado"
          )
          .bind(ep, Date.now())
          .run();
        await db
          .prepare("DELETE FROM admin_push WHERE id NOT IN (SELECT id FROM admin_push ORDER BY id DESC LIMIT 5)")
          .run();
        await db
          .prepare("INSERT INTO admin_avisos(texto,criado,entregue) VALUES(?,?,0)")
          .bind("Notificações ativadas. Você vai receber aqui os pedidos novos, comprovantes e mensagens.", Date.now())
          .run();
        return J({ ok: 1 });
      }
      if (p === "/api/admin/avisos" && m === "GET") {
        const novos = (
          await db.prepare("SELECT id,texto,criado FROM admin_avisos WHERE entregue=0 ORDER BY id DESC LIMIT 5").all()
        ).results;
        if (novos.length) await db.prepare("UPDATE admin_avisos SET entregue=1 WHERE entregue=0").run();
        else {
          /* Segundo aparelho da Yasmim: o primeiro já buscou; repete o aviso dos últimos 2 minutos. */
          const ult = await db
            .prepare("SELECT id,texto,criado FROM admin_avisos WHERE criado>? ORDER BY id DESC LIMIT 1")
            .bind(Date.now() - 120000)
            .first();
          if (ult && url.searchParams.get("push") === "1") novos.push(ult);
        }
        const r = J({ novos });
        r.headers.set("Cache-Control", "no-store");
        return r;
      }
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
        const erros = (
          await db
            .prepare("SELECT id,rota,metodo,msg,vezes,primeiro,ultimo FROM erros WHERE visto=0 ORDER BY ultimo DESC LIMIT 50")
            .all()
        ).results;
        return J({
          erros,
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
            return c && c.t ? linkSite(url) + "/api/agenda-celular/" + c.t + ".ics" : "";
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
              "portal_contas",
              /* V68: passkeys não vão na cópia (restaurar reviveria um acesso já removido) */
              "passkeys",
              "passkey_desafios",
              "admin_push"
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
      /* V64: a Yasmim agenda pelo painel um atendimento futuro de um paciente cadastrado.
         Nasce como pedido "Em contato" com dia e hora (ocupa o horário no site, sem exigir horário aberto);
         em seguida o painel confirma (status Agendado) pela rota de sempre, que cria cobrança, aviso e lembrete. */
      if (p === "/api/admin/agendar" && m === "POST") {
        const b = await body();
        if (!b) return J({ erro: "dados invalidos" }, 400);
        const pid = Number(b.paciente_id),
          dA = String(b.data || ""),
          hA = String(b.hora || ""),
          serv = cut(b.servico, 80);
        if (!Number.isSafeInteger(pid) || pid <= 0) return J({ erro: "paciente" }, 400);
        const pc = await db.prepare("SELECT id,nome,whatsapp,endereco,bairro FROM pacientes WHERE id=?").bind(pid).first();
        if (!pc) return J({ erro: "paciente" }, 400);
        if (!validDia(dA) || !validHora(hA)) return J({ erro: "horario" }, 400);
        if (dA < dia) return J({ erro: "data_no_passado" }, 400);
        if (PRECOS[serv] === undefined) return J({ erro: "servico" }, 400);
        let pkId = null;
        if (b.pacote_id) {
          const k = pkVer(await pkLer(Number(b.pacote_id)));
          if (!k || Number(k.paciente_id) !== pid) return J({ erro: "pacote_inativo_ou_invalido" }, 400);
          if (k.status && k.status !== "ativo") return J({ erro: "pacote_nao_ativo" }, 409);
          if (k.servico && k.servico !== serv) return J({ erro: "pacote_nao_cobre_servico" }, 409);
          if (k.vence && dA > k.vence) return J({ erro: "data_fora_da_validade" }, 409);
          /* saldo já desconta as sessões reservadas em pedidos em andamento */
          if (Number(k.saldo) <= 0) return J({ erro: "pacote_sem_sessoes" }, 409);
          pkId = k.id;
        }
        const c2 = await agCfg(),
          now = Date.now();
        let r = null;
        try {
          r = await db
            .prepare(
              "INSERT INTO leads(criado,nome,whatsapp,endereco,bairro,servico,turno,obs,status,origem,aceite,paciente_id,pacote_id,valor,hdia,hhora,reserva_expira,pessoas) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1 WHERE NOT EXISTS(SELECT 1 FROM leads WHERE hdia=? AND status IN " +
                ATIVO +
                " AND (CAST(substr(hhora,1,2) AS INTEGER)*60+CAST(substr(hhora,4,2) AS INTEGER))<?+? AND ?<(CAST(substr(hhora,1,2) AS INTEGER)*60+CAST(substr(hhora,4,2) AS INTEGER))+60*COALESCE(pessoas,1)+?)"
            )
            .bind(
              now,
              pc.nome,
              pc.whatsapp || "",
              pc.endereco || "",
              pc.bairro || "",
              serv,
              "",
              cut(b.obs, 400),
              "Em contato",
              "Painel",
              now,
              pid,
              pkId,
              pkId ? 0 : Number(PRECOS[serv]) || 0,
              dA,
              hA,
              now + 3600e3,
              dA,
              hmin(hA),
              60 + c2.intervalo,
              hmin(hA),
              c2.intervalo
            )
            .run();
        } catch (e) {
          if (!/unique|constraint/i.test(String((e && e.message) || e))) throw e;
        }
        if (!(r && r.meta && r.meta.changes)) return J({ erro: "horario_ocupado" }, 409);
        const lid = Number(r.meta.last_row_id);
        await hist(lid, "admin", "agendou pelo painel", dA + " " + hA).run();
        return J({ ok: 1, id: lid });
      }
      if (p === "/api/admin/lead" && m === "POST") {
        const b = await body();
        if (!b) return J({ erro: "dados invalidos" }, 400);
        const id = Number(b.id);
        if (!Number.isSafeInteger(id) || id <= 0) return J({ erro: "id" }, 400);
        if (b.apagar) {
          await cancelarCobrancas(db, id, { comComprovante: true }).run();
          /* V67: apagar o pedido que criou um pacote ainda não pago cancela o pacote e a cobrança dele (antes ficavam pendentes) */
          const pkA = await db
            .prepare("SELECT id FROM pacotes WHERE lead_id=? AND status IN ('aguardando_pagamento','em_conferencia')")
            .bind(id)
            .first();
          if (pkA) {
            const usadas = await db.prepare("SELECT COUNT(*) n FROM sessoes WHERE pacote_id=?").bind(pkA.id).first();
            if (!Number(usadas && usadas.n)) await cancelarPacote(pkA.id, "admin", "pedido apagado pela Yasmim");
          }
          await db.prepare("DELETE FROM leads WHERE id=?").bind(id).run();
          return J({ ok: 1 });
        }
        if (!ST.includes(b.status)) return J({ erro: "status" }, 400);
        const ag = String(b.agendado == null ? "" : b.agendado).trim();
        if (
          ag &&
          (!/^\d{4}-\d{2}-\d{2}(?:T([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?)?$/.test(ag) || !validDia(ag.slice(0, 10)))
        )
          return J({ erro: "data_invalida" }, 400);
        /* Pedido do site só entra na ficha do paciente por ação da Yasmim: ao confirmar (cobrar) ou ao concluir direto, que também registra o atendimento. */
        if (b.status === "Concluído") await vincular(id);
        const lead = await db
          .prepare(
            "SELECT id,paciente_id,pacote_id,valor,servico,status,hdia,hhora,pac_snap,pessoas,agendado FROM leads WHERE id=?"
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
        /* V67: pedido cancelado (ou falta) que volta a valer no mesmo horário: confere se nesse meio-tempo outro atendimento ocupou o horário */
        if (
          ["Novo", "Em contato", "Agendado"].includes(b.status) &&
          !["Novo", "Em contato", "Agendado"].includes(lead.status) &&
          lead.hdia &&
          lead.hhora &&
          !novoHorarioDia(b)
        ) {
          const c0 = await agCfg();
          const choque = await db
            .prepare(
              "SELECT 1 FROM leads WHERE id<>? AND hdia=? AND status IN " +
                ATIVO +
                " AND (CAST(substr(hhora,1,2) AS INTEGER)*60+CAST(substr(hhora,4,2) AS INTEGER))<?+? AND ?<(CAST(substr(hhora,1,2) AS INTEGER)*60+CAST(substr(hhora,4,2) AS INTEGER))+60*COALESCE(pessoas,1)+? LIMIT 1"
            )
            .bind(
              id,
              lead.hdia,
              hmin(lead.hhora),
              60 * (Number(lead.pessoas) || 1) + c0.intervalo,
              hmin(lead.hhora),
              c0.intervalo
            )
            .first();
          if (choque) return J({ erro: "horario_indisponivel" }, 409);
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
        /* V71: pedido concluído direto (sem passar por Agendado) também é ligado à ficha da paciente e gera a cobrança */
        if (b.status === "Concluído" && lead.status !== "Concluído" && !lead.paciente_id) {
          await vincular(id);
          const l3 = await db.prepare("SELECT paciente_id FROM leads WHERE id=?").bind(id).first();
          lead.paciente_id = l3 && l3.paciente_id;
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
        /* V71: confirmado com dia e hora digitados (sem horário da agenda): passa a ocupar a agenda do site,
           para ninguém pedir o mesmo horário; recusa se já houver atendimento nesse horário. */
        let ocupa = null;
        if (
          b.status === "Agendado" &&
          !novoH &&
          /T\d{2}:\d{2}/.test(ag2) &&
          ag2.slice(0, 16) !== (lead.hdia ? lead.hdia + "T" + lead.hhora : "")
        ) {
          ocupa = { dia: ag2.slice(0, 10), hora: ag2.slice(11, 16) };
          const c3 = await agCfg();
          const choque2 = await db
            .prepare(
              "SELECT 1 FROM leads WHERE id<>? AND hdia=? AND status IN " +
                ATIVO +
                " AND (CAST(substr(hhora,1,2) AS INTEGER)*60+CAST(substr(hhora,4,2) AS INTEGER))<?+? AND ?<(CAST(substr(hhora,1,2) AS INTEGER)*60+CAST(substr(hhora,4,2) AS INTEGER))+60*COALESCE(pessoas,1)+? LIMIT 1"
            )
            .bind(
              id,
              ocupa.dia,
              hmin(ocupa.hora),
              60 * (Number(lead.pessoas) || 1) + c3.intervalo,
              hmin(ocupa.hora),
              c3.intervalo
            )
            .first();
          if (choque2) return J({ erro: "horario_indisponivel" }, 409);
        }
        /* V71: mudou o dia/hora de um atendimento confirmado: o lembrete é refeito */
        const dataMudou =
          b.status === "Agendado" && lead.status === "Agendado" && String(lead.agendado || "").slice(0, 16) !== String(ag2 || "").slice(0, 16);
        try {
          await db
            .prepare(
              "UPDATE leads SET status=?,agendado=?,notas=?,deslocamento=COALESCE(?,deslocamento),reserva_expira=CASE WHEN ? IN ('Novo','Em contato') THEN reserva_expira ELSE 0 END,hdia=COALESCE(?,hdia),hhora=COALESCE(?,hhora) WHERE id=?"
            )
            .bind(b.status, ag2, cut(b.notas, 500), desl, b.status, ocupa ? ocupa.dia : null, ocupa ? ocupa.hora : null, id)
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
        if (b.status === "Cancelado") await cancelarCobrancas(db, id, { comComprovante: true }).run();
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
        if (b.status === "Agendado" || (b.status === "Concluído" && lead.status !== "Concluído")) await cobrar(id);
        if (b.status !== lead.status || novoH || dataMudou) {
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
            } else if (novoH || dataMudou) t = "Seu horário foi alterado para " + q + ".";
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
        if (b.status === "Agendado" && (lead.status !== "Agendado" || novoH || dataMudou || ocupa)) {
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
      if (p === "/api/admin/erros" && m === "POST") {
        const b = await body();
        if (!b) return J({ erro: "dados invalidos" }, 400);
        if (b.todos) await db.prepare("UPDATE erros SET visto=1 WHERE visto=0").run();
        else {
          const id = Number(b.id);
          if (!Number.isInteger(id) || id < 1) return J({ erro: "dados invalidos" }, 400);
          await db.prepare("UPDATE erros SET visto=1 WHERE id=?").bind(id).run();
        }
        return J({ ok: 1 });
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
        return J({ ok: 1, url: linkSite(url) + "/paciente?ativar=" + raw, expira: exp });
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
          db.prepare("DELETE FROM passkeys WHERE area='paciente' AND dono=?").bind("p:" + pid),
          db.prepare("UPDATE portal_convites SET usado=1 WHERE paciente_id=? AND usado=0").bind(pid),
          db
            .prepare("INSERT INTO portal_convites(paciente_id,token_hash,expira,usado,criado) VALUES(?,?,?,0,?)")
            .bind(pid, hx(await sha(raw)), exp, agora),
          db
            .prepare("INSERT INTO portal_eventos(paciente_id,acao,criado) VALUES(?,?,?)")
            .bind(pid, tinhaSenha ? "redefinicao_senha" : "novo_convite", agora)
        ]);
        return J({ ok: 1, url: linkSite(url) + "/paciente?ativar=" + raw, expira: exp, redefinido: tinhaSenha });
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
            db.prepare("DELETE FROM passkeys WHERE area='paciente' AND dono=?").bind("p:" + id),
            db.prepare("DELETE FROM sessoes WHERE paciente_id=?").bind(id),
            db.prepare("DELETE FROM pacote_historico WHERE pacote_id IN (SELECT id FROM pacotes WHERE paciente_id=?)").bind(id),
            db.prepare("DELETE FROM pacotes WHERE paciente_id=?").bind(id),
            /* V67: ficha de saúde (dado sensível), lista de espera, histórico do portal e avaliações também saem, como a política de privacidade promete */
            db.prepare("DELETE FROM fichas_saude WHERE paciente_id=?").bind(id),
            db.prepare("DELETE FROM lista_espera WHERE paciente_id=?").bind(id),
            db.prepare("DELETE FROM portal_eventos WHERE paciente_id=?").bind(id),
            db.prepare("DELETE FROM reviews WHERE paciente_id=?").bind(id),
            db
              .prepare("DELETE FROM agenda_historico WHERE lead_id IN (SELECT id FROM leads WHERE paciente_id=?)")
              .bind(id),
            db.prepare("DELETE FROM leads WHERE paciente_id=?").bind(id),
            db.prepare("DELETE FROM pacientes WHERE id=?").bind(id)
          ];
          if (w) {
            ops.push(
              db
                .prepare(
                  "DELETE FROM agenda_historico WHERE lead_id IN (SELECT id FROM leads WHERE whatsapp IN (?,?))"
                )
                .bind(w, w2),
              db.prepare("DELETE FROM lista_espera WHERE whatsapp IN (?,?)").bind(w, w2),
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
          /* V65: se o WhatsApp mudou, as passkeys da ficha caem (o número pode ser de outra pessoa agora) */
          const antes = await db.prepare("SELECT whatsapp FROM pacientes WHERE id=?").bind(id).first();
          if (antes && String(antes.whatsapp || "").replace(/^55(?=\d{10,})/, "") !== wa.replace(/^55(?=\d{10,})/, ""))
            await db.prepare("DELETE FROM passkeys WHERE area='paciente' AND dono=?").bind("p:" + id).run();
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
          if (!s0) return J({ erro: "sessao nao encontrada" }, 404);
          /* V67: igual ao Financeiro: cobrança já paga (ou com comprovante) só é apagada com confirmação, e o comprovante vai junto */
          const lc = await db
            .prepare("SELECT id,status FROM lancamentos WHERE referencia=?")
            .bind("sessao:" + id)
            .first();
          if (lc && ["pago", "comprovante_enviado"].includes(lc.status) && b.confirmar_pago !== true)
            return J({ erro: "confirme_exclusao_de_pagamento" }, 409);
          const soltar = lc ? await chavesDe("lancamento_id=?", lc.id) : [];
          const r = await db.prepare("DELETE FROM sessoes WHERE id=?").bind(id).run();
          if (!r.meta.changes) return J({ erro: "sessao nao encontrada" }, 404);
          if (lc)
            await db.batch([
              db.prepare("DELETE FROM comprovantes WHERE lancamento_id=?").bind(lc.id),
              db.prepare("DELETE FROM lancamentos WHERE id=?").bind(lc.id)
            ]);
          await soltarArq(soltar);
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
        if (b.data && !validDia(String(b.data))) return J({ erro: "data_invalida" }, 400);
        const pid = Number(b.paciente_id),
          d = b.data ? String(b.data) : dia;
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
          /* V63: deslocamento no mesmo registro. Avulso: entra na mesma cobrança (um pagamento só).
             Pacote: o pacote cobre a sessão; o deslocamento vira a cobrança deste atendimento. */
          desl = Math.max(0, Math.min(100000, Math.round((+b.deslocamento || 0) * 100) / 100)),
          now = Date.now();
        /* V71: cada janela do painel manda um código de envio; o mesmo envio repetido (internet caiu e a Yasmim
           tocou em salvar outra vez) devolve o registro já feito, sem duplicar */
        const envio = /^[a-z0-9]{12,40}$/.test(String(b.envio || "")) ? String(b.envio) : null;
        if (envio) {
          const rep = await db.prepare("SELECT id FROM sessoes WHERE envio=?").bind(envio).first();
          if (rep) return J({ ok: 1, id: rep.id, repetido: 1 });
        }
        const brl2 = (n) => "R$ " + Number(n).toLocaleString("pt-BR", { minimumFractionDigits: 2 }),
          dtx = d.split("-").reverse().join("/");
        /* V71: atendimento e cobrança gravados juntos (se um falhar, nenhum fica) */
        const passos = [
          db
            .prepare(
              "INSERT INTO sessoes(paciente_id,pacote_id,data,servico,valor,pago,criado,deslocamento,envio) VALUES(?,?,?,?,?,?,?,?,?)"
            )
            .bind(pid, b.pacote_id ? Number(b.pacote_id) : null, d, serv, val, b.pago ? 1 : 0, now, desl, envio)
        ];
        if (!b.pacote_id || desl > 0) {
          passos.push(
            db
            .prepare(
              "INSERT INTO lancamentos(paciente_id,criado,descricao,tipo,valor,status,servico,sessoes,referencia,origem,atualizado) VALUES(?,?,?,?,?,?,?,?,'sessao:'||last_insert_rowid(),?,?) ON CONFLICT(referencia) DO NOTHING"
            )
            .bind(
              pid,
              now,
              b.pacote_id
                ? "Deslocamento — atendimento do pacote (" + dtx + ")"
                : "Sessão avulsa — " +
                    (NOMES[serv] || serv) +
                    (desl > 0 ? " (" + brl2(val) + ") + Deslocamento (" + brl2(desl) + ")" : ""),
              b.pacote_id ? "deslocamento" : "avulso",
              b.pacote_id ? desl : Math.round((val + desl) * 100) / 100,
              b.pago ? "pago" : "pendente",
              b.pacote_id ? "Deslocamento" : serv,
              b.pacote_id ? 0 : 1,
              "administracao",
              now
            )
          );
        }
        const rs = await db.batch(passos),
          sid = rs[0].meta.last_row_id;
        if (b.pacote_id) await posConsumo(Number(b.pacote_id));
        return J({ ok: 1, id: sid });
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
          /* V63: cobrança de sessão feita no Financeiro também entra no histórico de atendimentos (espelho),
             ligada à mesma cobrança (referência sessao:N): pagar, excluir e contar ficam iguais nos dois lugares. */
          /* V71: o mesmo envio repetido (mesmo código da janela) devolve o lançamento já feito, sem duplicar */
          const envioL = /^[a-z0-9]{12,40}$/.test(String(b.envio || "")) ? String(b.envio) : null;
          if (envioL) {
            const repL = await db.prepare("SELECT id FROM lancamentos WHERE envio=?").bind(envioL).first();
            if (repL) return J({ ok: 1, id: repL.id, repetido: 1 });
          }
          let refL = "manual:" + token(),
            sessaoJunto = null;
          if (b.atendimento && !b.pacote_id && PRECOS[cut(b.servico, 80)] !== undefined) {
            if (b.data && !validDia(String(b.data))) return J({ erro: "data_invalida" }, 400);
            const dA = b.data ? String(b.data) : dia,
              vS = Math.max(0, Math.min(1000000, +b.valor_sessao || 0)),
              vD = Math.max(0, Math.min(100000, Math.round((+b.deslocamento || 0) * 100) / 100));
            sessaoJunto = db
              .prepare(
                "INSERT INTO sessoes(paciente_id,pacote_id,data,servico,valor,pago,criado,deslocamento) VALUES(?,?,?,?,?,?,?,?)"
              )
              .bind(pid, null, dA, cut(b.servico, 80), vS, b.pago ? 1 : 0, Date.now(), vD);
          }
          /* V71: atendimento e cobrança gravados juntos; a cobrança aponta para o atendimento recém-criado */
          const insL = db
            .prepare(
              "INSERT INTO lancamentos(paciente_id,criado,descricao,tipo,valor,status,pacote_id,servico,sessoes,referencia,origem,forma_pagamento,atualizado,envio) VALUES(?,?,?,?,?,?,?,?,?," +
                (sessaoJunto ? "'sessao:'||last_insert_rowid()" : "?") +
                ",?,?,?,?)"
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
              ...(sessaoJunto ? [] : [refL]),
              "administracao",
              cut(b.forma_pagamento, 40),
              Date.now(),
              envioL
            );
          const rr = await db.batch(sessaoJunto ? [sessaoJunto, insL] : [insL]);
          return J({ ok: 1, id: rr[rr.length - 1].meta.last_row_id });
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
        /* V51: envio fora do formato de arquivo é pedido inválido (400), não falha do servidor */
        const f = await req.formData().catch(() => null);
        if (!f) return J({ erro: "arquivo_ou_lancamento_invalido" }, 400);
        const           id = Number(f.get("lancamento_id")),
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
        return J({ ok: 1, link: linkSite(url) + "/api/agenda-celular/" + t + ".ics" });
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
}
