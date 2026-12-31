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
    var envio = codigoEnvio(),
      ps = (D.pacientes || []).slice().sort(function (a, b) {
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
    /* V62: as opções podem ser combinadas (atendimento + deslocamento + outro valor) numa cobrança só,
       para o paciente pagar tudo num Pix. O pacote continua sozinho (ele cria o pacote na ficha). */
    var pac = opt.tipo === "pacote",
      svcK = pac || opt.tipo === "desl" || opt.tipo === "outro" ? "" : opt.servico || (window.SVC || [[""]])[0][0],
      des = opt.tipo === "desl",
      out = opt.tipo === "outro",
      cur = "",
      grid = el("div", "opc"),
      bts = {};
    function qtd() {
      return (svcK ? 1 : 0) + (des ? 1 : 0) + (out ? 1 : 0);
    }
    function chaveAtual() {
      return pac ? "pacote" : svcK ? "svc:" + svcK : des ? "desl" : out ? "outro" : "";
    }
    OPC.forEach(function (o) {
      var b = el("button", "opc-b");
      b.type = "button";
      b.append(el("b", "", o.t), el("small", "", o.s));
      b.onclick = function () {
        guardaUnico();
        if (o.k === "pacote") {
          pac = !pac;
          if (pac) svcK = "";
          if (pac) des = out = false;
        } else {
          pac = false;
          if (o.svc) svcK = svcK === o.svc ? "" : o.svc;
          else if (o.k === "desl") des = !des;
          else out = !out;
          if (o.svc && svcK) ivS.dataset.auto = "1";
        }
        desc.dataset.auto = "1";
        val.dataset.auto = "1";
        aplica();
      };
      bts[o.k] = b;
      grid.appendChild(b);
    });
    var desc = inp("text", opt.descricao || "", "Ex.: Sessão – Relaxamento Terapêutico", { maxlength: 180 }),
      val = inp("number", opt.valor != null ? opt.valor : "", "0,00", { min: 0, step: "0.01", inputmode: "decimal" });
    desc.classList.add("lc-desc");
    desc.dataset.auto = opt.descricao ? "0" : "1";
    val.dataset.auto = opt.valor != null ? "0" : "1";
    desc.oninput = function () {
      desc.dataset.auto = "0";
    };
    val.oninput = function () {
      val.dataset.auto = "0";
      dica();
    };
    /* Itens da cobrança combinada: um valor para cada parte. */
    var num = function (ph) {
        return inp("number", "", ph || "0,00", { min: 0, step: "0.01", inputmode: "decimal" });
      },
      ivS = num(),
      ivD = num("A combinar"),
      ivO = num(),
      odO = inp("text", "", "O que é (ex.: Óleo essencial)", { maxlength: 60 });
    ivS.dataset.auto = "1";
    [ivS, ivD, ivO, odO].forEach(function (x) {
      x.oninput = function () {
        if (x === ivS) ivS.dataset.auto = "0";
        aplica();
      };
    });
    var lS = el("span", "cmb-n"),
      rS = el("div", "cmb-l"),
      rD = el("div", "cmb-l"),
      rO = el("div", "cmb-l cmb-o");
    rS.append(lS, ivS);
    rD.append(el("span", "cmb-n", "Deslocamento"), ivD);
    rO.append(odO, ivO);
    var cmb = el("div", "cmb");
    cmb.append(el("div", "fl", "Valor de cada parte"), rS, rD, rO);
    function numv(x) {
      return Number(String(x.value).replace(",", "."));
    }
    /* Ao passar de uma opção para duas, o valor e o texto já digitados acompanham. */
    function guardaUnico() {
      if (qtd() !== 1 || pac) return;
      if (svcK && val.dataset.auto === "0") {
        ivS.value = val.value;
        ivS.dataset.auto = "0";
      }
      if (des && String(val.value).trim() !== "") ivD.value = val.value;
      if (out) {
        if (String(val.value).trim() !== "") ivO.value = val.value;
        if (desc.dataset.auto === "0") odO.value = desc.value;
      }
    }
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
    var valw = fld("Valor (R$)", val);
    /* V63: espelho no histórico de atendimentos (vem desmarcado quando a cobrança nasce de um pedido,
       porque o pedido concluído já registra o atendimento). */
    var atc = el("input"),
      atd = inp("date", D.hoje || new Date().toISOString().slice(0, 10)),
      atw = el("div", "at-esp"),
      atl = el("label", "chk");
    atc.type = "checkbox";
    atc.checked = !opt.servico;
    atl.append(atc, document.createTextNode(" Lançar também no histórico de atendimentos"));
    var atdw = fld("Data do atendimento", atd);
    atw.append(atl, atdw);
    atdw.hidden = !atc.checked;
    atc.onchange = function () {
      atdw.hidden = !atc.checked;
    };
    bd.append(
      fld("Paciente", sp),
      el("div", "fl", "O que você está cobrando?"),
      el("p", "fh opc-dc", "Pode marcar mais de um (ex.: sessão + deslocamento): vira uma cobrança só."),
      grid,
      pkw,
      cmb,
      fld("Descrição (aparece para o paciente)", desc),
      valw,
      hint,
      atw,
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
      if (cur === "combinado") {
        var partes = [],
          tot = 0,
          falta = false;
        if (svcK) {
          var vs = numv(ivS);
          partes.push("Sessão – " + nomeSvc(svcK) + (vs > 0 ? " (" + brl(vs) + ")" : ""));
          if (vs > 0) tot += vs;
          else falta = true;
        }
        if (des) {
          var vd = numv(ivD);
          partes.push("Deslocamento" + (vd > 0 ? " (" + brl(vd) + ")" : ""));
          if (vd > 0) tot += vd;
          else falta = true;
        }
        if (out) {
          var vo = numv(ivO);
          partes.push((odO.value.trim() || "Outro") + (vo > 0 ? " (" + brl(vo) + ")" : ""));
          if (vo > 0) tot += vo;
          else falta = true;
        }
        return {
          d: partes.join(" + "),
          v: tot,
          info: falta
            ? "Preencha o valor de cada parte. O total é somado sozinho."
            : "Total: " + brl(tot) + ". O paciente paga tudo de uma vez."
        };
      }
      if (cur === "") return { d: "", v: null, info: "Escolha acima o que está cobrando (pode marcar mais de um)." };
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
            : cur === "combinado"
              ? "Vai aparecer como uma única cobrança Pix de " + brl(v) + " na Área do Paciente."
              : "Vai aparecer como cobrança Pix de " + brl(v) + " na Área do Paciente.";
    }
    function aplica() {
      cur = !pac && qtd() > 1 ? "combinado" : chaveAtual();
      Object.keys(bts).forEach(function (k) {
        var on = k === "pacote" ? pac : k === "desl" ? des : k === "outro" ? out : k === "svc:" + svcK;
        bts[k].classList.toggle("on", on);
        bts[k].setAttribute("aria-pressed", on ? "true" : "false");
      });
      var cb = cur === "combinado";
      cmb.hidden = !cb;
      atw.hidden = pac || !svcK;
      rS.hidden = !svcK;
      rD.hidden = !des;
      rO.hidden = !out;
      if (svcK) {
        lS.textContent = "Sessão – " + nomeSvc(svcK);
        if (ivS.dataset.auto === "1") ivS.value = precoSvc(svcK) || "";
      }
      val.readOnly = cb;
      var vl = valw.querySelector(".fl");
      if (vl) vl.textContent = cb ? "Total (R$)" : "Valor (R$)";
      var g = sugerido();
      pkw.hidden = cur !== "pacote";
      pgl.hidden = cur === "pacote";
      if (cur === "pacote") {
        pg.checked = false;
        fmw.hidden = true;
      }
      if (desc.dataset.auto === "1") desc.value = g.d;
      if (cb) val.value = g.v > 0 ? Math.round(g.v * 100) / 100 : "";
      else if (val.dataset.auto === "1") val.value = g.v != null ? g.v : "";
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
        if (!cur) return toast("Escolha o que está cobrando.", "err");
        if (cur === "combinado") {
          if (svcK && !(numv(ivS) > 0)) return toast("Informe o valor da sessão.", "err");
          if (des && !(numv(ivD) > 0)) return toast("Informe o valor do deslocamento.", "err");
          if (out && !odO.value.trim()) return toast("Escreva o que é o outro valor.", "err");
          if (out && !(numv(ivO) > 0)) return toast("Informe o outro valor.", "err");
        }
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
          ).then(fecharSeDeuCerto(close));
        }
        var svc = svcK || (des ? "Deslocamento" : ""),
          cb2 = cur === "combinado";
        if (svcK && atc.checked && !atd.value) return toast("Informe a data do atendimento.", "err");
        run(
          b,
          api("/api/admin/lancamento", {
            criar: 1,
            envio: envio,
            paciente_id: pid,
            descricao: desc.value.trim(),
            tipo: "avulso",
            servico: svc,
            valor: v,
            sessoes: svcK ? 1 : 0,
            atendimento: svcK && atc.checked ? 1 : 0,
            data: atd.value,
            valor_sessao: cb2 ? numv(ivS) : v,
            deslocamento: cb2 && des ? numv(ivD) : 0,
            pago: pg.checked,
            forma_pagamento: pg.checked ? fm.value : ""
          }),
          (cb2 ? "Cobrança única criada (" + brl(v) + ")." : "Lançamento criado.") +
            (svcK && atc.checked ? " Atendimento lançado no histórico." : "")
        ).then(fecharSeDeuCerto(close));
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
        ).then(fecharSeDeuCerto(close));
      })
    );
  });
}
