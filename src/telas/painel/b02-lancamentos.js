/* ---------- financeiro: modelos ---------- */
var FS = {
  pendente: ["A receber", "wait"],
  comprovante_enviado: ["Conferir", "attn"],
  pago: ["Pago", "ok"],
  incluido_no_pacote: ["No pacote", "muted"],
  sem_status: ["Sem registro", "muted"],
  cancelado: ["Cancelado", "cancel"],
  estornado: ["Devolvido", "muted"]
};
function fStat(x) {
  return FS[x.status] || FS.pendente;
}
function tipoLabel(x) {
  return x.tipo === "pacote"
    ? "Pacote"
    : x.servico === "Deslocamento"
      ? "Deslocamento"
      : x.tipo === "avulso"
        ? "Sessão avulsa"
        : x.tipo === "pacote_sessao"
          ? "Uso de pacote"
          : "Outro";
}
function lancs() {
  return D.lancamentos || [];
}
function lancById(id) {
  return lancs().filter(function (l) {
    return Number(l.id) === Number(id);
  })[0];
}
function proofsOf(id) {
  return (D.comprovantes || []).filter(function (z) {
    return Number(z.lancamento_id) === Number(id);
  });
}
var FORMAS = [
  ["", "Não informada"],
  ["Pix", "Pix"],
  ["Dinheiro", "Dinheiro"],
  ["Cartão de crédito", "Cartão de crédito"],
  ["Cartão de débito", "Cartão de débito"],
  ["Outro", "Outro"]
];

/* Reduz foto/print para caber no limite (JPEG, lado maior até 1800 px). PDF e arquivos pequenos seguem como estão. */
function reduzirImg(f) {
  var tipo = String(f.type || "").toLowerCase(),
    nome = String(f.name || "comprovante");
  if (tipo === "application/pdf" || /\.pdf$/i.test(nome)) return Promise.resolve(f);
  if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(tipo) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(nome))
    return Promise.reject(new Error("formato"));
  if (f.size <= 850000 && /^image\/(jpeg|png|webp)$/.test(tipo)) return Promise.resolve(f);
  return new Promise(function (ok, no) {
    var u = URL.createObjectURL(f),
      im = new Image();
    im.onload = function () {
      URL.revokeObjectURL(u);
      var tent = [
          [1800, 0.82],
          [1600, 0.72],
          [1280, 0.65],
          [1024, 0.6]
        ],
        k = 0;
      (function passo() {
        var s = Math.min(1, tent[k][0] / Math.max(im.naturalWidth, im.naturalHeight)),
          c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(im.naturalWidth * s));
        c.height = Math.max(1, Math.round(im.naturalHeight * s));
        var g = c.getContext("2d");
        g.fillStyle = "#fff";
        g.fillRect(0, 0, c.width, c.height);
        g.drawImage(im, 0, 0, c.width, c.height);
        c.toBlob(
          function (b) {
            if (!b) return no(new Error("grande"));
            if (b.size <= 850000 || k === tent.length - 1) {
              var nm = nome.replace(/\.[^.]+$/, "") + ".jpg";
              try {
                ok(new File([b], nm, { type: "image/jpeg" }));
              } catch (e) {
                b.name = nm;
                ok(b);
              }
            } else {
              k++;
              passo();
            }
          },
          "image/jpeg",
          tent[k][1]
        );
      })();
    };
    im.onerror = function () {
      URL.revokeObjectURL(u);
      no(new Error("formato"));
    };
    im.src = u;
  });
}
function pickFile(onFile) {
  var i = inp("file", null, null, {
    accept: ".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
  });
  i.hidden = true;
  i.onchange = function () {
    var f0 = i.files && i.files[0];
    if (!f0) return;
    i.value = "";
    /* foto ou print grande do celular: reduz aqui antes de enviar */
    reduzirImg(f0)
      .then(function (f) {
        if (f.size > 900000) throw new Error(/pdf/i.test(f.type || f.name) ? "pdf_grande" : "grande");
        onFile(f);
      })
      .catch(function (er) {
        toast(
          er && er.message === "pdf_grande"
            ? "Esse PDF passa de 900 KB. Use um print (captura de tela) do comprovante."
            : er && er.message === "formato"
              ? "Use foto, print (JPG, PNG ou WebP) ou PDF."
              : "Não foi possível preparar o arquivo. Tente um print do comprovante.",
          "err"
        );
      });
  };
  document.body.appendChild(i);
  i.click();
  setTimeout(function () {
    i.remove();
  }, 60000);
}
function anexar(lid) {
  pickFile(function (f) {
    var fd = new FormData();
    fd.append("lancamento_id", String(lid));
    fd.append("arquivo", f);
    toast("Enviando comprovante…");
    uploadApi("/api/admin/comprovante", fd)
      .then(function () {
        toast("Comprovante anexado e pagamento confirmado.", "ok");
        return load();
      })
      .catch(function (er) {
        toast(msgErr(er), "err");
      });
  });
}

