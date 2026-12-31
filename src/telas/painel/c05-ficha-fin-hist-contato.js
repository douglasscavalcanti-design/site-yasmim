/* ---------- Financeiro do paciente ---------- */
function tabFin(P, body) {
  var L = mine(U.lancs(), P.id).sort(function (a, b) {
      return Number(b.criado) - Number(a.criado);
    }),
    head = el("div", "tabhead");
  head.append(
    el("h3", "", "Financeiro"),
    btn("+ Novo lançamento", "s sm", function () {
      U.novoLancModal(P.id);
    })
  );
  body.appendChild(head);
  var c = el("div", "k lbox");
  if (!L.length) {
    var em = el("div", "empty");
    em.append(el("b", "", "Nenhum lançamento"), el("span", "", "Cobranças de pacotes e sessões aparecem aqui."));
    c.appendChild(em);
  }
  L.forEach(function (x) {
    c.appendChild(U.lancRow(x, {}));
  });
  body.appendChild(c);
}

/* ---------- Histórico ---------- */
function tabHist(P, body) {
  var head = el("div", "tabhead");
  head.append(
    el("h3", "", "Histórico de atendimentos"),
    (function () {
      var w = el("div", "tabhead-ac");
      w.append(
        btn("+ Agendar atendimento", "s sm", function () {
          agendarModal(P);
        }),
        btn("+ Registrar atendimento realizado", "t sm", function () {
          sessaoModal(P);
        })
      );
      return w;
    })()
  );
  body.appendChild(head);
  var S = mine(D.sessoes, P.id).sort(function (a, b) {
      return String(b.data).localeCompare(String(a.data)) || b.id - a.id;
    }),
    c = el("div", "k lbox");
  if (!S.length) {
    var em = el("div", "empty");
    em.append(
      el("b", "", "Nenhum atendimento registrado"),
      el("span", "", "Registre o primeiro para começar o histórico.")
    );
    c.appendChild(em);
  }
  S.forEach(function (s) {
    var pk = s.pacote_id
        ? (D.pacotes || []).filter(function (k) {
            return Number(k.id) === Number(s.pacote_id);
          })[0]
        : null,
      r = el("div", "lrow"),
      m = el("div", "lmain");
    m.append(
      el("b", "", nomeSvc(s.servico)),
      el("small", "tec", s.servico !== nomeSvc(s.servico) ? s.servico : ""),
      el(
        "small",
        "",
        U.dstr(s.data) +
          (pk ? " · Pacote: " + pk.nome : " · Avulso") +
          (Number(s.deslocamento) > 0 ? " · deslocamento " + brl(s.deslocamento) : "")
      )
    );
    var dsl = Number(s.deslocamento) || 0,
      chip =
        pk && !dsl
          ? el("span", "chip muted", "No pacote")
          : el("span", "chip " + (s.pago ? "ok" : "wait"), s.pago ? "Pago" : "A receber"),
      ac = el("div", "lact");
    ac.appendChild(
      moreBtn([
        (!pk || dsl) && !s.pago
          ? {
              t: "Marcar como pago",
              f: function () {
                confirma({
                  titulo: "Registrar pagamento",
                  texto: "Você já recebeu o pagamento deste atendimento?",
                  itens: [
                    ["Paciente", P.nome],
                    ["Atendimento", nomeSvc(s.servico) + " · " + U.dstr(s.data)],
                    [
                      "Valor",
                      (pk ? 0 : Number(s.valor) || 0) + dsl > 0 ? brl((pk ? 0 : Number(s.valor) || 0) + dsl) : ""
                    ]
                  ],
                  nota: "Ao confirmar, o atendimento fica pago e, se veio de um pedido do site, a cobrança dele também.",
                  ok: "Sim, recebi",
                  focoVoltar: true
                }).then(function (sim) {
                  if (sim) run(null, api("/api/admin/sessao", { id: s.id, pago: 1 }), "Pagamento registrado.");
                });
              }
            }
          : null,
        {
          t: "Excluir registro",
          danger: true,
          f: function () {
            ask(
              "Excluir atendimento",
              "Excluir o atendimento de " +
                U.dstr(s.data) +
                " (" +
                nomeSvc(s.servico) +
                ")? Se for de pacote, a sessão volta ao saldo. Esta ação não pode ser desfeita.",
              "Excluir",
              true,
              function () {
                /* V67: se a cobrança deste atendimento já foi paga (ou tem comprovante), o servidor pede confirmação; pergunta de novo */
                api("/api/admin/sessao", { id: s.id, apagar: 1 })
                  .then(function () {
                    toast("Atendimento excluído.", "ok");
                    return load();
                  })
                  .catch(function (er) {
                    if (!er || er.message !== "confirme_exclusao_de_pagamento") return toast(msgErr(er), "err");
                    ask(
                      "Este atendimento já tem pagamento",
                      "A cobrança deste atendimento já foi paga ou tem comprovante enviado. Excluir também apaga o pagamento e o comprovante, e o total recebido vai diminuir. Excluir mesmo assim?",
                      "Excluir com o pagamento",
                      true,
                      function () {
                        run(
                          null,
                          api("/api/admin/sessao", { id: s.id, apagar: 1, confirmar_pago: true }),
                          "Atendimento excluído."
                        );
                      }
                    );
                  });
              }
            );
          }
        }
      ])
    );
    r.append(m, el("div", "lval", pk ? (dsl ? brl(dsl) : "—") : brl((Number(s.valor) || 0) + dsl)), chip, ac);
    c.appendChild(r);
  });
  body.appendChild(c);
}
function sessaoModal(P, pkId) {
  modal("Registrar atendimento realizado", function (bd, close) {
    var envio = codigoEnvio(),
      hoje0 = D.hoje || new Date().toISOString().slice(0, 10),
      d = inp("date", hoje0);
    d.max = hoje0;
    bd.appendChild(
      el(
        "p",
        "fh reg-aviso",
        "Para um atendimento que JÁ ACONTECEU. Ele entra no histórico como realizado. Para marcar um horário que ainda vai acontecer, use Agendar atendimento."
      )
    );
    var sv = sel(
      SVC.map(function (x) {
        return [x[0], x[0]];
      }),
      SVC[1][0]
    );
    var ps = mine(D.pacotes, P.id).filter(pkUsable),
      sk = sel(
        [["", "Atendimento avulso (sem pacote)"]].concat(
          ps.map(function (k) {
            return [k.id, k.nome + " — " + (k.total - used(k)) + " restantes"];
          })
        ),
        pkId || ""
      );
    var vl = inp("number", "", "0,00", { min: 0, step: "0.01", inputmode: "decimal" }),
      dl = inp("number", "", "A combinar", { min: 0, step: "0.01", inputmode: "decimal" }),
      dlc = el("input"),
      tt = el("p", "muted opc-r"),
      pg = el("input");
    /* V63: caixinha de deslocamento; o valor vai junto para o Financeiro e a Área do Paciente. */
    dlc.type = "checkbox";
    var dll = el("label", "chk");
    dll.append(dlc, document.createTextNode(" Teve deslocamento"));
    var dlw = fld("Deslocamento (R$)", dl);
    dlw.hidden = true;
    dlc.onchange = function () {
      dlw.hidden = !dlc.checked;
      pgl.hidden = !!sk.value && !dlc.checked;
      if (dlc.checked) dl.focus();
      total();
    };
    dl.oninput = total;
    vl.oninput = total;
    function total() {
      var a = sk.value ? 0 : Number(vl.value) || 0,
        b2 = dlc.checked ? Number(dl.value) || 0 : 0;
      tt.textContent = !(b2 > 0)
        ? ""
        : sk.value
          ? "O pacote cobre a sessão. Vai para o Financeiro uma cobrança de " + brl(b2) + " (deslocamento)."
          : "Vai para o Financeiro uma cobrança só de " +
            brl(a + b2) +
            " (sessão " +
            brl(a) +
            " + deslocamento " +
            brl(b2) +
            "): o paciente paga uma vez.";
    }
    pg.type = "checkbox";
    var pgl = el("label", "chk");
    pgl.append(pg, document.createTextNode(" Pagamento já recebido"));
    function recalc() {
      var k = ps.filter(function (x) {
        return String(x.id) === sk.value;
      })[0];
      if (k && k.servico) {
        sv.value = k.servico;
        sv.disabled = true;
      } else sv.disabled = false;
      var x = SVC.filter(function (y) {
        return y[0] === sv.value;
      })[0];
      vl.value = k ? 0 : x ? x[1] : 0;
      vl.disabled = !!k;
      pgl.hidden = !!k && !dlc.checked;
      total();
    }
    sk.onchange = recalc;
    sv.onchange = recalc;
    recalc();
    bd.append(
      fld("Data do atendimento", d),
      fld("Serviço", sv),
      fld("Pacote", sk),
      fld("Valor (R$)", vl, "Atendimentos de pacote não geram nova cobrança da sessão."),
      dll,
      dlw,
      tt,
      pgl
    );
    var ac = actions(bd);
    ac.append(
      btn("Cancelar", "t", close),
      btn("Registrar", "s", function () {
        if (!d.value) return toast("Informe a data do atendimento.", "err");
        if (d.value > hoje0)
          return toast("Essa data ainda não chegou. Para marcar um horário futuro, use Agendar atendimento.", "err");
        if (dlc.checked && !(Number(dl.value) > 0)) return toast("Informe o valor do deslocamento.", "err");
        var b = this;
        run(
          b,
          api("/api/admin/sessao", {
            paciente_id: P.id,
            pacote_id: sk.value ? +sk.value : null,
            data: d.value,
            servico: sv.value,
            valor: +vl.value || 0,
            deslocamento: dlc.checked ? +dl.value || 0 : 0,
            pago: pg.checked && (!sk.value || dlc.checked) ? 1 : 0,
            envio: envio
          }),
          "Atendimento registrado."
        ).then(fecharSeDeuCerto(close));
      })
    );
  });
}

