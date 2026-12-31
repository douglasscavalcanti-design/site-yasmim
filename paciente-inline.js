/* ARQUIVO GERADO a partir de src/telas/ — não edite aqui. Edite as partes e rode: node ferramentas/montar-telas.mjs */
(function () {
  "use strict";
  var NCOM = {
      "Massagem relaxante + Ventosaterapia": "Relaxamento Terapêutico",
      "Liberação miofascial + Ventosaterapia": "Alívio e Recuperação",
      "Ventosa + Liberação + Dry needling": "Recuperação Integrada"
    },
    nCom = function (s) {
      return NCOM[s] || s || "";
    },
    descTxt = function (d) {
      d = String(d || "");
      Object.keys(NCOM).forEach(function (k) {
        d = d.split(k).join(NCOM[k]);
      });
      return d;
    };
  var svcB = function (sv) {
    var d = el("div", "svc2");
    d.appendChild(el("b", "", nCom(sv)));
    if (NCOM[sv]) d.appendChild(el("small", "tec", sv));
    return d;
  };
  var pl = function (n, um, varios) {
    n = Number(n) || 0;
    return n + " " + (n === 1 ? um : varios);
  };
  var maisMenu = function (itens) {
    var d = document.createElement("details");
    d.className = "pk-mais";
    var sm = document.createElement("summary");
    sm.setAttribute("aria-label", "Mais ações do pacote");
    sm.title = "Mais ações";
    sm.textContent = "⋯";
    var box = document.createElement("div");
    box.className = "pk-mais-box";
    itens.forEach(function (b) {
      b.addEventListener("click", function () {
        d.open = false;
      });
      box.appendChild(b);
    });
    d.append(sm, box);
    document.addEventListener("click", function (e) {
      if (d.open && !d.contains(e.target)) d.open = false;
    });
    return d;
  };
  var $ = function (id) {
      return document.getElementById(id);
    },
    token = new URL(location.href).searchParams.get("ativar") || "",
    RENOVAR = String(new URL(location.href).searchParams.get("renovar") || "").slice(0, 40),
    PRESEL = "",
    PRESVC = "",
    DATA = null;
  if (RENOVAR) history.replaceState({}, "", location.pathname + (token ? "?ativar=" + encodeURIComponent(token) : ""));
  function toast(t, tipo) {
    if (window.YAUI) return YAUI.toast(t, tipo || "ok");
    var o = document.getElementById("toastYa");
    if (o) o.remove();
    var d = document.createElement("div");
    d.id = "toastYa";
    d.setAttribute("role", "status");
    d.textContent = t;
    d.style.cssText =
      "position:fixed;left:50%;bottom:20px;transform:translateX(-50%);max-width:min(560px,92vw);background:#202B1B;color:#fff;padding:14px 18px;border-radius:10px;z-index:50;font-size:15px;line-height:1.4";
    document.body.appendChild(d);
    setTimeout(function () {
      d.remove();
    }, 12000);
  }
  /* V44: confirmação com a janela do site (sem a caixa do navegador) */
  function pergunta(o) {
    return window.YAUI ? YAUI.confirmar(o) : Promise.resolve(window.confirm(o.texto));
  }
  function msg(el, text, type) {
    el.textContent = text;
    el.className = "msg " + (type || "");
    el.classList.remove("hidden");
  }
  function req(path, data) {
    return fetch(path, {
      method: data ? "POST" : "GET",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: data ? JSON.stringify(data) : undefined
    }).then(function (r) {
      return r
        .json()
        .catch(function () {
          return { erro: "resposta_invalida" };
        })
        .then(function (x) {
          if (!r.ok) {
            var e = new Error(x.erro || "Não foi possível concluir a operação.");
            e.status = r.status;
            e.data = x;
            throw e;
          }
          return x;
        });
    });
  }
  function upload(path, form) {
    return fetch(path, { method: "POST", credentials: "same-origin", body: form }).then(function (r) {
      return r
        .json()
        .catch(function () {
          return { erro: "resposta_invalida" };
        })
        .then(function (x) {
          if (!r.ok) throw new Error(x.erro || "Não foi possível enviar o arquivo.");
          return x;
        });
    });
  }
  function money(v) {
    return "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function date(v) {
    if (!v) return "Data não informada";
    var s = String(v);
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4);
    var d = new Date(s);
    return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString("pt-BR");
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }
  function button(text, cls, fn) {
    var b = el("button", "btn " + (cls || ""), text);
    b.type = "button";
    b.addEventListener("click", fn);
    return b;
  }
  function card(title, sub) {
    var c = el("section", "card"),
      h = el("div", "card-head"),
      t = el("h3", "", title);
    h.appendChild(t);
    c.appendChild(h);
    if (sub) c.appendChild(el("p", "muted", sub));
    return c;
  }
  function statusClass(s) {
    return s === "Agendado" || s === "Concluído" ? "ok" : s === "Cancelado" || s === "Não compareceu" ? "cancel" : "wait";
  }

  /* V28.5: salvar o atendimento confirmado na agenda do celular, com lembretes 1 dia e 2 horas antes. */
  function inicioMs(x) {
    var d = x && x.hdia ? x.hdia + "T" + x.hhora : String((x && x.agendado) || "");
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(d)) return 0;
    var t = Date.parse(d.slice(0, 16) + ":00-03:00");
    return isNaN(t) ? 0 : t;
  }
  function utc(t) {
    return new Date(t)
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  }
  function agendaBtn(it, x) {
    var t = inicioMs(x);
    if (!t || t < Date.now() - 36e5) return;
    var tit = "Atendimento com Yasmim Araújo" + (x.servico ? " – " + x.servico : ""),
      loc = [x.endereco, x.bairro].filter(Boolean).join(" – "),
      det = "Se precisar remarcar, fale com a Yasmim pela Área do Paciente: " + location.origin + "/paciente";
    var w = el("div", "agenda-add");
    w.appendChild(
      button("Salvar na agenda do celular", "ghost", function () {
        var esc = function (v) {
          return String(v || "")
            .replace(/[\\;,]/g, function (c) {
              return "\\" + c;
            })
            .replace(/\n/g, "\\n");
        };
        var ics = [
          "BEGIN:VCALENDAR",
          "VERSION:2.0",
          "PRODID:-//Yasmim Araujo//Area do Paciente//PT",
          "METHOD:PUBLISH",
          "BEGIN:VEVENT",
          "UID:atendimento-" + x.id + "@yasmim-araujo",
          "DTSTAMP:" + utc(Date.now()),
          "DTSTART:" + utc(t),
          "DTEND:" + utc(t + 36e5),
          "SUMMARY:" + esc(tit),
          loc ? "LOCATION:" + esc(loc) : "",
          "DESCRIPTION:" + esc(det),
          "BEGIN:VALARM",
          "ACTION:DISPLAY",
          "DESCRIPTION:" + esc(tit),
          "TRIGGER:-P1D",
          "END:VALARM",
          "BEGIN:VALARM",
          "ACTION:DISPLAY",
          "DESCRIPTION:" + esc(tit),
          "TRIGGER:-PT2H",
          "END:VALARM",
          "END:VEVENT",
          "END:VCALENDAR"
        ]
          .filter(Boolean)
          .join("\r\n");
        var a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
        a.download = "atendimento-yasmim.ics";
        document.body.appendChild(a);
        a.click();
        setTimeout(function () {
          URL.revokeObjectURL(a.href);
          a.remove();
        }, 1500);
      })
    );
    var g = document.createElement("a");
    g.className = "agenda-g";
    g.target = "_blank";
    g.rel = "noopener";
    g.textContent = "ou adicionar no Google Agenda";
    g.href =
      "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" +
      encodeURIComponent(tit) +
      "&dates=" +
      utc(t) +
      "/" +
      utc(t + 36e5) +
      "&details=" +
      encodeURIComponent(det) +
      (loc ? "&location=" + encodeURIComponent(loc) : "");
    w.appendChild(g);
    w.appendChild(el("div", "muted agenda-n", "Você também recebe um lembrete aqui na Área do Paciente um dia antes."));
    it.appendChild(w);
  }
  function horaTxt(x) {
    if (!x || !x.hdia) return "";
    var p = x.hdia.split("-");
    return p[2] + "/" + p[1] + "/" + p[0] + " às " + x.hhora;
  }
  function fdt(ts) {
    var d = new Date(ts);
    return d.toLocaleString("pt-BR", {
      timeZone: "America/Recife",
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
  }
  function trad(h) {
    var d = String(h.detalhe || "")
      .replace(/Novo/g, "Aguardando confirmação")
      .replace(/Agendado/g, "Confirmado");
    function hh(t) {
      var m = /(\d{4})-(\d{2})-(\d{2}) (\d{2}:\d{2})/.exec(t);
      return m ? m[3] + "/" + m[2] + " às " + m[4] : t;
    }
    if (h.acao === "reservou") return "Horário reservado por você: " + hh(d);
    if (h.acao === "remarcou") return "Horário alterado pela Yasmim: " + d.replace(/\d{4}-\d{2}-\d{2} \d{2}:\d{2}/g, hh);
    if (h.acao === "reserva_expirada")
      return "A reserva de " + hh(d) + " expirou sem confirmação e o horário foi liberado.";
    if (h.acao === "status")
      return (
        "Situação: " +
        d.replace(/\(deslocamento R\$ ([\d.]+)\)/, function (a, v) {
          return "(deslocamento R$ " + Number(v).toFixed(2).replace(".", ",") + ")";
        })
      );
    return d;
  }
  function pushCard(box) {
    var w = el("div", "");
    w.style.cssText = "margin:12px 0;padding-top:12px;border-top:1px solid #DDD8CB";
    w.appendChild(el("b", "", "Notificações no celular"));
    var t = el("p", "muted", "");
    t.style.fontSize = "13px";
    w.appendChild(t);
    box.appendChild(w);
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent),
      standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone;
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      t.textContent =
        ios && !standalone
          ? "No iPhone: toque em Compartilhar e em “Adicionar à Tela de Início”. Abra a Área do Paciente pelo ícone criado e ative aqui."
          : "Este navegador não permite notificações. Você continua vendo tudo aqui, em “Últimos avisos”.";
      return;
    }
    if (Notification.permission === "denied") {
      t.textContent = "As notificações estão bloqueadas nas configurações do navegador para este site.";
      return;
    }
    var bt = button("Ativar notificações", "small", null);
    w.appendChild(bt);
    t.textContent = "Receba no celular quando a Yasmim confirmar, remarcar ou conferir seu pagamento.";
    function chave(b64) {
      var p = "=".repeat((4 - (b64.length % 4)) % 4),
        r = atob((b64 + p).replace(/-/g, "+").replace(/_/g, "/")),
        u = new Uint8Array(r.length);
      for (var i = 0; i < r.length; i++) u[i] = r.charCodeAt(i);
      return u;
    }
    navigator.serviceWorker
      .register("/sw-paciente.js", { scope: "/paciente" })
      .then(function (reg) {
        return reg.pushManager.getSubscription().then(function (sub) {
          function estado(on) {
            bt.textContent = on ? "Desativar notificações" : "Ativar notificações";
            t.textContent = on
              ? "Ativadas neste aparelho. Os avisos mostram só um resumo; os detalhes ficam aqui, protegidos pela sua senha."
              : "Receba no celular quando a Yasmim confirmar, remarcar ou conferir seu pagamento.";
          }
          estado(!!sub);
          bt.onclick = function () {
            bt.disabled = true;
            if (sub) {
              var ep = sub.endpoint;
              sub
                .unsubscribe()
                .then(function () {
                  return req("/api/paciente/push", { endpoint: ep, ativo: false });
                })
                .then(function () {
                  sub = null;
                  estado(false);
                })
                .catch(function () {})
                .finally(function () {
                  bt.disabled = false;
                });
              return;
            }
            Notification.requestPermission().then(function (pm) {
              if (pm !== "granted") {
                t.textContent = "Permissão não concedida. Você pode ativar depois.";
                bt.disabled = false;
                return;
              }
              return req("/api/paciente/push")
                .then(function (k) {
                  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave(k.chave) });
                })
                .then(function (s2) {
                  sub = s2;
                  return req("/api/paciente/push", { endpoint: s2.endpoint, ativo: true });
                })
                .then(function () {
                  estado(true);
                })
                .catch(function (e) {
                  t.textContent = "Não foi possível ativar: " + ((e && e.message) || "erro");
                })
                .finally(function () {
                  bt.disabled = false;
                });
            });
          };
        });
      })
      .catch(function () {
        t.textContent = "Não foi possível preparar as notificações neste navegador.";
      });
  }
  function cobrancasTodas(lid) {
    var k = pkDoPrimeiro(lid);
    return ((DATA && DATA.lancamentos) || []).filter(function (c) {
      return (
        (c.referencia === "lead:" + lid ||
          c.referencia === "desl:" + lid ||
          (k && c.tipo === "pacote" && Number(c.pacote_id) === Number(k.id))) &&
        c.status !== "cancelado" &&
        c.status !== "estornado"
      );
    });
  }
  function fase(x) {
    var cs = cobrancasTodas(x.id),
      pend = cs.some(function (c) {
        return c.status === "pendente" && Number(c.valor) > 0;
      }),
      conf = cs.some(function (c) {
        return c.status === "comprovante_enviado";
      }),
      pago =
        cs.length &&
        cs.every(function (c) {
          return c.status === "pago" || c.status === "incluido_no_pacote" || Number(c.valor) === 0;
        });
    if (x.status === "Novo" || x.status === "Em contato")
      return ["Agendamento solicitado · aguardando confirmação", "wait", 1];
    if (x.status === "Agendado") {
      if (pend) return ["Agendamento confirmado · aguardando pagamento", "wait", 2];
      if (conf) return ["Pagamento enviado · em conferência", "wait", 3];
      if (pago) return ["Pagamento confirmado · aguardando o atendimento", "ok", 3];
      return ["Agendamento confirmado", "ok", 2];
    }
    if (x.status === "Concluído") return ["Atendimento concluído", "ok", 4];
    if (x.status === "Não compareceu") return ["Não compareceu", "cancel", 0];
    return [x.status === "Cancelado" ? "Cancelado" : statusLabel(x.status), "cancel", 0];
  }
  function etapas(x) {
    var f = fase(x);
    if (!f[2]) return null;
    var w = el("ol", "");
    w.setAttribute("aria-label", "Etapas do agendamento");
    w.style.cssText = "display:flex;gap:6px;list-style:none;padding:0;margin:10px 0 4px;flex-wrap:wrap";
    ["Solicitado", "Confirmado", "Pagamento", "Concluído"].forEach(function (t, i) {
      var li = el("li", "", (i < f[2] ? "✓ " : "") + t),
        on = i < f[2] || i === f[2] - 1;
      li.style.cssText =
        "font-size:12px;padding:5px 10px;border-radius:999px;border:1px solid " +
        (i < f[2] ? "#202B1B" : "#DDD8CB") +
        ";background:" +
        (i < f[2] ? "#202B1B" : "transparent") +
        ";color:" +
        (i < f[2] ? "#fff" : "#5B6052");
      if (i === f[2] - 1) li.setAttribute("aria-current", "step");
      w.appendChild(li);
    });
    return w;
  }
  function agendaInfo(it, x) {
    var et = etapas(x);
    if (et) it.appendChild(et);
    var pb = null,
      pend = x.status === "Agendado" ? cobrancasDe(x.id) : [];
    if (pend.length) {
      var tot = pend.reduce(function (n, c) {
          return n + (Number(c.valor) || 0);
        }, 0),
        falta = pend.filter(function (c) {
          return c.status === "pendente";
        }).length;
      pb = button(
        falta ? "Pagar com Pix e enviar comprovante (" + money(tot) + ")" : "Comprovante enviado: ver pagamento",
        "small",
        function () {
          setPage("finance");
        }
      );
      pb.style.marginTop = "8px";
    }
    var box = el("div", "muted");
    var q = [];
    if ((x.status === "Novo" || x.status === "Em contato") && x.hdia && Number(x.reserva_expira) > 0)
      q.push(
        "Seu horário está reservado até " +
          fdt(Number(x.reserva_expira)) +
          ". Se a Yasmim não responder até lá, ele volta a ficar livre. Isto ainda não é a confirmação."
      );
    if (x.status === "Agendado" && Number(x.deslocamento) > 0)
      q.push(
        "Deslocamento combinado: R$ " +
          Number(x.deslocamento).toFixed(2).replace(".", ",") +
          ". O pagamento por Pix só é feito depois da confirmação, e a Yasmim confere o recebimento."
      );
    if (x.status === "Não compareceu")
      q.push(
        "Registrado como não comparecimento. Fale com a Yasmim para remarcar." +
          (x.pacote_id ? " Esta sessão foi descontada do pacote." : "")
      );
    if (x.status === "Cancelado" && Number(x.consome) === 1)
      q.push("Cancelado com menos de 12 horas: a sessão foi descontada do pacote.");
    ((DATA && DATA.agenda_historico) || [])
      .filter(function (h) {
        return h.lead_id === x.id && h.acao !== "status";
      })
      .slice(0, 4)
      .forEach(function (h) {
        q.push(fdt(h.ts) + " · " + trad(h));
      });
    q.forEach(function (t) {
      var p = el("div", "", t);
      p.style.fontSize = "13px";
      box.appendChild(p);
    });
    if (q.length) it.appendChild(box);
    if (pb) it.appendChild(pb);
  }
  function deslTxt(x) {
    return Number(x && x.deslocamento) > 0
      ? " · Deslocamento: R$ " + Number(x.deslocamento).toFixed(2).replace(".", ",")
      : "";
  }
  function statusLabel(s) {
    return s === "Novo" ? "Aguardando confirmação" : s === "Agendado" ? "Confirmado" : s || "Em análise";
  }
  function setPage(page) {
    ["home", "booking", "packages", "history", "finance", "profile"].forEach(function (p) {
      $("page-" + p).classList.toggle("hidden", p !== page);
    });
    document.querySelectorAll(".nav button").forEach(function (b) {
      b.classList.toggle("active", b.dataset.page === page);
    });
    if (page === "booking")
      $("bookingDate").min = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }
  function showAuth() {
    $("boot").classList.add("hidden");
    $("portal").classList.add("hidden");
    $("auth").classList.remove("hidden");
  }
  function showPortal(d) {
    $("boot").classList.add("hidden");
    $("auth").classList.add("hidden");
    $("portal").classList.remove("hidden");
    if (d && d.paciente) {
      DATA = d;
      render();
    } else load();
  }
  function load() {
    return req("/api/paciente/dados")
      .then(function (d) {
        DATA = d;
        render();
        return d;
      })
      .catch(function (e) {
        if (e.status === 401) {
          showAuth();
        } else msg($("feedback"), "Não foi possível carregar seus dados. " + e.message, "err");
      });
  }

  /* V30: pacotes com situação (aguardando pagamento → em conferência → ativo → concluído/vencido/cancelado/encerrado). */
  var PKN = {
    aguardando_pagamento: "Aguardando pagamento",
    em_conferencia: "Pagamento em conferência",
    ativo: "Ativo",
    concluido: "Concluído",
    vencido: "Vencido",
    cancelado: "Cancelado",
    encerrado_devolucao: "Encerrado com devolução"
  };
  var PKT = {
    aguardando_pagamento: "wait",
    em_conferencia: "wait",
    ativo: "ok",
    concluido: "ok",
    vencido: "cancel",
    cancelado: "cancel",
    encerrado_devolucao: "cancel"
  };
  function hojeR() {
    return (DATA && DATA.hoje) || new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10);
  }
  function pkAberto(p) {
    return p.status
      ? ["aguardando_pagamento", "em_conferencia", "ativo", "vencido"].indexOf(p.status) > -1
      : Number(p.ativo) !== 0;
  }
  function pkUsavel(p, used) {
    if (p.status) return p.status === "ativo" && Number(p.saldo) > 0 && (!p.vence || p.vence >= hojeR());
    var pay = p.pagamento_status || "sem_lancamento";
    return (
      Number(p.ativo) !== 0 &&
      Number(p.total) > Number((used || {})[p.id] || 0) &&
      (pay === "pago" || pay === "sem_lancamento" || pay === "sem_status")
    );
  }
  function pkSaldo(p, used) {
    return p.status ? Math.max(0, Number(p.saldo) || 0) : Math.max(0, Number(p.total) - Number((used || {})[p.id] || 0));
  }
  function pkDe(id) {
    return (
      ((DATA && DATA.pacotes) || []).filter(function (k) {
        return Number(k.id) === Number(id);
      })[0] || null
    );
  }
  function snapDe(x) {
    try {
      return x && x.pac_snap ? JSON.parse(x.pac_snap) : null;
    } catch (e) {
      return null;
    }
  }
  function catItem(id) {
    return (
      ((DATA && DATA.catalogo) || []).filter(function (c) {
        return c.id === id;
      })[0] || null
    );
  }
  function catParaRenovar(p) {
    var cs = (DATA && DATA.catalogo) || [];
    return (
      cs.filter(function (c) {
        return c.servico === p.servico && c.plano === p.plano;
      })[0] ||
      cs.filter(function (c) {
        return c.servico === p.servico && Number(c.destaque);
      })[0] ||
      cs.filter(function (c) {
        return c.servico === p.servico;
      })[0] ||
      null
    );
  }
  function renovar(item) {
    if (!item) {
      toast("Este pacote não está disponível no momento. Fale com a Yasmim.");
      return;
    }
    PRESEL = "cat:" + item.id;
    renderBooking();
    setPage("booking");
    window.scrollTo(0, 0);
  }
  /* cobranças do pacote ainda em aberto (pacote + deslocamento da 1ª sessão): um comprovante paga as duas */
  function pkCobrancas(p) {
    var ls = (DATA && DATA.lancamentos) || [],
      out = ls.filter(function (c) {
        return (
          c.tipo === "pacote" &&
          Number(c.pacote_id) === Number(p.id) &&
          (c.status === "pendente" || c.status === "comprovante_enviado")
        );
      });
    if (p.lead_id)
      out = out.concat(
        ls.filter(function (c) {
          return (
            c.referencia === "desl:" + p.lead_id &&
            (c.status === "pendente" || c.status === "comprovante_enviado") &&
            Number(c.valor) > 0
          );
        })
      );
    return out;
  }
  function pkDoPrimeiro(lid) {
    return (
      ((DATA && DATA.pacotes) || []).filter(function (k) {
        return k.status && Number(k.lead_id) === Number(lid);
      })[0] || null
    );
  }
  function sessaoN(x) {
    var k = pkDe(x.pacote_id);
    if (!k || !k.status) return "";
    var ls = ((DATA && DATA.solicitacoes) || [])
        .filter(function (l) {
          return Number(l.pacote_id) === Number(k.id) && (l.status !== "Cancelado" || Number(l.consome) === 1);
        })
        .sort(function (a, b) {
          return a.id - b.id;
        }),
      i = ls
        .map(function (l) {
          return l.id;
        })
        .indexOf(x.id);
    return i < 0 ? "" : "Sessão do pacote " + k.nome + " (" + (i + 1) + "/" + k.total + ")";
  }
  function pkLinhaLead(it, x) {
    var sn = snapDe(x),
      k = x.pacote_id ? pkDe(x.pacote_id) : null,
      t = "";
    if (k && k.status) t = sessaoN(x) || "Sessão do pacote " + k.nome;
    else if (sn)
      t =
        "Pacote " +
        sn.nome +
        " · " +
        sn.sessoes +
        " sessões · " +
        money(sn.valor) +
        " (validade de " +
        sn.validade +
        " dias contada a partir do pagamento)";
    if (t) {
      var d = el("div", "pk-tag", t);
      it.appendChild(d);
    }
  }
  function render() {
    var d = DATA,
      p = d.paciente || {},
      pk = d.pacotes || [],
      ss = d.sessoes || [],
      rq = d.solicitacoes || [],
      active = pk.filter(pkAberto),
      archived = pk.filter(function (x) {
        return !pkAberto(x);
      }),
      used = {};
    ss.forEach(function (x) {
      if (x.pacote_id) used[x.pacote_id] = (used[x.pacote_id] || 0) + 1;
    });
    var remaining = active
        .filter(function (x) {
          return pkUsavel(x, used);
        })
        .reduce(function (n, x) {
          return n + pkSaldo(x, used);
        }, 0),
      pending = rq.filter(function (x) {
        return x.status === "Novo" || x.status === "Em contato";
      }).length,
      confirmed = rq.filter(function (x) {
        return x.status === "Agendado";
      }).length;
    $("headName").textContent = p.nome || "Área do paciente";
    renderHome(p, active, ss, rq, remaining, pending, confirmed, used);
    renderBooking();
    renderPackages(active, archived, used);
    renderHistory(ss);
    renderFinance(ss, pk);
    renderProfile(p);
    if (RENOVAR) {
      var ri = catItem(RENOVAR);
      RENOVAR = "";
      if (ri) renovar(ri);
    }
  }
  function renderHome(p, packages, sessions, requests, remaining, pending, confirmed, used) {
    var root = $("page-home");
    root.textContent = "";
    var hero = el("section", "hero");
    hero.appendChild(el("h1", "", "Olá, " + (p.nome || "").split(" ")[0] + "!"));
    hero.appendChild(
      el("p", "", "Seu cuidado continua por aqui. Acompanhe seus atendimentos e organize seus próximos passos.")
    );
    root.appendChild(hero);
    var stats = el("div", "stats");
    [
      ["Sessões para agendar", remaining],
      ["Pacotes ativos", packages.length],
      ["Pedidos em andamento", pending + confirmed],
      ["Atendimentos registrados", sessions.length]
    ]
      .filter(function (x) {
        return Number(x[1]) > 0;
      })
      .forEach(function (x) {
        var c = el("div", "stat");
        c.appendChild(el("small", "", x[0]));
        c.appendChild(el("strong", "", x[1]));
        stats.appendChild(c);
      });
    if (stats.children.length) root.appendChild(stats);
    var pkh = packages.filter(function (k) {
      return ["ativo", "vencido", "aguardando_pagamento", "em_conferencia"].indexOf(k.status) > -1;
    });
    if (pkh.length) {
      var cp = card(pkh.length > 1 ? "Meus pacotes" : "Meu pacote", "Quantas sessões faltam e quando o pacote vence.");
      pkh.forEach(function (k) {
        var w = el("div", "pk-home");
        w.appendChild(el("b", "", k.nome + (k.servico ? " · " + nCom(k.servico) : "")));
        var r = pkResumo(k);
        if (r) w.appendChild(r);
        if (k.status === "ativo" && Number(k.saldo) > 0)
          w.appendChild(
            button("Agendar próxima sessão", "small", function () {
              PRESEL = String(k.id);
              renderBooking();
              setPage("booking");
            })
          );
        cp.appendChild(w);
      });
      root.appendChild(cp);
    }
    var layout = el("div", "layout"),
      left = card("Próximos atendimentos", "Acompanhe as solicitações e os horários confirmados."),
      right = card("Avisos e acompanhamento", "Informações importantes da sua área.");
    var upcoming = requests
      .filter(function (x) {
        return x.status === "Agendado" || x.status === "Novo" || x.status === "Em contato";
      })
      .slice(0, 4);
    if (!upcoming.length) left.appendChild(el("div", "empty", "Você ainda não possui atendimentos futuros."));
    upcoming.forEach(function (x) {
      var it = el("div", "item"),
        top = el("div", "item-top");
      top.appendChild(svcB(x.servico));
      top.appendChild(el("span", "status " + fase(x)[1], fase(x)[0]));
      it.appendChild(top);
      pkLinhaLead(it, x);
      it.appendChild(
        el(
          "div",
          "muted",
          x.agendado
            ? "Confirmado para " + (x.hdia ? horaTxt(x) : x.agendado)
            : x.hdia
              ? "Horário reservado: " + horaTxt(x) + " (ainda não confirmado)"
              : date(x.turno.split(" · ")[0]) + " · " + (x.turno.split(" · ")[1] || "Turno a combinar")
        )
      );
      agendaInfo(it, x);
      if (x.status === "Agendado") agendaBtn(it, x);
      left.appendChild(it);
    });
    left.appendChild(
      button("Solicitar atendimento", "", function () {
        setPage("booking");
      })
    );
    var notices = [];
    if (pending) notices.push(pl(pending, "solicitação aguardando", "solicitações aguardando") + " confirmação.");
    if (remaining <= 2 && packages.length) notices.push("Você está com poucas sessões disponíveis.");
    packages
      .filter(function (k) {
        return k.status === "aguardando_pagamento";
      })
      .forEach(function (k) {
        var cs = pkCobrancas(k);
        notices.push(
          "Pacote " +
            k.nome +
            " aguardando pagamento" +
            (cs.length
              ? " de " +
                money(
                  cs.reduce(function (n, c) {
                    return n + Number(c.valor);
                  }, 0)
                )
              : "") +
            ". Pague por Pix e envie o comprovante em Financeiro."
        );
      });
    packages
      .filter(function (k) {
        return (
          k.status === "ativo" &&
          k.vence &&
          k.vence <= new Date(Date.parse(hojeR()) + 7 * 864e5).toISOString().slice(0, 10) &&
          Number(k.saldo) > 0
        );
      })
      .forEach(function (k) {
        var z = pkPrazo(k);
        notices.push(
          "Seu pacote " +
            k.nome +
            " " +
            (z ? z.t.toLowerCase() : "vence em " + date(k.vence)) +
            " (" +
            date(k.vence) +
            ") e ainda tem " +
            pl(k.saldo, "sessão", "sessões") +
            " para agendar. Agende para não perder."
        );
      });
    if (!packages.length) notices.push("Você não possui pacotes ativos no momento.");
    if (!notices.length) notices.push("Tudo em dia! Consulte seus pacotes e histórico sempre que precisar.");
    notices.forEach(function (t) {
      right.appendChild(el("div", "notice", t));
    });
    var av = ((DATA && DATA.avisos) || []).slice(0, 3);
    if (av.length) {
      right.appendChild(el("b", "", "Últimos avisos"));
      av.forEach(function (a) {
        var d = el("div", "muted", fdt(Number(a.criado)) + " · " + a.texto);
        d.style.cssText = "font-size:13px;margin:6px 0";
        right.appendChild(d);
      });
    }
    pushCard(right);
    right.appendChild(
      button("Ver meus pacotes", "ghost", function () {
        setPage("packages");
      })
    );
    var ult = ultimoAtendimento(requests, sessions);
    if (ult && !upcoming.length) {
      var nb = button("Agendar de novo: " + nCom(ult), "ghost", function () {
        deNovo(ult);
      });
      nb.style.marginLeft = "8px";
      right.appendChild(nb);
    }
    layout.append(left, right);
    var avc = avaliarCard();
    if (avc) root.appendChild(avc);
    root.appendChild(layout);
  }
  /* V38: "Agendar de novo" usa o último atendimento (e o pacote que ainda tem saldo para ele, se houver) */
  function ultimoAtendimento(requests, sessions) {
    var c = (requests || []).filter(function (x) {
      return x.status === "Concluído" && x.servico && !/informa/i.test(x.servico);
    })[0];
    if (c) return c.servico;
    var s = (sessions || [])[0];
    return s && s.servico ? s.servico : "";
  }
  function deNovo(sv) {
    var d = DATA || {},
      used = {};
    (d.sessoes || []).forEach(function (x) {
      if (x.pacote_id) used[x.pacote_id] = (used[x.pacote_id] || 0) + 1;
    });
    var pk = (d.pacotes || []).filter(function (p) {
      return pkUsavel(p, used) && (!p.servico || p.servico === sv);
    })[0];
    PRESEL = pk ? String(pk.id) : "";
    PRESVC = sv;
    renderBooking();
    setPage("booking");
    window.scrollTo(0, 0);
    toast(
      pk
        ? "Mesmo atendimento, usando seu pacote " + pk.nome + ". Agora é só escolher o horário."
        : "Mesmo atendimento da última vez. Agora é só escolher o horário."
    );
  }
  /* V38: depois do atendimento concluído, pede a avaliação aqui mesmo (entra para aprovação da Yasmim) */
  function avaliarCard() {
    var a = (DATA && DATA.avaliar) || [];
    if (!a.length) return null;
    var x = a[0],
      c = card(
        "Como foi seu atendimento?",
        "Sua opinião ajuda a Yasmim e quem está procurando atendimento. Leva 1 minuto."
      ),
      nota = 0,
      st = el("div", "stars-p");
    st.setAttribute("role", "radiogroup");
    st.setAttribute("aria-label", "Nota de 1 a 5");
    c.appendChild(el("p", "muted", nCom(x.servico) + (x.hdia ? " · " + date(x.hdia) : "")));
    for (var i = 1; i <= 5; i++)
      (function (n) {
        var b = el("button", "star", "★");
        b.type = "button";
        b.setAttribute("role", "radio");
        b.setAttribute("aria-label", n + " de 5");
        b.addEventListener("click", function () {
          nota = n;
          [].forEach.call(st.children, function (z, j) {
            z.classList.toggle("on", j < n);
            z.setAttribute("aria-checked", j === n - 1 ? "true" : "false");
          });
        });
        st.appendChild(b);
      })(i);
    c.appendChild(st);
    var tx = el("textarea", "");
    tx.rows = 3;
    tx.maxLength = 600;
    tx.placeholder = "Conte como foi (opcional). Não inclua informações de saúde.";
    var lb = el("label", "", "Comentário (opcional)");
    c.append(lb, tx);
    var ck = el("label", "chk-p"),
      cb = el("input", "");
    cb.type = "checkbox";
    ck.append(cb, el("span", "", "Autorizo publicar no site, com meu primeiro nome, depois da aprovação da Yasmim."));
    c.appendChild(ck);
    var fb = el("p", "msg hidden", "");
    fb.setAttribute("role", "status");
    var env = button("Enviar avaliação", "", function () {
      if (!nota) return msg(fb, "Escolha de 1 a 5 estrelas.", "err");
      if (!cb.checked) return msg(fb, "Marque a autorização para enviar.", "err");
      env.disabled = true;
      req("/api/paciente/avaliacao", { lead_id: x.id, nota: nota, comentario: tx.value, consent: true })
        .then(function (r) {
          c.textContent = "";
          c.appendChild(el("h3", "", "Obrigada pela avaliação!"));
          c.appendChild(el("p", "muted", "Ela aparece no site depois da aprovação da Yasmim."));
          if (r && r.google) {
            c.appendChild(el("p", "", "Se puder, deixe também no Google. Ajuda muito quem procura atendimento."));
            var g = document.createElement("a");
            g.className = "btn";
            g.href = r.google;
            g.target = "_blank";
            g.rel = "noopener";
            g.textContent = "Avaliar no Google";
            c.appendChild(g);
          }
          DATA.avaliar = [];
        })
        .catch(function (er) {
          msg(
            fb,
            er.message === "ja_avaliado"
              ? "Este atendimento já foi avaliado."
              : "Não foi possível enviar agora. Tente de novo.",
            "err"
          );
        })
        .finally(function () {
          env.disabled = false;
        });
    });
    c.append(env, fb);
    return c;
  }
  /* V38: lista de espera. Quando abrirem horários, chega um aviso aqui e a Yasmim também vê a lista no painel. */
  function esperaBox(svc, shift, obs) {
    var w = el("div", "espera");
    var e = DATA && DATA.espera,
      fb = el("p", "msg hidden", "");
    fb.setAttribute("role", "status");
    if (e) {
      w.appendChild(
        el(
          "p",
          "",
          "Você está na lista de espera desde " +
            fdate(e.criado) +
            (e.turno ? " (preferência: " + e.turno + ")" : "") +
            ". Quando abrir horário, você recebe um aviso aqui."
        )
      );
      w.appendChild(
        button("Sair da lista de espera", "linkish small", function () {
          var b = this;
          b.disabled = true;
          req("/api/paciente/espera", { acao: "sair" })
            .then(function () {
              return load();
            })
            .then(function () {
              toast("Você saiu da lista de espera.");
            })
            .catch(function () {
              msg(fb, "Não foi possível agora. Tente de novo.", "err");
              b.disabled = false;
            });
        })
      );
    } else {
      w.appendChild(el("p", "muted", "Nenhum horário serve?"));
      w.appendChild(
        button("Entrar na lista de espera", "ghost small", function () {
          var b = this;
          b.disabled = true;
          req("/api/paciente/espera", { servico: nCom(svc.value), turno: shift.value, obs: obs.value })
            .then(function () {
              return load();
            })
            .then(function () {
              setPage("booking");
              toast("Pronto! Você entrou na lista de espera. Quando abrir horário, você recebe um aviso aqui.");
            })
            .catch(function () {
              msg(fb, "Não foi possível entrar na lista agora. Tente de novo.", "err");
              b.disabled = false;
            });
        })
      );
    }
    w.appendChild(fb);
    return w;
  }

  function renderBooking() {
    var root = $("page-booking");
    root.textContent = "";
    var head = el("div", "page-title");
    head.append(el("div", "", null));
    head.firstChild.appendChild(el("h2", "", "Central de agendamento"));
    head.firstChild.appendChild(
      el(
        "p",
        "muted",
        "Marque uma sessão usando o seu pacote, pagando só esta sessão ou comprando um pacote novo. O valor aparece antes de enviar."
      )
    );
    root.appendChild(head);
    var d = DATA || {},
      packages = d.pacotes || [],
      sessions = d.sessoes || [],
      used = {};
    sessions.forEach(function (x) {
      if (x.pacote_id) used[x.pacote_id] = (used[x.pacote_id] || 0) + 1;
    });
    var available = packages.filter(function (p) {
        return pkUsavel(p, used);
      }),
      cat = d.catalogo || [],
      PR = d.precos || {};
    var pendingPackages = packages.filter(function (p) {
      return p.status
        ? ["aguardando_pagamento", "em_conferencia"].indexOf(p.status) > -1
        : Number(p.ativo) !== 0 &&
            Number(p.total) > Number(used[p.id] || 0) &&
            ["pendente", "comprovante_enviado"].includes(p.pagamento_status);
    });
    var c = card(
      "Solicitar atendimento",
      "Escolha como quer agendar, o atendimento e o horário. Confira o valor antes de enviar."
    );
    var form = el("form", "");
    var mode = el("select", "");
    var av = el("option", "", "Só esta sessão (sessão avulsa)");
    av.value = "";
    mode.appendChild(av);
    if (available.length) {
      var g1 = el("optgroup", "");
      g1.label = "Usar um pacote que já tenho";
      available.forEach(function (p) {
        var n = pkSaldo(p, used);
        var o = el("option", "", p.nome + " · " + (n === 1 ? "resta 1 sessão" : "restam " + n + " sessões"));
        o.value = String(p.id);
        g1.appendChild(o);
      });
      mode.appendChild(g1);
    }
    if (cat.length) {
      var gs = {};
      cat.forEach(function (it) {
        var g2 = gs[it.atendimento];
        if (!g2) {
          g2 = gs[it.atendimento] = el("optgroup", "");
          g2.label = "Comprar pacote novo · " + it.atendimento;
          mode.appendChild(g2);
        }
        var o = el("option", "", it.nome + " · " + it.sessoes + " sessões · " + money(it.valor).replace(/,00$/, ""));
        o.value = "cat:" + it.id;
        g2.appendChild(o);
      });
    }
    var svc = el("select", "");
    var prices = [
      ["Massagem relaxante + Ventosaterapia", 60],
      ["Liberação miofascial + Ventosaterapia", 80],
      ["Ventosa + Liberação + Dry needling", 120]
    ].map(function (x) {
      return [x[0], PR[x[0]] != null ? Number(PR[x[0]]) : x[1]];
    });
    prices.forEach(function (x) {
      var o = el("option", "", nCom(x[0]) + " · " + money(x[1]));
      o.value = x[0];
      svc.appendChild(o);
    });
    var dateIn = el("input", "");
    dateIn.type = "date";
    dateIn.id = "bookingDate";
    dateIn.required = true;
    dateIn.min = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    var shift = el("select", "");
    ["Manhã", "Tarde", "A combinar"].forEach(function (x) {
      var o = el("option", "", x);
      o.value = x;
      shift.appendChild(o);
    });
    var obs = el("textarea", "");
    obs.rows = 3;
    obs.maxLength = 400;
    obs.placeholder = "Conte se há alguma preferência de horário.";
    var dois = el("label", "chk-p"),
      doisCb = el("input", "");
    doisCb.type = "checkbox";
    dois.append(doisCb, el("span", "", "Somos 2 pessoas na mesma casa"));
    var nome2 = el("input", "");
    nome2.maxLength = 80;
    nome2.autocomplete = "off";
    var nome2W = el("div", ""),
      nome2L = el("label", "", "Nome da 2ª pessoa");
    nome2.id = "nome2";
    nome2L.htmlFor = "nome2";
    nome2W.append(nome2L, nome2);
    nome2W.hidden = true;
    var priceBox = el("div", "notice", "Valor previsto: " + money(prices[0][1]));
    var updatePrice = function () {
      var pack = available.filter(function (x) {
          return String(x.id) === mode.value;
        })[0],
        it = /^cat:/.test(mode.value) ? catItem(mode.value.slice(4)) : null;
      if (pack && pack.servico) {
        svc.value = pack.servico;
        svc.disabled = true;
      } else if (it) {
        svc.value = it.servico;
        svc.disabled = true;
      } else {
        svc.disabled = false;
      }
      dateIn.max = pack && pack.vence ? pack.vence : "";
      if (pack) {
        priceBox.textContent =
          "Este atendimento será descontado do pacote “" +
          pack.nome +
          "”. Não haverá cobrança avulsa por esta sessão." +
          (pack.vence ? " Escolha uma data até " + date(pack.vence) + "." : "");
      } else if (it) {
        var eco = Number(it.avulso) * Number(it.sessoes) - Number(it.valor);
        priceBox.textContent =
          "Pacote " +
          it.nome +
          ": " +
          it.sessoes +
          " sessões por " +
          money(it.valor) +
          " (" +
          money(it.valor / it.sessoes) +
          " por sessão" +
          (eco > 0 ? ", economia de " + money(eco) : "") +
          "). Validade de " +
          it.validade +
          " dias contada a partir do pagamento. Este pedido já marca a 1ª sessão. Nada é cobrado agora: depois que a Yasmim confirmar, você paga o pacote + o deslocamento por Pix, antes da 1ª sessão.";
      } else {
        var found = prices.filter(function (x) {
            return x[0] === svc.value;
          })[0],
          vv = found ? found[1] : 0;
        priceBox.textContent = doisCb.checked
          ? "Valor previsto para 2 pessoas: 2 × " +
            money(vv) +
            " = " +
            money(vv * 2) +
            " + um deslocamento só (combinado com a Yasmim). O atendimento das duas leva cerca de 2 horas."
          : "Valor previsto a pagar: " + money(vv) + " + deslocamento (combinado com a Yasmim).";
      }
      dois.hidden = !!(pack || it);
      if (dois.hidden && doisCb.checked) {
        doisCb.checked = false;
        nome2W.hidden = true;
        carregar();
      }
    };
    mode.addEventListener("change", updatePrice);
    svc.addEventListener("change", updatePrice);
    var slotSel = el("select", ""),
      slotWrap = null,
      dateWrap = null,
      shiftWrap = null,
      ALL = [],
      ALT = false,
      MAIS = false;
    slotSel.hidden = true;
    var o0 = el("option", "", "Prefiro informar data e turno");
    o0.value = "";
    slotSel.appendChild(o0);
    var picker = el("div", "slots"),
      altBtn = button("Prefiro informar data e turno", "linkish small", function () {
        ALT = !ALT;
        slotSel.value = "";
        modo();
      }),
      altNote = el("p", "muted small", "");
    [
      ["Como você quer agendar?", mode],
      ["Atendimento", svc],
      [null, dois],
      [null, nome2W],
      ["Escolha um horário livre", picker],
      ["Data preferida", dateIn],
      ["Turno preferido", shift],
      ["Observações (opcional)", obs]
    ].forEach(function (x) {
      if (x[0] === null) {
        form.appendChild(x[1]);
        return;
      }
      var wrap = el("div", "");
      var l = el("label", "", x[0]);
      wrap.append(l, x[1]);
      if (x[1] === picker) {
        slotWrap = wrap;
        wrap.append(slotSel, altNote);
        wrap.hidden = true;
        form.appendChild(wrap);
        var aw = el("div", "alt-wrap");
        aw.appendChild(altBtn);
        form.appendChild(aw);
        slotWrap.alt = aw;
        return;
      }
      if (x[1] === dateIn) dateWrap = wrap;
      if (x[1] === shift) shiftWrap = wrap;
      form.appendChild(wrap);
    });
    /* V30 (ajuste antes da publicação): os horários livres do calendário são a opção principal; data e turno ficam como alternativa. */
    var DSN = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
    function desenha() {
      picker.textContent = "";
      var max = dateIn.max || "",
        vis = ALL.filter(function (x) {
          return !max || x.dia <= max;
        }),
        dias = [];
      vis.forEach(function (x) {
        if (dias.indexOf(x.dia) < 0) dias.push(x.dia);
      });
      if (
        slotSel.value &&
        !vis.some(function (x) {
          return x.v === slotSel.value;
        })
      )
        slotSel.value = "";
      var lim = MAIS ? dias.length : Math.min(dias.length, 5);
      dias.slice(0, lim).forEach(function (dia) {
        var p = dia.split("-"),
          dt = new Date(+p[0], +p[1] - 1, +p[2]),
          box = el("div", "slot-dia");
        box.appendChild(el("b", "", DSN[dt.getDay()] + ", " + p[2] + "/" + p[1]));
        var ch = el("div", "slot-hs");
        vis
          .filter(function (x) {
            return x.dia === dia;
          })
          .forEach(function (x) {
            var b = el("button", "slot" + (slotSel.value === x.v ? " on" : ""), x.h);
            b.type = "button";
            b.setAttribute("aria-pressed", slotSel.value === x.v ? "true" : "false");
            b.setAttribute("aria-label", DSN[dt.getDay()] + ", " + p[2] + "/" + p[1] + " às " + x.h);
            b.addEventListener("click", function () {
              slotSel.value = x.v;
              desenha();
            });
            ch.appendChild(b);
          });
        box.appendChild(ch);
        picker.appendChild(box);
      });
      if (dias.length > lim) {
        var mb = button("Ver mais dias", "linkish small", function () {
          MAIS = true;
          desenha();
        });
        picker.appendChild(mb);
      }
      if (!vis.length) {
        ALT = true;
      }
      modo(vis.length);
    }
    function modo(n) {
      if (n == null)
        n = ALL.filter(function (x) {
          return !dateIn.max || x.dia <= dateIn.max;
        }).length;
      var temSlots = n > 0,
        alt = ALT || !temSlots;
      slotWrap.hidden = !temSlots || alt;
      slotWrap.alt.hidden = !temSlots;
      altBtn.textContent = alt ? "Ver horários livres do calendário" : "Prefiro informar data e turno";
      dateWrap.hidden = !alt;
      shiftWrap.hidden = !alt;
      dateIn.required = alt;
      if (alt) slotSel.value = "";
      altNote.textContent = slotSel.value
        ? "Horário escolhido: " +
          slotSel.value.slice(8, 10) +
          "/" +
          slotSel.value.slice(5, 7) +
          " às " +
          slotSel.value.slice(11) +
          "."
        : "";
    }
    mode.addEventListener("change", desenha);
    function carregar() {
      var d = new Date(),
        ms = [],
        i;
      for (i = 0; i < 3; i++) {
        var t = new Date(d.getFullYear(), d.getMonth() + i, 1);
        ms.push(t.getFullYear() + "-" + ("0" + (t.getMonth() + 1)).slice(-2));
      }
      ALL = [];
      while (slotSel.options.length > 1) slotSel.remove(1);
      slotSel.value = "";
      var DS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
      Promise.all(
        ms.map(function (m) {
          return fetch("/api/agenda?mes=" + m + (doisCb.checked ? "&pessoas=2" : ""), { cache: "no-store" })
            .then(function (r) {
              return r.ok ? r.json() : { dias: {} };
            })
            .catch(function () {
              return { dias: {} };
            });
        })
      ).then(function (rs) {
        var n = 0;
        rs.forEach(function (r) {
          Object.keys(r.dias || {})
            .sort()
            .forEach(function (dia) {
              r.dias[dia].forEach(function (h) {
                if (n >= 60) return;
                n++;
                var p = dia.split("-"),
                  dt = new Date(+p[0], +p[1] - 1, +p[2]);
                var o = el("option", "", DS[dt.getDay()] + ", " + p[2] + "/" + p[1] + " às " + h);
                o.value = dia + "T" + h;
                slotSel.appendChild(o);
                ALL.push({ dia: dia, h: h, v: dia + "T" + h });
              });
            });
        });
        desenha();
      });
    }
    carregar();
    doisCb.addEventListener("change", function () {
      nome2W.hidden = !doisCb.checked;
      if (doisCb.checked) nome2.focus();
      else nome2.value = "";
      ALT = false;
      updatePrice();
      carregar();
    });
    if (PRESEL) {
      var okp = [].some.call(mode.options, function (o) {
        return o.value === PRESEL;
      });
      if (okp) mode.value = PRESEL;
      PRESEL = "";
    }
    if (PRESVC) {
      if (
        [].some.call(svc.options, function (o) {
          return o.value === PRESVC;
        })
      )
        svc.value = PRESVC;
      PRESVC = "";
    }
    updatePrice();
    form.appendChild(priceBox);
    if (pendingPackages.length) {
      var note = el(
        "div",
        "notice",
        (pendingPackages.length === 1 ? "Você possui um pacote aguardando" : "Você possui pacotes aguardando") +
          " o pagamento ou a conferência. As próximas sessões ficam disponíveis depois que a Yasmim confirmar o pagamento."
      );
      form.appendChild(note);
    }
    var actions = el("div", "form-actions");
    var send = el("button", "btn", "Enviar solicitação");
    send.type = "submit";
    actions.appendChild(send);
    form.appendChild(actions);
    var feedback = el("p", "msg hidden", "");
    feedback.setAttribute("role", "status");
    form.appendChild(feedback);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (doisCb.checked && nome2.value.trim().length < 2) return msg(feedback, "Informe o nome da 2ª pessoa.", "err");
      if (!slotSel.value && !dateIn.value)
        return msg(
          feedback,
          dateWrap.hidden
            ? "Escolha um horário livre ou toque em “Prefiro informar data e turno”."
            : "Informe a data preferida.",
          "err"
        );
      send.disabled = true;
      req("/api/paciente/agendar", {
        servico: svc.value,
        horario: slotSel.value,
        data: dateIn.value,
        turno: shift.value,
        obs: obs.value,
        pessoas: doisCb.checked ? 2 : 1,
        pessoa2: doisCb.checked ? nome2.value : "",
        pacote_id: mode.value && !/^cat:/.test(mode.value) ? Number(mode.value) : null,
        pacote: /^cat:/.test(mode.value) ? mode.value.slice(4) : undefined
      })
        .then(function (r) {
          var pedPk = /^cat:/.test(mode.value);
          msg(
            feedback,
            pedPk
              ? "Pedido de pacote enviado. Nada é cobrado agora: depois que a Yasmim confirmar a 1ª sessão, o pagamento por Pix aparece no seu Financeiro. A validade começa a contar depois do pagamento."
              : r.pacote_id
                ? "Solicitação enviada utilizando seu pacote. A sessão só será descontada após a realização do atendimento."
                : "Solicitação enviada. Valor previsto: " +
                  money(r.valor) +
                  ". O pagamento ficará disponível no seu financeiro. A confirmação do horário será feita pela Yasmim." +
                  (r.horario
                    ? " Seu horário fica reservado até a Yasmim responder; isto ainda não é a confirmação."
                    : ""),
            "ok"
          );
          obs.value = "";
          var tt = r.horario
            ? "Horário reservado para você. Ele fica guardado até a Yasmim responder; isto ainda não é a confirmação. Acompanhe em “Minhas solicitações”."
            : "Solicitação enviada. A Yasmim vai responder em breve.";
          return load().then(function () {
            toast(tt);
          });
        })
        .catch(function (er) {
          msg(
            feedback,
            er.message === "limite_de_solicitacoes"
              ? "Você atingiu o limite de solicitações. Tente novamente mais tarde."
              : er.message === "horario_indisponivel"
                ? "Esse horário acabou de ser reservado. Atualize a página e escolha outro."
                : er.message === "pacote_sem_sessoes" || er.message === "horario_ou_saldo_indisponivel"
                  ? "O horário foi ocupado ou o pacote ficou sem saldo (por exemplo, em outra aba). Atualize a página e escolha outra opção."
                  : er.message === "pacote_vencido"
                    ? "A validade deste pacote terminou. Fale com a Yasmim."
                    : er.message === "pacote_nao_ativo"
                      ? "Este pacote ainda aguarda o pagamento. As próximas sessões ficam disponíveis depois da confirmação."
                      : er.message === "data_fora_da_validade"
                        ? "Escolha uma data dentro da validade do pacote."
                        : er.message === "pacote_indisponivel"
                          ? "Esse pacote não está disponível no momento. Atualize a página."
                          : er.message === "pessoa2"
                            ? "Informe o nome da 2ª pessoa."
                            : er.message === "pacote_uma_pessoa"
                              ? "Pacote é individual. Para 2 pessoas, escolha sessão avulsa."
                              : "Não foi possível enviar: " + er.message,
            "err"
          );
        })
        .finally(function () {
          send.disabled = false;
        });
    });
    c.appendChild(form);
    c.appendChild(esperaBox(svc, shift, obs));
    root.appendChild(c);
    var list = card("Minhas solicitações", "Acompanhe o andamento dos seus pedidos.");
    var requests = (DATA && DATA.solicitacoes) || [];
    if (!requests.length) list.appendChild(el("div", "empty", "Você ainda não possui solicitações."));
    requests.forEach(function (x) {
      var it = el("div", "item"),
        top = el("div", "item-top");
      top.appendChild(svcB(x.servico));
      top.appendChild(el("span", "status " + fase(x)[1], fase(x)[0]));
      it.appendChild(top);
      pkLinhaLead(it, x);
      it.appendChild(
        el(
          "div",
          "muted",
          x.agendado
            ? "Data confirmada: " + (x.hdia ? horaTxt(x) : x.agendado)
            : x.hdia
              ? "Horário reservado: " + horaTxt(x) + " (ainda não confirmado)"
              : date((x.turno || "").split(" · ")[0]) + " · " + ((x.turno || "").split(" · ")[1] || "")
        )
      );
      agendaInfo(it, x);
      /* V67: atendimento confirmado que já começou não mostra o botão de cancelar (o servidor também recusa) */
      var jaFoi = x.status === "Agendado" && inicioMs(x) && inicioMs(x) <= Date.now();
      if (["Novo", "Agendado"].includes(x.status) && !jaFoi) {
        it.appendChild(
          button("Solicitar cancelamento", "danger", function () {
            var b = this,
              ini = inicioMs(x),
              kk = x.pacote_id ? pkDe(x.pacote_id) : null,
              tarde = x.status === "Agendado" && kk && kk.status && ini && ini - Date.now() < 12 * 36e5,
              prim =
                kk && Number(kk.lead_id) === x.id && ["aguardando_pagamento", "em_conferencia"].indexOf(kk.status) > -1;
            pergunta({
              titulo: "Cancelar atendimento",
              texto: tarde
                ? "Faltam menos de 12 horas para este atendimento. Cancelar agora gasta 1 sessão do seu pacote."
                : prim
                  ? "Esta é a 1ª sessão de um pacote ainda não pago. Cancelar este pedido também cancela o pacote."
                  : "A Yasmim recebe o aviso e o horário volta a ficar livre.",
              itens: [
                ["Atendimento", nCom(x.servico)],
                ["Quando", x.hdia ? horaTxt(x) : x.agendado || ""]
              ],
              ok: "Cancelar atendimento",
              cancelar: "Manter",
              perigo: true
            }).then(function (sim) {
              if (!sim) return;
              b.disabled = true;
              var envia = function (ci) {
                return req("/api/paciente/solicitacao", ci ? { id: x.id, ciente: true } : { id: x.id });
              };
              envia(tarde)
                .catch(function (er) {
                  if (er.message === "cancelamento_tardio")
                    return pergunta({
                      titulo: "Cancelar mesmo assim?",
                      texto:
                        "Faltam menos de 12 horas para este atendimento. Cancelar agora gasta 1 sessão do seu pacote.",
                      ok: "Cancelar e gastar a sessão",
                      cancelar: "Manter",
                      perigo: true
                    }).then(function (s2) {
                      if (s2) return envia(true);
                      throw { quieto: 1 };
                    });
                  throw er;
                })
                .then(function () {
                  toast("Atendimento cancelado. A Yasmim foi avisada.");
                  return load();
                })
                .catch(function (er) {
                  if (er && er.quieto) return;
                  toast(
                    "Não foi possível cancelar: " +
                      (er.message === "atendimento_ja_passou"
                        ? "o horário deste atendimento já passou. Fale com a Yasmim."
                        : er.message),
                    "err"
                  );
                })
                .finally(function () {
                  b.disabled = false;
                });
            });
          })
        );
      }
      list.appendChild(it);
    });
    root.appendChild(list);
  }

  function renderPackages(active, archived, used) {
    var root = $("page-packages");
    root.textContent = "";
    var title = el("div", "page-title");
    title.appendChild(el("div", ""));
    title.firstChild.append(
      el("h2", "", "Meus pacotes"),
      el("p", "muted", "Acompanhe suas sessões, a validade e o pagamento de cada pacote.")
    );
    root.appendChild(title);
    var c = card("Pacotes em andamento", "O saldo considera as sessões já usadas e as que estão agendadas.");
    if (!active.length) c.appendChild(el("div", "empty", "Você não possui pacotes em andamento."));
    active.forEach(function (p) {
      if (p.status) {
        c.appendChild(pkCardPac(p));
        return;
      }
      var u = used[p.id] || 0,
        total = Number(p.total) || 0,
        it = el("div", "item"),
        top = el("div", "item-top");
      top.appendChild(el("b", "", p.nome));
      top.appendChild(el("span", "status " + (u >= total ? "ok" : "wait"), u >= total ? "Concluído" : "Ativo"));
      it.appendChild(top);
      it.appendChild(
        el("p", "muted", u + " de " + total + " sessões utilizadas · " + Math.max(0, total - u) + " restantes")
      );
      if (p.servico) it.appendChild(el("small", "muted", "Serviço incluído: " + nCom(p.servico)));
      var pay = p.pagamento_status || "sem_lancamento";
      if (pay === "pendente" || pay === "comprovante_enviado")
        it.appendChild(
          el(
            "div",
            "notice",
            pay === "pendente"
              ? "Pagamento do pacote aguardando confirmação. Envie o comprovante na área Financeiro."
              : "Comprovante recebido e aguardando conferência."
          )
        );
      else if (pay === "sem_lancamento" || pay === "sem_status")
        it.appendChild(
          el(
            "small",
            "muted",
            "Pagamento deste pacote foi cadastrado antes do financeiro integrado e não possui baixa registrada."
          )
        );
      var prog = el("div", "progress"),
        bar = el("i", "");
      bar.style.width = Math.min(100, total ? (u / total) * 100 : 0) + "%";
      prog.appendChild(bar);
      it.appendChild(prog);
      it.appendChild(el("small", "muted", "Valor cadastrado: " + money(p.valor)));
      c.appendChild(it);
    });
    root.appendChild(c);
    var cat = (DATA && DATA.catalogo) || [];
    if (cat.length) {
      var nv = card(
        "Contratar um pacote",
        "Pacotes de 4, 8 ou 12 sessões, com valor por sessão menor que o avulso. Recomendado: 1 sessão por semana."
      );
      nv.appendChild(
        button("Ver pacotes e pedir", "secondary", function () {
          renovar(
            cat.filter(function (x) {
              return Number(x.destaque);
            })[0] || cat[0]
          );
        })
      );
      root.appendChild(nv);
    }
    if (archived.length) {
      var a = card("Pacotes encerrados", "Ficam aqui para consulta.");
      archived.forEach(function (p) {
        if (p.status) {
          a.appendChild(pkCardPac(p));
          return;
        }
        var u = used[p.id] || 0;
        a.appendChild(el("div", "item", p.nome + " · " + u + "/" + p.total + " sessões utilizadas · Arquivado"));
      });
      root.appendChild(a);
    }
  }
  /* V45: quanto falta do pacote — sessões e dias até vencer */
  function pkFaltam(p) {
    return Math.max(0, (Number(p.total) || 0) - (Number(p.consumidas) || 0));
  }
  function pkPrazo(p) {
    var st = p.status,
      v = Number(p.validade) || 0;
    if (st === "aguardando_pagamento" || st === "em_conferencia")
      return v
        ? {
            t: "Validade de " + v + (v === 1 ? " dia" : " dias"),
            s: "começa a contar quando o pagamento for confirmado",
            tom: ""
          }
        : null;
    if (!p.vence || ["concluido", "cancelado", "encerrado_devolucao"].indexOf(st) > -1) return null;
    var d = Math.round((Date.parse(p.vence) - Date.parse(hojeR())) / 864e5);
    if (d < 0) return { t: "Venceu", s: "em " + date(p.vence), tom: "err", d: d };
    return {
      t: d === 0 ? "Vence hoje" : d === 1 ? "Vence amanhã" : "Vence em " + d + " dias",
      s: "válido até " + date(p.vence) + (Number(p.prorrogado) ? " (prorrogado)" : ""),
      tom: d <= 7 ? "warn" : "",
      d: d
    };
  }
  function pkResumo(p) {
    if (["ativo", "vencido", "aguardando_pagamento", "em_conferencia"].indexOf(p.status) < 0) return null;
    var f = pkFaltam(p),
      rs = Number(p.reservadas) || 0,
      box = el("div", "pk-resumo"),
      a = el("div", "pk-num");
    a.append(
      el("b", "", f === 0 ? "Nenhuma sessão" : f === 1 ? "Falta 1 sessão" : "Faltam " + f + " sessões"),
      el(
        "small",
        "",
        "de " + pl(Number(p.total) || 0, "sessão", "sessões") + (rs ? " · " + pl(rs, "já agendada", "já agendadas") : "")
      )
    );
    box.appendChild(a);
    var z = pkPrazo(p);
    if (z) {
      var b = el("div", "pk-num" + (z.tom ? " " + z.tom : ""));
      b.append(el("b", "", z.t), el("small", "", z.s));
      box.appendChild(b);
    }
    return box;
  }
  function pkCardPac(p) {
    var it = el("div", "item pk-item"),
      top = el("div", "item-top"),
      tot = Number(p.total) || 0,
      us = Number(p.consumidas) || 0,
      rs = Number(p.reservadas) || 0;
    top.appendChild(el("b", "", p.nome));
    top.appendChild(el("span", "status " + (PKT[p.status] || "wait"), PKN[p.status] || p.status));
    it.appendChild(top);
    if (p.servico) {
      it.appendChild(el("small", "muted", nCom(p.servico) + " · " + money(p.valor)));
      if (NCOM[p.servico]) it.appendChild(el("small", "tec", p.servico));
    }
    var prog = el("div", "progress"),
      bar = el("i", "");
    bar.style.width = Math.min(100, tot ? (us / tot) * 100 : 0) + "%";
    prog.appendChild(bar);
    it.appendChild(prog);
    it.appendChild(
      el(
        "p",
        "pk-saldo",
        us +
          " de " +
          tot +
          (tot === 1 ? " sessão usada" : " sessões usadas") +
          (rs ? " · " + pl(rs, "agendada", "agendadas") : "") +
          " · saldo: " +
          Math.max(0, Number(p.saldo) || 0)
      )
    );
    var rz = pkResumo(p);
    if (rz) it.appendChild(rz);
    else if (p.vence) it.appendChild(el("p", "muted", "Válido até " + date(p.vence)));
    var acts = el("div", "fin-actions");
    if (p.status === "aguardando_pagamento") {
      var cs = pkCobrancas(p),
        tt = cs.reduce(function (n, x) {
          return n + (Number(x.valor) || 0);
        }, 0);
      if (p.pagamento_motivo)
        it.appendChild(
          el("div", "notice err", "Comprovante não aceito: " + p.pagamento_motivo + ". Envie um novo comprovante.")
        );
      it.appendChild(
        el(
          "div",
          "notice",
          cs.length > 1
            ? "Total a pagar agora: " +
                money(tt) +
                " (pacote + deslocamento da 1ª sessão). Pagamento integral por Pix antes da 1ª sessão."
            : "Total a pagar agora: " + money(tt) + ". Pagamento integral por Pix antes da 1ª sessão."
        )
      );
      if (cs.length)
        acts.appendChild(
          button("Pagar com Pix e enviar comprovante", "small", function () {
            setPage("finance");
          })
        );
      acts.appendChild(
        maisMenu([
          button("Cancelar pacote", "pk-mais-item", function () {
            var b = this;
            pergunta({
              titulo: "Cancelar pacote",
              texto: "O pedido da 1ª sessão também é cancelado. Nada foi pago ainda.",
              itens: [["Pacote", p.nome]],
              ok: "Cancelar pacote",
              cancelar: "Manter",
              perigo: true
            }).then(function (sim) {
              if (!sim) return;
              b.disabled = true;
              req("/api/paciente/pacote", { id: p.id, acao: "cancelar" })
                .then(function () {
                  toast("Pacote cancelado.");
                  return load();
                })
                .catch(function (er) {
                  toast(
                    "Não foi possível cancelar: " +
                      (er.message === "transicao_invalida"
                        ? "o pagamento já foi enviado. Fale com a Yasmim."
                        : er.message === "pacote_ja_usado"
                          ? "este pacote já tem sessão realizada. Fale com a Yasmim."
                          : er.message),
                    "err"
                  );
                })
                .finally(function () {
                  b.disabled = false;
                });
            });
          })
        ])
      );
    }
    if (p.status === "em_conferencia")
      it.appendChild(
        el(
          "div",
          "notice",
          "Comprovante recebido. A Yasmim está conferindo o pagamento; a validade começa quando ela confirmar."
        )
      );
    if (p.status === "ativo") {
      if (Number(p.saldo) > 0)
        acts.appendChild(
          button("Agendar próxima sessão", "small", function () {
            PRESEL = String(p.id);
            renderBooking();
            setPage("booking");
          })
        );
      if (Number(p.saldo) <= 1)
        acts.appendChild(
          button("Renovar pacote", "secondary small", function () {
            renovar(catParaRenovar(p));
          })
        );
    }
    if (p.status === "vencido")
      it.appendChild(
        el(
          "div",
          "notice",
          "A validade terminou em " +
            date(p.vence) +
            (Number(p.saldo) > 0
              ? " com " +
                pl(p.saldo, "sessão", "sessões") +
                " sem uso. Fale com a Yasmim: ela pode prorrogar uma vez ou encerrar com devolução."
              : ".")
        )
      );
    if (p.status === "concluido")
      acts.appendChild(
        button("Renovar pacote", "small", function () {
          renovar(catParaRenovar(p));
        })
      );
    if (p.status === "encerrado_devolucao")
      it.appendChild(el("p", "muted", "Pacote encerrado. Devolução registrada: " + money(p.devolucao) + "."));
    if (acts.childNodes.length) it.appendChild(acts);
    return it;
  }

  function renderHistory(sessions) {
    var root = $("page-history");
    root.textContent = "";
    var title = el("div", "page-title");
    title.appendChild(el("div", ""));
    title.firstChild.append(
      el("h2", "", "Histórico de atendimentos"),
      el("p", "muted", "Consulte os atendimentos registrados em sua conta.")
    );
    root.appendChild(title);
    var c = card("Atendimentos registrados");
    if (!sessions.length) c.appendChild(el("div", "empty", "Nenhum atendimento registrado até o momento."));
    sessions.forEach(function (x) {
      var it = el("div", "item"),
        top = el("div", "item-top");
      top.appendChild(svcB(x.servico || "Atendimento"));
      top.appendChild(el("span", "status ok", "Realizado"));
      it.appendChild(top);
      it.appendChild(
        el("div", "muted", date(x.data) + " · " + (x.pacote_id ? "Sessão de pacote" : "Atendimento avulso"))
      );
      c.appendChild(it);
    });
    root.appendChild(c);
  }
  function fdate(v) {
    var n = Number(v),
      d = new Date(isFinite(n) && n > 0 ? n : v);
    return isNaN(d) ? "" : d.toLocaleDateString("pt-BR");
  }
  function finStatus(s) {
    return s === "pago"
      ? ["Pago", "ok"]
      : s === "comprovante_enviado"
        ? ["Em conferência", "wait"]
        : s === "incluido_no_pacote"
          ? ["No pacote", "ok"]
          : s === "sem_status"
            ? ["Sem registro", "muted"]
            : s === "cancelado"
              ? ["Cancelado", "cancel"]
              : s === "estornado"
                ? ["Devolvido", "muted"]
                : ["A pagar", "wait"];
  }
  function finTipo(x) {
    return /^desl:/.test(String(x.referencia || ""))
      ? "Deslocamento do atendimento"
      : x.tipo === "pacote"
        ? "Pacote"
        : x.tipo === "avulso"
          ? "Sessão avulsa"
          : x.tipo === "pacote_sessao"
            ? "Uso de pacote"
            : x.tipo === "devolucao"
              ? "Devolução"
              : "Lançamento";
  }
  function proofLinks(list) {
    var w = el("div", "proofs");
    list.forEach(function (p, i) {
      var b = el("span", "proof");
      b.appendChild(
        el(
          "span",
          "",
          "Comprovante" +
            (list.length > 1 ? " " + (i + 1) : "") +
            " · " +
            (p.enviado_por === "administracao" ? "da Yasmim" : "seu") +
            " "
        )
      );
      var a = el("a", "", "Abrir");
      a.href = "/api/paciente/comprovante/" + p.id;
      a.target = "_blank";
      a.rel = "noopener";
      var d = el("a", "", "Baixar");
      d.href = "/api/paciente/comprovante/" + p.id + "?baixar=1";
      b.append(a, document.createTextNode(" · "), d);
      w.appendChild(b);
    });
    return w;
  }
  function leadDe(x) {
    var m = /^(?:lead|desl):(\d+)$/.exec(String((x && x.referencia) || ""));
    if (!m) return null;
    return (
      ((DATA && DATA.solicitacoes) || []).filter(function (s) {
        return s.id === Number(m[1]);
      })[0] || null
    );
  }
  function aguardando(x) {
    var l = leadDe(x);
    return (
      !!l && (l.status === "Novo" || l.status === "Em contato") && (x.status === "pendente" || x.status === "sem_status")
    );
  }
  function cobrancasDe(lid) {
    var k = pkDoPrimeiro(lid);
    return ((DATA && DATA.lancamentos) || []).filter(function (x) {
      return (
        (x.referencia === "lead:" + lid ||
          x.referencia === "desl:" + lid ||
          (k && x.tipo === "pacote" && Number(x.pacote_id) === Number(k.id))) &&
        (x.status === "pendente" || x.status === "comprovante_enviado")
      );
    });
  }
  function finRow(x, proofs) {
    var it = el("div", "fin-row"),
      top = el("div", "row"),
      st = finStatus(x.status),
      left = el("div", "");
    left.appendChild(el("b", "", descTxt(x.descricao)));
    left.appendChild(
      el(
        "div",
        "muted",
        fdate(x.criado) +
          " · " +
          finTipo(x) +
          (Number(x.sessoes) > 0 ? " · " + pl(x.sessoes, "sessão", "sessões") : "") +
          (x.forma_pagamento ? " · " + x.forma_pagamento : "")
      )
    );
    var right = el("div", "right");
    right.appendChild(el("div", "amount", money(x.valor)));
    right.appendChild(el("span", "status " + st[1], st[0]));
    top.append(left, right);
    it.appendChild(top);
    var mine = proofs.filter(function (p) {
      return Number(p.lancamento_id) === Number(x.id);
    });
    if (mine.length) it.appendChild(proofLinks(mine));
    if (x.status === "pendente" && x.motivo) {
      var mr = el("div", "notice err", "Comprovante não aceito: " + x.motivo + ". Envie um novo comprovante.");
      it.appendChild(mr);
    }
    var pkx = x.tipo === "pacote" && x.pacote_id ? pkDe(x.pacote_id) : null,
      junto =
        pkx && pkx.status
          ? pkCobrancas(pkx).filter(function (c) {
              return c.id !== x.id && c.status === x.status;
            })
          : [];
    if (junto.length) {
      var nj = el(
        "p",
        "muted",
        "Um único comprovante paga este pacote e o deslocamento da 1ª sessão: total de " +
          money(
            Number(x.valor) +
              junto.reduce(function (n, c) {
                return n + Number(c.valor);
              }, 0)
          ) +
          "."
      );
      nj.style.fontSize = "13px";
      it.appendChild(nj);
    }
    var dlm = /^desl:(\d+)$/.exec(String(x.referencia || "")),
      dpk = dlm ? pkDoPrimeiro(Number(dlm[1])) : null;
    if (
      dpk &&
      pkCobrancas(dpk).some(function (c) {
        return c.tipo === "pacote" && c.status === x.status;
      })
    ) {
      var nd = el("p", "muted", "Pode ser pago no mesmo comprovante do pacote " + dpk.nome + ".");
      nd.style.fontSize = "13px";
      it.appendChild(nd);
    }
    if (aguardando(x)) {
      var nt = el(
        "p",
        "muted",
        "Aguardando a confirmação da Yasmim. O pagamento por Pix e o envio do comprovante ficam disponíveis depois que o horário for confirmado."
      );
      nt.style.fontSize = "13px";
      it.appendChild(nt);
    } else if (["pendente", "comprovante_enviado", "sem_status"].indexOf(x.status) > -1 && Number(x.valor) > 0) {
      if (x.status === "pendente" && !junto.length) {
        var pu = pixUI(x.valor, [x.id]);
        if (pu) it.appendChild(pu);
      }
      var ui = anexarUI(x, junto);
      it.append(ui[0], ui[1]);
    }
    return it;
  }

  /* V33 — Pix copia e cola com o valor certo e QR code, por cobrança (padrão BR Code do Banco Central, Pix estático).
   O identificador (YA + número da cobrança) aparece no extrato de alguns bancos e ajuda a Yasmim a achar o pagamento. */
  function pixTl(id, v) {
    v = String(v);
    return id + ("0" + v.length).slice(-2) + v;
  }
  function pixCrc(s) {
    var c = 65535;
    for (var i = 0; i < s.length; i++) {
      c ^= s.charCodeAt(i) << 8;
      for (var j = 0; j < 8; j++) c = c & 32768 ? ((c << 1) ^ 4129) & 65535 : (c << 1) & 65535;
    }
    return ("000" + c.toString(16).toUpperCase()).slice(-4);
  }
  function pixCodigo(chave, nome, valor, txid) {
    var nm =
        String(nome || "")
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^A-Za-z0-9 ]/g, "")
          .replace(/\s+/g, " ")
          .trim()
          .toUpperCase()
          .slice(0, 25) || "YASMIM",
      tx =
        String(txid || "")
          .replace(/[^A-Za-z0-9]/g, "")
          .slice(0, 25) || "***",
      p =
        pixTl("00", "01") +
        pixTl("26", pixTl("00", "br.gov.bcb.pix") + pixTl("01", String(chave).trim())) +
        pixTl("52", "0000") +
        pixTl("53", "986") +
        pixTl("54", (Number(valor) || 0).toFixed(2)) +
        pixTl("58", "BR") +
        pixTl("59", nm) +
        pixTl("60", "RECIFE") +
        pixTl("62", pixTl("05", tx)) +
        "6304";
    return p + pixCrc(p);
  }
  function pixQr(cod) {
    if (typeof qrcode !== "function") return null;
    var q = qrcode(0, "M");
    q.addData(cod);
    q.make();
    var n = q.getModuleCount(),
      s = 6,
      m = 4,
      c = document.createElement("canvas");
    c.width = c.height = (n + 2 * m) * s;
    var x = c.getContext("2d");
    x.fillStyle = "#fff";
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = "#1F2A17";
    for (var r = 0; r < n; r++)
      for (var k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + m) * s, (r + m) * s, s, s);
    c.className = "pix-qr";
    c.setAttribute("role", "img");
    c.setAttribute("aria-label", "QR code do Pix");
    return c;
  }
  function pixUI(valor, ids) {
    var px = (DATA && DATA.pix) || {};
    if (!px.chave || !(Number(valor) > 0)) return null;
    var cod = pixCodigo(px.chave, px.nome, valor, "YA" + ids.join("E")),
      box = el("div", "pix-pagar");
    box.appendChild(el("p", "pix-passo", "1. Pague " + money(valor) + " com Pix"));
    var cp = button("Copiar código Pix", "primary small", function () {
      var b = this;
      function ok() {
        b.textContent = "Código copiado ✓";
        setTimeout(function () {
          b.textContent = "Copiar código Pix";
        }, 2500);
      }
      if (navigator.clipboard && navigator.clipboard.writeText)
        navigator.clipboard
          .writeText(cod)
          .then(ok)
          .catch(function () {
            ta.hidden = false;
            ta.select();
          });
      else {
        ta.hidden = false;
        ta.select();
      }
    });
    cp.setAttribute("data-pix", cod);
    var ta = el("textarea", "pix-cod");
    ta.readOnly = true;
    ta.rows = 3;
    ta.value = cod;
    ta.hidden = true;
    ta.setAttribute("aria-label", "Código Pix copia e cola");
    box.append(
      el(
        "p",
        "muted pix-dica",
        "No app do banco: Pix → Pix Copia e Cola → cole o código. O valor e o nome de " +
          (px.nome || "Yasmim Araújo") +
          " já aparecem preenchidos; confira antes de confirmar."
      ),
      cp,
      ta
    );
    var qd = el("details", "pix-qrbox"),
      qs = el("summary", "", "Pagar pelo QR code (outro aparelho)");
    qd.appendChild(qs);
    qd.addEventListener("toggle", function () {
      if (qd.open && !qd.querySelector("canvas")) {
        var c = pixQr(cod);
        if (c) {
          c.setAttribute("aria-label", "QR code do Pix de " + money(valor));
          qd.appendChild(c);
          qd.appendChild(
            el("p", "muted pix-dica", "Abra o app do banco no celular, escolha Pix → Ler QR code e aponte para a tela.")
          );
        } else qd.appendChild(el("p", "muted", "Não foi possível mostrar o QR code. Use o botão Copiar código Pix."));
      }
    });
    if (window.matchMedia && window.matchMedia("(min-width: 760px)").matches) qd.open = true;
    box.appendChild(qd);
    box.appendChild(el("p", "pix-passo", "2. Depois, anexe o comprovante"));
    return box;
  }
  /* V30 (ajuste antes da publicação): pacote e deslocamento da 1ª sessão pendentes juntos viram UM cartão com UM botão de comprovante (quita os dois). */
  function finGrupo(itens, proofs) {
    var pk = itens[0],
      resto = itens.slice(1),
      tot = itens.reduce(function (n, c) {
        return n + Number(c.valor || 0);
      }, 0),
      st = finStatus(pk.status),
      it = el("div", "fin-row fin-grupo"),
      top = el("div", "row"),
      left = el("div", "");
    left.appendChild(el("b", "", "Total a pagar: " + money(tot)));
    var ehPk = pk.tipo === "pacote";
    left.appendChild(el("div", "muted", ehPk ? "Pacote + deslocamento da 1ª sessão" : "Atendimento + deslocamento"));
    var right = el("div", "right");
    right.appendChild(el("span", "status " + st[1], st[0]));
    top.append(left, right);
    it.appendChild(top);
    var ul = el("ul", "fin-itens");
    itens.forEach(function (c) {
      var li = el("li", "");
      li.append(el("span", "", descTxt(c.descricao)), el("span", "", money(c.valor)));
      ul.appendChild(li);
    });
    it.appendChild(ul);
    var ids = itens.map(function (c) {
        return Number(c.id);
      }),
      mine = proofs.filter(function (q) {
        return ids.indexOf(Number(q.lancamento_id)) > -1;
      });
    if (mine.length) it.appendChild(proofLinks(mine));
    var mot = itens.filter(function (c) {
      return c.status === "pendente" && c.motivo;
    })[0];
    if (mot)
      it.appendChild(el("div", "notice err", "Comprovante não aceito: " + mot.motivo + ". Envie um novo comprovante."));
    if (pk.status === "comprovante_enviado") {
      var n = el("p", "muted", "Comprovante enviado. A Yasmim confere e confirma os dois pagamentos juntos.");
      n.style.fontSize = "13px";
      it.appendChild(n);
    } else {
      var n2 = el(
        "p",
        "muted",
        "Faça um único Pix de " +
          money(tot) +
          " e anexe um comprovante: ele quita " +
          (ehPk ? "o pacote" : "o atendimento") +
          " e o deslocamento."
      );
      n2.style.fontSize = "13px";
      it.appendChild(n2);
      if (pk.status === "pendente") {
        var pu = pixUI(tot, ids);
        if (pu) it.appendChild(pu);
      }
      var ui = anexarUI(pk, resto);
      ui[0].firstChild.textContent = "Anexar comprovante (" + money(tot) + ")";
      it.append(ui[0], ui[1]);
    }
    return it;
  }
  function anexarUI(x, junto) {
    var fb = el("p", "msg hidden", ""),
      inp = el("input", "");
    inp.type = "file";
    inp.hidden = true;
    inp.accept = ".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf";
    var btn = button(
      x.status === "comprovante_enviado" ? "Enviar outro comprovante" : "Anexar comprovante",
      "secondary small",
      function () {
        inp.click();
      }
    );
    inp.addEventListener("change", function () {
      var f0 = inp.files && inp.files[0];
      if (!f0) return;
      inp.value = "";
      btn.disabled = true;
      btn.textContent = "Preparando…";
      /* fotos e prints do celular costumam passar de 900 KB: a imagem é reduzida aqui mesmo antes do envio */
      reduzir(f0)
        .then(function (f) {
          if (f.size > 900000) {
            throw new Error(/pdf/i.test(f.type || f.name) ? "pdf_grande" : "grande");
          }
          var fd = new FormData();
          fd.append("lancamento_id", String(x.id));
          if (junto.length)
            fd.append(
              "tambem",
              junto
                .map(function (c) {
                  return c.id;
                })
                .join(",")
            );
          fd.append("arquivo", f, f.name);
          btn.textContent = "Enviando…";
          return upload("/api/paciente/comprovante", fd);
        })
        .then(function (r) {
          msg(
            fb,
            r && r.quitando > 1
              ? "Comprovante enviado para " + r.quitando + " cobranças. Ele ficará aguardando a conferência da Yasmim."
              : "Comprovante enviado. Ele ficará aguardando a conferência da Yasmim.",
            "ok"
          );
          return load();
        })
        .catch(function (er) {
          var m = er && er.message,
            T = {
              pdf_grande: "Esse PDF é grande demais (máximo 900 KB). Envie um print (captura de tela) do comprovante.",
              grande: "Não foi possível reduzir essa imagem. Tente um print (captura de tela) do comprovante.",
              formato: "Envie uma foto, print (JPG, PNG ou WebP) ou PDF do comprovante.",
              arquivo_invalido_limite_900kb_pdf_ou_imagem: "Envie uma foto, print ou PDF de até 900 KB.",
              limite_de_comprovantes_por_cobranca:
                "Este pagamento já recebeu o número máximo de comprovantes. Fale com a Yasmim.",
              lancamento_nao_aceita_comprovante:
                "Este pagamento não aceita comprovante agora. Aguarde a confirmação ou fale com a Yasmim.",
              pacote_nao_aceita_pagamento:
                "Este pacote não aceita pagamento agora (foi cancelado ou já está pago). Atualize a página.",
              aguardando_confirmacao: "Aguarde a Yasmim confirmar o horário antes de pagar."
            };
          msg(
            fb,
            T[m] ||
              "Não foi possível enviar" +
                (m && !/^Falha|Failed|NetworkError/.test(m) ? " (" + m + ")" : ". Verifique a internet e tente de novo") +
                ".",
            "err"
          );
          btn.disabled = false;
          btn.textContent = "Anexar comprovante";
        });
    });
    var act = el("div", "fin-actions");
    act.append(btn, inp);
    return [act, fb];
  }
  /* Reduz foto/print do comprovante para caber no limite (JPEG, lado maior até 1800 px). PDF e arquivos pequenos seguem como estão. */
  function reduzir(f) {
    var tipo = String(f.type || "").toLowerCase(),
      nome = String(f.name || "comprovante");
    if (tipo === "application/pdf" || /\.pdf$/i.test(nome)) return Promise.resolve(f);
    if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(tipo) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(nome))
      return Promise.reject(new Error("formato"));
    if (f.size <= 850000 && /^image\/(jpeg|png|webp)$/.test(tipo)) return Promise.resolve(f);
    return new Promise(function (ok, no) {
      var u = URL.createObjectURL(f),
        im = new Image();
      im.onload = function () {
        URL.revokeObjectURL(u);
        var tent = [
            [1800, 0.82],
            [1600, 0.72],
            [1280, 0.65],
            [1024, 0.6]
          ],
          i = 0;
        (function passo() {
          var lado = tent[i][0],
            q = tent[i][1],
            s = Math.min(1, lado / Math.max(im.naturalWidth, im.naturalHeight)),
            c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(im.naturalWidth * s));
          c.height = Math.max(1, Math.round(im.naturalHeight * s));
          var g = c.getContext("2d");
          g.fillStyle = "#fff";
          g.fillRect(0, 0, c.width, c.height);
          g.drawImage(im, 0, 0, c.width, c.height);
          c.toBlob(
            function (b) {
              if (!b) return no(new Error("grande"));
              if (b.size <= 850000 || i === tent.length - 1) {
                try {
                  ok(new File([b], nome.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" }));
                } catch (e) {
                  b.name = nome.replace(/\.[^.]+$/, "") + ".jpg";
                  ok(b);
                }
              } else {
                i++;
                passo();
              }
            },
            "image/jpeg",
            q
          );
        })();
      };
      im.onerror = function () {
        URL.revokeObjectURL(u);
        no(new Error("formato"));
      };
      im.src = u;
    });
  }

  function renderFinance(sessions, packages) {
    var root = $("page-finance");
    root.textContent = "";
    var title = el("div", "page-title"),
      tw = el("div", "");
    tw.append(el("h2", "", "Financeiro"), el("p", "muted", "Seus pagamentos e comprovantes."));
    title.appendChild(tw);
    root.appendChild(title);
    var entries = ((DATA && DATA.lancamentos) || []).slice(),
      proofs = (DATA && DATA.comprovantes) || [];
    entries.sort(function (a, b) {
      return Number(b.criado) - Number(a.criado);
    });
    var sum = function (list) {
        return list.reduce(function (n, x) {
          return n + (Number(x.valor) || 0);
        }, 0);
      },
      open = entries.filter(function (x) {
        return (x.status === "pendente" || x.status === "comprovante_enviado") && !aguardando(x);
      }),
      espera = entries.filter(aguardando),
      paid = entries.filter(function (x) {
        return x.status === "pago";
      }),
      aberto = open.filter(function (x) {
        return x.status === "pendente";
      }),
      conf = open.filter(function (x) {
        return x.status === "comprovante_enviado";
      });
    var grupos = [],
      noGrupo = [];
    open.forEach(function (x) {
      if (x.tipo !== "pacote" || !x.pacote_id || noGrupo.indexOf(x.id) > -1) return;
      var pk = pkDe(x.pacote_id);
      if (!pk || !pk.status) return;
      var g = [x].concat(
        pkCobrancas(pk).filter(function (c) {
          return c.id !== x.id && c.status === x.status && open.indexOf(c) > -1;
        })
      );
      if (g.length > 1) {
        grupos.push(g);
        g.forEach(function (c) {
          noGrupo.push(c.id);
        });
      }
    });
    /* V62: atendimento + deslocamento do mesmo pedido também viram um cartão só, com um Pix do total. */
    open.forEach(function (x) {
      var mr = /^lead:(\d+)$/.exec(String(x.referencia || ""));
      if (!mr || x.tipo === "pacote" || noGrupo.indexOf(x.id) > -1 || !(Number(x.valor) > 0)) return;
      var dl = open.filter(function (c) {
        return (
          c.referencia === "desl:" + mr[1] && c.status === x.status && Number(c.valor) > 0 && noGrupo.indexOf(c.id) < 0
        );
      });
      if (dl.length) {
        var g2 = [x].concat(dl);
        grupos.push(g2);
        g2.forEach(function (c) {
          noGrupo.push(c.id);
        });
      }
    });
    var stats = el("div", "stats three");
    [
      ["Em aberto", money(sum(aberto))],
      ["Em conferência", money(sum(conf))],
      ["Já pago", money(sum(paid))]
    ].forEach(function (x) {
      var c = el("div", "stat");
      c.append(el("small", "", x[0]), el("strong", "", x[1]));
      stats.appendChild(c);
    });
    root.appendChild(stats);
    var pixInfo = (DATA && DATA.pix) || {};
    if (pixInfo.chave && open.length) {
      var fold = el("details", "card fold");
      fold.open = false;
      var sm = el("summary", "", "Prefere digitar a chave Pix?");
      fold.appendChild(sm);
      fold.appendChild(
        el(
          "p",
          "muted",
          "O mais fácil é o botão Copiar código Pix de cada pagamento, que já leva o valor. Se preferir, use a chave abaixo e digite o valor indicado no pagamento."
        )
      );
      var kv = el("div", "pixbox");
      kv.append(el("small", "muted", pixInfo.nome || "Yasmim Araújo"), el("b", "", pixInfo.chave));
      fold.appendChild(kv);
      fold.appendChild(
        button("Copiar chave Pix", "secondary small", function () {
          var b = this;
          function ok() {
            b.textContent = "Chave copiada ✓";
            setTimeout(function () {
              b.textContent = "Copiar chave Pix";
            }, 2200);
          }
          if (navigator.clipboard && navigator.clipboard.writeText)
            navigator.clipboard
              .writeText(pixInfo.chave)
              .then(ok)
              .catch(function () {
                toast("Não foi possível copiar. Selecione a chave manualmente.", "err");
              });
          else toast("Selecione a chave Pix para copiar.", "info");
        })
      );
      root.appendChild(fold);
    }
    var c = card(open.length ? "Pagamentos em aberto" : "Pagamentos");
    if (!open.length) c.appendChild(el("p", "muted", "Você não tem pagamentos em aberto."));
    grupos.forEach(function (g) {
      c.appendChild(finGrupo(g, proofs));
    });
    open.forEach(function (x) {
      if (noGrupo.indexOf(x.id) < 0) c.appendChild(finRow(x, proofs));
    });
    root.appendChild(c);
    if (espera.length) {
      var ce = card("Aguardando confirmação", "Estes valores só serão cobrados depois que a Yasmim confirmar o horário.");
      espera.forEach(function (x) {
        ce.appendChild(finRow(x, proofs));
      });
      root.appendChild(ce);
    }
    var past = entries.filter(function (x) {
      return open.indexOf(x) < 0 && espera.indexOf(x) < 0;
    });
    if (past.length) {
      var h = el("details", "card fold");
      h.appendChild(el("summary", "", "Histórico (" + past.length + ")"));
      past.forEach(function (x) {
        h.appendChild(finRow(x, proofs));
      });
      root.appendChild(h);
    }
    if (!entries.length) root.appendChild(el("div", "empty", "Nenhum lançamento financeiro por enquanto."));
  }
  function renderProfile(p) {
    var root = $("page-profile");
    root.textContent = "";
    var title = el("div", "page-title");
    title.appendChild(el("div", ""));
    title.firstChild.append(el("h2", "", "Meu perfil"), el("p", "muted", "Mantenha seus dados de contato atualizados."));
    root.appendChild(title);
    var c = card(
      "Dados cadastrais",
      "Seu telefone é utilizado para entrar na área do paciente. Para alterá-lo, solicite suporte à administração."
    );
    var form = el("form", "");
    var fields = { nome: p.nome || "", whatsapp: p.whatsapp || "", endereco: p.endereco || "", bairro: p.bairro || "" };
    var inputs = {};
    [
      ["Nome completo", "nome"],
      ["WhatsApp", "whatsapp"],
      ["Endereço", "endereco"],
      ["Bairro", "bairro"]
    ].forEach(function (x) {
      var wrap = el("div", ""),
        l = el("label", "", x[0]),
        i = el("input", "");
      i.value = fields[x[1]];
      if (x[1] === "whatsapp") i.disabled = true;
      else i.required = x[1] === "nome";
      inputs[x[1]] = i;
      wrap.append(l, i);
      form.appendChild(wrap);
    });
    var actions = el("div", "form-actions"),
      save = el("button", "btn", "Salvar dados");
    save.type = "submit";
    actions.appendChild(save);
    form.appendChild(actions);
    var fm = el("p", "msg hidden", "");
    form.appendChild(fm);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      save.disabled = true;
      req("/api/paciente/perfil", {
        nome: inputs.nome.value,
        endereco: inputs.endereco.value,
        bairro: inputs.bairro.value
      })
        .then(function () {
          msg(fm, "Dados atualizados com sucesso.", "ok");
          return load();
        })
        .catch(function (er) {
          msg(fm, "Não foi possível atualizar: " + er.message, "err");
        })
        .finally(function () {
          save.disabled = false;
        });
    });
    c.appendChild(form);
    root.appendChild(c);
    var pass = card("Alterar senha", "Use uma senha com pelo menos 10 caracteres.");
    var pf = el("form", ""),
      a = el("input", ""),
      n = el("input", ""),
      co = el("input", "");
    a.type = n.type = co.type = "password";
    [
      ["Senha atual", a],
      ["Nova senha", n],
      ["Confirme a nova senha", co]
    ].forEach(function (x) {
      var w = el("div", "");
      w.append(el("label", "", x[0]), x[1]);
      pf.appendChild(w);
    });
    var pb = el("button", "btn secondary", "Atualizar senha");
    pb.type = "submit";
    pf.appendChild(pb);
    var pm = el("p", "msg hidden", "");
    pf.appendChild(pm);
    pf.addEventListener("submit", function (e) {
      e.preventDefault();
      if (n.value.length < 10 || n.value !== co.value)
        return msg(pm, "A nova senha deve ter pelo menos 10 caracteres e as duas senhas precisam ser iguais.", "err");
      pb.disabled = true;
      req("/api/paciente/senha", { atual: a.value, nova: n.value })
        .then(function () {
          a.value = n.value = co.value = "";
          msg(pm, "Senha alterada com sucesso.", "ok");
        })
        .catch(function (er) {
          msg(
            pm,
            "Não foi possível alterar a senha: " +
              (er.message === "senha_atual_incorreta" ? "a senha atual está incorreta." : er.message),
            "err"
          );
        })
        .finally(function () {
          pb.disabled = false;
        });
    });
    pass.appendChild(pf);
    root.appendChild(pass);
    root.appendChild(cardPasskey());
  }

  /* V65: passkey — entrar com a digital, o rosto ou o PIN do celular, sem digitar WhatsApp e senha. */
  function cardPasskey() {
    var c = card(
      "Entrar com digital ou rosto",
      "Crie uma passkey neste aparelho e entre na sua área com a digital, o rosto ou o PIN do celular, sem digitar a senha. Ela fica só no seu aparelho (ou na sua conta Google/Apple). A senha continua valendo."
    );
    var ls = el("div", "ps-lista"),
      pm = el("p", "msg hidden", ""),
      sn = el("input");
    sn.type = "password";
    sn.autocomplete = "current-password";
    sn.maxLength = 128;
    sn.placeholder = "Sua senha";
    sn.setAttribute("aria-label", "Confirme sua senha para criar a passkey");
    sn.className = "ps-senha";
    var bt = button("Criar passkey neste aparelho", "secondary", function () {
      if (!sn.value) {
        msg(pm, "Digite sua senha para criar a passkey.", "err");
        sn.focus();
        return;
      }
      bt.disabled = true;
      msg(pm, "Siga o que aparecer no celular (digital, rosto ou PIN)…", "");
      YAPK.criar("paciente", YAPK.aparelho(), sn.value)
        .then(function () {
          sn.value = "";
          msg(pm, "Pronto ✓. Na próxima vez, toque em “Entrar com digital ou rosto”.", "ok");
          lista();
        })
        .catch(function (e) {
          var m = e && e.message;
          msg(
            pm,
            e && e.cancelado
              ? "Cancelado. Nada foi criado."
              : m === "senha_incorreta"
                ? "Senha incorreta. Nada foi criado."
                : m === "muitas_tentativas"
                  ? "Muitas tentativas. Espere 15 minutos."
                  : m === "passkey_ja_cadastrada"
                    ? "Este aparelho já tem uma passkey da sua área."
                    : m === "sem_suporte"
                      ? "Este navegador não permite passkey. Use o Chrome ou o Safari atualizados."
                      : "Não foi possível criar a passkey. Tente de novo.",
            e && e.cancelado ? "" : "err"
          );
        })
        .finally(function () {
          bt.disabled = false;
        });
    });
    function lista() {
      YAPK.lista("paciente")
        .then(function (r) {
          ls.textContent = "";
          r.passkeys.forEach(function (k) {
            var li = el("div", "ps-item");
            li.append(
              el("span", "", k.nome + " · criada em " + fmtData(k.criado)),
              button("Remover", "ghost", function () {
                pergunta({
                  titulo: "Remover esta passkey?",
                  texto: "Este aparelho volta a entrar só com a senha.",
                  ok: "Remover",
                  perigo: true
                }).then(function (ok) {
                  if (!ok) return;
                  YAPK.remover("paciente", k.id)
                    .then(function () {
                      toast("Passkey removida.");
                      lista();
                    })
                    .catch(function () {
                      toast("Não foi possível remover. Tente de novo.", "err");
                    });
                });
              })
            );
            ls.appendChild(li);
          });
        })
        .catch(function () {});
    }
    if (!window.YAPK || !YAPK.existe()) {
      c.appendChild(el("p", "muted", "Este navegador não permite passkey. Use o Chrome ou o Safari atualizados."));
      return c;
    }
    c.append(ls, sn, bt, pm);
    lista();
    return c;
  }
  function fmtData(ms) {
    var d = new Date(Number(ms));
    return isNaN(d.getTime()) ? "" : d.toLocaleDateString("pt-BR");
  }

  if (token) {
    $("authTitle").textContent = "Ative seu acesso";
    $("authDesc").textContent = "Crie uma senha pessoal para acessar sua área. Este convite é individual e temporário.";
    $("loginForm").classList.add("hidden");
    $("activateForm").classList.remove("hidden");
    history.replaceState({}, "", location.pathname);
    showAuth();
  }
  $("login").addEventListener("click", function () {
    var b = this;
    if (!$("wa").value.trim() || !$("pw").value) return msg($("feedback"), "Informe seu WhatsApp e sua senha.", "err");
    b.disabled = true;
    req("/api/paciente/login", { whatsapp: $("wa").value, senha: $("pw").value })
      .then(showPortal)
      .catch(function () {
        msg($("feedback"), "WhatsApp ou senha incorretos.", "err");
      })
      .finally(function () {
        b.disabled = false;
      });
  });
  /* V65: entrar com passkey (digital, rosto ou PIN), sem WhatsApp e senha */
  if (window.YAPK && YAPK.existe() && $("pkw")) {
    $("pkw").classList.remove("hidden");
    $("pkb").addEventListener("click", function () {
      var b = this;
      b.disabled = true;
      YAPK.entrar("paciente")
        .then(function (r) {
          showPortal();
          if (r && r.nome) toast("Você entrou como " + r.nome + ". Não é você? Toque em Sair.");
        })
        .catch(function (e) {
          if (e && e.cancelado) return;
          msg(
            $("feedback"),
            e && (e.message === "passkey_desconhecida" || e.message === "passkey_senha_trocada")
              ? "Essa passkey não vale mais. Entre com WhatsApp e senha e crie outra no seu Perfil."
              : e && e.message === "muitas_tentativas"
                ? "Muitas tentativas. Aguarde um minuto e tente de novo."
                : "Não foi possível entrar com a passkey. Tente de novo ou use WhatsApp e senha.",
            "err"
          );
        })
        .finally(function () {
          b.disabled = false;
        });
    });
  }
  $("activate").addEventListener("click", function () {
    var a = $("newpw").value;
    if (a.length < 10 || a !== $("confpw").value)
      return msg($("feedback"), "Use pelo menos 10 caracteres e confirme a mesma senha.", "err");
    var b = this;
    b.disabled = true;
    req("/api/paciente/ativar", { token: token, senha: a })
      .then(function () {
        token = "";
        showPortal();
      })
      .catch(function (er) {
        msg($("feedback"), "Convite inválido, expirado ou já utilizado. " + er.message, "err");
      })
      .finally(function () {
        b.disabled = false;
      });
  });
  $("logout").addEventListener("click", function () {
    req("/api/paciente/sair", {}).finally(function () {
      location.reload();
    });
  });
  document.querySelectorAll(".nav button").forEach(function (b) {
    b.addEventListener("click", function () {
      setPage(b.dataset.page);
    });
  });
  if (!token)
    (function boot() {
      req("/api/paciente/dados")
        .then(showPortal)
        .catch(function (e) {
          if (e && e.status === 401) return showAuth();
          $("bootmsg").textContent = "Não foi possível carregar agora. Verifique a conexão.";
          $("bootretry").classList.remove("hidden");
        });
    })();
  $("bootretry").addEventListener("click", function () {
    location.reload();
  });
})();
