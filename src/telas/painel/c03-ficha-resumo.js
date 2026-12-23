/* ---------- Resumo ---------- */
function tabResumo(P, body) {
  var ps = mine(D.pacotes, P.id),
    itens = [],
    cf = toConf(P.id),
    oa = U.sum(
      mine(U.lancs(), P.id).filter(function (x) {
        return x.status === "pendente";
      })
    );
  if (cf.length)
    itens.push([
      "attn",
      cf.length + (cf.length === 1 ? " comprovante aguardando conferência" : " comprovantes aguardando conferência"),
      "Conferir",
      function () {
        U.lancModal(cf[0].id);
      }
    ]);
  if (oa > 0)
    itens.push([
      "wait",
      brl(oa) + " a receber",
      "Ver cobranças",
      function () {
        UI.pt = "financeiro";
        pac();
      }
    ]);
  ps.filter(function (k) {
    return Number(k.ativo) !== 0 && pkPay(k) === "pendente";
  }).forEach(function (k) {
    itens.push([
      "wait",
      "Pacote “" + k.nome + "” aguardando pagamento",
      "Receber",
      function () {
        var l = U.lancs().filter(function (x) {
          return Number(x.pacote_id) === Number(k.id) && x.tipo === "pacote";
        })[0];
        if (l) U.receberModal(l.id);
      }
    ]);
  });
  ps.filter(function (k) {
    var r = k.total - used(k);
    return pkUsable(k) && r === 1;
  }).forEach(function (k) {
    itens.push([
      "info",
      "Pacote “" + k.nome + "” tem só 1 sessão restante",
      "Oferecer novo",
      function () {
        pacModal(P);
      }
    ]);
  });
  if (!temFicha(P.id))
    itens.push([
      nextAppt(P) ? "attn" : "info",
      "Ficha de saúde ainda não preenchida",
      "Preencher",
      function () {
        UI.pt = "saude";
        pac();
      }
    ]);
  if ((D.contas || []).indexOf(P.id) < 0)
    itens.push([
      "info",
      "Ainda não tem acesso à Área do Paciente",
      "Convidar",
      function () {
        UI.pt = "contato";
        pac();
      }
    ]);
  var PL = (D.leads || []).filter(function (l) {
    return (
      Number(l.paciente_id) === Number(P.id) ||
      (!l.paciente_id && String(l.whatsapp || "").slice(-9) === String(P.whatsapp || "").slice(-9))
    );
  });
  PL.filter(function (l) {
    return l.status === "Novo" || l.status === "Em contato";
  }).forEach(function (l) {
    itens.unshift([
      "attn",
      "Pedido aguardando confirmação (" +
        (l.servico ? nomeSvc(l.servico) : "atendimento") +
        (window.quandoCurto && quandoCurto(l) ? " · " + quandoCurto(l) : "") +
        ")",
      "Confirmar",
      function () {
        if (window.confirmarModal) confirmarModal(l, { ficha: true });
      },
      l
    ]);
  });
  var c = el("div", "k");
  c.appendChild(el("h3", "", "Precisa de atenção"));
  if (!itens.length) c.appendChild(el("p", "okline", "✓ Tudo em dia com este paciente."));
  itens.forEach(function (i) {
    var r = el("div", "att " + i[0]);
    r.append(el("span", "", i[1]));
    if (i[4]) {
      var g = el("span", "att-acs");
      g.append(
        btn("Confirmar", "s sm", i[3]),
        btn("Recusar", "t sm", function () {
          if (window.recusarLead) recusarLead(i[4]);
        })
      );
      r.appendChild(g);
    } else r.appendChild(btn(i[2], "t sm", i[3]));
    c.appendChild(r);
  });
  var q = el("div", "k");
  q.appendChild(el("h3", "", "Ações rápidas"));
  var row = el("div", "qa");
  row.append(
    btn("Agendar atendimento", "s", function () {
      agendarModal(P);
    }),
    btn("Registrar atendimento realizado", "t", function () {
      sessaoModal(P);
    }),
    btn("Novo pacote", "t", function () {
      pacModal(P);
    }),
    btn("Novo lançamento (cobrar)", "t", function () {
      U.novoLancModal(P.id);
    })
  );
  q.appendChild(row);
  var info = el("div", "k");
  info.appendChild(el("h3", "", "Dados"));
  var dl = el("dl", "facts");
  [
    ["WhatsApp", fmWa(P)],
    ["Endereço", P.endereco || "Não informado"],
    ["Bairro", P.bairro || "Não informado"]
  ]
    .concat(P.obs ? [["Observações", P.obs]] : [])
    .forEach(function (f) {
      dl.append(el("dt", "", f[0]), el("dd", "", f[1]));
    });
  info.appendChild(dl);
  info.appendChild(
    btn("Editar dados", "t sm", function () {
      editPacModal(P);
    })
  );
  var pd = el("div", "k");
  pd.appendChild(el("h3", "", "Pedidos e atendimentos"));
  var at = PL.filter(function (l) {
    return ["Novo", "Em contato", "Agendado"].indexOf(l.status) > -1;
  }).sort(function (a, b) {
    return b.id - a.id;
  });
  if (!at.length)
    pd.appendChild(
      el(
        "p",
        "muted",
        PL.length
          ? "Nenhum pedido em andamento. " +
              PL.length +
              (PL.length === 1 ? " pedido anterior." : " pedidos anteriores.")
          : "Nenhum pedido feito pelo site."
      )
    );
  at.forEach(function (l) {
    var r = el("div", "att " + (l.status === "Agendado" ? "ok" : "attn")),
      tx = el(
        "span",
        "",
        (l.servico ? nomeSvc(l.servico) : "Atendimento") +
          " · " +
          (l.status === "Agendado" ? "confirmado" : "aguardando confirmação") +
          (window.quandoCurto && quandoCurto(l) ? " · " + quandoCurto(l) : "")
      );
    if (l.status === "Agendado" && window.lembreteSit && window.iniMs && iniMs(l) > Date.now()) {
      tx.appendChild(el("br"));
      tx.appendChild(el("small", "prox-l " + lembreteSit(l)[1], lembreteSit(l)[0]));
    }
    if (window.cartao) {
      pd.appendChild(cartao(l, { ficha: true }));
      return;
    }
    var g = el("span", "att-acs");
    g.appendChild(
      btn("Ver pedido", "t sm", function () {
        if (window.irPedido) irPedido(l);
      })
    );
    r.append(tx, g);
    pd.appendChild(r);
  });
  /* V38.1: o último atendimento concluído também aparece completo (para pedir avaliação ou ver o pagamento) */
  var fim = PL.filter(function (l) {
    return l.status === "Concluído";
  }).sort(function (a, b) {
    return b.id - a.id;
  })[0];
  if (fim && window.cartao) {
    pd.appendChild(el("p", "muted sub-s", "Último atendimento concluído"));
    pd.appendChild(cartao(fim, { ficha: true }));
  }
  if (PL.length > at.length && at.length)
    pd.appendChild(
      btn("Ver todos os pedidos deste paciente", "t sm", function () {
        if (window.F) {
          F.tab = "todos";
          F.q = P.nome;
        }
        U.abrirAba("s");
        if (window.sol) sol();
      })
    );
  body.append(c, pd, q, info);
}
