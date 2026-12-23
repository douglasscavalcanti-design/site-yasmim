var PD = 30;
function painel() {
  var p = $("p");
  p.textContent = "";
  var now = Date.now(),
    DAY = 864e5,
    base = new Date((D.hoje || new Date().toISOString().slice(0, 10)) + "T00:00:00Z").getTime(),
    M = {};
  D.vis.forEach(function (x) {
    M[x.dia] = x;
  });
  var ser = function (k, o, n) {
      var a = [];
      for (var i = o + n - 1; i >= o; i--) {
        var x = M[new Date(base - i * DAY).toISOString().slice(0, 10)];
        a.push(x ? +x[k] || 0 : 0);
      }
      return a;
    },
    sum = function (a) {
      return a.reduce(function (s, x) {
        return s + x;
      }, 0);
    };
  var inL = function (o, n) {
      return D.leads.filter(function (l) {
        return l.criado >= now - (o + n) * DAY && l.criado < now - o * DAY;
      });
    },
    L = inL(0, PD),
    Lp = inL(PD, PD);
  var vu = ser("unicos", 0, PD),
    vp = ser("unicos", PD, PD),
    wc = ser("wa", 0, PD),
    wp = ser("wa", PD, PD),
    sl = [];
  for (var i = PD - 1; i >= 0; i--) sl.push(inL(i, 1).length);
  var vis = sum(vu),
    wa = sum(wc),
    sol = L.length,
    pc = function (a, b) {
      return b ? Math.round((a / b) * 100) + "%" : "–";
    };
  var dl = function (c, q) {
    if (!q) return "";
    var d = Math.round(((c - q) / q) * 100);
    return h("em", { class: d >= 0 ? "up" : "dn" }, (d >= 0 ? "↑ " : "↓ ") + Math.abs(d) + "%");
  };
  var sv = function (a) {
    var m = Math.max.apply(null, a.concat([1])),
      n = Math.max(a.length - 1, 1),
      d = document.createElement("div");
    d.className = "sp";
    d.innerHTML =
      '<svg viewBox="0 0 120 34" preserveAspectRatio="none"><polyline fill="none" stroke="#B8A06A" stroke-width="2" points="' +
      a
        .map(function (v, i) {
          return ((i / n) * 120).toFixed(1) + "," + (32 - (v / m) * 28).toFixed(1);
        })
        .join(" ") +
      '"/></svg>';
    return d;
  };
  var kp = function (t, v, d, a) {
    return h("div", { class: "k" }, [h("span", 0, t), h("b", 0, v), d || "", a ? sv(a) : ""]);
  };
  var S = function (s) {
      return L.filter(function (l) {
        return s.indexOf(l.status) > -1;
      });
    },
    cn = S(["Concluído"]),
    ct = S(["Em contato", "Agendado", "Concluído"]).length,
    ag = S(["Agendado", "Concluído"]).length,
    ca = S(["Cancelado"]).length;
  var av = D.reviews.filter(function (r) {
      return r.aprovada;
    }),
    nota = av.length
      ? (
          av.reduce(function (a, r) {
            return a + r.nota;
          }, 0) / av.length
        )
          .toFixed(1)
          .replace(".", ",")
      : "–";
  /* o número de pedidos novos aparece só no selo vermelho do menu */
  document.querySelector("[data-t=s]").textContent = "Solicitações";
  var sec = function (t, s) {
    return h("div", { class: "sec-hd" }, [h("h2", 0, t), s ? h("small", 0, s) : ""]);
  };
  p.appendChild(
    h("div", { class: "hd" }, [
      h("div", 0, [
        h("h1", 0, "Olá, Yasmim!"),
        h("span", 0, "O que fazer hoje, seus atendimentos e o desempenho do site.")
      ]),
      h(
        "div",
        { class: "pd" },
        [7, 30, 90].map(function (x) {
          return h(
            "button",
            {
              class: PD == x ? "on" : "",
              onclick: function () {
                PD = x;
                painel();
              }
            },
            x + " dias"
          );
        })
      )
    ])
  );
  /* V64: destaque para ativar os avisos no celular (some quando este aparelho já está ativado) */
  var avb = h("div", { class: "av-cel", hidden: "" });
  p.appendChild(avb);
  avisosDestaque(avb);
  /* V65: destaque para criar passkey (entrar com digital ou rosto) */
  var pkb = h("div", { class: "av-cel", hidden: "" });
  p.appendChild(pkb);
  passkeyDestaque(pkb);
  /* 1. Hoje: o que precisa de ação (preenchido por admin-ui.js) e a agenda próxima */
  p.appendChild(h("div", { "data-slot": "atencao" }));
  var pend = D.leads.filter(function (l) {
      return l.status === "Novo" && now - l.criado > DAY;
    }),
    ac = h(
      "div",
      { class: "k" },
      [h("h3", 0, "Sem resposta há mais de 24 horas")].concat(
        pend.length
          ? pend.slice(0, 6).map(function (l) {
              return h("div", { class: "rw al" }, [
                h("span", 0, l.nome),
                h("span", 0, dt(l.criado)),
                h("a", { class: "b", href: fz(l), target: "_blank", rel: "noopener" }, "WhatsApp")
              ]);
            })
          : [h("span", 0, "Tudo respondido.")]
      )
    );
  var pro = D.leads
      .filter(function (l) {
        return l.status === "Agendado" && l.agendado && new Date(l.agendado) >= now;
      })
      .sort(function (a, b) {
        return a.agendado < b.agendado ? -1 : 1;
      }),
    ap = proximos(pro);
  /* V38: pacientes sumidos — último atendimento (pedido concluído ou atendimento registrado na ficha) há 30 ou 60 dias, sem nada marcado */
  var NOW = Date.parse(new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10) + "T12:00:00Z"),
    by = {},
    k9 = function (w) {
      return String(w || "")
        .replace(/\D/g, "")
        .slice(-9);
    },
    quando = function (l) {
      var a = String(l.agendado || l.hdia || "");
      var t = a ? Date.parse(a.slice(0, 10) + "T12:00:00Z") : NaN;
      return isFinite(t) ? t : l.criado;
    };
  var reg = function (w, n, t, sv) {
    var k = k9(w);
    if (!k) return;
    var o = by[k] || (by[k] = { n: n, w: w, c: 0, u: 0, ab: 0, s: "" });
    o.c++;
    if (t >= o.u) {
      o.u = t;
      o.s = sv ? nCom(sv) : o.s;
      o.n = n || o.n;
    }
  };
  D.leads.forEach(function (l) {
    if (l.status === "Concluído") reg(l.whatsapp, l.nome, quando(l), l.servico);
  });
  (D.sessoes || []).forEach(function (x) {
    var pc = (D.pacientes || []).filter(function (p) {
      return Number(p.id) === Number(x.paciente_id);
    })[0];
    if (pc) {
      var t = Date.parse(String(x.data).slice(0, 10) + "T12:00:00Z");
      if (isFinite(t)) reg(pc.whatsapp, pc.nome, t, x.servico);
    }
  });
  D.leads.forEach(function (l) {
    if (["Novo", "Em contato", "Agendado"].indexOf(l.status) > -1) {
      var o = by[k9(l.whatsapp)];
      if (o) o.ab++;
    }
  });
  var su = Object.keys(by)
      .map(function (k) {
        return by[k];
      })
      .filter(function (o) {
        return o.c && !o.ab && NOW - o.u >= 30 * DAY;
      })
      .sort(function (a, b) {
        return a.u - b.u;
      }),
    s60 = su.filter(function (o) {
      return NOW - o.u >= 60 * DAY;
    }),
    s30 = su.filter(function (o) {
      return NOW - o.u < 60 * DAY;
    });
  var linhaS = function (o) {
    return h("div", { class: "rw al" }, [
      h("span", 0, o.n),
      h("span", 0, Math.floor((NOW - o.u) / DAY) + " dias"),
      h("a", { class: "b", href: wl({ whatsapp: o.w }, msi(o)), target: "_blank", rel: "noopener" }, "WhatsApp")
    ]);
  };
  var scard = h(
    "div",
    { class: "k" },
    [h("h3", 0, "Pacientes sumidos")]
      .concat(
        su.length
          ? [].concat(
              s60.length
                ? [h("small", { class: "sub-s" }, "Há mais de 60 dias (" + s60.length + ")")].concat(
                    s60.slice(0, 6).map(linhaS)
                  )
                : [],
              s30.length
                ? [h("small", { class: "sub-s" }, "Entre 30 e 60 dias (" + s30.length + ")")].concat(
                    s30.slice(0, 6).map(linhaS)
                  )
                : []
            )
          : [h("span", 0, "Nenhum paciente sumido. Todos foram atendidos nos últimos 30 dias ou já têm horário.")]
      )
      .concat([
        h(
          "small",
          { class: "nota" },
          "Último atendimento há 30 dias ou mais, sem pedido em aberto. O WhatsApp já abre com uma mensagem pronta."
        )
      ])
  );
  p.appendChild(h("div", { class: "g2" }, [ap, ac, scard]));
  /* 2. Atendimentos e dinheiro: sempre a partir dos lançamentos reais do Financeiro */
  p.appendChild(
    sec("Atendimentos e financeiro", "Números do período escolhido, tirados dos lançamentos do Financeiro.")
  );
  var allSessions = D.sessoes || [],
    periodSessions = allSessions.filter(function (x) {
      var d = new Date(String(x.data || "") + "T00:00:00Z").getTime();
      return Number.isFinite(d) && d >= base - (PD - 1) * DAY && d < base + DAY;
    });
  var noPer = function (t) {
      t = Number(t) || 0;
      return t >= base - (PD - 1) * DAY && t < base + DAY;
    },
    pagoEm = function (x) {
      return Number(x.atualizado) || Number(x.criado) || 0;
    };
  /* recebido: pela data em que o pagamento foi confirmado; a receber: pela data em que a cobrança foi lançada */
  var received = (D.lancamentos || [])
    .filter(function (x) {
      return x.status === "pago" && noPer(pagoEm(x));
    })
    .reduce(function (a, x) {
      return a + (Number(x.valor) || 0);
    }, 0);
  var outstanding = (D.lancamentos || [])
    .filter(function (x) {
      return ["pendente", "comprovante_enviado"].includes(x.status) && noPer(x.criado);
    })
    .reduce(function (a, x) {
      return a + (Number(x.valor) || 0);
    }, 0);
  var activePackages = (D.pacotes || []).filter(function (x) {
    return Number(x.ativo) !== 0;
  }).length;
  var moneyFmt = function (v) {
    return "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };
  p.appendChild(
    h("div", { class: "k4" }, [
      kp("Pacientes cadastrados", String((D.pacientes || []).length)),
      kp("Pacotes ativos", String(activePackages)),
      kp("Atendimentos no período", String(periodSessions.length)),
      kp("Recebido no período", moneyFmt(received)),
      kp("Pendente no período", moneyFmt(outstanding))
    ])
  );
  p.appendChild(h("div", { "data-slot": "meses" }));
  var rchart = h("div", { class: "dashboard-chart", "data-chart": "rev" });
  var rsummary = h("div", { class: "revenue-summary" }, [
    h("div", 0, [h("small", 0, "Atendimentos no período"), h("b", 0, String(periodSessions.length))]),
    h("div", 0, [
      h("small", 0, "Recebido por atendimento (média)"),
      h("b", 0, periodSessions.length ? moneyFmt(received / periodSessions.length) : "–"),
      h("small", 0, "Recebido no período ÷ atendimentos no período.")
    ])
  ]);
  var sts = ST,
    tb = h("table", 0, [
      h(
        "tr",
        0,
        ["Nome", "Serviço", "Situação", "Data"].map(function (x) {
          return h("th", 0, x);
        })
      )
    ]);
  D.leads.slice(0, 6).forEach(function (l) {
    tb.appendChild(
      h("tr", 0, [
        h("td", 0, l.nome),
        h("td", 0, nCom(l.servico)),
        h("td", 0, h("span", { class: "tag s" + sts.indexOf(l.status) }, lb(l.status))),
        h("td", 0, dt(l.criado).slice(0, 5))
      ])
    );
  });
  if (!D.leads.length) tb.appendChild(h("tr", 0, h("td", { colspan: 4 }, "Nenhuma solicitação ainda.")));
  p.appendChild(
    h("div", { class: "g2" }, [
      h("div", { class: "k" }, [
        h("div", { class: "section-head" }, [
          h("div", 0, [
            h("h3", 0, "Receitas e pendências"),
            h("small", 0, "Por dia, no período escolhido. Passe o mouse ou toque no gráfico.")
          ])
        ]),
        rchart,
        rsummary
      ]),
      h("div", { class: "k" }, [h("h3", 0, "Solicitações recentes"), tb])
    ])
  );
  /* 3. Site e divulgação */
  p.appendChild(sec("Seu site e divulgação", "Visitas anônimas ao site, pedidos, avaliações e origem dos contatos."));
  p.appendChild(
    h("div", { class: "k4" }, [
      kp("Visitantes", vis, dl(vis, sum(vp)), vu),
      kp("Solicitações", sol, dl(sol, Lp.length), sl),
      kp("Cliques no WhatsApp", wa, dl(wa, sum(wp)), wc),
      kp("Conversão visita → solicitação", pc(sol, vis)),
      kp("Avaliação média (" + av.length + ")", nota)
    ])
  );
  var cd = h("div", { class: "dashboard-chart", "data-chart": "vis" });
  var fn = [
      ["Visitantes", vis],
      ["Cliques no WhatsApp", wa],
      ["Solicitações", sol],
      ["Contato feito", ct],
      ["Agendados", ag],
      ["Concluídos", cn.length]
    ],
    fmax = Math.max.apply(
      null,
      fn
        .map(function (x) {
          return x[1];
        })
        .concat([1])
    );
  var fc = h(
    "div",
    { class: "k" },
    [h("h3", 0, "Funil: do site ao atendimento")]
      .concat(
        fn.map(function (x, i) {
          return h("div", { class: "rw fn" }, [
            h("span", 0, x[0]),
            h("i", { style: "width:" + Math.min(100, Math.max(2, Math.round((x[1] / fmax) * 100))) + "%" }),
            h("span", { class: "n" }, x[1] + (i ? " · " + pc(x[1], fn[i - 1][1]) : ""))
          ]);
        })
      )
      .concat([
        h(
          "small",
          { class: "nota" },
          "Cancelados no período: " + ca + ". A porcentagem compara cada etapa com a anterior."
        )
      ])
  );
  p.appendChild(h("div", { class: "g2" }, [h("div", { class: "k" }, [h("h3", 0, "Desempenho diário"), cd]), fc]));
  var rv = h(
    "div",
    { class: "k" },
    [
      h("h3", 0, "Avaliações"),
      av.length ? h("b", 0, nota + " ★") : h("span", 0, "Ainda não há avaliações publicadas.")
    ].concat(
      [5, 4, 3, 2, 1].map(function (e) {
        var c = av.filter(function (r) {
          return r.nota === e;
        }).length;
        return h("div", { class: "rw" }, [
          h("span", 0, e + (e === 1 ? " estrela" : " estrelas")),
          h("i", { style: "width:" + (av.length ? Math.round((c / av.length) * 100) : 0) + "%" }),
          h("span", { class: "n" }, c)
        ]);
      })
    )
  );
  var mg = h(
    "div",
    { class: "k" },
    [h("h3", 0, "Mensagens")].concat(
      D.mensagens.length
        ? D.mensagens.slice(0, 3).map(function (m) {
            return h("p", 0, [
              h("b", { style: "font:600 14px Jost,system-ui;display:inline" }, (m.lida ? "" : "● ") + m.nome),
              h("br"),
              h("small", 0, m.mensagem.slice(0, 70))
            ]);
          })
        : [h("span", 0, "Nenhuma mensagem.")]
    )
  );
  p.appendChild(h("div", { class: "g2" }, [rv, mg]));
  var cnt = function (k, f) {
      var o = {};
      L.forEach(function (l) {
        var x = f ? f(l) : l[k];
        if (x) o[x] = (o[x] || 0) + 1;
      });
      return Object.keys(o)
        .map(function (x) {
          return [x, o[x]];
        })
        .sort(function (a, b) {
          return b[1] - a[1];
        });
    },
    dias = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  var sv2 = cnt("servico"),
    tn = cnt("turno"),
    bi = cnt("bairro"),
    ds = cnt(0, function (l) {
      return dias[new Date(l.criado).getDay()];
    });
  var bl = function (t, a) {
    var m = a.length ? a[0][1] : 1;
    return h(
      "div",
      { class: "k" },
      [h("h3", 0, t)].concat(
        a.length
          ? a.slice(0, 6).map(function (x) {
              return h("div", { class: "rw" }, [
                h("span", 0, x[0]),
                h("i", { style: "width:" + Math.round((x[1] / m) * 100) + "%" }),
                h("span", { class: "n" }, x[1])
              ]);
            })
          : [h("span", 0, "Sem dados no período.")]
      )
    );
  };
  var lr = [];
  if (sv2.length) lr.push("Serviço mais procurado: " + sv2[0][0] + " (" + pc(sv2[0][1], sol) + ").");
  if (tn.length) lr.push("Turno preferido: " + tn[0][0] + ".");
  if (bi.length) lr.push("Bairro com mais pedidos: " + bi[0][0] + ".");
  if (ds.length) lr.push("Dia mais forte: " + ds[0][0] + ".");
  p.appendChild(
    h("div", { class: "g2" }, [
      bl("Por serviço", sv2),
      bl("Por turno", tn),
      bl("Por bairro", bi),
      bl("Por origem", cnt("origem")),
      bl("Por dia da semana", ds),
      h(
        "div",
        { class: "k" },
        [h("h3", 0, "Leitura rápida")].concat(
          lr.length
            ? lr.map(function (x) {
                return h("p", 0, x);
              })
            : [h("span", 0, "Os insights aparecem com as primeiras solicitações.")]
        )
      )
    ])
  );
  var oc = {};
  (D.origens || []).forEach(function (x) {
    if (base - new Date(x.dia + "T00:00:00Z").getTime() < PD * DAY) oc[x.origem] = (oc[x.origem] || 0) + x.v;
  });
  var po = {};
  L.forEach(function (l) {
    if (l.origem) {
      po[l.origem] = (po[l.origem] || 0) + 1;
      if (!(l.origem in oc)) oc[l.origem] = 0;
    }
  });
  var ot = h("table", 0, [
    h(
      "tr",
      0,
      ["Origem", "Visitas", "Pedidos", "Conversão"].map(function (x) {
        return h("th", 0, x);
      })
    )
  ]);
  Object.keys(oc)
    .sort(function (x, y) {
      return oc[y] - oc[x] || (po[y] || 0) - (po[x] || 0);
    })
    .forEach(function (k) {
      ot.appendChild(
        h("tr", 0, [
          h("td", 0, k),
          h("td", 0, oc[k]),
          h("td", 0, po[k] || 0),
          h("td", 0, oc[k] ? pc(po[k] || 0, oc[k]) : "–")
        ])
      );
    });
  p.appendChild(
    h("div", { class: "k", style: "margin-bottom:18px" }, [
      h("h3", 0, "Origem das visitas e dos pedidos"),
      Object.keys(oc).length ? ot : h("span", 0, "Ainda sem dados de origem."),
      h(
        "small",
        { class: "nota" },
        "Visitas com origem vêm do aviso do site ou do QR code. Quem não responde não entra aqui."
      )
    ])
  );
}
