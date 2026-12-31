/* ---------- Pacotes ---------- */
function tabPacotes(P, body) {
  var head = el("div", "tabhead");
  head.append(
    el("h3", "", "Pacotes"),
    btn("+ Novo pacote", "s sm", function () {
      pacModal(P);
    })
  );
  body.appendChild(head);
  var ps = mine(D.pacotes, P.id);
  if (!ps.length) {
    var em = el("div", "k empty");
    em.append(el("b", "", "Nenhum pacote"), el("span", "", "Crie um pacote de sessões para este paciente."));
    body.appendChild(em);
    return;
  }
  ps.sort(function (a, b) {
    return Number(b.ativo !== 0) - Number(a.ativo !== 0) || b.id - a.id;
  }).forEach(function (k) {
    if (k.status) {
      body.appendChild(pkCard(P, k));
      return;
    }
    var u = used(k),
      ativo = Number(k.ativo) !== 0,
      pay = pkPay(k),
      pst = U.fStat({ status: pay }),
      c = el("div", "k pk" + (ativo ? "" : " off"));
    var top = el("div", "pk-top"),
      nm = el("div");
    nm.append(el("b", "", k.nome), el("small", "", (k.servico ? nomeSvc(k.servico) + " · " : "") + brl(k.valor)));
    var chips = el("div", "chips1");
    chips.appendChild(
      el(
        "span",
        "chip " + (ativo ? (u >= k.total ? "ok" : "ok") : "muted"),
        ativo ? (u >= k.total ? "Concluído" : "Ativo") : "Arquivado"
      )
    );
    if (pay !== "pago" && pay !== "sem_status") chips.appendChild(el("span", "chip " + pst[1], pst[0]));
    else if (pay === "pago") chips.appendChild(el("span", "chip ok", "Pago"));
    top.append(nm, chips);
    c.appendChild(top);
    var pg = el("div", "prog");
    pg.appendChild(el("i"));
    pg.firstChild.style.width = Math.min(100, Math.round((u / Math.max(1, k.total)) * 100)) + "%";
    c.appendChild(pg);
    c.appendChild(el("small", "pk-n", u + " de " + k.total + " sessões usadas · saldo " + pkSaldo(k)));
    var ac = el("div", "pk-ac");
    if (pkUsable(k))
      ac.append(
        btn("Agendar sessão", "s sm", function () {
          agendarModal(P, k.id);
        }),
        btn("Registrar sessão realizada", "t sm", function () {
          sessaoModal(P, k.id);
        })
      );
    else if (pay === "pendente")
      ac.appendChild(
        btn("Confirmar pagamento", "s sm", function () {
          var l = U.lancs().filter(function (x) {
            return Number(x.pacote_id) === Number(k.id) && x.tipo === "pacote";
          })[0];
          if (l) U.receberModal(l.id);
        })
      );
    ac.append(
      btn("Editar", "t sm", function () {
        pacModal(P, k);
      }),
      moreBtn([
        {
          t: ativo ? "Desativar pacote" : "Reativar pacote",
          f: function () {
            ask(
              ativo ? "Desativar pacote" : "Reativar pacote",
              "Deseja " + (ativo ? "desativar" : "reativar") + " o pacote “" + k.nome + "”?",
              ativo ? "Desativar" : "Reativar",
              false,
              function () {
                run(
                  null,
                  api("/api/admin/pacote", { id: k.id, ativo: ativo ? 0 : 1 }),
                  ativo ? "Pacote desativado." : "Pacote reativado."
                );
              }
            );
          }
        },
        {
          t: u > 0 ? "Arquivar pacote" : "Excluir pacote",
          danger: true,
          f: function () {
            ask(
              u > 0 ? "Arquivar pacote" : "Excluir pacote",
              u > 0
                ? "Este pacote tem " +
                    (u === 1 ? "1 sessão registrada" : u + " sessões registradas") +
                    ". Ele será arquivado e o histórico continua preservado."
                : "Este pacote não tem sessões e será excluído definitivamente, junto com o lançamento financeiro ainda não pago.",
              u > 0 ? "Arquivar" : "Excluir",
              true,
              function () {
                run(
                  null,
                  api("/api/admin/pacote", { id: k.id, apagar: 1 }).then(function (r) {
                    toast(
                      r.acao === "arquivado" ? "Pacote arquivado. O histórico foi preservado." : "Pacote excluído.",
                      "ok"
                    );
                    return r;
                  }),
                  null
                );
              }
            );
          }
        }
      ])
    );
    c.appendChild(ac);
    body.appendChild(c);
  });
}
/* ---------- V30: pacote com máquina de estados ---------- */
var PKC = {
  aguardando_pagamento: "wait",
  em_conferencia: "attn",
  ativo: "ok",
  concluido: "muted",
  vencido: "cancel",
  cancelado: "cancel",
  encerrado_devolucao: "muted"
};
function dbr(d) {
  return d ? d.split("-").reverse().join("/") : "";
}
function pkLanc(k) {
  return U.lancs()
    .filter(function (x) {
      return Number(x.pacote_id) === Number(k.id) && x.tipo === "pacote";
    })
    .sort(function (a, b) {
      return b.id - a.id;
    })[0];
}
function pkCard(P, k) {
  var c = el("div", "k pk pk-" + k.status),
    top = el("div", "pk-top"),
    nm = el("div"),
    chips = el("div", "chips1");
  nm.append(
    el("b", "", k.nome + " · " + plural(k.total, "sessão", "sessões")),
    el(
      "small",
      "",
      nomeSvc(k.servico) +
        " · " +
        brl(k.valor) +
        (k.vence
          ? " · vale até " + dbr(k.vence) + (Number(k.prorrogado) ? " (prorrogado)" : "")
          : k.status === "aguardando_pagamento" || k.status === "em_conferencia"
            ? " · validade de " + k.validade + " dias após o pagamento"
            : "")
    )
  );
  chips.appendChild(
    el("span", "chip " + (PKC[k.status] || "muted"), (D.pacote_status && D.pacote_status[k.status]) || k.status)
  );
  top.append(nm, chips);
  c.appendChild(top);
  var pg = el("div", "prog");
  pg.appendChild(el("i"));
  pg.firstChild.style.width = Math.min(100, Math.round((k.consumidas / Math.max(1, k.total)) * 100)) + "%";
  c.appendChild(pg);
  var fk = U.faltamPk(k),
    pz = U.prazoPk(k),
    rs = el("div", "pk-resumo");
  if (["ativo", "vencido", "aguardando_pagamento", "em_conferencia"].indexOf(k.status) > -1) {
    var b1 = el("div", "pk-num");
    b1.append(
      el("b", "", fk === 0 ? "Nenhuma sessão" : fk === 1 ? "Falta 1 sessão" : "Faltam " + fk + " sessões"),
      el(
        "small",
        "",
        "de " +
          plural(k.total, "sessão", "sessões") +
          (Number(k.reservadas) ? " · " + plural(k.reservadas, "já agendada", "já agendadas") : "")
      )
    );
    rs.appendChild(b1);
    if (pz) {
      var b2 = el("div", "pk-num" + (pz.tom ? " " + pz.tom : ""));
      b2.append(
        el("b", "", pz.t.split(" (")[0]),
        el(
          "small",
          "",
          pz.d != null && pz.d >= 0
            ? "válido até " + dbr(k.vence) + (Number(k.prorrogado) ? " (prorrogado)" : "")
            : pz.d != null
              ? "o saldo não pode mais ser usado"
              : "a contagem começa quando você confirmar o pagamento"
        )
      );
      rs.appendChild(b2);
    }
    c.appendChild(rs);
  }
  c.appendChild(
    el(
      "small",
      "pk-n",
      plural(k.consumidas, "usada", "usadas") +
        " · " +
        plural(k.reservadas, "agendada", "agendadas") +
        " · saldo " +
        pkSaldo(k) +
        " de " +
        k.total
    )
  );
  var ac = el("div", "pk-ac"),
    lc = pkLanc(k),
    mais = [];
  if (k.status === "em_conferencia" && lc)
    ac.appendChild(
      btn("Conferir comprovante", "s sm", function () {
        aprovarModal(lc.id);
      })
    );
  if (k.status === "aguardando_pagamento" && lc)
    ac.appendChild(
      btn("Confirmar pagamento", "s sm", function () {
        receberModal(lc.id);
      })
    );
  if (pkUsable(k)) {
    if (k.status !== "vencido")
      ac.appendChild(
        btn("Agendar sessão", "s sm", function () {
          agendarModal(P, k.id);
        })
      );
    ac.appendChild(
      btn("Registrar sessão realizada", "t sm", function () {
        sessaoModal(P, k.id);
      })
    );
  }
  if (["ativo", "vencido"].indexOf(k.status) > -1 && !Number(k.prorrogado) && k.vence)
    mais.push({
      t: "Prorrogar +15 dias (só 1 vez)",
      f: function () {
        ask(
          "Prorrogar pacote",
          "A validade passa de " +
            dbr(k.vence) +
            " para 15 dias depois. Isso só pode ser feito uma vez e fica no histórico. O paciente é avisado.",
          "Prorrogar",
          false,
          function () {
            run(null, api("/api/admin/pacote", { id: k.id, acao: "prorrogar" }), "Pacote prorrogado por 15 dias.");
          }
        );
      }
    });
  if (["ativo", "vencido"].indexOf(k.status) > -1)
    mais.push({
      t: "Encerrar com devolução",
      danger: true,
      f: function () {
        encerrarModal(k);
      }
    });
  if (["aguardando_pagamento", "em_conferencia"].indexOf(k.status) > -1)
    mais.push({
      t: "Cancelar pacote (antes do pagamento)",
      danger: true,
      f: function () {
        cancelarPkModal(k);
      }
    });
  if (k.status === "aguardando_pagamento")
    mais.push({
      t: "Editar pacote",
      f: function () {
        pacModal(P, k);
      }
    });
  mais.push({
    t: "Histórico do pacote",
    f: function () {
      histPkModal(k);
    }
  });
  ac.appendChild(moreBtn(mais));
  c.appendChild(ac);
  return c;
}
function encerrarModal(k) {
  modal(
    "Encerrar com devolução",
    function (bd, close) {
      var box = el("div", "calc");
      box.appendChild(el("p", "muted", "Calculando…"));
      bd.appendChild(box);
      var ok = btn("Encerrar e registrar devolução", "r", function () {});
      ok.disabled = true;
      api("/api/admin/pacote", { id: k.id, acao: "encerrar", previa: true })
        .then(function (r) {
          box.textContent = "";
          var dl = el("dl", "facts");
          [
            ["Valor pago", brl(r.pago)],
            ["Sessões usadas", r.consumidas + " × " + brl(r.avulso) + " (preço avulso) = " + brl(r.usado)],
            ["Devolução", brl(r.devolucao)]
          ].forEach(function (f) {
            dl.append(el("dt", "", f[0]), el("dd", "", f[1]));
          });
          box.append(
            dl,
            el(
              "p",
              "muted",
              "A devolução é o valor pago menos as sessões usadas pelo preço avulso (nunca menos que R$ 0). Os horários ainda reservados deste pacote são liberados. O Pix da devolução você faz por fora; aqui fica registrado."
            )
          );
          ok.disabled = false;
          ok.onclick = function () {
            run(
              ok,
              api("/api/admin/pacote", { id: k.id, acao: "encerrar" }),
              "Pacote encerrado. Devolução de " + brl(r.devolucao) + " registrada."
            ).then(fecharSeDeuCerto(close));
          };
        })
        .catch(function (e) {
          box.textContent = msgErr(e);
        });
      actions(bd).append(btn("Voltar", "t", close), ok);
    },
    true
  );
}
function cancelarPkModal(k) {
  modal(
    "Cancelar pacote",
    function (bd, close) {
      bd.appendChild(
        el(
          "p",
          "ask",
          "Cancelar o pacote " +
            k.nome +
            " antes do pagamento? As cobranças ficam canceladas e os horários reservados são liberados. O paciente é avisado."
        )
      );
      var mt = inp("text", "", "Opcional", { maxlength: 200 });
      bd.appendChild(fld("Motivo (o paciente vê)", mt));
      actions(bd).append(
        btn("Voltar", "t", close),
        btn("Cancelar pacote", "r", function () {
          var b = this;
          run(
            b,
            api("/api/admin/pacote", { id: k.id, acao: "cancelar", motivo: mt.value.trim() }),
            "Pacote cancelado."
          ).then(fecharSeDeuCerto(close));
        })
      );
    },
    true
  );
}
function histPkModal(k) {
  modal(
    "Histórico do pacote",
    function (bd, close) {
      var hs = (D.pacote_historico || []).filter(function (x) {
        return Number(x.pacote_id) === Number(k.id);
      });
      if (!hs.length) bd.appendChild(el("p", "muted", "Sem registros."));
      hs.forEach(function (x) {
        bd.appendChild(
          el(
            "p",
            "hrow",
            dstr(x.ts) +
              " · " +
              (x.quem === "admin" ? "Você" : x.quem === "paciente" ? "Paciente" : "Sistema") +
              " · " +
              x.detalhe
          )
        );
      });
      actions(bd).append(btn("Fechar", "t", close));
    },
    true
  );
}
function pacModal(P, k) {
  modal(k ? "Editar pacote" : "Novo pacote", function (bd, close) {
    var nm = inp("text", k ? k.nome : "", "Ex.: Pacote 5 sessões", { maxlength: 80 }),
      tt = inp("number", k ? k.total : "", "10", { min: 1, max: 100 }),
      vl = inp("number", k ? k.valor : "", "0,00", { min: 0, step: "0.01", inputmode: "decimal" });
    var sv = sel(
      [["", "Qualquer serviço (pacote livre)"]].concat(
        SVC.map(function (x) {
          return [x[0], nomeSvc(x[0])];
        })
      ),
      k ? k.servico || "" : ""
    );
    var cat = null;
    if (!k) {
      cat = sel(
        [["", "Pacote livre (preencher à mão, como antes)"]].concat(
          (D.catalogo || [])
            .filter(function (x) {
              return x.ativo;
            })
            .map(function (x) {
              return [
                x.id,
                nomeSvc(x.servico) +
                  " · " +
                  x.nome +
                  " · " +
                  plural(x.sessoes, "sessão", "sessões") +
                  " · " +
                  brl(x.valor)
              ];
            })
        ),
        ""
      );
      cat.onchange = function () {
        var it = (D.catalogo || []).filter(function (x) {
          return x.id === cat.value;
        })[0];
        [nm, tt, sv].forEach(function (i) {
          i.disabled = !!it;
        });
        if (it) {
          nm.value = it.nome;
          tt.value = it.sessoes;
          vl.value = it.valor;
          sv.value = it.servico;
        }
      };
      bd.append(
        fld(
          "Escolher do catálogo",
          cat,
          "Com item do catálogo, o pacote segue as regras novas: validade de " +
            "45/90/120 dias após o pagamento, saldo, prorrogação e devolução. O valor ainda pode ser ajustado."
        )
      );
    }
    bd.append(
      fld("Nome do pacote", nm),
      fld("Quantidade de sessões", tt),
      fld("Valor total (R$)", vl),
      fld("Serviço incluído", sv, "Se escolher um serviço, o pacote só poderá ser usado nele.")
    );
    var ac = actions(bd);
    ac.append(
      btn("Cancelar", "t", close),
      btn(k ? "Salvar alterações" : "Criar pacote", "s", function () {
        var n = parseInt(tt.value, 10),
          v = Number(String(vl.value).replace(",", ".")) || 0;
        if (!nm.value.trim()) return toast("Informe o nome do pacote.", "err");
        if (!(n >= 1 && n <= 100)) return toast("A quantidade deve ficar entre 1 e 100.", "err");
        if (v < 0) return toast("Valor inválido.", "err");
        var b = this,
          body_ = k
            ? { id: k.id, editar: 1, nome: nm.value.trim(), total: n, valor: v, servico: sv.value }
            : { paciente_id: P.id, nome: nm.value.trim(), total: n, valor: v, servico: sv.value };
        if (!k && cat && cat.value) body_.item = cat.value;
        run(
          b,
          api("/api/admin/pacote", body_),
          k ? "Pacote atualizado." : "Pacote criado. O pagamento fica pendente até você confirmar."
        ).then(fecharSeDeuCerto(close));
      })
    );
  });
}