/* V64: agendar um atendimento futuro pelo painel. Vira um pedido Agendado (como um pedido do site confirmado):
   aparece em Próximos atendimentos, na Área do Paciente, na agenda do celular, no lembrete e ocupa o horário no site.
   Depois, em Solicitações → Confirmados, marque Concluído (vira "Realizado" no histórico), Cancelado ou Não compareceu. */
function agendarModal(P, pkId) {
  modal("Agendar atendimento", function (bd, close) {
    var hoje0 = D.hoje || new Date().toISOString().slice(0, 10);
    bd.appendChild(
      el(
        "p",
        "fh reg-aviso",
        "Para marcar um atendimento que AINDA VAI ACONTECER. O paciente vê como Agendado e recebe o lembrete 1 dia antes. Depois do atendimento, marque como Concluído."
      )
    );
    var d = inp("date", ""),
      hr = inp("time", "", "", { step: 300 }),
      sv = sel(
        SVC.map(function (x) {
          return [x[0], nomeSvc(x[0]) + " (" + brl(x[1]) + ")"];
        }),
        SVC[0][0]
      );
    d.min = hoje0;
    var ps = mine(D.pacotes, P.id).filter(function (k) {
        return pkUsable(k) && k.status !== "vencido";
      }),
      sk = sel(
        [["", "Atendimento avulso (sem pacote)"]].concat(
          ps.map(function (k) {
            return [k.id, k.nome + " — " + pkSaldo(k) + " para agendar"];
          })
        ),
        pkId || ""
      );
    var dl = inp("number", "", "A combinar", { min: 0, step: "0.01", inputmode: "decimal" }),
      dlc = el("input"),
      ob = inp("text", "", "Opcional (aparece para o paciente)", { maxlength: 200 }),
      tt = el("p", "muted opc-r");
    dlc.type = "checkbox";
    var dll = el("label", "chk");
    dll.append(dlc, document.createTextNode(" Tem deslocamento"));
    var dlw = fld("Deslocamento (R$)", dl);
    dlw.hidden = true;
    function preco() {
      var x = SVC.filter(function (y) {
        return y[0] === sv.value;
      })[0];
      return x ? Number(x[1]) || 0 : 0;
    }
    function total() {
      var k = ps.filter(function (x) {
        return String(x.id) === sk.value;
      })[0];
      if (k && k.servico) {
        sv.value = k.servico;
        sv.disabled = true;
      } else sv.disabled = false;
      var a = k ? 0 : preco(),
        b2 = dlc.checked ? Number(dl.value) || 0 : 0;
      tt.textContent = k
        ? b2 > 0
          ? "Sessão do pacote " + k.nome + ". Cobrança só do deslocamento: " + brl(b2) + "."
          : "Sessão do pacote " + k.nome + ". Nada a cobrar agora."
        : "Cobrança que vai para o Financeiro e a Área do Paciente: " +
          brl(a + b2) +
          (b2 > 0 ? " (sessão " + brl(a) + " + deslocamento " + brl(b2) + ", um pagamento só)." : ".");
    }
    dlc.onchange = function () {
      dlw.hidden = !dlc.checked;
      if (dlc.checked) dl.focus();
      total();
    };
    dl.oninput = sk.onchange = sv.onchange = total;
    var linha = el("div", "ag-dh");
    linha.append(fld("Dia", d), fld("Horário", hr));
    bd.append(linha, fld("Serviço", sv), fld("Pacote", sk), dll, dlw, fld("Observação", ob), tt);
    total();
    var ac = actions(bd);
    ac.append(
      btn("Cancelar", "t", close),
      btn("Agendar", "s", function () {
        if (!d.value || !hr.value) return toast("Escolha o dia e o horário.", "err");
        if (d.value < hoje0)
          return toast(
            "Essa data já passou. Para um atendimento que já aconteceu, use Registrar atendimento realizado.",
            "err"
          );
        if (dlc.checked && !(Number(dl.value) > 0)) return toast("Informe o valor do deslocamento.", "err");
        var b = this;
        b.disabled = true;
        var novo = 0;
        api("/api/admin/agendar", {
          paciente_id: P.id,
          data: d.value,
          hora: hr.value,
          servico: sv.value,
          pacote_id: sk.value ? +sk.value : null,
          obs: ob.value
        })
          .then(function (r) {
            novo = r.id;
            return api("/api/admin/lead", {
              id: novo,
              status: "Agendado",
              agendado: "",
              notas: "",
              deslocamento: dlc.checked ? +dl.value || 0 : ""
            });
          })
          .then(function () {
            toast("Atendimento agendado para " + U.dstr(d.value) + " às " + hr.value + ".");
            close();
            load();
          })
          .catch(function (e) {
            b.disabled = false;
            if (novo) api("/api/admin/lead", { id: novo, apagar: 1 }).catch(function () {});
            toast(msgErr(e), "err");
          });
      })
    );
  });
}

