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
  if (h.acao === "remarcou")
    return "Horário alterado pela Yasmim: " + d.replace(/\d{4}-\d{2}-\d{2} \d{2}:\d{2}/g, hh);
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
