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
