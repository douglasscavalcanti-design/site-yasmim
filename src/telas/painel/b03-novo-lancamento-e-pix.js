var NOME_SVC = {
  "Massagem relaxante + Ventosaterapia": "Relaxamento Terapêutico",
  "Liberação miofascial + Ventosaterapia": "Alívio e Recuperação",
  "Ventosa + Liberação + Dry needling": "Recuperação Integrada"
};
function nomeSvc(s) {
  return NOME_SVC[s] || s || "";
}
function precoSvc(s) {
  var x = (window.SVC || []).filter(function (y) {
    return y[0] === s;
  })[0];
  return x ? Number(x[1]) : 0;
}
/* Novo lançamento: escolha o que está cobrando; descrição e valor vêm preenchidos (pode mudar). opt = { tipo, servico, valor, descricao } */
function novoLancModal(preId, opt) {
  opt = opt || {};
  modal("Novo lançamento", function (bd, close) {
    var ps = (D.pacientes || []).slice().sort(function (a, b) {
      return String(a.nome).localeCompare(String(b.nome), "pt-BR");
    });
    var sp = sel(
      [["", "Escolha o paciente"]].concat(
        ps.map(function (p) {
          return [p.id, p.nome];
        })
      ),
      preId || ""
    );
    var OPC = (window.SVC || [])
      .map(function (x) {
        return { k: "svc:" + x[0], t: nomeSvc(x[0]), s: brl(x[1]) + " · sessão", svc: x[0], v: Number(x[1]) };
      })
      .concat([
        { k: "pacote", t: "Pacote de sessões", s: "várias sessões, um pagamento" },
        { k: "desl", t: "Deslocamento", s: "valor a combinar" },
        { k: "outro", t: "Outro valor", s: "cobrança avulsa, você define" }
      ]);
    var cur = opt.tipo || (opt.servico ? "svc:" + opt.servico : "svc:" + (window.SVC || [[""]])[0][0]),
      grid = el("div", "opc"),
      bts = {};
    OPC.forEach(function (o) {
      var b = el("button", "opc-b");
      b.type = "button";
      b.append(el("b", "", o.t), el("small", "", o.s));
      b.onclick = function () {
        cur = o.k;
        desc.dataset.auto = "1";
        val.dataset.auto = "1";
        aplica();
      };
      bts[o.k] = b;
      grid.appendChild(b);
    });
    var desc = inp("text", opt.descricao || "", "Ex.: Sessão – Relaxamento Terapêutico", { maxlength: 120 }),
      val = inp("number", opt.valor != null ? opt.valor : "", "0,00", { min: 0, step: "0.01", inputmode: "decimal" });
    desc.dataset.auto = opt.descricao ? "0" : "1";
    val.dataset.auto = opt.valor != null ? "0" : "1";
    desc.oninput = function () {
      desc.dataset.auto = "0";
    };
    val.oninput = function () {
      val.dataset.auto = "0";
      dica();
    };
    var qt = inp("number", "5", "5", { min: 1, max: 100 }),
      psv = sel(
        [["", "Qualquer serviço"]].concat(
          (window.SVC || []).map(function (x) {
            return [x[0], nomeSvc(x[0]) + " (" + brl(x[1]) + ")"];
          })
        ),
        (window.SVC || [[""]])[0][0]
      );
    var pkw = el("div", "opc-pk");
    pkw.append(
      fld("Quantidade de sessões", qt),
      fld("Serviço do pacote", psv, "O pacote só poderá ser usado neste serviço.")
    );
    qt.oninput = psv.onchange = function () {
      aplica();
    };
    var hint = el("p", "fh opc-h");
    var pg = el("input");
    pg.type = "checkbox";
    var pgl = el("label", "chk");
    pgl.append(pg, document.createTextNode(" Já foi pago"));
    var fm = sel(FORMAS, "Pix");
    var fmw = fld("Forma de pagamento", fm);
    fmw.hidden = true;
    pg.onchange = function () {
      fmw.hidden = !pg.checked;
      dica();
    };
    var res = el("p", "muted opc-r");
    bd.append(
      fld("Paciente", sp),
      el("div", "fl", "O que você está cobrando?"),
      grid,
      pkw,
      fld("Descrição (aparece para o paciente)", desc),
      fld("Valor (R$)", val),
      hint,
      pgl,
      fmw,
      res
    );
    function sugerido() {
      if (cur.indexOf("svc:") === 0) {
        var s = cur.slice(4);
        return {
          d: "Sessão – " + nomeSvc(s),
          v: precoSvc(s),
          info: "Valor do site: " + brl(precoSvc(s)) + ". Pode mudar se combinou outro preço."
        };
      }
      if (cur === "pacote") {
        var n = Math.max(1, parseInt(qt.value, 10) || 1),
          s2 = psv.value,
          pr = precoSvc(s2);
        return {
          d: "Pacote " + plural(n, "sessão", "sessões") + (s2 ? " – " + nomeSvc(s2) : ""),
          v: pr ? pr * n : null,
          info: pr
            ? n + " × " + brl(pr) + " = " + brl(pr * n) + ". Se der desconto, é só mudar o valor."
            : "Informe o valor total do pacote."
        };
      }
      if (cur === "desl")
        return {
          d: "Deslocamento",
          v: null,
          info: "O deslocamento é a combinar: digite o valor que você combinou com o paciente."
        };
      return { d: "", v: null, info: "Escreva o que está sendo cobrado e o valor." };
    }
    function dica() {
      var v = Number(String(val.value).replace(",", "."));
      res.textContent = !(v > 0)
        ? ""
        : pg.checked
          ? "Fica registrado como pago."
          : cur === "pacote"
            ? "Cria o pacote na ficha do paciente e uma cobrança Pix de " + brl(v) + " na Área do Paciente."
            : "Vai aparecer como cobrança Pix de " + brl(v) + " na Área do Paciente.";
    }
    function aplica() {
      Object.keys(bts).forEach(function (k) {
        bts[k].classList.toggle("on", k === cur);
        bts[k].setAttribute("aria-pressed", k === cur ? "true" : "false");
      });
      var g = sugerido();
      pkw.hidden = cur !== "pacote";
      pgl.hidden = cur === "pacote";
      if (cur === "pacote") {
        pg.checked = false;
        fmw.hidden = true;
      }
      if (desc.dataset.auto === "1") desc.value = g.d;
      if (val.dataset.auto === "1") val.value = g.v != null ? g.v : "";
      val.placeholder = cur === "desl" ? "A combinar" : "0,00";
      hint.textContent = g.info;
      dica();
    }
    aplica();
    var ac = actions(bd);
    ac.append(
      btn("Cancelar", "t", close),
      btn("Salvar lançamento", "s", function () {
        var v = Number(String(val.value).replace(",", "."));
        if (!sp.value) return toast("Escolha o paciente.", "err");
        if (!desc.value.trim()) return toast("Informe a descrição.", "err");
        if (String(val.value).trim() === "" || !isFinite(v) || v < 0) return toast("Informe um valor válido.", "err");
        var b = this,
          pid = Number(sp.value);
        if (cur === "pacote") {
          var n = parseInt(qt.value, 10);
          if (!(n >= 1 && n <= 100)) return toast("A quantidade deve ficar entre 1 e 100.", "err");
          return run(
            b,
            api("/api/admin/pacote", {
              paciente_id: pid,
              nome: desc.value.trim(),
              total: n,
              valor: v,
              servico: psv.value
            }),
            "Pacote criado. A cobrança aparece na Área do Paciente."
          ).then(close);
        }
        var svc = cur.indexOf("svc:") === 0 ? cur.slice(4) : cur === "desl" ? "Deslocamento" : "";
        run(
          b,
          api("/api/admin/lancamento", {
            criar: 1,
            paciente_id: pid,
            descricao: desc.value.trim(),
            tipo: "avulso",
            servico: svc,
            valor: v,
            sessoes: svc && svc !== "Deslocamento" ? 1 : 0,
            pago: pg.checked,
            forma_pagamento: pg.checked ? fm.value : ""
          }),
          "Lançamento criado."
        ).then(close);
      })
    );
  });
}