/* ---------- linha de lançamento (compacta) ---------- */
function lancRow(x, o) {
  o = o || {};
  var st = fStat(x),
    r = el("div", "lrow st-" + st[1]),
    main = el("div", "lmain");
  if (o.pac) {
    var nb = el("button", "lnk lpac", pnome(x.paciente_id));
    nb.type = "button";
    nb.title = "Abrir a ficha do paciente";
    nb.onclick = function () {
      if (window.abrirFicha) abrirFicha(x.paciente_id, "financeiro");
    };
    main.appendChild(nb);
  } else main.appendChild(el("b", "", descTxt(x.descricao)));
  main.appendChild(
    el(
      "small",
      "",
      (o.pac ? descTxt(x.descricao) + " · " : "") +
        dstr(x.criado) +
        " · " +
        tipoLabel(x) +
        (x.forma_pagamento ? " · " + x.forma_pagamento : "")
    )
  );
  var pr = proofsOf(x.id);
  if (pr.length)
    main.appendChild(el("small", "lproof", "📎 " + pr.length + (pr.length > 1 ? " comprovantes" : " comprovante")));
  var act = el("div", "lact"),
    primary;
  if (x.status === "comprovante_enviado")
    primary = btn("Conferir", "s sm", function () {
      lancModal(x.id);
    });
  else if (x.status === "pendente" || x.status === "sem_status")
    primary = btn("Receber", "s sm", function () {
      receberModal(x.id);
    });
  else
    primary = btn("Detalhes", "t sm", function () {
      lancModal(x.id);
    });
  act.append(primary, moreBtn(lancMenu(x, o)));
  r.append(main, el("div", "lval", brl(x.valor)), el("span", "chip " + st[1], st[0]), act);
  return r;
}
function lancMenu(x, o) {
  var s = x.status,
    items = [
      {
        t: "Detalhes e comprovantes",
        f: function () {
          lancModal(x.id);
        }
      }
    ];
  if (Number(x.valor) > 0 && s !== "cancelado")
    items.push({
      t: "Anexar comprovante / recibo",
      f: function () {
        anexar(x.id);
      }
    });
  if (o && o.pac)
    items.push({
      t: "Abrir ficha do paciente",
      f: function () {
        UI.pt = "financeiro";
        PS = Number(x.paciente_id);
        abrirAba("c");
      }
    });
  if (dePaciente(x))
    items.push(
      {
        t: "Aprovar pagamento",
        f: function () {
          aprovarModal(x.id);
        }
      },
      {
        t: "Recusar comprovante (com motivo)",
        f: function () {
          recusarModal(x.id);
        }
      }
    );
  if (s === "pago" || s === "comprovante_enviado")
    items.push({
      t: "Marcar como pendente",
      f: function () {
        confirma({
          titulo: "Voltar para pendente",
          texto: "Este pagamento deixa de contar como recebido e volta para “a receber”.",
          itens: [
            ["Paciente", pnome(x.paciente_id)],
            ["Valor", brl(x.valor)],
            ["Cobrança", descTxt(x.descricao)]
          ],
          ok: "Marcar como pendente",
          perigo: true
        }).then(function (sim) {
          if (sim)
            run(
              null,
              api("/api/admin/lancamento", { id: x.id, status: "pendente" }),
              "Lançamento marcado como pendente."
            );
        });
      }
    });
  if (s === "pendente" || s === "comprovante_enviado" || s === "sem_status")
    items.push({
      t: "Cancelar lançamento",
      f: function () {
        ask(
          "Cancelar lançamento",
          "O lançamento “" + descTxt(x.descricao) + "” ficará como cancelado e sairá dos valores a receber.",
          "Cancelar lançamento",
          true,
          function () {
            run(null, api("/api/admin/lancamento", { id: x.id, status: "cancelado" }), "Lançamento cancelado.");
          }
        );
      }
    });
  if (s !== "incluido_no_pacote")
    items.push({
      t: "Excluir registro",
      danger: true,
      f: function () {
        excluirLanc(x);
      }
    });
  return items;
}
function excluirLanc(x) {
  var pago = x.status === "pago",
    n = proofsOf(x.id).length;
  ask(
    pago ? "Excluir pagamento recebido" : "Excluir lançamento",
    "Excluir “" +
      x.descricao +
      "” (" +
      brl(x.valor) +
      ")" +
      (n ? " e " + (n === 1 ? "1 comprovante anexado" : n + " comprovantes anexados") : "") +
      "? " +
      (pago ? "Este pagamento está CONFIRMADO: o total recebido vai diminuir. " : "") +
      "Esta ação não pode ser desfeita.",
    "Excluir definitivamente",
    true,
    function () {
      run(null, api("/api/admin/lancamento", { id: x.id, apagar: 1, confirmar_pago: pago }), "Lançamento excluído.");
    }
  );
}

