function renderPackages(active, archived, used) {
  var root = $("page-packages");
  root.textContent = "";
  var title = el("div", "page-title");
  title.appendChild(el("div", ""));
  title.firstChild.append(
    el("h2", "", "Meus pacotes"),
    el("p", "muted", "Acompanhe suas sessões, a validade e o pagamento de cada pacote.")
  );
  root.appendChild(title);
  var c = card("Pacotes em andamento", "O saldo considera as sessões já usadas e as que estão agendadas.");
  if (!active.length) c.appendChild(el("div", "empty", "Você não possui pacotes em andamento."));
  active.forEach(function (p) {
    if (p.status) {
      c.appendChild(pkCardPac(p));
      return;
    }
    var u = used[p.id] || 0,
      total = Number(p.total) || 0,
      it = el("div", "item"),
      top = el("div", "item-top");
    top.appendChild(el("b", "", p.nome));
    top.appendChild(el("span", "status " + (u >= total ? "ok" : "wait"), u >= total ? "Concluído" : "Ativo"));
    it.appendChild(top);
    it.appendChild(
      el("p", "muted", u + " de " + total + " sessões utilizadas · " + Math.max(0, total - u) + " restantes")
    );
    if (p.servico) it.appendChild(el("small", "muted", "Serviço incluído: " + nCom(p.servico)));
    var pay = p.pagamento_status || "sem_lancamento";
    if (pay === "pendente" || pay === "comprovante_enviado")
      it.appendChild(
        el(
          "div",
          "notice",
          pay === "pendente"
            ? "Pagamento do pacote aguardando confirmação. Envie o comprovante na área Financeiro."
            : "Comprovante recebido e aguardando conferência."
        )
      );
    else if (pay === "sem_lancamento" || pay === "sem_status")
      it.appendChild(
        el(
          "small",
          "muted",
          "Pagamento deste pacote foi cadastrado antes do financeiro integrado e não possui baixa registrada."
        )
      );
    var prog = el("div", "progress"),
      bar = el("i", "");
    bar.style.width = Math.min(100, total ? (u / total) * 100 : 0) + "%";
    prog.appendChild(bar);
    it.appendChild(prog);
    it.appendChild(el("small", "muted", "Valor cadastrado: " + money(p.valor)));
    c.appendChild(it);
  });
  root.appendChild(c);
  var cat = (DATA && DATA.catalogo) || [];
  if (cat.length) {
    var nv = card(
      "Contratar um pacote",
      "Pacotes de 4, 8 ou 12 sessões, com valor por sessão menor que o avulso. Recomendado: 1 sessão por semana."
    );
    nv.appendChild(
      button("Ver pacotes e pedir", "secondary", function () {
        renovar(
          cat.filter(function (x) {
            return Number(x.destaque);
          })[0] || cat[0]
        );
      })
    );
    root.appendChild(nv);
  }
  if (archived.length) {
    var a = card("Pacotes encerrados", "Ficam aqui para consulta.");
    archived.forEach(function (p) {
      if (p.status) {
        a.appendChild(pkCardPac(p));
        return;
      }
      var u = used[p.id] || 0;
      a.appendChild(el("div", "item", p.nome + " · " + u + "/" + p.total + " sessões utilizadas · Arquivado"));
    });
    root.appendChild(a);
  }
}
/* V45: quanto falta do pacote — sessões e dias até vencer */
function pkFaltam(p) {
  return Math.max(0, (Number(p.total) || 0) - (Number(p.consumidas) || 0));
}
function pkPrazo(p) {
  var st = p.status,
    v = Number(p.validade) || 0;
  if (st === "aguardando_pagamento" || st === "em_conferencia")
    return v
      ? {
          t: "Validade de " + v + (v === 1 ? " dia" : " dias"),
          s: "começa a contar quando o pagamento for confirmado",
          tom: ""
        }
      : null;
  if (!p.vence || ["concluido", "cancelado", "encerrado_devolucao"].indexOf(st) > -1) return null;
  var d = Math.round((Date.parse(p.vence) - Date.parse(hojeR())) / 864e5);
  if (d < 0) return { t: "Venceu", s: "em " + date(p.vence), tom: "err", d: d };
  return {
    t: d === 0 ? "Vence hoje" : d === 1 ? "Vence amanhã" : "Vence em " + d + " dias",
    s: "válido até " + date(p.vence) + (Number(p.prorrogado) ? " (prorrogado)" : ""),
    tom: d <= 7 ? "warn" : "",
    d: d
  };
}
function pkResumo(p) {
  if (["ativo", "vencido", "aguardando_pagamento", "em_conferencia"].indexOf(p.status) < 0) return null;
  var f = pkFaltam(p),
    rs = Number(p.reservadas) || 0,
    box = el("div", "pk-resumo"),
    a = el("div", "pk-num");
  a.append(
    el("b", "", f === 0 ? "Nenhuma sessão" : f === 1 ? "Falta 1 sessão" : "Faltam " + f + " sessões"),
    el(
      "small",
      "",
      "de " + pl(Number(p.total) || 0, "sessão", "sessões") + (rs ? " · " + pl(rs, "já agendada", "já agendadas") : "")
    )
  );
  box.appendChild(a);
  var z = pkPrazo(p);
  if (z) {
    var b = el("div", "pk-num" + (z.tom ? " " + z.tom : ""));
    b.append(el("b", "", z.t), el("small", "", z.s));
    box.appendChild(b);
  }
  return box;
}
function pkCardPac(p) {
  var it = el("div", "item pk-item"),
    top = el("div", "item-top"),
    tot = Number(p.total) || 0,
    us = Number(p.consumidas) || 0,
    rs = Number(p.reservadas) || 0;
  top.appendChild(el("b", "", p.nome));
  top.appendChild(el("span", "status " + (PKT[p.status] || "wait"), PKN[p.status] || p.status));
  it.appendChild(top);
  if (p.servico) {
    it.appendChild(el("small", "muted", nCom(p.servico) + " · " + money(p.valor)));
    if (NCOM[p.servico]) it.appendChild(el("small", "tec", p.servico));
  }
  var prog = el("div", "progress"),
    bar = el("i", "");
  bar.style.width = Math.min(100, tot ? (us / tot) * 100 : 0) + "%";
  prog.appendChild(bar);
  it.appendChild(prog);
  it.appendChild(
    el(
      "p",
      "pk-saldo",
      us +
        " de " +
        tot +
        (tot === 1 ? " sessão usada" : " sessões usadas") +
        (rs ? " · " + pl(rs, "agendada", "agendadas") : "") +
        " · saldo: " +
        Math.max(0, Number(p.saldo) || 0)
    )
  );
  var rz = pkResumo(p);
  if (rz) it.appendChild(rz);
  else if (p.vence) it.appendChild(el("p", "muted", "Válido até " + date(p.vence)));
  var acts = el("div", "fin-actions");
  if (p.status === "aguardando_pagamento") {
    var cs = pkCobrancas(p),
      tt = cs.reduce(function (n, x) {
        return n + (Number(x.valor) || 0);
      }, 0);
    if (p.pagamento_motivo)
      it.appendChild(
        el("div", "notice err", "Comprovante não aceito: " + p.pagamento_motivo + ". Envie um novo comprovante.")
      );
    it.appendChild(
      el(
        "div",
        "notice",
        cs.length > 1
          ? "Total a pagar agora: " +
              money(tt) +
              " (pacote + deslocamento da 1ª sessão). Pagamento integral por Pix antes da 1ª sessão."
          : "Total a pagar agora: " + money(tt) + ". Pagamento integral por Pix antes da 1ª sessão."
      )
    );
    if (cs.length)
      acts.appendChild(
        button("Pagar com Pix e enviar comprovante", "small", function () {
          setPage("finance");
        })
      );
    acts.appendChild(
      maisMenu([
        button("Cancelar pacote", "pk-mais-item", function () {
          var b = this;
          pergunta({
            titulo: "Cancelar pacote",
            texto: "O pedido da 1ª sessão também é cancelado. Nada foi pago ainda.",
            itens: [["Pacote", p.nome]],
            ok: "Cancelar pacote",
            cancelar: "Manter",
            perigo: true
          }).then(function (sim) {
            if (!sim) return;
            b.disabled = true;
            req("/api/paciente/pacote", { id: p.id, acao: "cancelar" })
              .then(function () {
                toast("Pacote cancelado.");
                return load();
              })
              .catch(function (er) {
                toast(
                  "Não foi possível cancelar: " +
                    (er.message === "transicao_invalida"
                      ? "o pagamento já foi enviado. Fale com a Yasmim."
                      : er.message === "pacote_ja_usado"
                        ? "este pacote já tem sessão realizada. Fale com a Yasmim."
                        : er.message),
                  "err"
                );
              })
              .finally(function () {
                b.disabled = false;
              });
          });
        })
      ])
    );
  }
  if (p.status === "em_conferencia")
    it.appendChild(
      el(
        "div",
        "notice",
        "Comprovante recebido. A Yasmim está conferindo o pagamento; a validade começa quando ela confirmar."
      )
    );
  if (p.status === "ativo") {
    if (Number(p.saldo) > 0)
      acts.appendChild(
        button("Agendar próxima sessão", "small", function () {
          PRESEL = String(p.id);
          renderBooking();
          setPage("booking");
        })
      );
    if (Number(p.saldo) <= 1)
      acts.appendChild(
        button("Renovar pacote", "secondary small", function () {
          renovar(catParaRenovar(p));
        })
      );
  }
  if (p.status === "vencido")
    it.appendChild(
      el(
        "div",
        "notice",
        "A validade terminou em " +
          date(p.vence) +
          (Number(p.saldo) > 0
            ? " com " +
              pl(p.saldo, "sessão", "sessões") +
              " sem uso. Fale com a Yasmim: ela pode prorrogar uma vez ou encerrar com devolução."
            : ".")
      )
    );
  if (p.status === "concluido")
    acts.appendChild(
      button("Renovar pacote", "small", function () {
        renovar(catParaRenovar(p));
      })
    );
  if (p.status === "encerrado_devolucao")
    it.appendChild(el("p", "muted", "Pacote encerrado. Devolução registrada: " + money(p.devolucao) + "."));
  if (acts.childNodes.length) it.appendChild(acts);
  return it;
}
