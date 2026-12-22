
/* ---------- V31: cópia de segurança e onde ficam os comprovantes ---------- */
function baixarJson(obj, nome) {
  var u = URL.createObjectURL(new Blob([JSON.stringify(obj)], { type: "application/json" })),
    a = document.createElement("a");
  a.href = u;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  setTimeout(function () {
    URL.revokeObjectURL(u);
    a.remove();
  }, 2000);
}
function hojeIso() {
  return new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
}
function diasDesde(ms) {
  return ms ? Math.floor((Date.now() - ms) / 864e5) : -1;
}
function mbTxt(b) {
  return (
    (Number(b || 0) / 1048576).toLocaleString("pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + " MB"
  );
}
function copiaPendente() {
  var d = diasDesde(Number(D.copia_ultima) || 0);
  return d < 0 || d >= 30;
}
function copiaModal() {
  modal("Cópia de segurança", function (bd, close) {
    var ult = el("p", "copia-ult"),
      sit = el("div", "copia-sit");
    function mostraUlt() {
      var u = Number(D.copia_ultima) || 0,
        d = diasDesde(u);
      ult.className = "copia-ult" + (d < 0 || d >= 30 ? " attn" : "");
      ult.textContent = u
        ? "Última cópia: " +
          new Date(u).toLocaleDateString("pt-BR") +
          (d >= 30
            ? " (faz " + plural(d, "dia", "dias") + "). Baixe uma nova."
            : d === 0
              ? " (hoje)."
              : " (faz " + plural(d, "dia", "dias") + ").")
        : "Nenhuma cópia baixada ainda.";
    }
    mostraUlt();
    bd.append(
      ult,
      el(
        "p",
        "muted",
        "Baixe uma vez por mês e guarde num lugar seu e seguro (pendrive ou nuvem pessoal). O arquivo tem dados pessoais dos pacientes: não envie por WhatsApp nem por e-mail."
      )
    );
    var b1 = btn("Baixar cópia dos dados", "s", function () {
      b1.disabled = true;
      b1.textContent = "Preparando…";
      api("/api/admin/copia", { parte: "dados" })
        .then(function (d) {
          baixarJson(d, "copia-yasmim-" + hojeIso() + ".json");
          D.copia_ultima = d.gerado;
          mostraUlt();
          toast("Cópia baixada. Guarde o arquivo num lugar seguro.", "ok");
          if (typeof finAll === "function" && $("f")) finAll();
        })
        .catch(function (e) {
          toast(msgErr(e), "err");
        })
        .then(function () {
          b1.disabled = false;
          b1.textContent = "Baixar cópia dos dados";
        });
    });
    bd.append(
      el("h3", "copia-h", "Dados"),
      el(
        "p",
        "muted",
        "Pacientes, pedidos, agenda, pacotes, sessões, financeiro e configurações. Não inclui senhas nem acessos: depois de uma restauração, cada paciente recebe um novo convite."
      ),
      b1
    );
    var meses = [],
      hj = new Date(Date.now() - 3 * 3600e3);
    for (var i = 0; i < 13; i++) {
      var dt = new Date(Date.UTC(hj.getUTCFullYear(), hj.getUTCMonth() - i, 1)),
        v = dt.toISOString().slice(0, 7);
      meses.push([v, dt.toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" })]);
    }
    var ms = sel(meses, meses[0][0]);
    ms.setAttribute("aria-label", "Mês dos comprovantes");
    var b2 = btn("Baixar comprovantes do mês", "t", function () {
      var mes = ms.value,
        todos = [],
        apos = 0;
      b2.disabled = true;
      b2.textContent = "Baixando…";
      (function passo() {
        return api("/api/admin/copia", { parte: "comprovantes", mes: mes, apos: apos }).then(function (d) {
          todos = todos.concat(d.arquivos || []);
          if (d.proximo) {
            apos = d.proximo;
            return passo();
          }
          if (!todos.length) return toast("Nenhum comprovante nesse mês.", "ok");
          baixarJson(
            { tipo: "copia-yasmim-comprovantes", formato: 1, mes: mes, gerado: Date.now(), arquivos: todos },
            "comprovantes-yasmim-" + mes + ".json"
          );
          var ileg = todos.filter(function (x) {
            return x.ilegivel;
          }).length;
          toast(
            plural(todos.length, "comprovante baixado", "comprovantes baixados") +
              (ileg ? " (" + plural(ileg, "ilegível", "ilegíveis") + ")" : "") +
              ".",
            "ok"
          );
        });
      })()
        .catch(function (e) {
          toast(msgErr(e), "err");
        })
        .then(function () {
          b2.disabled = false;
          b2.textContent = "Baixar comprovantes do mês";
        });
    });
    var lin = el("div", "copia-mes");
    lin.append(ms, b2);
    bd.append(
      el("h3", "copia-h", "Comprovantes"),
      el("p", "muted", "As imagens e PDFs dos comprovantes, um mês por arquivo."),
      lin
    );
    bd.append(el("h3", "copia-h", "Onde ficam os comprovantes"), sit);
    function desenha(x) {
      sit.textContent = "";
      var tam = x.banco_bytes ? "Banco de dados: " + mbTxt(x.banco_bytes) + " de 500 MB. " : "";
      if (!x.armazenamento) {
        sit.append(
          el(
            "p",
            "muted",
            tam +
              "Os comprovantes ficam dentro do banco de dados (" +
              mbTxt(x.bytes_no_banco) +
              " em " +
              plural(x.total, "comprovante", "comprovantes") +
              "). O armazenamento de arquivos ainda não foi ligado; quando for, os novos comprovantes passam a ir para lá sozinhos."
          )
        );
        return;
      }
      sit.append(
        el(
          "p",
          "muted",
          tam +
            plural(x.no_arquivo, "comprovante", "comprovantes") +
            " no armazenamento de arquivos · " +
            plural(x.no_banco, "ainda no banco", "ainda no banco") +
            "."
        )
      );
      if (x.no_banco > 0) {
        var bm = btn("Mover comprovantes antigos para o armazenamento", "t", function () {
          var apos = 0,
            mov = 0,
            ileg = 0;
          bm.disabled = true;
          (function passo() {
            return api("/api/admin/arquivos", { acao: "mover", apos: apos }).then(function (r) {
              mov += r.movidos;
              ileg += r.ilegiveis;
              apos = r.apos;
              bm.textContent = "Movendo… " + mov;
              if (!r.fim) return passo();
              desenha(r);
              toast(
                plural(mov, "comprovante movido", "comprovantes movidos") +
                  (ileg ? "; " + plural(ileg, "ilegível ficou", "ilegíveis ficaram") + " no banco" : "") +
                  ".",
                "ok"
              );
            });
          })().catch(function (e) {
            toast(msgErr(e), "err");
            bm.disabled = false;
            bm.textContent = "Mover comprovantes antigos para o armazenamento";
          });
        });
        sit.append(
          el(
            "p",
            "muted",
            "Mover não apaga nada que não tenha sido gravado e conferido no armazenamento. Pode fechar e continuar depois."
          ),
          bm
        );
      }
    }
    sit.append(el("p", "muted", "Consultando…"));
    api("/api/admin/arquivos", { acao: "situacao" })
      .then(desenha)
      .catch(function (e) {
        sit.textContent = "";
        sit.append(el("p", "muted", msgErr(e)));
      });
    var ac = actions(bd);
    ac.append(btn("Fechar", "t", close));
  });
}

/* ---------- V32: planilhas de Pacientes e do Financeiro (abrem no Excel e no Google Planilhas) ---------- */
function salvarPlanilha(rows, nome) {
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
  var u = URL.createObjectURL(new Blob([t], { type: "text/csv;charset=utf-8" })),
    a = document.createElement("a");
  a.href = u;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  setTimeout(function () {
    URL.revokeObjectURL(u);
    a.remove();
  }, 2000);
}
function avisoDados(fn) {
  ask(
    "Planilha com dados pessoais",
    "A planilha contém dados pessoais dos pacientes. Guarde num lugar seu e seguro, não envie por WhatsApp nem por e-mail e apague quando não precisar mais.",
    "Baixar planilha",
    false,
    fn
  );
}
function dataBr(ms) {
  return ms ? new Date(Number(ms)).toLocaleDateString("pt-BR", { timeZone: "America/Recife" }) : "";
}
function num(v) {
  return (+v || 0).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: false
  });
}
function mesRecife(ms) {
  return new Date(Number(ms) - 3 * 3600e3).toISOString().slice(0, 7);
}
function planilhaPacientes() {
  var Ps = (D.pacientes || []).slice();
  if (!Ps.length) return toast("Nenhum paciente cadastrado.", "err");
  avisoDados(function () {
    var contas = D.contas || [],
      ses = D.sessoes || [],
      L = lancs(),
      pks = D.pacotes || [];
    var rows = [
      [
        "Nome",
        "WhatsApp",
        "Endereço",
        "Bairro",
        "Observações",
        "Acesso à Área do paciente",
        "Pacotes em andamento",
        "Sessões disponíveis",
        "Atendimentos registrados",
        "Último atendimento",
        "Total pago (R$)",
        "Em aberto (R$)"
      ]
    ];
    Ps.sort(function (a, b) {
      return String(a.nome || "").localeCompare(String(b.nome || ""), "pt-BR");
    }).forEach(function (pc) {
      var id = Number(pc.id),
        meus = pks.filter(function (k) {
          return Number(k.paciente_id) === id;
        });
      var anda = meus.filter(function (k) {
        return k.status
          ? ["aguardando_pagamento", "em_conferencia", "ativo"].indexOf(k.status) > -1
          : Number(k.ativo) === 1;
      });
      var saldo = anda.reduce(function (t, k) {
        var usados = k.status
          ? (Number(k.consumidas) || 0) + (Number(k.reservadas) || 0)
          : ses.filter(function (x) {
              return Number(x.pacote_id) === Number(k.id);
            }).length;
        return t + Math.max(0, Number(k.total) - usados);
      }, 0);
      var at = ses.filter(function (x) {
          return Number(x.paciente_id) === id;
        }),
        ult =
          at
            .map(function (x) {
              return String(x.data || "");
            })
            .sort()
            .pop() || "";
      var ml = L.filter(function (x) {
        return Number(x.paciente_id) === id;
      });
      var pago = ml
        .filter(function (x) {
          return x.status === "pago";
        })
        .reduce(function (t, x) {
          return t + (+x.valor || 0);
        }, 0);
      var aberto = ml
        .filter(function (x) {
          return x.status === "pendente" || x.status === "comprovante_enviado";
        })
        .reduce(function (t, x) {
          return t + (+x.valor || 0);
        }, 0);
      rows.push([
        pc.nome,
        fm(String(pc.whatsapp || "")),
        pc.endereco,
        pc.bairro,
        pc.obs,
        contas.indexOf(id) > -1 ? "Sim" : "Não",
        anda
          .map(function (k) {
            return (k.nome || "Pacote") + " · " + nCom(k.servico || "");
          })
          .join(" | "),
        saldo,
        at.length,
        ult ? ult.slice(8, 10) + "/" + ult.slice(5, 7) + "/" + ult.slice(0, 4) : "",
        num(pago),
        num(aberto)
      ]);
    });
    salvarPlanilha(rows, "pacientes-yasmim-" + hojeIso() + ".csv");
    toast(plural(Ps.length, "paciente exportado", "pacientes exportados") + ".", "ok");
  });
}
window.planilhaPacientes = planilhaPacientes;
function planilhaFinanceiro(mes) {
  var nomes = {};
  (D.pacientes || []).forEach(function (p) {
    nomes[Number(p.id)] = p.nome;
  });
  var L = lancs()
    .filter(function (x) {
      return mes === "tudo" || mesRecife(x.criado) === mes;
    })
    .sort(function (a, b) {
      return Number(a.criado) - Number(b.criado);
    });
  if (!L.length) return toast("Nenhum lançamento nesse período.", "err");
  avisoDados(function () {
    var rows = [
      [
        "Data",
        "Paciente",
        "Descrição",
        "Atendimento",
        "Sessões",
        "Valor (R$)",
        "Situação",
        "Forma de pagamento",
        "Atualizado em",
        "Motivo"
      ]
    ];
    L.forEach(function (x) {
      rows.push([
        dataBr(x.criado),
        nomes[Number(x.paciente_id)] || "",
        descTxt(x.descricao),
        x.servico ? nCom(x.servico) : "",
        x.sessoes || "",
        num(x.valor),
        (FS[x.status] || [x.status])[0],
        x.forma_pagamento || "",
        dataBr(x.atualizado),
        x.motivo || ""
      ]);
    });
    var soma = function (st) {
      return L.filter(function (x) {
        return st.indexOf(x.status) > -1;
      }).reduce(function (t, x) {
        return t + (+x.valor || 0);
      }, 0);
    };
    rows.push(
      [],
      ["", "", "Total pago", "", "", num(soma(["pago"]))],
      ["", "", "Total a receber", "", "", num(soma(["pendente"]))],
      ["", "", "Total em conferência", "", "", num(soma(["comprovante_enviado"]))]
    );
    salvarPlanilha(rows, "financeiro-yasmim-" + (mes === "tudo" ? "completo-" + hojeIso() : mes) + ".csv");
    toast(plural(L.length, "lançamento exportado", "lançamentos exportados") + ".", "ok");
  });
}
function planilhaFinModal() {
  modal("Planilha do Financeiro", function (bd, close) {
    var meses = [],
      hj = new Date(Date.now() - 3 * 3600e3);
    for (var i = 0; i < 13; i++) {
      var d = new Date(Date.UTC(hj.getUTCFullYear(), hj.getUTCMonth() - i, 1));
      meses.push([
        d.toISOString().slice(0, 7),
        d.toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" })
      ]);
    }
    meses.push(["tudo", "Todos os lançamentos"]);
    var ms = sel(meses, meses[0][0]);
    ms.setAttribute("aria-label", "Período da planilha");
    bd.append(
      el(
        "p",
        "muted",
        "Uma linha por lançamento, com data, paciente, valor e situação, e os totais no fim. Abre no Excel e no Google Planilhas; serve para a contabilidade e para conferir o mês."
      ),
      fld("Período", ms)
    );
    var ac = actions(bd);
    ac.append(
      btn("Cancelar", "t", close),
      btn("Baixar planilha", "s", function () {
        planilhaFinanceiro(ms.value);
        close();
      })
    );
  });
}