/* ---------- comprovante (prévia + abrir/baixar) ---------- */
function proofItem(z) {
  var w = el("div", "proof"),
    m = el("div", "pm");
  m.append(
    el("b", "", z.nome || "Comprovante"),
    el(
      "small",
      "",
      (z.enviado_por === "paciente" ? "Enviado pelo paciente" : "Anexado pela administração") +
        " · " +
        dstr(z.criado) +
        " · " +
        Math.max(1, Math.round((z.tamanho || 0) / 1024)) +
        " KB"
    )
  );
  var ln = el("div", "pl"),
    a = el("a", "lnk", "Abrir");
  a.href = "/api/admin/comprovante/" + z.id;
  a.target = "_blank";
  a.rel = "noopener";
  var d = el("a", "lnk", "Baixar");
  d.href = "/api/admin/comprovante/" + z.id + "?baixar=1";
  ln.append(a, d);
  if (/^image\//.test(z.mime || "")) {
    var im = el("img", "pv");
    im.alt = "Prévia do comprovante";
    w.appendChild(im);
    fetch(a.href, { credentials: "same-origin" })
      .then(function (r) {
        return r.ok ? r.blob() : Promise.reject();
      })
      .then(function (b) {
        im.src = URL.createObjectURL(b);
      })
      .catch(function () {
        im.remove();
      });
  } else w.appendChild(el("div", "pdfbadge", z.mime === "application/pdf" ? "PDF" : "ARQ"));
  w.append(m, ln);
  return w;
}
function lancModal(id) {
  var x = lancById(id);
  if (!x) return;
  modal(
    "Lançamento",
    function (bd, close) {
      var st = fStat(x),
        top = el("div", "lm-top");
      top.append(el("div", "lm-val", brl(x.valor)), el("span", "chip " + st[1], st[0]));
      bd.appendChild(top);
      var dl = el("dl", "facts");
      [
        ["Paciente", pnome(x.paciente_id)],
        ["Descrição", descTxt(x.descricao)],
        ["Tipo", tipoLabel(x)],
        ["Criado em", dstr(x.criado)],
        ["Forma de pagamento", x.forma_pagamento || "Não informada"]
      ]
        .concat(Number(x.sessoes) > 0 ? [["Sessões", x.sessoes]] : [])
        .forEach(function (f) {
          dl.append(el("dt", "", f[0]), el("dd", "", f[1]));
        });
      bd.appendChild(dl);
      var pr = proofsOf(x.id),
        cb = el("div", "proofbox");
      cb.appendChild(el("h4", "", "Comprovantes"));
      if (!pr.length) cb.appendChild(el("p", "muted", "Nenhum comprovante anexado."));
      pr.forEach(function (z) {
        cb.appendChild(proofItem(z));
      });
      bd.appendChild(cb);
      var ac = actions(bd),
        s = x.status;
      if (dePaciente(x)) {
        /* V37: aprovar e recusar direto aqui (antes um botão só abria outra janela) */
        var lt = loteDe(x),
          tot = lt.reduce(function (a, l) {
            return a + (Number(l.valor) || 0);
          }, 0);
        if (lt.length > 1) {
          var ul = el("ul", "lote");
          lt.forEach(function (l) {
            ul.appendChild(el("li", "", descTxt(l.descricao) + " — " + brl(l.valor)));
          });
          bd.insertBefore(fld("Este comprovante paga " + lt.length + " cobranças (total " + brl(tot) + ")", ul), ac);
        }
        ac.append(
          btn("Aprovar pagamento", "s", function () {
            aprovar(x, lt, this).then(function (r) {
              if (r) close();
            });
          }),
          btn("Recusar comprovante", "r", function () {
            close();
            recusarModal(x.id);
          })
        );
      } else if (s !== "pago" && s !== "cancelado" && s !== "incluido_no_pacote" && s !== "estornado")
        ac.appendChild(
          btn("Confirmar pagamento", "s", function () {
            close();
            receberModal(x.id);
          })
        );
      if (Number(x.valor) > 0 && s !== "cancelado")
        ac.appendChild(
          btn("Anexar comprovante", "t", function () {
            close();
            anexar(x.id);
          })
        );
      if (s === "pago" || s === "comprovante_enviado")
        ac.appendChild(
          btn("Marcar pendente", "t", function () {
            close();
            confirma({
              titulo: "Voltar para pendente",
              texto: "Este pagamento deixa de contar como recebido e volta para “a receber”.",
              itens: [
                ["Paciente", pnome(x.paciente_id)],
                ["Valor", brl(x.valor)],
                ["Cobrança", descTxt(x.descricao)]
              ],
              ok: "Marcar como pendente",
              perigo: true
            }).then(function (sim) {
              if (sim)
                run(
                  null,
                  api("/api/admin/lancamento", { id: x.id, status: "pendente" }),
                  "Lançamento marcado como pendente."
                );
            });
          })
        );
      var lk = el("div", "lm-links"),
        mref = /^(?:lead|desl):(\d+)$/.exec(String(x.referencia || "")),
        ld = mref
          ? (D.leads || []).filter(function (l) {
              return Number(l.id) === Number(mref[1]);
            })[0]
          : null;
      lk.appendChild(
        btn("Abrir ficha do paciente", "t sm", function () {
          close();
          if (window.abrirFicha) abrirFicha(x.paciente_id, "financeiro");
        })
      );
      if (ld && window.irPedido)
        lk.appendChild(
          btn("Ver pedido de origem", "t sm", function () {
            close();
            irPedido(ld);
          })
        );
      bd.appendChild(lk);
      if (s !== "incluido_no_pacote")
        ac.appendChild(
          btn("Excluir", "r", function () {
            close();
            excluirLanc(x);
          })
        );
    },
    true
  );
}
/* V30: comprovante enviado pelo paciente — aprovar (quita todo o lote) ou recusar com motivo */
function loteDe(x) {
  var z = proofsOf(x.id).filter(function (p) {
    return p.enviado_por === "paciente";
  })[0];
  if (!z || !z.lote) return [x];
  var ids = (D.comprovantes || [])
    .filter(function (p) {
      return p.lote === z.lote;
    })
    .map(function (p) {
      return Number(p.lancamento_id);
    });
  return lancs().filter(function (l) {
    return ids.indexOf(Number(l.id)) > -1;
  });
}
function aprovar(x, lt, b) {
  var tot = lt.reduce(function (a, l) {
    return a + (Number(l.valor) || 0);
  }, 0);
  return confirma({
    titulo: "Confirmar recebimento",
    texto: "Você conferiu no aplicativo do banco que o Pix caiu na sua conta?",
    itens: [
      ["Paciente", pnome(x.paciente_id)],
      ["Valor", brl(tot)],
      [lt.length > 1 ? "Cobranças" : "Cobrança", lt.length > 1 ? lt.length + " cobranças" : descTxt(x.descricao)]
    ],
    nota:
      "Ao confirmar, " +
      (lt.length > 1 ? "as cobranças ficam pagas" : "a cobrança fica paga") +
      " e o paciente recebe o aviso de pagamento confirmado.",
    ok: "Sim, o Pix caiu",
    focoVoltar: true
  }).then(function (sim) {
    if (!sim) return false;
    return run(
      b,
      api("/api/admin/lancamento", { id: x.id, acao: "aprovar" }),
      "Pagamento aprovado" + (lt.length > 1 ? " (" + lt.length + " cobranças)" : "") + ". O paciente foi avisado."
    );
  });
}
function dePaciente(x) {
  return (
    x.status === "comprovante_enviado" &&
    proofsOf(x.id).some(function (p) {
      return p.enviado_por === "paciente";
    })
  );
}
function aprovarModal(id) {
  var x = lancById(id);
  if (!x) return;
  var lt = loteDe(x),
    tot = lt.reduce(function (a, l) {
      return a + (Number(l.valor) || 0);
    }, 0);
  modal(
    "Conferir comprovante",
    function (bd, close) {
      bd.appendChild(el("p", "ask", pnome(x.paciente_id) + " enviou um comprovante de Pix."));
      var ul = el("ul", "lote");
      lt.forEach(function (l) {
        ul.appendChild(el("li", "", descTxt(l.descricao) + " — " + brl(l.valor)));
      });
      bd.appendChild(
        fld(
          lt.length > 1 ? "Este comprovante paga " + lt.length + " cobranças (total " + brl(tot) + ")" : "Cobrança",
          ul
        )
      );
      var pr = proofsOf(x.id);
      if (pr.length) {
        var cb = el("div", "proofbox");
        pr.forEach(function (z) {
          cb.appendChild(proofItem(z));
        });
        bd.appendChild(cb);
      }
      var ac = actions(bd);
      ac.append(
        btn("Voltar", "t", close),
        btn("Recusar comprovante", "t", function () {
          close();
          recusarModal(id);
        }),
        btn("Aprovar pagamento", "s", function () {
          aprovar(x, lt, this).then(function (r) {
            if (r) close();
          });
        })
      );
    },
    true
  );
}
function recusarModal(id) {
  var x = lancById(id);
  if (!x) return;
  modal(
    "Recusar comprovante",
    function (bd, close) {
      bd.appendChild(
        el(
          "p",
          "ask",
          "O comprovante volta para o paciente, que vê o motivo e pode enviar de novo. As cobranças ficam a receber."
        )
      );
      var mt = inp("text", "", "Ex.: valor diferente do total", { maxlength: 200 });
      bd.appendChild(fld("Motivo (o paciente vê)", mt));
      var ac = actions(bd);
      ac.append(
        btn("Voltar", "t", close),
        btn("Recusar comprovante", "r", function () {
          if (!mt.value.trim()) return toast("Escreva o motivo para o paciente entender.", "err");
          var b = this;
          run(
            b,
            api("/api/admin/lancamento", { id: x.id, acao: "recusar", motivo: mt.value.trim() }),
            "Comprovante recusado. O paciente foi avisado."
          ).then(fecharSeDeuCerto(close));
        })
      );
    },
    true
  );
}
function receberModal(id) {
  var x = lancById(id);
  if (!x) return;
  if (dePaciente(x)) return aprovarModal(id);
  modal(
    "Confirmar recebimento",
    function (bd, close) {
      bd.appendChild(el("p", "ask", brl(x.valor) + " · " + pnome(x.paciente_id) + " — " + descTxt(x.descricao)));
      var pr = proofsOf(x.id);
      if (pr.length) {
        var cb = el("div", "proofbox");
        cb.appendChild(el("h4", "", "Comprovante enviado"));
        pr.forEach(function (z) {
          cb.appendChild(proofItem(z));
        });
        bd.appendChild(cb);
      }
      var fm = sel(FORMAS, x.forma_pagamento || (pr.length ? "Pix" : ""));
      bd.appendChild(fld("Forma de pagamento", fm));
      var ac = actions(bd);
      ac.append(
        btn("Cancelar", "t", close),
        btn("Confirmar pagamento", "s", function () {
          var b = this;
          confirma({
            titulo: "Confirmar recebimento",
            texto: "Você já recebeu este valor?",
            itens: [
              ["Paciente", pnome(x.paciente_id)],
              ["Valor", brl(x.valor)],
              ["Cobrança", descTxt(x.descricao)],
              ["Forma", fm.value || "não informada"]
            ],
            nota: "Ao confirmar, a cobrança fica paga e entra no recebido do Financeiro.",
            ok: "Sim, recebi",
            focoVoltar: true
          }).then(function (sim) {
            if (sim)
              run(
                b,
                api("/api/admin/lancamento", { id: x.id, status: "pago", forma_pagamento: fm.value }),
                "Pagamento confirmado."
              ).then(fecharSeDeuCerto(close));
          });
        })
      );
    },
    true
  );
}
