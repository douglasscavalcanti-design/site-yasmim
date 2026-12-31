function renderFinance(sessions, packages) {
  var root = $("page-finance");
  root.textContent = "";
  var title = el("div", "page-title"),
    tw = el("div", "");
  tw.append(el("h2", "", "Financeiro"), el("p", "muted", "Seus pagamentos e comprovantes."));
  title.appendChild(tw);
  root.appendChild(title);
  var entries = ((DATA && DATA.lancamentos) || []).slice(),
    proofs = (DATA && DATA.comprovantes) || [];
  entries.sort(function (a, b) {
    return Number(b.criado) - Number(a.criado);
  });
  var sum = function (list) {
      return list.reduce(function (n, x) {
        return n + (Number(x.valor) || 0);
      }, 0);
    },
    open = entries.filter(function (x) {
      return (x.status === "pendente" || x.status === "comprovante_enviado") && !aguardando(x);
    }),
    espera = entries.filter(aguardando),
    paid = entries.filter(function (x) {
      return x.status === "pago";
    }),
    aberto = open.filter(function (x) {
      return x.status === "pendente";
    }),
    conf = open.filter(function (x) {
      return x.status === "comprovante_enviado";
    });
  var grupos = [],
    noGrupo = [];
  open.forEach(function (x) {
    if (x.tipo !== "pacote" || !x.pacote_id || noGrupo.indexOf(x.id) > -1) return;
    var pk = pkDe(x.pacote_id);
    if (!pk || !pk.status) return;
    var g = [x].concat(
      pkCobrancas(pk).filter(function (c) {
        return c.id !== x.id && c.status === x.status && open.indexOf(c) > -1;
      })
    );
    if (g.length > 1) {
      grupos.push(g);
      g.forEach(function (c) {
        noGrupo.push(c.id);
      });
    }
  });
  /* V62: atendimento + deslocamento do mesmo pedido também viram um cartão só, com um Pix do total. */
  open.forEach(function (x) {
    var mr = /^lead:(\d+)$/.exec(String(x.referencia || ""));
    if (!mr || x.tipo === "pacote" || noGrupo.indexOf(x.id) > -1 || !(Number(x.valor) > 0)) return;
    var dl = open.filter(function (c) {
      return (
        c.referencia === "desl:" + mr[1] && c.status === x.status && Number(c.valor) > 0 && noGrupo.indexOf(c.id) < 0
      );
    });
    if (dl.length) {
      var g2 = [x].concat(dl);
      grupos.push(g2);
      g2.forEach(function (c) {
        noGrupo.push(c.id);
      });
    }
  });
  var stats = el("div", "stats three");
  [
    ["Em aberto", money(sum(aberto))],
    ["Em conferência", money(sum(conf))],
    ["Já pago", money(sum(paid))]
  ].forEach(function (x) {
    var c = el("div", "stat");
    c.append(el("small", "", x[0]), el("strong", "", x[1]));
    stats.appendChild(c);
  });
  root.appendChild(stats);
  var pixInfo = (DATA && DATA.pix) || {};
  if (pixInfo.chave && open.length) {
    var fold = el("details", "card fold");
    fold.open = false;
    var sm = el("summary", "", "Prefere digitar a chave Pix?");
    fold.appendChild(sm);
    fold.appendChild(
      el(
        "p",
        "muted",
        "O mais fácil é o botão Copiar código Pix de cada pagamento, que já leva o valor. Se preferir, use a chave abaixo e digite o valor indicado no pagamento."
      )
    );
    var kv = el("div", "pixbox");
    kv.append(el("small", "muted", pixInfo.nome || "Yasmim Araújo"), el("b", "", pixInfo.chave));
    fold.appendChild(kv);
    fold.appendChild(
      button("Copiar chave Pix", "secondary small", function () {
        var b = this;
        function ok() {
          b.textContent = "Chave copiada ✓";
          setTimeout(function () {
            b.textContent = "Copiar chave Pix";
          }, 2200);
        }
        if (navigator.clipboard && navigator.clipboard.writeText)
          navigator.clipboard
            .writeText(pixInfo.chave)
            .then(ok)
            .catch(function () {
              toast("Não foi possível copiar. Selecione a chave manualmente.", "err");
            });
        else toast("Selecione a chave Pix para copiar.", "info");
      })
    );
    root.appendChild(fold);
  }
  var c = card(open.length ? "Pagamentos em aberto" : "Pagamentos");
  if (!open.length) c.appendChild(el("p", "muted", "Você não tem pagamentos em aberto."));
  grupos.forEach(function (g) {
    c.appendChild(finGrupo(g, proofs));
  });
  open.forEach(function (x) {
    if (noGrupo.indexOf(x.id) < 0) c.appendChild(finRow(x, proofs));
  });
  root.appendChild(c);
  if (espera.length) {
    var ce = card("Aguardando confirmação", "Estes valores só serão cobrados depois que a Yasmim confirmar o horário.");
    espera.forEach(function (x) {
      ce.appendChild(finRow(x, proofs));
    });
    root.appendChild(ce);
  }
  var past = entries.filter(function (x) {
    return open.indexOf(x) < 0 && espera.indexOf(x) < 0;
  });
  if (past.length) {
    var h = el("details", "card fold");
    h.appendChild(el("summary", "", "Histórico (" + past.length + ")"));
    past.forEach(function (x) {
      h.appendChild(finRow(x, proofs));
    });
    root.appendChild(h);
  }
  if (!entries.length) root.appendChild(el("div", "empty", "Nenhum lançamento financeiro por enquanto."));
}
function renderProfile(p) {
  var root = $("page-profile");
  root.textContent = "";
  var title = el("div", "page-title");
  title.appendChild(el("div", ""));
  title.firstChild.append(el("h2", "", "Meu perfil"), el("p", "muted", "Mantenha seus dados de contato atualizados."));
  root.appendChild(title);
  var c = card(
    "Dados cadastrais",
    "Seu telefone é utilizado para entrar na área do paciente. Para alterá-lo, solicite suporte à administração."
  );
  var form = el("form", "");
  var fields = { nome: p.nome || "", whatsapp: p.whatsapp || "", endereco: p.endereco || "", bairro: p.bairro || "" };
  var inputs = {};
  [
    ["Nome completo", "nome"],
    ["WhatsApp", "whatsapp"],
    ["Endereço", "endereco"],
    ["Bairro", "bairro"]
  ].forEach(function (x) {
    var wrap = el("div", ""),
      l = el("label", "", x[0]),
      i = el("input", "");
    i.value = fields[x[1]];
    if (x[1] === "whatsapp") i.disabled = true;
    else i.required = x[1] === "nome";
    inputs[x[1]] = i;
    wrap.append(l, i);
    form.appendChild(wrap);
  });
  var actions = el("div", "form-actions"),
    save = el("button", "btn", "Salvar dados");
  save.type = "submit";
  actions.appendChild(save);
  form.appendChild(actions);
  var fm = el("p", "msg hidden", "");
  form.appendChild(fm);
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    save.disabled = true;
    req("/api/paciente/perfil", {
      nome: inputs.nome.value,
      endereco: inputs.endereco.value,
      bairro: inputs.bairro.value
    })
      .then(function () {
        msg(fm, "Dados atualizados com sucesso.", "ok");
        return load();
      })
      .catch(function (er) {
        msg(fm, "Não foi possível atualizar: " + er.message, "err");
      })
      .finally(function () {
        save.disabled = false;
      });
  });
  c.appendChild(form);
  root.appendChild(c);
  var pass = card("Alterar senha", "Use uma senha com pelo menos 10 caracteres.");
  var pf = el("form", ""),
    a = el("input", ""),
    n = el("input", ""),
    co = el("input", "");
  a.type = n.type = co.type = "password";
  [
    ["Senha atual", a],
    ["Nova senha", n],
    ["Confirme a nova senha", co]
  ].forEach(function (x) {
    var w = el("div", "");
    w.append(el("label", "", x[0]), x[1]);
    pf.appendChild(w);
  });
  var pb = el("button", "btn secondary", "Atualizar senha");
  pb.type = "submit";
  pf.appendChild(pb);
  var pm = el("p", "msg hidden", "");
  pf.appendChild(pm);
  pf.addEventListener("submit", function (e) {
    e.preventDefault();
    if (n.value.length < 10 || n.value !== co.value)
      return msg(pm, "A nova senha deve ter pelo menos 10 caracteres e as duas senhas precisam ser iguais.", "err");
    pb.disabled = true;
    req("/api/paciente/senha", { atual: a.value, nova: n.value })
      .then(function () {
        a.value = n.value = co.value = "";
        msg(pm, "Senha alterada com sucesso.", "ok");
      })
      .catch(function (er) {
        msg(
          pm,
          "Não foi possível alterar a senha: " +
            (er.message === "senha_atual_incorreta" ? "a senha atual está incorreta." : er.message),
          "err"
        );
      })
      .finally(function () {
        pb.disabled = false;
      });
  });
  pass.appendChild(pf);
  root.appendChild(pass);
  root.appendChild(cardPasskey());
}

