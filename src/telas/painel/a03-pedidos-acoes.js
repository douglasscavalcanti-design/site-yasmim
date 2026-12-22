/* Solicitação → paciente com acesso, num clique: cria a ficha (se faltar), confirma o pedido, gera o convite da Área do Paciente (se ainda não tem senha) e abre o WhatsApp com tudo pronto. */
function waNum(w) {
  var d = String(w || "").replace(/\D/g, "");
  return d.indexOf("55") === 0 && d.length >= 12 ? d : "55" + d;
}
/* V30: pacotes no pedido */
function snapL(l) {
  try {
    var o = JSON.parse(l.pac_snap || "");
    return o && o.sessoes ? o : null;
  } catch (e) {
    return null;
  }
}
function pkDe(id) {
  return (
    (D.pacotes || []).filter(function (k) {
      return Number(k.id) === Number(id);
    })[0] || null
  );
}
function pkLinha(l) {
  var sn = snapL(l),
    k = l.pacote_id ? pkDe(l.pacote_id) : null;
  if (k && k.status && Number(k.lead_id) !== Number(l.id)) {
    var ord = (D.leads || []).filter(function (x) {
      return Number(x.pacote_id) === Number(k.id) && ["Cancelado"].indexOf(x.status) < 0 && x.id <= l.id;
    }).length;
    return (
      "Sessão do pacote (" +
      ord +
      "/" +
      k.total +
      ") · " +
      k.nome +
      " · saldo " +
      k.saldo +
      (k.vence ? " · vale até " + k.vence.split("-").reverse().join("/") : "")
    );
  }
  if (sn)
    return (
      "Pacote solicitado: " +
      sn.nome +
      " · " +
      sn.sessoes +
      " sessões · " +
      brl(sn.valor) +
      (k && k.status ? " · " + ((D.pacote_status && D.pacote_status[k.status]) || k.status) : "")
    );
  return "";
}
/* V38.1: número comparado sem o 55 e sem o 9 extra do celular, para achar o cadastro mesmo se foi digitado de outro jeito. */
function waChave(v) {
  var d = String(v || "").replace(/\D/g, "");
  if (d.length >= 12 && d.indexOf("55") === 0) d = d.slice(2);
  if (d.length === 11 && d.charAt(2) === "9") d = d.slice(0, 2) + d.slice(3);
  return d;
}
function pacDoLead(l) {
  if (l.paciente_id) return Number(l.paciente_id);
  var w = waChave(l.whatsapp);
  if (w.length < 10) return 0;
  var p = (D.pacientes || []).filter(function (x) {
    return waChave(x.whatsapp) === w;
  })[0];
  return p ? Number(p.id) : 0;
}
function temAcesso(pid) {
  return pid > 0 && (D.contas || []).map(Number).indexOf(pid) >= 0;
}
function quandoL(l, agv) {
  if (l.hdia) return l.hdia.split("-").reverse().join("/") + " às " + l.hhora;
  var a = String(agv || l.agendado || "");
  if (!a) return "";
  return a.slice(8, 10) + "/" + a.slice(5, 7) + "/" + a.slice(0, 4) + (a.length > 10 ? " às " + a.slice(11, 16) : "");
}
/* Data e hora do atendimento: a combinada (agendado) ou, se ainda não houver, o horário escolhido pelo paciente na agenda. */
function quandoIso(l) {
  return String(l.agendado || (l.hdia ? l.hdia + "T" + l.hhora : ""));
}
function quandoTx(l) {
  var a = quandoIso(l);
  if (!a) return "";
  return a.slice(8, 10) + "/" + a.slice(5, 7) + "/" + a.slice(0, 4) + (a.length > 10 ? " às " + a.slice(11, 16) : "");
}
function pergunta(t, txt, ok, perigo, fn) {
  if (window.__ui && __ui.ask) __ui.ask(t, txt, ok, perigo, fn);
  else if (confirm(txt)) fn();
}
function avisoErr(m) {
  if (window.__ui && __ui.toast) __ui.toast(m, "err");
  else alert(m);
}
function erroTxt(er) {
  return window.__ui && __ui.msgErr
    ? __ui.msgErr(er)
    : "Não foi possível concluir. Verifique a conexão e tente de novo.";
}
/* Janela de confirmação: mostra o que vai acontecer e pede só o que falta (data, deslocamento). */
function confirmarModal(l, o) {
  var U = window.__ui;
  if (!U) return;
  var jaConf = l.status === "Agendado",
    pid0 = pacDoLead(l),
    acesso0 = temAcesso(pid0),
    ag0 = quandoIso(l);
  U.modal(jaConf ? "Enviar acesso à Área do Paciente" : "Confirmar pedido", function (bd, close) {
    bd.appendChild(
      h("p", { class: "ask" }, [
        h("b", 0, l.nome),
        h("br"),
        nCom(l.servico) + (jaConf && quandoTx(l) ? " · " + quandoTx(l) : ""),
        tecEl(l.servico)
      ])
    );
    var sn0 = snapL(l);
    if (sn0 && !jaConf)
      bd.appendChild(
        h(
          "div",
          { class: "sol-pk" },
          "Pacote solicitado: " +
            sn0.nome +
            " · " +
            sn0.sessoes +
            " sessões · " +
            brl(sn0.valor) +
            " (validade de " +
            sn0.validade +
            " dias, contada depois do pagamento)"
        )
      );
    var ag = h("input", { type: "datetime-local", value: ag0 }),
      dl = h("input", {
        type: "number",
        min: "0",
        max: "500",
        step: "0.01",
        inputmode: "decimal",
        placeholder: "A combinar",
        value: Number(l.deslocamento) > 0 ? l.deslocamento : ""
      }),
      nt = h("input", { value: l.notas || "", placeholder: "Só você vê", maxlength: "500" });
    if (!jaConf) {
      bd.appendChild(
        U.fld(
          "Data e hora do atendimento",
          ag,
          l.hdia
            ? "É o horário que o paciente escolheu. Mude só se vocês combinaram outro."
            : "O pedido veio sem horário: preencha a data e a hora combinadas."
        )
      );
      bd.appendChild(
        U.fld(
          "Deslocamento (R$)",
          dl,
          "Valor a combinar com o paciente: digite o que foi combinado. Pode mudar depois em Editar pedido. Em branco = sem deslocamento."
        )
      );
      bd.appendChild(U.fld("Anotações (só você vê)", nt));
    }
    var passos = [];
    if (!jaConf && sn0)
      passos.push(
        "Cria o pacote " +
          sn0.nome +
          " (" +
          sn0.sessoes +
          " sessões, " +
          brl(sn0.valor) +
          ") aguardando pagamento e marca esta como a 1ª sessão."
      );
    if (!jaConf)
      passos.push(
        sn0
          ? "Gera as cobranças do pacote e do deslocamento da 1ª sessão (um só Pix pode pagar as duas)."
          : "Confirma o pedido e gera a cobrança (Pix) na Área do Paciente."
      );
    if (!pid0) passos.push("Cria a ficha do paciente com os dados do pedido.");
    if (!acesso0) passos.push("Gera o convite da Área do Paciente (vale 48 horas, uso único).");
    else
      passos.push(
        "O paciente já tem acesso à Área do Paciente: nenhum convite novo é gerado. A mensagem leva o endereço da área."
      );
    passos.push("Abre o WhatsApp com a mensagem pronta. Quem envia é você.");
    bd.appendChild(
      h("div", { class: "sol-passos" }, [
        h("b", 0, "O que vai acontecer"),
        h(
          "ul",
          0,
          passos.map(function (x) {
            return h("li", 0, x);
          })
        )
      ])
    );
    var er = h("p", { class: "sol-err", role: "alert" });
    bd.appendChild(er);
    var ok = U.btn(jaConf ? "Enviar acesso pelo WhatsApp" : "Confirmar e abrir o WhatsApp", "s", function () {
      er.textContent = "";
      if (!jaConf && !ag.value) {
        er.textContent = "Escolha a data e a hora do atendimento.";
        ag.focus();
        return;
      }
      var c = { ag: ag.value, dl: dl.value, nt: nt.value };
      if (!jaConf && l.hdia && ag.value && ag.value !== ag0) c.horario = ag.value.slice(0, 16);
      acessoLead(l, c, ok, close, er, o);
    });
    var acs = U.actions(bd);
    acs.append(U.btn("Voltar", "t", close));
    if (!jaConf)
      acs.append(
        U.btn("Recusar pedido", "t", function () {
          close();
          recusarLead(l);
        })
      );
    acs.append(ok);
  });
}
/* V30 P2b: recusar com motivo opcional (o paciente vê o motivo, nada é cobrado) */
function recusarLead(l) {
  var U = window.__ui;
  U.modal("Recusar pedido", function (bd, close) {
    bd.appendChild(
      h(
        "p",
        { class: "ask" },
        "Recusar o pedido de " +
          l.nome +
          (quandoTx(l) ? " para " + quandoTx(l) : "") +
          "? O horário fica livre e nada é cobrado."
      )
    );
    var mt = h("input", { maxlength: "200", placeholder: "Ex.: não atendo nesse bairro nesse dia" });
    bd.appendChild(U.fld("Motivo (opcional, o paciente vê)", mt));
    var ok = U.btn("Recusar pedido", "r", function () {
      salvaLead(l, { status: "Cancelado", motivo: mt.value }, ok, "Pedido recusado.");
      close();
    });
    U.actions(bd).append(U.btn("Voltar", "t", close), ok);
  });
}
function acessoLead(l, c, bt, close, er, o) {
  var naFicha = !!(o && o.ficha);
  var jaConf = l.status === "Agendado",
    pid0 = pacDoLead(l),
    acesso0 = temAcesso(pid0);
  var win = window.open("about:blank", "_blank");
  try {
    if (win) win.opener = null;
  } catch (e) {}
  bt.disabled = true;
  var pid = pid0,
    url = "";
  (pid
    ? Promise.resolve({ id: pid })
    : api("/api/admin/paciente", { nome: l.nome, whatsapp: l.whatsapp, endereco: l.endereco, bairro: l.bairro })
  )
    .then(function (r) {
      pid = Number(r.id);
      if (jaConf) return;
      var b = { id: l.id, status: "Agendado", agendado: c.ag, notas: c.nt, deslocamento: c.dl };
      if (c.horario) b.horario = c.horario;
      return api("/api/admin/lead", b);
    })
    .then(function () {
      if (acesso0) return;
      return api("/api/admin/convite", { paciente_id: pid })
        .then(function (r) {
          url = r.url;
        })
        .catch(function (er) {
          if (!er || er.status !== 409) throw er;
        });
    })
    .then(function () {
      return load();
    })
    .then(function () {
      var L =
          (D.leads || []).filter(function (x) {
            return x.id === l.id;
          })[0] || l,
        q = quandoL(L, L.agendado),
        K = L.pacote_id ? pkDe(L.pacote_id) : null,
        prim = K && Number(K.lead_id) === Number(l.id),
        cs = (D.lancamentos || []).filter(function (x) {
          return (
            (x.referencia === "lead:" + l.id ||
              x.referencia === "desl:" + l.id ||
              (prim && x.referencia === "pacote:" + K.id)) &&
            x.status === "pendente"
          );
        }),
        v = cs.reduce(function (n, x) {
          return n + (Number(x.valor) || 0);
        }, 0),
        px = D.pix && D.pix.chave ? D.pix : null,
        txt =
          "Olá, " +
          String(l.nome).split(" ")[0] +
          "! Aqui é a Yasmim. " +
          (prim
            ? "Seu pacote " +
              K.nome +
              " (" +
              K.total +
              " sessões de " +
              nCom(L.servico) +
              ") está confirmado, e a 1ª sessão fica" +
              (q ? " para " + q : "") +
              "."
            : "Seu atendimento de " + nCom(L.servico) + " está confirmado" + (q ? " para " + q : "") + ".") +
          (Number(L.deslocamento) > 0
            ? " O deslocamento ficou em R$ " + Number(L.deslocamento).toFixed(2).replace(".", ",") + "."
            : "") +
          (v > 0
            ? (prim ? " Total a pagar agora (pacote + deslocamento da 1ª sessão): R$ " : " O valor total é R$ ") +
              v.toFixed(2).replace(".", ",") +
              ", por Pix" +
              (px ? " (chave: " + px.chave + ", em nome de " + px.nome + ")" : "") +
              ". Depois de pagar, envie o comprovante na sua Área do Paciente — um comprovante só vale para tudo."
            : "") +
          (prim && K.validade ? " A validade de " + K.validade + " dias começa a contar depois do pagamento." : "") +
          (url
            ? "\n\nCrie sua senha da Área do Paciente por este link (individual, vale 48 horas e só pode ser usado uma vez):\n" +
              url +
              "\n\nDepois, é só entrar com seu WhatsApp e a senha para acompanhar seus atendimentos, pagamentos e avisos."
            : "\n\nVocê acompanha tudo na sua Área do Paciente: " + location.origin + "/paciente");
      var wa = "https://wa.me/" + waNum(l.whatsapp) + "?text=" + encodeURIComponent(txt);
      if (close) close();
      if (win) win.location.href = wa;
      else if (window.YAUI)
        YAUI.mostrarTexto({
          titulo: "Envie pelo WhatsApp",
          dica:
            "O navegador bloqueou a abertura do WhatsApp. Copie a mensagem e envie para " +
            String(l.nome).split(" ")[0] +
            ".",
          texto: txt
        });
      if (!jaConf && !naFicha) {
        F.tab = "conf";
        sol();
        var cd = document.querySelector('.sol[data-id="' + l.id + '"]');
        if (cd) {
          cd.classList.add("sol-novo");
          cd.scrollIntoView({ block: "center" });
        }
      }
      if (window.__ui)
        __ui.toast(
          jaConf
            ? "Acesso gerado. Envie a mensagem no WhatsApp."
            : naFicha
              ? "Pedido confirmado. Envie a mensagem no WhatsApp."
              : "Pedido confirmado e movido para a aba Confirmados. Envie a mensagem no WhatsApp.",
          "ok"
        );
    })
    .catch(function (e2) {
      if (win) win.close();
      var m = erroTxt(e2) + " Nada foi enviado ao paciente.";
      if (er) er.textContent = m;
      else avisoErr(m);
      load();
    })
    .then(function () {
      bt.disabled = false;
    });
}
function fz(l) {
  var d = l.whatsapp;
  if (d.indexOf("55") !== 0 || d.length < 12) d = "55" + d;
  return (
    "https://wa.me/" +
    d +
    "?text=" +
    encodeURIComponent("Olá, " + l.nome.split(" ")[0] + "! Aqui é a Yasmim. " + fzh(l))
  );
}
function faseA(l) {
  var cs = (D.lancamentos || []).filter(function (x) {
      return (x.referencia === "lead:" + l.id || x.referencia === "desl:" + l.id) && x.status !== "cancelado";
    }),
    pend = cs.some(function (x) {
      return x.status === "pendente" && Number(x.valor) > 0;
    }),
    conf = cs.some(function (x) {
      return x.status === "comprovante_enviado";
    }),
    pago =
      cs.length &&
      cs.every(function (x) {
        return x.status === "pago" || x.status === "incluido_no_pacote" || Number(x.valor) === 0;
      });
  if (l.status === "Novo") return "falta confirmar o pedido.";
  if (l.status === "Em contato") return "em conversa · falta confirmar o pedido.";
  if (l.status === "Agendado")
    return pend
      ? "confirmado · aguardando o pagamento."
      : conf
        ? "confirmado · o paciente enviou o comprovante: confira."
        : pago
          ? "confirmado e pago · depois do atendimento, clique em Concluir atendimento."
          : "confirmado · depois do atendimento, clique em Concluir atendimento.";
  if (l.status === "Concluído") return "atendimento concluído.";
  if (l.status === "Cancelado") return "pedido cancelado.";
  return "o paciente não compareceu.";
}
function pgL(l) {
  var FS = {
    pendente: "a receber",
    comprovante_enviado: "comprovante enviado, conferir",
    pago: "pago",
    incluido_no_pacote: "no pacote",
    cancelado: "cancelado"
  };
  var cs = (D.lancamentos || []).filter(function (x) {
    return x.referencia === "lead:" + l.id || x.referencia === "desl:" + l.id;
  });
  if (!cs.length) {
    if (l.status === "Agendado" && !l.paciente_id)
      return h(
        "div",
        { class: "hzl" },
        "Pagamento: este pedido ainda não está ligado a uma ficha de paciente. Clique em Enviar acesso: a ficha e a cobrança (Pix) são criadas na hora."
      );
    return "";
  }
  var box = h(
    "div",
    { class: "hzl" },
    "Pagamento: " +
      cs
        .map(function (x) {
          return (
            descTxt(x.descricao).split(" – ")[0] +
            " R$ " +
            Number(x.valor).toFixed(2).replace(".", ",") +
            " (" +
            (FS[x.status] || x.status) +
            ")"
          );
        })
        .join(" · ")
  );
  cs.filter(function (x) {
    return x.status === "comprovante_enviado";
  }).forEach(function (x) {
    if (window.__ui && __ui.lancModal)
      box.appendChild(
        h(
          "button",
          {
            class: "b",
            type: "button",
            style: "margin-left:8px",
            onclick: function () {
              __ui.lancModal(x.id);
            }
          },
          "Conferir comprovante"
        )
      );
  });
  return box;
}
function fzh(l) {
  var sn = snapL(l);
  if (sn && l.status !== "Agendado") {
    var hr0 = l.hdia ? l.hdia.split("-").reverse().join("/") + " às " + l.hhora : "";
    return (
      "Recebi seu pedido do pacote " +
      sn.nome +
      " (" +
      sn.sessoes +
      " sessões de " +
      nCom(l.servico) +
      ", " +
      brl(sn.valor) +
      ")" +
      (hr0 ? " com a 1ª sessão em " + hr0 + ". Deixei esse horário reservado." : ".") +
      " Posso confirmar?"
    );
  }
  var hr = l.hdia ? l.hdia.split("-").reverse().join("/") + " às " + l.hhora : "",
    dl =
      Number(l.deslocamento) > 0
        ? " O deslocamento ficou em R$ " + Number(l.deslocamento).toFixed(2).replace(".", ",") + "."
        : "";
  if (l.status === "Agendado" && hr)
    return (
      "Seu atendimento de " +
      nCom(l.servico) +
      " está confirmado para " +
      hr +
      "." +
      dl +
      " O pagamento por Pix é feito depois da confirmação; eu aviso por aqui. Combinado?"
    );
  if (hr)
    return (
      "Recebi seu pedido de " +
      nCom(l.servico) +
      " para " +
      hr +
      ". Deixei esse horário reservado para você. Posso confirmar?"
    );
  return "Recebi sua solicitação de " + nCom(l.servico) + ". Vamos combinar o atendimento?";
}
function dt(x) {
  return new Date(x).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}
function fm(w) {
  return w.length >= 11 ? "(" + w.slice(-11, -9) + ") " + w.slice(-9, -4) + "-" + w.slice(-4) : w;
}
function render() {
  painel();
  sol();
  aval();
  msgs();
  pac();
  finAll();
  ind();
  if (window.pacotesTela) pacotesTela();
  if (window.horarios) horarios();
  if (window.badges) badges();
}
