/* V30: pacotes com situação (aguardando pagamento → em conferência → ativo → concluído/vencido/cancelado/encerrado). */
var PKN = {
  aguardando_pagamento: "Aguardando pagamento",
  em_conferencia: "Pagamento em conferência",
  ativo: "Ativo",
  concluido: "Concluído",
  vencido: "Vencido",
  cancelado: "Cancelado",
  encerrado_devolucao: "Encerrado com devolução"
};
var PKT = {
  aguardando_pagamento: "wait",
  em_conferencia: "wait",
  ativo: "ok",
  concluido: "ok",
  vencido: "cancel",
  cancelado: "cancel",
  encerrado_devolucao: "cancel"
};
function hojeR() {
  return (DATA && DATA.hoje) || new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10);
}
function pkAberto(p) {
  return p.status
    ? ["aguardando_pagamento", "em_conferencia", "ativo", "vencido"].indexOf(p.status) > -1
    : Number(p.ativo) !== 0;
}
function pkUsavel(p, used) {
  if (p.status) return p.status === "ativo" && Number(p.saldo) > 0 && (!p.vence || p.vence >= hojeR());
  var pay = p.pagamento_status || "sem_lancamento";
  return (
    Number(p.ativo) !== 0 &&
    Number(p.total) > Number((used || {})[p.id] || 0) &&
    (pay === "pago" || pay === "sem_lancamento" || pay === "sem_status")
  );
}
function pkSaldo(p, used) {
  return p.status
    ? Math.max(0, Number(p.saldo) || 0)
    : Math.max(0, Number(p.total) - Number((used || {})[p.id] || 0));
}
function pkDe(id) {
  return (
    ((DATA && DATA.pacotes) || []).filter(function (k) {
      return Number(k.id) === Number(id);
    })[0] || null
  );
}
function snapDe(x) {
  try {
    return x && x.pac_snap ? JSON.parse(x.pac_snap) : null;
  } catch (e) {
    return null;
  }
}
function catItem(id) {
  return (
    ((DATA && DATA.catalogo) || []).filter(function (c) {
      return c.id === id;
    })[0] || null
  );
}
function catParaRenovar(p) {
  var cs = (DATA && DATA.catalogo) || [];
  return (
    cs.filter(function (c) {
      return c.servico === p.servico && c.plano === p.plano;
    })[0] ||
    cs.filter(function (c) {
      return c.servico === p.servico && Number(c.destaque);
    })[0] ||
    cs.filter(function (c) {
      return c.servico === p.servico;
    })[0] ||
    null
  );
}
function renovar(item) {
  if (!item) {
    toast("Este pacote não está disponível no momento. Fale com a Yasmim.");
    return;
  }
  PRESEL = "cat:" + item.id;
  renderBooking();
  setPage("booking");
  window.scrollTo(0, 0);
}
/* cobranças do pacote ainda em aberto (pacote + deslocamento da 1ª sessão): um comprovante paga as duas */
function pkCobrancas(p) {
  var ls = (DATA && DATA.lancamentos) || [],
    out = ls.filter(function (c) {
      return (
        c.tipo === "pacote" &&
        Number(c.pacote_id) === Number(p.id) &&
        (c.status === "pendente" || c.status === "comprovante_enviado")
      );
    });
  if (p.lead_id)
    out = out.concat(
      ls.filter(function (c) {
        return (
          c.referencia === "desl:" + p.lead_id &&
          (c.status === "pendente" || c.status === "comprovante_enviado") &&
          Number(c.valor) > 0
        );
      })
    );
  return out;
}
function pkDoPrimeiro(lid) {
  return (
    ((DATA && DATA.pacotes) || []).filter(function (k) {
      return k.status && Number(k.lead_id) === Number(lid);
    })[0] || null
  );
}
function sessaoN(x) {
  var k = pkDe(x.pacote_id);
  if (!k || !k.status) return "";
  var ls = ((DATA && DATA.solicitacoes) || [])
      .filter(function (l) {
        return Number(l.pacote_id) === Number(k.id) && (l.status !== "Cancelado" || Number(l.consome) === 1);
      })
      .sort(function (a, b) {
        return a.id - b.id;
      }),
    i = ls
      .map(function (l) {
        return l.id;
      })
      .indexOf(x.id);
  return i < 0 ? "" : "Sessão do pacote " + k.nome + " (" + (i + 1) + "/" + k.total + ")";
}
function pkLinhaLead(it, x) {
  var sn = snapDe(x),
    k = x.pacote_id ? pkDe(x.pacote_id) : null,
    t = "";
  if (k && k.status) t = sessaoN(x) || "Sessão do pacote " + k.nome;
  else if (sn)
    t =
      "Pacote " +
      sn.nome +
      " · " +
      sn.sessoes +
      " sessões · " +
      money(sn.valor) +
      " (validade de " +
      sn.validade +
      " dias contada a partir do pagamento)";
  if (t) {
    var d = el("div", "pk-tag", t);
    it.appendChild(d);
  }
}
function render() {
  var d = DATA,
    p = d.paciente || {},
    pk = d.pacotes || [],
    ss = d.sessoes || [],
    rq = d.solicitacoes || [],
    active = pk.filter(pkAberto),
    archived = pk.filter(function (x) {
      return !pkAberto(x);
    }),
    used = {};
  ss.forEach(function (x) {
    if (x.pacote_id) used[x.pacote_id] = (used[x.pacote_id] || 0) + 1;
  });
  var remaining = active
      .filter(function (x) {
        return pkUsavel(x, used);
      })
      .reduce(function (n, x) {
        return n + pkSaldo(x, used);
      }, 0),
    pending = rq.filter(function (x) {
      return x.status === "Novo" || x.status === "Em contato";
    }).length,
    confirmed = rq.filter(function (x) {
      return x.status === "Agendado";
    }).length;
  $("headName").textContent = p.nome || "Área do paciente";
  renderHome(p, active, ss, rq, remaining, pending, confirmed, used);
  renderBooking();
  renderPackages(active, archived, used);
  renderHistory(ss);
  renderFinance(ss, pk);
  renderProfile(p);
  if (RENOVAR) {
    var ri = catItem(RENOVAR);
    RENOVAR = "";
    if (ri) renovar(ri);
  }
}
function renderHome(p, packages, sessions, requests, remaining, pending, confirmed, used) {
  var root = $("page-home");
  root.textContent = "";
  var hero = el("section", "hero");
  hero.appendChild(el("h1", "", "Olá, " + (p.nome || "").split(" ")[0] + "!"));
  hero.appendChild(
    el("p", "", "Seu cuidado continua por aqui. Acompanhe seus atendimentos e organize seus próximos passos.")
  );
  root.appendChild(hero);
  var stats = el("div", "stats");
  [
    ["Sessões para agendar", remaining],
    ["Pacotes ativos", packages.length],
    ["Pedidos em andamento", pending + confirmed],
    ["Atendimentos registrados", sessions.length]
  ]
    .filter(function (x) {
      return Number(x[1]) > 0;
    })
    .forEach(function (x) {
      var c = el("div", "stat");
      c.appendChild(el("small", "", x[0]));
      c.appendChild(el("strong", "", x[1]));
      stats.appendChild(c);
    });
  if (stats.children.length) root.appendChild(stats);
  var pkh = packages.filter(function (k) {
    return ["ativo", "vencido", "aguardando_pagamento", "em_conferencia"].indexOf(k.status) > -1;
  });
  if (pkh.length) {
    var cp = card(pkh.length > 1 ? "Meus pacotes" : "Meu pacote", "Quantas sessões faltam e quando o pacote vence.");
    pkh.forEach(function (k) {
      var w = el("div", "pk-home");
      w.appendChild(el("b", "", k.nome + (k.servico ? " · " + nCom(k.servico) : "")));
      var r = pkResumo(k);
      if (r) w.appendChild(r);
      if (k.status === "ativo" && Number(k.saldo) > 0)
        w.appendChild(
          button("Agendar próxima sessão", "small", function () {
            PRESEL = String(k.id);
            renderBooking();
            setPage("booking");
          })
        );
      cp.appendChild(w);
    });
    root.appendChild(cp);
  }
  var layout = el("div", "layout"),
    left = card("Próximos atendimentos", "Acompanhe as solicitações e os horários confirmados."),
    right = card("Avisos e acompanhamento", "Informações importantes da sua área.");
  var upcoming = requests
    .filter(function (x) {
      return x.status === "Agendado" || x.status === "Novo" || x.status === "Em contato";
    })
    .slice(0, 4);
  if (!upcoming.length) left.appendChild(el("div", "empty", "Você ainda não possui atendimentos futuros."));
  upcoming.forEach(function (x) {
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
          ? "Confirmado para " + (x.hdia ? horaTxt(x) : x.agendado)
          : x.hdia
            ? "Horário reservado: " + horaTxt(x) + " (ainda não confirmado)"
            : date(x.turno.split(" · ")[0]) + " · " + (x.turno.split(" · ")[1] || "Turno a combinar")
      )
    );
    agendaInfo(it, x);
    if (x.status === "Agendado") agendaBtn(it, x);
    left.appendChild(it);
  });
  left.appendChild(
    button("Solicitar atendimento", "", function () {
      setPage("booking");
    })
  );
  var notices = [];
  if (pending) notices.push(pl(pending, "solicitação aguardando", "solicitações aguardando") + " confirmação.");
  if (remaining <= 2 && packages.length) notices.push("Você está com poucas sessões disponíveis.");
  packages
    .filter(function (k) {
      return k.status === "aguardando_pagamento";
    })
    .forEach(function (k) {
      var cs = pkCobrancas(k);
      notices.push(
        "Pacote " +
          k.nome +
          " aguardando pagamento" +
          (cs.length
            ? " de " +
              money(
                cs.reduce(function (n, c) {
                  return n + Number(c.valor);
                }, 0)
              )
            : "") +
          ". Pague por Pix e envie o comprovante em Financeiro."
      );
    });
  packages
    .filter(function (k) {
      return (
        k.status === "ativo" &&
        k.vence &&
        k.vence <= new Date(Date.parse(hojeR()) + 7 * 864e5).toISOString().slice(0, 10) &&
        Number(k.saldo) > 0
      );
    })
    .forEach(function (k) {
      var z = pkPrazo(k);
      notices.push(
        "Seu pacote " +
          k.nome +
          " " +
          (z ? z.t.toLowerCase() : "vence em " + date(k.vence)) +
          " (" +
          date(k.vence) +
          ") e ainda tem " +
          pl(k.saldo, "sessão", "sessões") +
          " para agendar. Agende para não perder."
      );
    });
  if (!packages.length) notices.push("Você não possui pacotes ativos no momento.");
  if (!notices.length) notices.push("Tudo em dia! Consulte seus pacotes e histórico sempre que precisar.");
  notices.forEach(function (t) {
    right.appendChild(el("div", "notice", t));
  });
  var av = ((DATA && DATA.avisos) || []).slice(0, 3);
  if (av.length) {
    right.appendChild(el("b", "", "Últimos avisos"));
    av.forEach(function (a) {
      var d = el("div", "muted", fdt(Number(a.criado)) + " · " + a.texto);
      d.style.cssText = "font-size:13px;margin:6px 0";
      right.appendChild(d);
    });
  }
  pushCard(right);
  right.appendChild(
    button("Ver meus pacotes", "ghost", function () {
      setPage("packages");
    })
  );
  var ult = ultimoAtendimento(requests, sessions);
  if (ult && !upcoming.length) {
    var nb = button("Agendar de novo: " + nCom(ult), "ghost", function () {
      deNovo(ult);
    });
    nb.style.marginLeft = "8px";
    right.appendChild(nb);
  }
  layout.append(left, right);
  var avc = avaliarCard();
  if (avc) root.appendChild(avc);
  root.appendChild(layout);
}
/* V38: "Agendar de novo" usa o último atendimento (e o pacote que ainda tem saldo para ele, se houver) */
function ultimoAtendimento(requests, sessions) {
  var c = (requests || []).filter(function (x) {
    return x.status === "Concluído" && x.servico && !/informa/i.test(x.servico);
  })[0];
  if (c) return c.servico;
  var s = (sessions || [])[0];
  return s && s.servico ? s.servico : "";
}
function deNovo(sv) {
  var d = DATA || {},
    used = {};
  (d.sessoes || []).forEach(function (x) {
    if (x.pacote_id) used[x.pacote_id] = (used[x.pacote_id] || 0) + 1;
  });
  var pk = (d.pacotes || []).filter(function (p) {
    return pkUsavel(p, used) && (!p.servico || p.servico === sv);
  })[0];
  PRESEL = pk ? String(pk.id) : "";
  PRESVC = sv;
  renderBooking();
  setPage("booking");
  window.scrollTo(0, 0);
  toast(
    pk
      ? "Mesmo atendimento, usando seu pacote " + pk.nome + ". Agora é só escolher o horário."
      : "Mesmo atendimento da última vez. Agora é só escolher o horário."
  );
}
/* V38: depois do atendimento concluído, pede a avaliação aqui mesmo (entra para aprovação da Yasmim) */
function avaliarCard() {
  var a = (DATA && DATA.avaliar) || [];
  if (!a.length) return null;
  var x = a[0],
    c = card(
      "Como foi seu atendimento?",
      "Sua opinião ajuda a Yasmim e quem está procurando atendimento. Leva 1 minuto."
    ),
    nota = 0,
    st = el("div", "stars-p");
  st.setAttribute("role", "radiogroup");
  st.setAttribute("aria-label", "Nota de 1 a 5");
  c.appendChild(el("p", "muted", nCom(x.servico) + (x.hdia ? " · " + date(x.hdia) : "")));
  for (var i = 1; i <= 5; i++)
    (function (n) {
      var b = el("button", "star", "★");
      b.type = "button";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-label", n + " de 5");
      b.addEventListener("click", function () {
        nota = n;
        [].forEach.call(st.children, function (z, j) {
          z.classList.toggle("on", j < n);
          z.setAttribute("aria-checked", j === n - 1 ? "true" : "false");
        });
      });
      st.appendChild(b);
    })(i);
  c.appendChild(st);
  var tx = el("textarea", "");
  tx.rows = 3;
  tx.maxLength = 600;
  tx.placeholder = "Conte como foi (opcional). Não inclua informações de saúde.";
  var lb = el("label", "", "Comentário (opcional)");
  c.append(lb, tx);
  var ck = el("label", "chk-p"),
    cb = el("input", "");
  cb.type = "checkbox";
  ck.append(cb, el("span", "", "Autorizo publicar no site, com meu primeiro nome, depois da aprovação da Yasmim."));
  c.appendChild(ck);
  var fb = el("p", "msg hidden", "");
  fb.setAttribute("role", "status");
  var env = button("Enviar avaliação", "", function () {
    if (!nota) return msg(fb, "Escolha de 1 a 5 estrelas.", "err");
    if (!cb.checked) return msg(fb, "Marque a autorização para enviar.", "err");
    env.disabled = true;
    req("/api/paciente/avaliacao", { lead_id: x.id, nota: nota, comentario: tx.value, consent: true })
      .then(function (r) {
        c.textContent = "";
        c.appendChild(el("h3", "", "Obrigada pela avaliação!"));
        c.appendChild(el("p", "muted", "Ela aparece no site depois da aprovação da Yasmim."));
        if (r && r.google) {
          c.appendChild(el("p", "", "Se puder, deixe também no Google. Ajuda muito quem procura atendimento."));
          var g = document.createElement("a");
          g.className = "btn";
          g.href = r.google;
          g.target = "_blank";
          g.rel = "noopener";
          g.textContent = "Avaliar no Google";
          c.appendChild(g);
        }
        DATA.avaliar = [];
      })
      .catch(function (er) {
        msg(
          fb,
          er.message === "ja_avaliado"
            ? "Este atendimento já foi avaliado."
            : "Não foi possível enviar agora. Tente de novo.",
          "err"
        );
      })
      .finally(function () {
        env.disabled = false;
      });
  });
  c.append(env, fb);
  return c;
}
/* V38: lista de espera. Quando abrirem horários, chega um aviso aqui e a Yasmim também vê a lista no painel. */
function esperaBox(svc, shift, obs) {
  var w = el("div", "espera");
  var e = DATA && DATA.espera,
    fb = el("p", "msg hidden", "");
  fb.setAttribute("role", "status");
  if (e) {
    w.appendChild(
      el(
        "p",
        "",
        "Você está na lista de espera desde " +
          fdate(e.criado) +
          (e.turno ? " (preferência: " + e.turno + ")" : "") +
          ". Quando abrir horário, você recebe um aviso aqui."
      )
    );
    w.appendChild(
      button("Sair da lista de espera", "linkish small", function () {
        var b = this;
        b.disabled = true;
        req("/api/paciente/espera", { acao: "sair" })
          .then(function () {
            return load();
          })
          .then(function () {
            toast("Você saiu da lista de espera.");
          })
          .catch(function () {
            msg(fb, "Não foi possível agora. Tente de novo.", "err");
            b.disabled = false;
          });
      })
    );
  } else {
    w.appendChild(el("p", "muted", "Nenhum horário serve?"));
    w.appendChild(
      button("Entrar na lista de espera", "ghost small", function () {
        var b = this;
        b.disabled = true;
        req("/api/paciente/espera", { servico: nCom(svc.value), turno: shift.value, obs: obs.value })
          .then(function () {
            return load();
          })
          .then(function () {
            setPage("booking");
            toast("Pronto! Você entrou na lista de espera. Quando abrir horário, você recebe um aviso aqui.");
          })
          .catch(function () {
            msg(fb, "Não foi possível entrar na lista agora. Tente de novo.", "err");
            b.disabled = false;
          });
      })
    );
  }
  w.appendChild(fb);
  return w;
}