/* V65: passkey — entrar com a digital, o rosto ou o PIN do celular, sem digitar WhatsApp e senha. */
function cardPasskey() {
  var c = card(
    "Entrar com digital ou rosto",
    "Crie uma passkey neste aparelho e entre na sua área com a digital, o rosto ou o PIN do celular, sem digitar a senha. Ela fica só no seu aparelho (ou na sua conta Google/Apple). A senha continua valendo."
  );
  var ls = el("div", "ps-lista"),
    pm = el("p", "msg hidden", ""),
    sn = el("input");
  sn.type = "password";
  sn.autocomplete = "current-password";
  sn.maxLength = 128;
  sn.placeholder = "Sua senha";
  sn.setAttribute("aria-label", "Confirme sua senha para criar a passkey");
  sn.className = "ps-senha";
  var bt = button("Criar passkey neste aparelho", "secondary", function () {
    if (!sn.value) {
      msg(pm, "Digite sua senha para criar a passkey.", "err");
      sn.focus();
      return;
    }
    bt.disabled = true;
    msg(pm, "Siga o que aparecer no celular (digital, rosto ou PIN)…", "");
    YAPK.criar("paciente", YAPK.aparelho(), sn.value)
      .then(function () {
        sn.value = "";
        msg(pm, "Pronto ✓. Na próxima vez, toque em “Entrar com digital ou rosto”.", "ok");
        lista();
      })
      .catch(function (e) {
        var m = e && e.message;
        msg(
          pm,
          e && e.cancelado
            ? "Cancelado. Nada foi criado."
            : m === "senha_incorreta"
              ? "Senha incorreta. Nada foi criado."
              : m === "muitas_tentativas"
                ? "Muitas tentativas. Espere 15 minutos."
                : m === "passkey_ja_cadastrada"
                  ? "Este aparelho já tem uma passkey da sua área."
                  : m === "sem_suporte"
                    ? "Este navegador não permite passkey. Use o Chrome ou o Safari atualizados."
                    : "Não foi possível criar a passkey. Tente de novo.",
          e && e.cancelado ? "" : "err"
        );
      })
      .finally(function () {
        bt.disabled = false;
      });
  });
  function lista() {
    YAPK.lista("paciente")
      .then(function (r) {
        ls.textContent = "";
        r.passkeys.forEach(function (k) {
          var li = el("div", "ps-item");
          li.append(
            el("span", "", k.nome + " · criada em " + fmtData(k.criado)),
            button("Remover", "ghost", function () {
              pergunta({
                titulo: "Remover esta passkey?",
                texto: "Este aparelho volta a entrar só com a senha.",
                ok: "Remover",
                perigo: true
              }).then(function (ok) {
                if (!ok) return;
                YAPK.remover("paciente", k.id)
                  .then(function () {
                    toast("Passkey removida.");
                    lista();
                  })
                  .catch(function () {
                    toast("Não foi possível remover. Tente de novo.", "err");
                  });
              });
            })
          );
          ls.appendChild(li);
        });
      })
      .catch(function () {});
  }
  if (!window.YAPK || !YAPK.existe()) {
    c.appendChild(el("p", "muted", "Este navegador não permite passkey. Use o Chrome ou o Safari atualizados."));
    return c;
  }
  c.append(ls, sn, bt, pm);
  lista();
  return c;
}
function fmtData(ms) {
  var d = new Date(Number(ms));
  return isNaN(d.getTime()) ? "" : d.toLocaleDateString("pt-BR");
}