/* ---------- Contato e acesso ---------- */
function tabContato(P, body) {
  var nome = String(P.nome).split(" ")[0];
  /* acesso */
  var tem = (D.contas || []).indexOf(P.id) >= 0,
    st = el("small", "msg-acesso"),
    c1 = el("div", "k");
  c1.appendChild(el("h3", "", "Área do Paciente"));
  c1.appendChild(
    el(
      "p",
      "muted",
      tem
        ? "Senha criada. Se o paciente esquecer, redefina: a senha atual deixa de funcionar e um novo convite é gerado."
        : "Gere um convite individual (válido por 48 horas) para o paciente criar a senha e acessar a área."
    )
  );
  var r1 = el("div", "qa");
  r1.append(
    el("span", "chip " + (tem ? "ok" : "muted"), tem ? "Senha criada" : "Sem senha"),
    btn(tem ? "Redefinir e enviar novo convite" : "Convidar pelo WhatsApp", "s", function () {
      acesso(P, tem, this, st, function () {
        tem = true;
      });
    })
  );
  c1.append(r1, st);
  /* lembrete */
  var c2 = el("div", "k");
  c2.appendChild(el("h3", "", "Lembrete de atendimento"));
  var ld = inp("datetime-local", ""),
    r2 = el("div", "qa");
  r2.append(
    ld,
    btn("Enviar pelo WhatsApp", "s", function () {
      if (!ld.value) return toast("Escolha a data e a hora.", "err");
      var d = new Date(ld.value);
      window.open(
        wl(
          P,
          "Olá, " +
            nome +
            "! Tudo bem? Passando para lembrar do nosso atendimento em " +
            d.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit" }) +
            " às " +
            d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) +
            ". Se precisar ajustar, é só me avisar. Até lá!"
        ),
        "_blank"
      );
    })
  );
  c2.appendChild(r2);
  /* cobrança Pix */
  var c3 = el("div", "k");
  c3.appendChild(el("h3", "", "Cobrança via Pix"));
  var px = D.pix || {};
  if (!px.chave) {
    c3.append(
      el("p", "muted", "Cadastre sua chave Pix para gerar o código copia e cola."),
      btn("Cadastrar chave Pix", "s", U.pixModal)
    );
  } else {
    var oa = openAmt(P.id),
      vv = inp("number", oa || "", "Valor (R$)", { min: 0, step: "0.01", inputmode: "decimal" }),
      code = el("textarea", "pix-code");
    code.readOnly = true;
    code.rows = 3;
    code.placeholder = "O código copia e cola aparece aqui.";
    var cur = "";
    function gen() {
      var v = +vv.value;
      cur = v > 0 ? pix(px.chave, px.nome, v) : "";
      code.value = cur;
    }
    vv.oninput = gen;
    gen();
    var r3 = el("div", "qa");
    r3.append(
      btn("Copiar código", "t", function () {
        if (!cur) return toast("Informe um valor maior que zero.", "err");
        if (navigator.clipboard && navigator.clipboard.writeText)
          navigator.clipboard.writeText(cur).then(function () {
            toast("Código Pix copiado.", "ok");
          });
        else {
          code.select();
          toast("Selecione e copie o código.", "");
        }
      }),
      btn("Enviar pelo WhatsApp", "s", function () {
        if (!cur) return toast("Informe um valor maior que zero.", "err");
        window.open(
          wl(
            P,
            "Olá, " +
              nome +
              "! Segue o código Pix copia e cola para o pagamento de " +
              brl(+vv.value) +
              ":\n\n" +
              cur +
              "\n\nDepois de pagar, você pode anexar o comprovante na sua Área do Paciente. Obrigada!"
          ),
          "_blank"
        );
      })
    );
    c3.append(
      fld("Valor da cobrança (R$)", vv, oa ? "Sugerido: valor em aberto deste paciente." : null),
      code,
      r3,
      el("small", "muted", "Confira o valor e o recebedor no aplicativo do banco antes de pagar.")
    );
  }
  body.append(c1, c2, c3);
}
function acesso(P, redefinir, bt, st, done) {
  function go() {
    var win = window.open("about:blank", "_blank");
    try {
      if (win) win.opener = null;
    } catch (e) {}
    bt.disabled = true;
    st.textContent = "";
    api(redefinir ? "/api/admin/redefinir-senha" : "/api/admin/convite", { paciente_id: P.id })
      .then(function (r) {
        var nome = String(P.nome).split(" ")[0],
          msg = redefinir
            ? "Olá, " +
              nome +
              "! Aqui é a Yasmim. Preparei um novo acesso à sua Área do Paciente, e a senha anterior não funciona mais.\n\n" +
              r.url +
              "\n\nO link é individual, vale por 24 horas e pode ser usado uma única vez."
            : "Olá, " +
              nome +
              "! Aqui é a Yasmim. Preparei seu acesso à Área do Paciente:\n\n" +
              r.url +
              "\n\nO convite é individual, válido por 48 horas e pode ser utilizado uma única vez.";
        if (win) win.location.href = wl(P, msg);
        else if (window.YAUI)
          YAUI.mostrarTexto({
            titulo: "Envie pelo WhatsApp",
            dica:
              "O navegador bloqueou a abertura do WhatsApp. Copie a mensagem e envie para " +
              String(P.nome).split(" ")[0] +
              ".",
            texto: msg
          });
        st.textContent = redefinir
          ? "Acesso redefinido. Senha anterior invalidada; novo convite válido por 24 horas."
          : "Convite gerado, válido por 48 horas.";
        if (done) done();
      })
      .catch(function (er) {
        if (win) win.close();
        toast(
          er && er.status === 409
            ? "Este paciente já tem senha. Use “Redefinir”."
            : "Não foi possível gerar o convite.",
          "err"
        );
      })
      .then(function () {
        bt.disabled = false;
      });
  }
  if (redefinir)
    ask(
      "Redefinir acesso",
      "A senha atual de " +
        String(P.nome).split(" ")[0] +
        " deixa de funcionar, os acessos abertos são encerrados e os convites anteriores são cancelados. O novo convite vale por 24 horas.",
      "Redefinir e gerar convite",
      false,
      go
    );
  else go();
}
