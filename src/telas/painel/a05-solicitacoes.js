function uniq(k) {
  var o = {};
  D.leads.forEach(function (l) {
    if (l[k]) o[l[k]] = 1;
  });
  return Object.keys(o).sort();
}
function sel(id, arr, ph, key) {
  var s = h(
    "select",
    {
      "aria-label": ph,
      onchange: function () {
        F[key] = s.value;
        lista();
      }
    },
    [h("option", { value: "" }, ph)].concat(
      arr.map(function (x) {
        return h("option", { value: x }, key === "st" ? lb(x) : key === "sv" ? nCom(x) : x);
      })
    )
  );
  s.value = F[key];
  return s;
}
/* ---------- Solicitações (V28.4): abas por etapa, um botão principal por cartão; nada muda sem clicar em Salvar ---------- */
var ABAS = [
  ["resp", "Precisam de resposta", ["Novo", "Em contato"]],
  ["conf", "Confirmados", ["Agendado"]],
  ["enc", "Encerrados", ["Concluído", "Cancelado", "Não compareceu"]],
  ["todos", "Todos", ST]
];
var STC = {
  "Novo": "wait",
  "Em contato": "info",
  "Agendado": "ok",
  "Concluído": "muted",
  "Cancelado": "cancel",
  "Não compareceu": "cancel"
};
var VAZIO = {
  resp: ["Nenhum pedido esperando resposta.", "Pedidos novos do site e da Área do Paciente aparecem aqui."],
  conf: ["Nenhum atendimento confirmado.", "Pedidos confirmados aparecem aqui até você concluir o atendimento."],
  enc: ["Nenhum pedido encerrado.", "Concluídos, cancelados e faltas aparecem aqui."],
  todos: ["Nenhuma solicitação.", "Os pedidos feitos pelo site aparecem aqui."]
};
/* Mudanças de situação que mexem com cobrança, agenda ou aviso ao paciente: sempre pedem confirmação. */
var AVISO = {
  "Cancelado": [
    "Cancelar pedido",
    function (l) {
      return (
        "Cancelar o pedido de " +
        l.nome +
        "? As cobranças ainda não pagas deste pedido são canceladas, o horário volta a ficar livre no site e, se a pessoa tiver Área do Paciente, ela recebe um aviso."
      );
    },
    "Cancelar pedido",
    true
  ],
  "Não compareceu": [
    "Não compareceu",
    function (l) {
      return (
        "Registrar que " +
        l.nome +
        " não compareceu? O horário volta a ficar livre e, se a pessoa tiver Área do Paciente, ela recebe um aviso. As cobranças continuam como estão."
      );
    },
    "Registrar falta",
    true
  ],
  "Concluído": [
    "Concluir atendimento",
    function (l) {
      var q = quandoTx(l);
      return (
        "Concluir o atendimento de " +
        l.nome +
        (q ? " (" + q + ")" : "") +
        "? Ele entra no histórico do paciente e, se a pessoa tiver Área do Paciente, ela recebe o aviso de atendimento concluído."
      );
    },
    "Concluir",
    false
  ]
};
function salvaLead(l, dados, bt, msg) {
  var b = { id: l.id, status: l.status, agendado: l.agendado || "", notas: l.notas || "", deslocamento: "" };
  for (var k in dados) b[k] = dados[k];
  var p = api("/api/admin/lead", b);
  return window.__ui
    ? __ui.run(bt, p, msg)
    : p.then(load).catch(function (e) {
        avisoErr(erroTxt(e));
      });
}
function mudar(l, novo, bt) {
  var dados = { status: novo };
  if (novo === "Concluído" && !l.agendado) dados.agendado = quandoIso(l);
  var msg =
    {
      "Em contato": "Marcado como em contato.",
      "Concluído": "Atendimento concluído.",
      "Cancelado": "Pedido cancelado.",
      "Não compareceu": "Falta registrada."
    }[novo] || "Solicitação atualizada.";
  var go = function () {
    salvaLead(l, dados, bt, msg);
  };
  if (AVISO[novo]) pergunta(AVISO[novo][0], AVISO[novo][1](l), AVISO[novo][2], AVISO[novo][3], go);
  else go();
}
function apagarLead(l) {
  pergunta(
    "Apagar pedido",
    "Apagar o pedido de " +
      l.nome +
      "? Ele sai da lista e as cobranças ainda não pagas dele são canceladas. Esta ação não pode ser desfeita.",
    "Apagar",
    true,
    function () {
      var p = api("/api/admin/lead", { id: l.id, apagar: 1 });
      if (window.__ui) __ui.run(null, p, "Pedido apagado.");
      else p.then(load);
    }
  );
}
function cadastrarLead(l) {
  var p = api("/api/admin/paciente", {
    nome: l.nome,
    whatsapp: l.whatsapp,
    endereco: l.endereco,
    bairro: l.bairro
  }).then(function (r) {
    PS = r.id;
    return r;
  });
  if (window.__ui) __ui.run(null, p, "Paciente cadastrado. A ficha está em Pacientes.");
  else
    p.then(load).catch(function () {
      avisoErr("Não foi possível cadastrar.");
    });
}
function maisBtn(itens) {
  return window.__ui && __ui.moreBtn ? __ui.moreBtn(itens) : h("span");
}
function campo(t, i, dica) {
  return h(
    "label",
    { class: "fld" },
    [h("span", { class: "fl" }, t), i].concat(dica ? [h("small", { class: "fh" }, dica)] : [])
  );
}
var LT = {
  "Novo": ["Em contato", "Agendado", "Cancelado"],
  "Em contato": ["Novo", "Agendado", "Cancelado"],
  "Agendado": ["Concluído", "Não compareceu", "Cancelado"],
  "Concluído": [],
  "Cancelado": [],
  "Não compareceu": []
};
function ehPacote(l) {
  var k = l.pacote_id ? pkDe(l.pacote_id) : null;
  return !!(snapL(l) || (k && k.status));
}
function editarLead(l) {
  /* V30: em pedido de pacote, a situação só oferece as mudanças que a máquina de estados permite */
  var ops = ehPacote(l) ? [l.status].concat(LT[l.status] || []) : ST;
  var d = h("details", { class: "sol-ed" }),
    st = h(
      "select",
      0,
      ops.map(function (x) {
        return h("option", { value: x }, lb(x));
      })
    );
  st.value = l.status;
  var ag0 = quandoIso(l),
    ag = h("input", { type: "datetime-local", value: ag0 }),
    dl = h("input", {
      type: "number",
      min: "0",
      max: "500",
      step: "0.01",
      inputmode: "decimal",
      placeholder: "A combinar",
      value: Number(l.deslocamento) > 0 ? l.deslocamento : "",
      "aria-label": "Deslocamento em reais"
    }),
    nt = h("input", { placeholder: "Só você vê", value: l.notas || "", maxlength: "500" });
  var sv = h("button", { class: "s", type: "button" }, "Salvar alterações");
  sv.onclick = function () {
    var novo = st.value,
      dados = { status: novo, agendado: ag.value, notas: nt.value, deslocamento: dl.value };
    /* pedido com horário da agenda: mudar a data remarca o horário reservado (só se estiver aberto em Meus horários e livre) */
    if (l.hdia && ["Novo", "Em contato", "Agendado"].indexOf(l.status) > -1 && ag.value && ag.value !== ag0)
      dados.horario = ag.value.slice(0, 16);
    var go = function () {
      salvaLead(l, dados, sv, "Solicitação atualizada.");
    };
    if (novo !== l.status && AVISO[novo])
      pergunta(AVISO[novo][0], AVISO[novo][1](l), AVISO[novo][2], AVISO[novo][3], go);
    else go();
  };
  d.appendChild(h("summary", 0, "Editar pedido (situação, data, deslocamento, anotações)"));
  d.appendChild(
    h("div", { class: "sol-form" }, [
      campo("Situação", st),
      campo("Data e hora do atendimento", ag, l.hdia ? "Mudar a data remarca o horário na agenda." : ""),
      campo("Deslocamento (R$)", dl, "Valor combinado. Se mudar, a cobrança pendente do deslocamento muda junto."),
      campo("Anotações (só você vê)", nt)
    ])
  );
  d.appendChild(h("div", { class: "a" }, [sv, h("small", 0, "Nada muda até você clicar em Salvar alterações.")]));
  if (l.aceite)
    d.appendChild(h("small", { class: "sol-ac" }, "Aceitou a política de privacidade em " + dt(l.aceite) + "."));
  return d;
}
/* V38.1: mostra se quem pediu já é paciente e se já tem acesso à Área do Paciente (pelo cadastro ou pelo WhatsApp). */
function cadEl(pid, acesso) {
  return h(
    "div",
    { class: "sol-cad " + (acesso ? "ok" : pid ? "meio" : "novo") },
    acesso
      ? "✓ Já é paciente e tem acesso à Área do Paciente"
      : pid
        ? "Já é paciente · ainda sem acesso à Área do Paciente"
        : "Paciente novo · ainda não cadastrado"
  );
}
function cartao(l, o) {
  var fic = !!(o && o.ficha),
    cm = function () {
      confirmarModal(l, fic ? { ficha: true } : null);
    };
  var ativo = ["Novo", "Em contato", "Agendado"].indexOf(l.status) > -1,
    pid = pacDoLead(l),
    acesso = temAcesso(pid),
    q = quandoTx(l),
    acoes = [],
    mais = [];
  var bt = function (t, cls, fn, tit) {
    var b = h("button", { class: cls, type: "button" }, t);
    b.onclick = function () {
      fn(b);
    };
    if (tit) b.title = tit;
    return b;
  };
  if (l.status === "Novo" || l.status === "Em contato")
    acoes.push(
      acesso
        ? bt(
            "Confirmar atendimento",
            "s",
            cm,
            "O paciente já tem acesso à Área do Paciente: confirma o pedido e abre o WhatsApp com a mensagem pronta, sem novo convite."
          )
        : bt(
            "Confirmar e enviar acesso",
            "s",
            cm,
            "Confirma o pedido, cria a ficha se faltar, gera o acesso à Área do Paciente e abre o WhatsApp com a mensagem pronta."
          )
    );
  if (l.status === "Agendado") {
    if (!acesso)
      acoes.push(
        bt(
          "Enviar acesso",
          "s",
          cm,
          "Cria a ficha se faltar, gera o convite da Área do Paciente e abre o WhatsApp com a mensagem pronta."
        )
      );
    acoes.push(
      bt("Concluir atendimento", acesso ? "s" : "t", function (b) {
        mudar(l, "Concluído", b);
      })
    );
  }
  if (l.status === "Concluído")
    acoes.push(h("a", { class: "b", href: fa(l), target: "_blank", rel: "noopener" }, "Pedir avaliação"));
  acoes.push(h("a", { class: "b", href: fz(l), target: "_blank", rel: "noopener" }, "WhatsApp"));
  if (pid && !fic)
    acoes.push(
      bt(
        "Ficha do paciente",
        "t",
        function () {
          irFicha(pid);
        },
        "Abre a ficha: pacotes, cobranças, comprovantes e histórico."
      )
    );
  if (l.status === "Agendado" && iniMs(l) > Date.now()) {
    mais.push({
      t: "Lembrar pelo WhatsApp",
      f: function () {
        window.open(wl(l, lembreteTx(l)), "_blank", "noopener");
      }
    });
    mais.push({
      t: "Pôr na minha agenda (Google)",
      f: function () {
        window.open(gcal(l), "_blank", "noopener");
      }
    });
  }
  if (pid)
    mais.push({
      t: "Nova cobrança para este paciente",
      f: function () {
        __ui.novoLancModal(pid, { servico: l.servico });
      }
    });
  if (l.status === "Novo")
    mais.push({
      t: "Marcar como “Em contato”",
      f: function () {
        mudar(l, "Em contato");
      }
    });
  if (!pid)
    mais.push({
      t: ativo ? "Só cadastrar o paciente (sem confirmar)" : "Cadastrar paciente",
      f: function () {
        cadastrarLead(l);
      }
    });
  if (l.status === "Agendado")
    mais.push({
      t: "Registrar que não compareceu",
      danger: true,
      f: function () {
        mudar(l, "Não compareceu");
      }
    });
  if (ativo)
    mais.push({
      t: l.status === "Agendado" ? "Cancelar atendimento" : "Cancelar pedido",
      danger: true,
      f: function () {
        mudar(l, "Cancelado");
      }
    });
  mais.push({
    t: "Apagar pedido",
    danger: true,
    f: function () {
      apagarLead(l);
    }
  });
  var reserva =
    (l.status === "Novo" || l.status === "Em contato") && l.hdia && Number(l.reserva_expira) > 0
      ? " · reservado até " + dt(l.reserva_expira)
      : "";
  return h("div", { class: "l sol", "data-id": l.id }, [
    h("div", { class: "h" }, [
      h("div", { class: "sol-t" }, [
        h("b", 0, l.nome),
        h("span", { class: "chip " + (STC[l.status] || "") }, lb(l.status))
      ]),
      h("small", 0, "Pedido em " + dt(l.criado))
    ]),
    h("div", 0, fm(l.whatsapp) + " · " + nCom(l.servico) + (l.turno ? " · " + l.turno : "")),
    tecEl(l.servico),
    cadEl(pid, acesso),
    Number(l.pessoas) === 2
      ? h(
          "div",
          { class: "sol-2p" },
          "2 pessoas: " +
            l.nome.split(" ")[0] +
            " e " +
            (l.pessoa2 || "2ª pessoa") +
            " · " +
            brl(l.valor) +
            " + 1 deslocamento · cerca de 2 horas"
        )
      : "",
    pkLinha(l) ? h("div", { class: "sol-pk" }, pkLinha(l)) : "",
    h(
      "small",
      { class: "sol-end" },
      [l.endereco, l.bairro, "Origem: " + (l.origem || "não informada"), l.ref ? "Indicação: " + refn(l.ref) : ""]
        .filter(Boolean)
        .join(" · ")
    ),
    l.obs ? h("div", { class: "sol-obs" }, "“" + l.obs + "”") : "",
    h("div", { class: "sol-q" + (q ? "" : " vazio") }, q ? "Horário: " + q + reserva : "Sem horário marcado"),
    h("div", { class: "hzl" }, [h("b", 0, "Situação: "), faseA(l)]),
    l.status === "Agendado" && iniMs(l) > Date.now()
      ? (function (x) {
          return h("small", { class: "prox-l " + x[1] }, x[0]);
        })(lembreteSit(l))
      : h("span"),
    pgL(l),
    h("div", { class: "a" }, acoes.concat([maisBtn(mais)])),
    editarLead(l)
  ]);
}
function ordem(a, R) {
  var t = function (l) {
    return quandoIso(l) || "9999";
  };
  if (a === "resp")
    R.sort(function (x, y) {
      return x.criado - y.criado;
    });
  else if (a === "conf")
    R.sort(function (x, y) {
      return t(x) < t(y) ? -1 : t(x) > t(y) ? 1 : 0;
    });
  else
    R.sort(function (x, y) {
      return y.criado - x.criado;
    });
  return R;
}
function sol() {
  var s = $("s");
  s.textContent = "";
  s.appendChild(
    h("div", { class: "hd" }, [
      h("div", 0, [
        h("h1", 0, "Solicitações"),
        h("span", 0, "Pedidos de atendimento feitos pelo site e pela Área do Paciente.")
      ]),
      h(
        "button",
        {
          class: "t sm",
          type: "button",
          title: "Baixa uma planilha com todos os pedidos (contém dados pessoais)",
          onclick: csv
        },
        "Exportar planilha (CSV)"
      )
    ])
  );
  var q = h("input", {
    class: "srch",
    placeholder: "Buscar por nome ou WhatsApp",
    value: F.q,
    "aria-label": "Buscar por nome ou WhatsApp",
    oninput: function () {
      F.q = q.value;
      lista();
    }
  });
  s.appendChild(h("div", { class: "chips sol-abas", id: "sabas", role: "tablist", "aria-label": "Etapas" }));
  s.appendChild(
    h("div", { class: "f" }, [
      q,
      sel("sv", uniq("servico"), "Todos os serviços", "sv"),
      sel("bi", uniq("bairro"), "Todos os bairros", "bi")
    ])
  );
  s.appendChild(h("div", { id: "lst" }));
  lista();
}
function lista() {
  var box = $("lst");
  if (!box) return;
  box.textContent = "";
  var q = F.q.toLowerCase(),
    qd = q.replace(/\D/g, "");
  var base = D.leads.filter(function (l) {
    return (
      (!q || l.nome.toLowerCase().indexOf(q) > -1 || (qd && l.whatsapp.indexOf(qd) > -1)) &&
      (!F.sv || l.servico === F.sv) &&
      (!F.bi || l.bairro === F.bi)
    );
  });
  var A =
      ABAS.filter(function (a) {
        return a[0] === F.tab;
      })[0] || ABAS[0],
    ab = $("sabas");
  if (ab) {
    ab.textContent = "";
    ABAS.forEach(function (a) {
      var n = base.filter(function (l) {
        return a[2].indexOf(l.status) > -1;
      }).length;
      ab.appendChild(
        h(
          "button",
          {
            type: "button",
            role: "tab",
            class: "chipb" + (a === A ? " on" : ""),
            "aria-selected": a === A ? "true" : "false",
            onclick: function () {
              F.tab = a[0];
              lista();
            }
          },
          [a[1] + " ", h("i", 0, String(n))]
        )
      );
    });
  }
  var R = ordem(
    A[0],
    base.filter(function (l) {
      return A[2].indexOf(l.status) > -1;
    })
  );
  if (!R.length) {
    var v = VAZIO[A[0]];
    box.appendChild(
      h("div", { class: "l empty" }, [
        h("b", 0, v[0]),
        h("span", 0, q || F.sv || F.bi ? "Nada encontrado com essa busca ou filtro." : v[1])
      ])
    );
  }
  R.forEach(function (l) {
    box.appendChild(cartao(l));
  });
}
function csv() {
  pergunta(
    "Planilha com dados pessoais",
    "O arquivo exportado contém dados pessoais dos clientes (nome, telefone e endereço). Guarde em local privado e apague quando não precisar mais.",
    "Baixar planilha",
    false,
    csv2
  );
}
function csv2() {
  var c = [
      "Data",
      "Nome",
      "WhatsApp",
      "Endereço",
      "Bairro",
      "Serviço",
      "Turno",
      "Observações",
      "Status",
      "Agendado",
      "Anotações",
      "Origem",
      "Aceite da política",
      "Código de indicação"
    ],
    rows = [c].concat(
      D.leads.map(function (l) {
        return [
          dt(l.criado),
          l.nome,
          l.whatsapp,
          l.endereco,
          l.bairro,
          l.servico,
          l.turno,
          l.obs,
          l.status,
          l.agendado,
          l.notas,
          l.origem,
          l.aceite ? dt(l.aceite) : "",
          l.ref || ""
        ];
      })
    );
  var safe = function (x) {
    var v = String(x == null ? "" : x);
    return /^[\s\u0000-\u001f]*[=+\-@]/.test(v) ? "'" + v : v;
  };
  var t =
    "\ufeff" +
    rows
      .map(function (r) {
        return r
          .map(function (x) {
            return '"' + safe(x).replace(/"/g, '""') + '"';
          })
          .join(";");
      })
      .join("\r\n");
  var a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([t], { type: "text/csv;charset=utf-8" }));
  a.download = "solicitacoes.csv";
  a.click();
  if (window.__ui) __ui.toast("Planilha baixada.", "ok");
}
