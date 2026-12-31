var U = window.__ui,
  el = U.el,
  btn = U.btn,
  inp = U.inp,
  sel = U.sel,
  fld = U.fld,
  run = U.run,
  toast = U.toast,
  modal = U.modal,
  ask = U.ask,
  confirma = U.confirma,
  actions = U.actions,
  moreBtn = U.moreBtn,
  UI = window.UI;
var nomeSvc = U.nomeSvc,
  dstr = U.dstr,
  msgErr = U.msgErr,
  fecharSeDeuCerto = U.fecharSeDeuCerto,
  codigoEnvio = U.codigoEnvio,
  aprovarModal = U.aprovarModal,
  receberModal = U.receberModal;
var cmp = function (a, b) {
  return String(a.nome).localeCompare(String(b.nome), "pt-BR");
};

/* ---------- consultas ---------- */
function byId(id) {
  return (D.pacientes || []).filter(function (x) {
    return Number(x.id) === Number(id);
  })[0];
}
function mine(arr, id) {
  return (arr || []).filter(function (x) {
    return Number(x.paciente_id) === Number(id);
  });
}
function used(k) {
  if (k.status) return Number(k.consumidas) || 0;
  return (D.sessoes || []).filter(function (s) {
    return Number(s.pacote_id) === Number(k.id);
  }).length;
}
function pkPay(k) {
  var l = U.lancs()
    .filter(function (x) {
      return Number(x.pacote_id) === Number(k.id) && x.tipo === "pacote";
    })
    .sort(function (a, b) {
      return b.id - a.id;
    })[0];
  return l ? l.status : "sem_status";
}
/* Saldo único (V30): a mesma regra no cartão do pacote e no resumo da ficha — total − usadas − agendadas. */
function pkSaldo(k) {
  if (k.status) return Math.max(0, Number(k.total) - (Number(k.consumidas) || 0) - (Number(k.reservadas) || 0));
  return Math.max(0, Number(k.total) - used(k));
}
function pkConta(k) {
  if (k.status) return ["aguardando_pagamento", "em_conferencia", "ativo"].indexOf(k.status) > -1;
  return pkUsable(k);
}
function pkUsable(k) {
  if (k.status) return ["ativo", "vencido"].indexOf(k.status) > -1 && Number(k.saldo) > 0;
  return Number(k.ativo) !== 0 && used(k) < Number(k.total) && (pkPay(k) === "pago" || pkPay(k) === "sem_status");
}
function openAmt(id) {
  return U.sum(
    mine(U.lancs(), id).filter(function (x) {
      return x.status === "pendente" || x.status === "comprovante_enviado";
    })
  );
}
function toConf(id) {
  return mine(U.lancs(), id).filter(function (x) {
    return x.status === "comprovante_enviado";
  });
}
function nextAppt(P) {
  var now = Date.now() - 3 * 36e5;
  return (D.leads || [])
    .filter(function (l) {
      return (
        (Number(l.paciente_id) === Number(P.id) ||
          String(l.whatsapp || "").slice(-9) === String(P.whatsapp || "").slice(-9)) &&
        l.status === "Agendado" &&
        l.agendado &&
        new Date(l.agendado).getTime() >= now
      );
    })
    .sort(function (a, b) {
      return new Date(a.agendado) - new Date(b.agendado);
    })[0];
}
function lastSess(id) {
  return mine(D.sessoes, id).sort(function (a, b) {
    return String(b.data).localeCompare(String(a.data));
  })[0];
}
function fmWa(P) {
  return typeof fm === "function" ? fm(String(P.whatsapp || "")) : P.whatsapp;
}
function inic(n) {
  var p = String(n || "?")
    .trim()
    .split(/\s+/);
  return ((p[0] || "?")[0] + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}
var PASSOS = { ok: "ok", wait: "wait" };

/* ---------- aba ---------- */
function pac() {
  var e = $("c");
  e.textContent = "";
  var wrap = el("div", "pt-wrap" + (PS && byId(PS) ? " sel" : ""));
  wrap.append(lista(), ficha());
  e.appendChild(wrap);
}
window.pac = pac;
window.abrirFicha = function (pid, aba) {
  PS = Number(pid);
  UI.pt = aba || "resumo";
  U.abrirAba("c");
  pac();
  window.scrollTo(0, 0);
};

function lista() {
  var side = el("aside", "pt-list k"),
    hd = el("div", "pt-lh"),
    Ps = (D.pacientes || []).slice().sort(cmp);
  var t = el("div");
  t.append(el("h2", "", "Pacientes"), el("small", "", Ps.length + (Ps.length === 1 ? " cadastrado" : " cadastrados")));
  var hb = el("div", "pac-hd-ac");
  hb.append(
    btn("Planilha", "t sm", function () {
      window.planilhaPacientes();
    }),
    btn("+ Novo", "s sm", novoPacModal)
  );
  hd.append(t, hb);
  side.appendChild(hd);
  var q = inp("search", UI.pq, "Buscar por nome ou WhatsApp…");
  q.className = "srch";
  side.appendChild(q);
  var box = el("div", "pt-items");
  side.appendChild(box);
  function draw() {
    box.textContent = "";
    var qq = UI.pq.toLowerCase().trim(),
      qd = qq.replace(/\D/g, "");
    var rows = Ps.filter(function (p) {
      return !qq || String(p.nome).toLowerCase().indexOf(qq) > -1 || (qd && String(p.whatsapp).indexOf(qd) > -1);
    });
    if (!rows.length) {
      box.appendChild(
        el("p", "muted pad", Ps.length ? "Nenhum paciente encontrado." : "Nenhum paciente ainda. Use “+ Novo”.")
      );
      return;
    }
    rows.forEach(function (p) {
      var it = el("button", "pt-item" + (Number(PS) === Number(p.id) ? " on" : ""));
      it.type = "button";
      var tx = el("span", "pt-tx");
      tx.appendChild(el("b", "", p.nome));
      var ss = mine(D.sessoes, p.id).length,
        oa = openAmt(p.id),
        sub = ss + (ss === 1 ? " atendimento" : " atendimentos") + (oa > 0 ? " · " + brl(oa) + " em aberto" : "");
      tx.appendChild(el("small", "", sub));
      it.append(el("span", "av", inic(p.nome)), tx);
      if (toConf(p.id).length) it.appendChild(el("span", "chip attn", "Conferir"));
      it.onclick = function () {
        PS = Number(p.id);
        UI.pt = "resumo";
        pac();
        window.scrollTo(0, 0);
      };
      box.appendChild(it);
    });
  }
  q.oninput = function () {
    UI.pq = q.value;
    draw();
  };
  draw();
  return side;
}

function ficha() {
  var P = PS ? byId(PS) : null,
    sec = el("section", "pt-ficha");
  if (!P) {
    var em = el("div", "k empty big");
    em.append(
      el("b", "", "Selecione um paciente"),
      el(
        "span",
        "",
        "Escolha alguém na lista para ver pacotes, financeiro, histórico e contato. Ou cadastre um novo paciente."
      )
    );
    em.appendChild(btn("+ Novo paciente", "s", novoPacModal));
    sec.appendChild(em);
    return sec;
  }
  var back = btn("← Pacientes", "t sm back", function () {
    PS = 0;
    pac();
  });
  sec.appendChild(back);
  var hd = el("div", "k pt-hd"),
    id = el("div", "pt-id");
  id.append(el("span", "av big", inic(P.nome)));
  var nm = el("div");
  nm.append(el("h2", "", P.nome), el("small", "", fmWa(P) + (P.bairro ? " · " + P.bairro : "")));
  id.appendChild(nm);
  hd.appendChild(id);
  var ac = el("div", "pt-acts"),
    wa = el("a", "b", "WhatsApp");
  wa.href =
    "https://wa.me/" +
    (String(P.whatsapp).indexOf("55") === 0 && String(P.whatsapp).length >= 12 ? P.whatsapp : "55" + P.whatsapp);
  wa.target = "_blank";
  wa.rel = "noopener";
  ac.append(
    wa,
    moreBtn([
      {
        t: "Editar dados",
        f: function () {
          editPacModal(P);
        }
      },
      {
        t: "Excluir paciente e histórico",
        danger: true,
        f: function () {
          excluirPac(P);
        }
      }
    ])
  );
  hd.appendChild(ac);
  sec.appendChild(hd);
  /* indicadores */
  var ps = mine(D.pacotes, P.id),
    saldo = ps.filter(pkConta).reduce(function (n, k) {
      return n + pkSaldo(k);
    }, 0),
    saldoPend = ps
      .filter(function (k) {
        return k.status === "aguardando_pagamento" || k.status === "em_conferencia";
      })
      .reduce(function (n, k) {
        return n + pkSaldo(k);
      }, 0),
    ls = lastSess(P.id),
    oa = openAmt(P.id);
  var tiles = el("div", "kpis small");
  tiles.append(
    U.kpi("Atendimentos", String(mine(D.sessoes, P.id).length), ls ? "último em " + U.dstr(ls.data) : "nenhum ainda"),
    U.kpi(
      "Saldo de pacotes",
      String(saldo),
      (saldo === 1 ? "sessão restante" : "sessões restantes") +
        (saldoPend ? " · " + saldoPend + " aguardando pagamento" : "")
    ),
    U.kpi("Em aberto", brl(oa), oa ? "a receber" : "tudo pago", oa ? "wait" : "ok"),
    U.kpi(
      "Próximo atendimento",
      (function () {
        var n = nextAppt(P);
        return n ? new Date(n.agendado).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) : "—";
      })(),
      (function () {
        var n = nextAppt(P);
        return n
          ? new Date(n.agendado).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
          : "nada agendado";
      })()
    )
  );
  sec.appendChild(tiles);
  /* abas */
  var TABS = [
      ["resumo", "Resumo"],
      ["pacotes", "Pacotes" + (ps.length ? " (" + ps.length + ")" : "")],
      ["financeiro", "Financeiro"],
      ["historico", "Histórico"],
      ["saude", "Ficha de saúde" + (temFicha(P.id) ? " ✓" : "")],
      ["contato", "Contato e acesso"]
    ],
    tabs = el("div", "tabs2"),
    body = el("div", "pt-body");
  TABS.forEach(function (t) {
    var b = el("button", UI.pt === t[0] ? "on" : "", t[1]);
    b.type = "button";
    b.onclick = function () {
      UI.pt = t[0];
      pac();
    };
    tabs.appendChild(b);
  });
  sec.append(tabs, body);
  (
    ({
      resumo: tabResumo,
      pacotes: tabPacotes,
      financeiro: tabFin,
      historico: tabHist,
      saude: tabSaude,
      contato: tabContato
    })[UI.pt] || tabResumo
  )(P, body);
  return sec;
}