/* ---------- Pix (chave do recebedor) ---------- */
function pixModal() {
  var cur = D.pix || { chave: "", nome: "" };
  modal("Chave Pix para cobranças", function (bd, close) {
    var guess = /^\+55\d{10,11}$/.test(cur.chave)
      ? "celular"
      : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cur.chave)
        ? "email"
        : /^\d{14}$/.test(cur.chave)
          ? "cnpj"
          : /^\d{11}$/.test(cur.chave)
            ? "cpf"
            : cur.chave
              ? "aleatoria"
              : "celular";
    var tp = sel(
        [
          ["celular", "Celular"],
          ["cpf", "CPF"],
          ["cnpj", "CNPJ"],
          ["email", "E-mail"],
          ["aleatoria", "Chave aleatória"]
        ],
        guess
      ),
      ch = inp("text", cur.chave || "", "Sua chave Pix"),
      nm = inp("text", cur.nome || "Yasmim Araújo", "Nome do recebedor", { maxlength: 60 });
    bd.append(
      el("p", "muted", "Usada para gerar o código Pix copia e cola e mostrada ao paciente na Área do Paciente."),
      fld("Tipo da chave", tp),
      fld("Chave", ch),
      fld("Nome do recebedor", nm)
    );
    var ac = actions(bd);
    ac.append(
      btn("Cancelar", "t", close),
      btn("Salvar chave", "s", function () {
        if (!validarChavePix(ch.value, tp.value))
          return toast("A chave não parece válida para o tipo escolhido.", "err");
        if (!nm.value.trim()) return toast("Informe o nome do recebedor.", "err");
        var b = this;
        run(
          b,
          api("/api/admin/pix", { chave: normalizarChavePix(ch.value, tp.value), nome: nm.value.trim() }),
          "Chave Pix salva."
        ).then(close);
      })
    );
  });
}
