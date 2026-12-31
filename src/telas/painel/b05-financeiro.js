/* ---------- aba Financeiro ---------- */
function abrirAba(t) {
  var b = document.querySelector('.tabs button[data-t="' + t + '"]');
  if (b) b.click();
}
function kpi(label, value, sub, tone, fn) {
  var k = el(fn ? "button" : "div", "kpi " + (tone || ""));
  if (fn) {
    k.type = "button";
    k.onclick = fn;
  }
  k.append(el("small", "", label), el("strong", "", value));
  if (sub) k.appendChild(el("span", "", sub));
  return k;
}
var CHIPS = [
  ["todos", "Todos"],
  ["pendente", "A receber"],
  ["comprovante_enviado", "Conferir"],
  ["pago", "Pagos"],
  ["cancelado", "Cancelados"],
  ["outros", "Pacotes e antigos"]
];
function chipMatch(x, c) {
  return (
    c === "todos" || (c === "outros" ? x.status === "incluido_no_pacote" || x.status === "sem_status" : x.status === c)
  );
}
function finAll() {
  var root = $("f");
  root.textContent = "";
  var L = lancs()
    .slice()
    .sort(function (a, b) {
      return Number(b.criado) - Number(a.criado);
    });
  var open = L.filter(function (x) {
      return x.status === "pendente";
    }),
    conf = L.filter(function (x) {
      return x.status === "comprovante_enviado";
    }),
    paid = L.filter(function (x) {
      return x.status === "pago";
    });
  var now = new Date(),
    ym = now.getFullYear() * 12 + now.getMonth(),
    pm = paid.filter(function (x) {
      var d = new Date(Number(x.atualizado) || Number(x.criado));
      return d.getFullYear() * 12 + d.getMonth() === ym;
    });
  var hd = el("div", "hd"),
    t = el("div");
  t.append(el("h1", "", "Financeiro"), el("span", "", "Cobranças, pagamentos e comprovantes."));
  var tb = el("div", "tbar");
  tb.append(
    btn(
      copiaPendente() ? "Cópia de segurança ⚠" : "Cópia de segurança",
      "t" + (copiaPendente() ? " copia-alerta" : ""),
      copiaModal
    ),
    btn("Planilha", "t", planilhaFinModal),
    btn(D.pix && D.pix.chave ? "Chave Pix ✓" : "Cadastrar chave Pix", "t", pixModal),
    btn("+ Novo lançamento", "s", function () {
      novoLancModal();
    })
  );
  hd.append(t, tb);
  root.appendChild(hd);
  var kp = el("div", "kpis");
  kp.append(
    kpi("A receber", brl(sum(open)), plural(open.length, "lançamento", "lançamentos"), "wait", function () {
      UI.chip = "pendente";
      finAll();
    }),
    kpi(
      "Para conferir",
      String(conf.length),
      conf.length ? brl(sum(conf)) + " com comprovante" : "nada pendente",
      conf.length ? "attn" : "",
      function () {
        UI.chip = "comprovante_enviado";
        finAll();
      }
    ),
    kpi("Recebido no mês", brl(sum(pm)), plural(pm.length, "pagamento", "pagamentos"), "ok"),
    kpi("Total recebido", brl(sum(paid)), plural(paid.length, "pagamento", "pagamentos"))
  );
  root.appendChild(kp);
  var bar = el("div", "chips");
  CHIPS.forEach(function (c) {
    var n = L.filter(function (x) {
        return chipMatch(x, c[0]);
      }).length,
      b = el("button", "chipb" + (UI.chip === c[0] ? " on" : ""), c[1] + " ");
    b.type = "button";
    b.appendChild(el("i", "", n));
    b.onclick = function () {
      UI.chip = c[0];
      UI.lim = 40;
      finAll();
    };
    bar.appendChild(b);
  });
  var q = inp("search", UI.q, "Buscar paciente ou descrição…");
  q.className = "srch";
  q.oninput = function () {
    UI.q = q.value;
    UI.lim = 40;
    drawList();
  };
  var tools = el("div", "ftools");
  tools.append(bar, q);
  root.appendChild(tools);
  var box = el("div", "k lbox");
  root.appendChild(box);
  function drawList() {
    box.textContent = "";
    var qq = UI.q.toLowerCase().trim();
    var rows = L.filter(function (x) {
      return (
        chipMatch(x, UI.chip) &&
        (!qq ||
          pnome(x.paciente_id).toLowerCase().indexOf(qq) > -1 ||
          String(x.descricao || "")
            .toLowerCase()
            .indexOf(qq) > -1)
      );
    });
    if (!rows.length) {
      var em = el("div", "empty");
      em.append(
        el("b", "", "Nenhum lançamento encontrado"),
        el(
          "span",
          "",
          UI.chip !== "todos" || qq ? "Tente outro filtro ou limpe a busca." : "Crie o primeiro em “Novo lançamento”."
        )
      );
      box.appendChild(em);
      return;
    }
    rows.slice(0, UI.lim).forEach(function (x) {
      box.appendChild(lancRow(x, { pac: true }));
    });
    if (rows.length > UI.lim)
      box.appendChild(
        btn("Mostrar mais (" + (rows.length - UI.lim) + ")", "t more-rows", function () {
          UI.lim += 40;
          drawList();
        })
      );
  }
  drawList();
}
window.finAll = finAll;
window.__ui = {
  el: el,
  modal: modal,
  ask: ask,
  confirma: confirma,
  actions: actions,
  btn: btn,
  inp: inp,
  sel: sel,
  fld: fld,
  run: run,
  toast: toast,
  menu: menu,
  moreBtn: moreBtn,
  lancRow: lancRow,
  novoLancModal: novoLancModal,
  receberModal: receberModal,
  lancModal: lancModal,
  pixModal: pixModal,
  pnome: pnome,
  dstr: dstr,
  sum: sum,
  proofsOf: proofsOf,
  lancs: lancs,
  abrirAba: abrirAba,
  kpi: kpi,
  msgErr: msgErr,
  fecharSeDeuCerto: fecharSeDeuCerto,
  codigoEnvio: codigoEnvio,
  fStat: fStat,
  FORMAS: FORMAS,
  nomeSvc: nomeSvc,
  precoSvc: precoSvc,
  aprovarModal: aprovarModal,
  recusarModal: recusarModal
};
