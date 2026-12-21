/* Yasmim Araújo — painel V30: aba "Pacotes" (catálogo editável + todos os pacotes).
   Carrega depois de admin-ui.js e usa os mesmos componentes (window.__ui). */
(function () {
  "use strict";
  var U = window.__ui;
  if (!U) return;
  var el = U.el,
    btn = U.btn,
    inp = U.inp,
    sel = U.sel,
    run = U.run,
    toast = U.toast;
  var FILTRO = "abertos",
    BUSCA = "";
  var ABERTOS = ["aguardando_pagamento", "em_conferencia", "ativo", "vencido"];
  function brl(v) {
    return "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function dbr(s) {
    s = String(s || "");
    return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "—";
  }
  function stTxt(k) {
    return k.status
      ? (D.pacote_status && D.pacote_status[k.status]) || k.status
      : k.situacao_txt || (Number(k.ativo) ? "Pacote antigo (ativo)" : "Pacote antigo (arquivado)");
  }
  var TOM = {
    aguardando_pagamento: "wait",
    em_conferencia: "attn",
    ativo: "ok",
    concluido: "muted",
    vencido: "cancel",
    cancelado: "cancel",
    encerrado_devolucao: "muted"
  };

  function catalogo(box) {
    var cat = (D.catalogo || []).slice(),
      sec = el("section", "pk-sec");
    sec.appendChild(el("h3", "", "Catálogo de pacotes"));
    sec.appendChild(
      el(
        "p",
        "pk-nota",
        'Os valores valem para novos pedidos. Quem já pediu ou já pagou continua com o valor da época. Desmarque "Ativo" para esconder um pacote do site.'
      )
    );
    var wrap = el("div", "pk-tab-wrap"),
      t = el("table", "pk-cat"),
      hd = el("tr");
    ["Atendimento", "Pacote", "Preço (R$)", "Sessões", "Validade (dias)", "Economia", "Ativo"].forEach(function (x) {
      hd.appendChild(el("th", "", x));
    });
    var th = el("thead");
    th.appendChild(hd);
    t.appendChild(th);
    var tb = el("tbody"),
      linhas = [];
    cat.forEach(function (it) {
      var tr = el("tr");
      if (!Number(it.ativo)) tr.className = "off";
      var v = inp("number", it.valor, "", { min: "1", step: "1", "aria-label": "Preço " + it.nome }),
        s = inp("number", it.sessoes, "", { min: "1", max: "50", step: "1", "aria-label": "Sessões " + it.nome }),
        d = inp("number", it.validade, "", { min: "1", max: "730", step: "1", "aria-label": "Validade " + it.nome }),
        a = inp("checkbox", null, "", { "aria-label": "Ativo " + it.nome }),
        eco = el("td", "eco");
      a.checked = !!Number(it.ativo);
      function calc() {
        var e = Number(it.avulso || 0) * Number(s.value || 0) - Number(v.value || 0);
        eco.textContent = e > 0 ? brl(e) : "—";
        tr.className = a.checked ? "" : "off";
      }
      [v, s, d, a].forEach(function (x) {
        x.addEventListener("input", calc);
        x.addEventListener("change", calc);
      });
      calc();
      var c1 = el("td", "", it.atendimento || ""),
        c2 = el("td");
      c2.appendChild(el("strong", "", it.nome || it.plano));
      if (Number(it.destaque)) c2.appendChild(el("span", "chip ok sm", "Mais escolhido"));
      tr.append(c1, c2);
      [v, s, d].forEach(function (x) {
        var td = el("td");
        td.appendChild(x);
        tr.appendChild(td);
      });
      tr.appendChild(eco);
      var ta = el("td");
      ta.appendChild(a);
      tr.appendChild(ta);
      tb.appendChild(tr);
      linhas.push({ id: it.id, v: v, s: s, d: d, a: a });
    });
    t.appendChild(tb);
    wrap.appendChild(t);
    sec.appendChild(wrap);
    var salvar = btn("Salvar catálogo", "p", function () {
      var itens = linhas.map(function (l) {
        return {
          id: l.id,
          valor: Number(l.v.value),
          sessoes: Number(l.s.value),
          validade: Number(l.d.value),
          ativo: l.a.checked ? 1 : 0
        };
      });
      if (
        itens.some(function (x) {
          return !(x.valor > 0 && x.sessoes >= 1 && x.validade >= 1);
        })
      ) {
        toast("Confira os valores: preço, sessões e validade precisam ser números positivos.", "err");
        return;
      }
      run(salvar, api("/api/admin/catalogo", { itens: itens }), "Catálogo salvo").catch(function () {});
    });
    var ac = el("div", "pk-ac");
    ac.appendChild(salvar);
    sec.appendChild(ac);
    box.appendChild(sec);
  }

  function lista(box) {
    var sec = el("section", "pk-sec");
    sec.appendChild(el("h3", "", "Todos os pacotes"));
    var bar = el("div", "pk-bar"),
      f = sel(
        [
          ["abertos", "Em andamento"],
          ["aguardando_pagamento", "Aguardando pagamento"],
          ["em_conferencia", "Em conferência"],
          ["ativo", "Ativos"],
          ["vencido", "Vencidos"],
          ["concluido", "Concluídos"],
          ["cancelado", "Cancelados"],
          ["encerrado_devolucao", "Encerrados com devolução"],
          ["antigos", "Pacotes antigos"],
          ["todos", "Todos"]
        ],
        FILTRO
      );
    f.setAttribute("aria-label", "Filtrar pacotes");
    f.onchange = function () {
      FILTRO = f.value;
      window.pacotesTela();
    };
    var q = inp("search", BUSCA, "Buscar paciente", { "aria-label": "Buscar paciente" });
    q.oninput = function () {
      BUSCA = q.value;
      desenha();
    };
    bar.append(f, q);
    sec.appendChild(bar);
    var ul = el("div", "pk-list");
    sec.appendChild(ul);
    box.appendChild(sec);
    function desenha() {
      ul.textContent = "";
      var b = BUSCA.trim().toLowerCase();
      var ks = (D.pacotes || [])
        .filter(function (k) {
          if (FILTRO === "abertos") {
            if (!(ABERTOS.indexOf(k.status) > -1 || (!k.status && Number(k.ativo)))) return false;
          } else if (FILTRO === "antigos") {
            if (k.status) return false;
          } else if (FILTRO !== "todos" && k.status !== FILTRO) return false;
          return (
            !b ||
            String(U.pnome(k.paciente_id)).toLowerCase().indexOf(b) > -1 ||
            String(k.nome || "")
              .toLowerCase()
              .indexOf(b) > -1
          );
        })
        .sort(function (a, c) {
          return Number(c.id) - Number(a.id);
        });
      if (!ks.length) {
        ul.appendChild(
          el(
            "p",
            "empty",
            FILTRO === "abertos"
              ? "Nenhum pacote em andamento. Quando uma paciente pedir um pacote pelo site, ele aparece aqui depois que você confirmar o pedido."
              : "Nenhum pacote nesta situação."
          )
        );
        return;
      }
      ks.forEach(function (k) {
        var r = el("button", "pk-row");
        r.type = "button";
        r.title = "Abrir na ficha da paciente";
        r.onclick = function () {
          if (window.abrirFicha) abrirFicha(k.paciente_id, "pacotes");
        };
        var a = el("div", "pk-a");
        a.appendChild(el("strong", "", U.pnome(k.paciente_id)));
        a.appendChild(el("span", "", (k.nome || "Pacote") + (k.servico ? " · " + nCom(k.servico) : "")));
        var tot = Number(k.total) || 0,
          us = Number(k.consumidas != null ? k.consumidas : 0),
          pc = tot ? Math.min(100, Math.round((us / tot) * 100)) : 0;
        var m = el("div", "pk-m");
        var bar2 = el("div", "pkprog");
        var fill = el("i");
        fill.style.width = pc + "%";
        bar2.appendChild(fill);
        m.appendChild(bar2);
        var fk = U.faltamPk(k);
        if (k.status && ["ativo", "vencido"].indexOf(k.status) > -1)
          m.appendChild(
            el(
              "b",
              "pk-falta",
              fk === 0 ? "Nenhuma sessão restante" : fk === 1 ? "Falta 1 sessão" : "Faltam " + fk + " sessões"
            )
          );
        m.appendChild(
          el(
            "small",
            "",
            k.status
              ? us +
                  " de " +
                  tot +
                  " " +
                  (us === 1 ? "usada" : "usadas") +
                  " · saldo " +
                  (k.saldo != null ? k.saldo : tot - us) +
                  (Number(k.reservadas) ? " · " + plural(k.reservadas, "agendada", "agendadas") : "")
              : tot + " sessões"
          )
        );
        var z = el("div", "pk-z");
        z.appendChild(el("span", "chip " + (TOM[k.status] || "muted"), stTxt(k)));
        var pz = k.status ? U.prazoPk(k) : null,
          zs = el(
            "small",
            pz && pz.tom ? "pk-pz " + pz.tom : "pk-pz",
            pz ? pz.t : k.vence ? "Venceu/terminou · " + dbr(k.vence) : ""
          );
        if (!pz && k.status && ["concluido", "cancelado", "encerrado_devolucao"].indexOf(k.status) > -1)
          zs.textContent = "";
        z.appendChild(zs);
        r.append(a, m, z);
        ul.appendChild(r);
      });
    }
    desenha();
  }

  window.pacotesTela = function () {
    var box = document.getElementById("k");
    if (!box || typeof D === "undefined" || !D) return;
    box.textContent = "";
    var hd = el("div", "pk-head");
    hd.appendChild(el("h2", "", "Pacotes"));
    hd.appendChild(
      el(
        "p",
        "",
        "Para criar um pacote para uma paciente, abra a ficha dela em Pacientes › Pacotes. Pacotes pedidos pelo site entram aqui sozinhos depois que você confirma o pedido."
      )
    );
    box.appendChild(hd);
    lista(box);
    catalogo(box);
  };
})();
