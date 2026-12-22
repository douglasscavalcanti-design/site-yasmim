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
    !!l &&
    (l.status === "Novo" || l.status === "Em contato") &&
    (x.status === "pendente" || x.status === "sem_status")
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
