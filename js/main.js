var TS = { key: "", ids: {} };
function tsInit(k) {
  if (!k || TS.key) return;
  TS.key = k;
  var s = document.createElement("script");
  s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  s.async = true;
  s.onload = function () {
    [].forEach.call(document.querySelectorAll(".cft"), function (el) {
      try {
        var tm = /dark/.test(getComputedStyle(el).colorScheme || "") ? "dark" : "light";
        el.style.colorScheme = tm;
        TS.ids[el.getAttribute("data-for")] = turnstile.render(el, {
          sitekey: k,
          theme: tm,
          appearance: "interaction-only"
        });
      } catch (e) {}
    });
  };
  document.head.appendChild(s);
}
function tsTok(f) {
  if (!TS.key) return "";
  try {
    return turnstile.getResponse(TS.ids[f]) || "";
  } catch (e) {
    return "";
  }
}
function tsReset(f) {
  if (!TS.key) return;
  try {
    turnstile.reset(TS.ids[f]);
  } catch (e) {}
}
/* V30: a verificação anti-robô fica invisível; se o envio chegar antes dela terminar, espera alguns segundos e envia sozinho. O servidor continua exigindo o token. */
function tsPre(f, m, btn) {
  if (!TS.key || tsTok(f)) return true;
  var fm = document.getElementById(f),
    n = 0;
  m.textContent = "Verificando a segurança…";
  var t = setInterval(function () {
    if (tsTok(f)) {
      clearInterval(t);
      btn.disabled = false;
      if (fm.requestSubmit) fm.requestSubmit();
      else btn.click();
    } else if (++n > 40) {
      clearInterval(t);
      m.textContent = "Confirme a verificação de segurança antes de enviar.";
      btn.disabled = false;
    }
  }, 250);
  return false;
}
var MAIL = "yasmimaraujo7@gmail.com",
  WA = "5581985498280",
  nota = 0;
var $ = function (i) {
  return document.getElementById(i);
};
function digits(v) {
  return String(v || "").replace(/\D/g, "");
}
function localWhatsApp(v) {
  var d = digits(v);
  if (d.indexOf("55") === 0 && (d.length === 12 || d.length === 13)) d = d.slice(2);
  return d;
}
function showField(el, msg) {
  el.setCustomValidity(msg || "");
  if (msg) {
    el.reportValidity();
    el.focus();
    return false;
  }
  return true;
}
function clearFieldOnEdit(el) {
  ["input", "change"].forEach(function (ev) {
    el.addEventListener(ev, function () {
      this.setCustomValidity("");
    });
  });
}
function responseError(r) {
  return r
    .json()
    .catch(function () {
      return {};
    })
    .then(function (d) {
      var e = (d && d.erro) || "";
      if (r.status === 429) return 1;
      if (r.status === 403) return 3;
      if (e === "whatsapp") return "whatsapp";
      if (e === "nome") return "nome";
      if (e === "endereco") return "endereco";
      if (e === "bairro") return "bairro";
      if (e === "turno") return "turno";
      if (e === "pacote_indisponivel") return "pacote_indisponivel";
      if (e === "horario_indisponivel") {
        if (window.YA_AGENDA_RECARREGAR) window.YA_AGENDA_RECARREGAR();
        return "horario_indisponivel";
      }
      if (e === "consentimento") return "consentimento";
      if (e === "contato") return "contato";
      if (e === "mensagem") return "mensagem";
      if (e === "nota") return "nota";
      return 2;
    });
}

/* V37: o formulário "Ficou com dúvida?" virou link do WhatsApp; o código fica para quando voltar */
if ($("fc"))
  $("fc").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target,
      btn = f.querySelector("button[type=submit]"),
      m = $("cmsg");
    if (!$("cn").value.trim() || $("cn").value.trim().length < 2) {
      showField($("cn"), "Informe seu nome.");
      return;
    }
    if (!$("cc").value.trim()) {
      showField($("cc"), "Informe um WhatsApp ou e-mail para contato.");
      return;
    }
    var cval = $("cc").value.trim(),
      cd = digits(cval),
      isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cval),
      isPhone =
        cd.length === 10 || cd.length === 11 || ((cd.length === 12 || cd.length === 13) && cd.indexOf("55") === 0);
    if (!isEmail && !isPhone) {
      showField($("cc"), "Informe um e-mail válido ou um WhatsApp com DDD.");
      return;
    }
    if (!$("cm").value.trim()) {
      showField($("cm"), "Escreva sua mensagem.");
      return;
    }
    if ($("cm").value.trim().length < 5) {
      showField($("cm"), "Escreva uma mensagem um pouco mais completa.");
      return;
    }
    btn.disabled = true;
    m.textContent = "Enviando...";
    if (!tsPre("fc", m, btn)) return;
    fetch("/api/contato", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        nome: $("cn").value,
        contato: $("cc").value,
        mensagem: $("cm").value,
        consent: $("cco").checked,
        hp: $("ch").value,
        cf: tsTok("fc")
      })
    })
      .then(function (r) {
        if (!r.ok)
          return responseError(r).then(function (x) {
            throw x;
          });
        m.textContent = "Mensagem enviada! A Yasmim vai responder em breve.";
        f.reset();
      })
      .catch(function (x) {
        m.textContent =
          x === 1
            ? "Muitas mensagens agora. Tente de novo em um minuto."
            : x === 3
              ? "Falha na verificação de segurança. Atualize a página e tente de novo."
              : x === "nome"
                ? "Informe seu nome."
                : x === "contato"
                  ? "Confira seu WhatsApp ou e-mail."
                  : x === "mensagem"
                    ? "Escreva sua mensagem."
                    : x === "consentimento"
                      ? "Marque a caixa de concordância para enviar."
                      : "Não foi possível enviar agora. Confira os campos ou tente novamente mais tarde. Se persistir, chame no WhatsApp.";
      })
      .then(function () {
        btn.disabled = false;
        tsReset("fc");
      });
  });
var st = $("stars");
for (var i = 1; i <= 5; i++) {
  (function (n) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = "★";
    b.setAttribute("role", "radio");
    b.setAttribute("aria-label", n + " de 5");
    b.onclick = function () {
      nota = n;
      [].forEach.call(st.children, function (c, j) {
        c.classList.toggle("on", j < n);
      });
      $("ah").textContent = "Nota " + n + " de 5. Obrigada!";
    };
    st.appendChild(b);
  })(i);
}
function texto() {
  var s = "";
  for (var i = 0; i < nota; i++) s += "★";
  return (
    "Avaliação do atendimento\nNota: " +
    s +
    " (" +
    nota +
    "/5)\nAtendimento: " +
    $("at").value +
    "\nNome: " +
    ($("an").value || "Não informado") +
    "\nComentário: " +
    ($("ac").value || "-")
  );
}
function ok() {
  if (!nota) {
    $("ah").textContent = "Escolha uma nota de 1 a 5 estrelas antes de enviar.";
    return false;
  }
  return true;
}
$("aw").onclick = function () {
  if (ok()) window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(texto()), "_blank", "noopener");
};
$("fa").addEventListener("submit", function (e) {
  e.preventDefault();
  if (!ok()) return;
  var btn = e.target.querySelector("button[type=submit]");
  btn.disabled = true;
  if (!tsPre("fa", $("ah"), btn)) return;
  fetch("/api/reviews", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      nota: nota,
      nome: $("an").value,
      atendimento: $("at").value,
      comentario: $("ac").value,
      consent: $("aco").checked,
      hp: $("hp").value,
      cf: tsTok("fa")
    })
  })
    .then(function (r) {
      if (!r.ok)
        return responseError(r).then(function (x) {
          throw x;
        });
      $("ah").textContent = "Obrigada! Sua avaliação será publicada após a aprovação da Yasmim.";
      if (nota >= 4 && window.YA_GOOGLE) {
        $("aggl").href = window.YA_GOOGLE;
        $("agg").hidden = false;
        $("ah").textContent += " Se puder, deixe também no Google: ajuda muito quem procura.";
      }
      e.target.reset();
      nota = 0;
      [].forEach.call(st.children, function (c) {
        c.classList.remove("on");
      });
    })
    .catch(function (x) {
      $("ah").textContent =
        x === 1
          ? "Aguarde um minuto para enviar outra avaliação."
          : x === 3
            ? "Falha na verificação de segurança. Atualize a página e tente de novo."
            : x === "nota"
              ? "Escolha uma nota de 1 a 5 estrelas."
              : x === "consentimento"
                ? "Marque a autorização de publicação para enviar."
                : "Não foi possível enviar sua avaliação. Tente novamente mais tarde.";
    })
    .then(function () {
      btn.disabled = false;
      tsReset("fa");
    });
});
fetch("/api/reviews")
  .then(function (r) {
    return r.ok ? r.json() : [];
  })
  .then(function (a) {
    /* V41: a seção aparece a partir de 1 avaliação aprovada; um resumo com as mais recentes aparece logo abaixo do topo */
    if (!a || !a.length) return;
    avalMini(a);
    $("avaliacoes").hidden = false;
    [].forEach.call(document.querySelectorAll("[data-aval-link]"), function (x) {
      x.hidden = false;
    });
    $("vz").hidden = true;
    var rs = $("rs"),
      sm =
        a.reduce(function (t, r) {
          return t + r.nota;
        }, 0) / a.length;
    rs.hidden = false;
    rs.textContent =
      sm.toFixed(1).replace(".", ",") + " ★ · " + a.length + (a.length === 1 ? " avaliação" : " avaliações");
    var box = $("deps");
    /* V42: a lista de baixo não repete os comentários que já aparecem no resumo do começo da página */
    var ja = a
        .filter(function (r) {
          return r.comentario;
        })
        .slice(0, 3),
      resto = a
        .filter(function (r) {
          return ja.indexOf(r) < 0;
        })
        .slice(0, 12);
    box.hidden = !resto.length;
    var lk = document.querySelector("#aval-mini .lnk");
    if (lk) lk.textContent = resto.length ? "Ver todas e avaliar" : "Avaliar meu atendimento";
    resto.forEach(function (r) {
      var d = document.createElement("div");
      d.className = "dep";
      var s = "";
      for (var i = 0; i < r.nota; i++) s += "★";
      var t = document.createElement("b");
      t.textContent = s;
      var p = document.createElement("p");
      p.textContent = r.comentario ? "“" + r.comentario + "”" : "";
      var n = document.createElement("small");
      n.textContent = r.nome + (r.atendimento ? " · " + r.atendimento : "");
      d.appendChild(t);
      if (r.comentario) d.appendChild(p);
      d.appendChild(n);
      box.appendChild(d);
    });
  })
  .catch(function () {});
var UID = "";
try {
  UID = localStorage.getItem("ya_uid");
  if (!UID) {
    UID = Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem("ya_uid", UID);
  }
} catch (x) {
  UID = Math.random().toString(36).slice(2);
}
function track(t) {
  try {
    var b = new Blob([JSON.stringify({ uid: UID, tipo: t, origem: window.ORG || "" })], { type: "application/json" });
    if (!navigator.sendBeacon || !navigator.sendBeacon("/api/track", b))
      fetch("/api/track", { method: "POST", body: b, keepalive: true });
  } catch (x) {}
}
var ORG = (function () {
  try {
    var q = new URLSearchParams(location.search).get("o"),
      M = {
        instagram: "Instagram",
        panfleto: "Panfleto",
        cartao: "Cartão de visita",
        adesivo: "Adesivo",
        whatsapp: "WhatsApp",
        google: "Google",
        indicacao: "Indicação de amigo ou familiar",
        outro: "Outro"
      };
    if (q) {
      q = q
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, "")
        .slice(0, 30);
      return M[q] || q.charAt(0).toUpperCase() + q.slice(1);
    }
    var s = localStorage.getItem("ya_org");
    return s && s !== "x" ? s : "";
  } catch (e) {
    return "";
  }
})();
track("visit");
document.addEventListener("click", function (e) {
  var a = e.target.closest && e.target.closest("a[href*='wa.me']");
  if (a) track("wa");
});
function formatarWhatsApp(el) {
  var d = localWhatsApp(el.value);
  if (d.length > 11) {
    el.value = String(el.value || "").trim();
    return d;
  }
  var o = d;
  if (d.length > 2)
    o =
      "(" +
      d.slice(0, 2) +
      ") " +
      d.slice(2, d.length > 10 ? 7 : 6) +
      (d.length > (d.length > 10 ? 7 : 6) ? "-" + d.slice(d.length > 10 ? 7 : 6) : "");
  el.value = o;
  return d;
}
var lw = $("lw");
["input", "change", "blur", "paste"].forEach(function (ev) {
  lw.addEventListener(ev, function () {
    var self = this;
    setTimeout(function () {
      formatarWhatsApp(self);
    }, 0);
  });
});
["ln", "lw", "le", "lb", "ls", "lo"].forEach(function (id) {
  clearFieldOnEdit($(id));
});
$("fl").addEventListener("submit", function (e) {
  e.preventDefault();
  var f = e.target,
    btn = f.querySelector("button[type=submit]"),
    m = $("lm"),
    tn = f.querySelector("input[name=tn]:checked");
  var nm = $("ln"),
    wa = $("lw"),
    ad = $("le"),
    bi = $("lb"),
    cons = $("lc"),
    w = localWhatsApp(wa.value);
  if (nm.value.trim().length < 2) {
    showField(nm, "Informe seu nome completo.");
    return;
  }
  if (!(w.length === 10 || w.length === 11) || !/^[1-9][1-9]/.test(w) || (w.length === 11 && w[2] !== "9")) {
    showField(wa, "Insira um WhatsApp válido com DDD. Ex.: (81) 99999-9999.");
    return;
  }
  wa.value =
    "(" +
    w.slice(0, 2) +
    ") " +
    w.slice(2, w.length > 10 ? 7 : 6) +
    (w.length > (w.length > 10 ? 7 : 6) ? "-" + w.slice(w.length > 10 ? 7 : 6) : "");
  if (!ad.value.trim()) {
    showField(ad, "Informe o endereço para atendimento.");
    return;
  }
  if (!bi.value.trim()) {
    showField(bi, "Informe seu bairro.");
    return;
  }
  if (!tn && !window.YA_HORARIO) {
    m.textContent = "Escolha um horário ou selecione o turno de sua preferência.";
    f.querySelector('input[name="tn"]').focus();
    return;
  }
  if (window.YA_PESSOAS === 2 && $("l2n").value.trim().length < 2) {
    showField($("l2n"), "Informe o nome da 2ª pessoa.");
    return;
  }
  if (!cons.checked) {
    m.textContent = "É necessário concordar com o uso dos dados para solicitar o atendimento.";
    cons.focus();
    return;
  }
  btn.disabled = true;
  m.textContent = "Enviando...";
  if (!tsPre("fl", m, btn)) return;
  fetch("/api/lead", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      ref: $("lref").value,
      origem: $("lorg").value,
      nome: nm.value,
      whatsapp: wa.value,
      endereco: ad.value,
      bairro: bi.value,
      servico: $("ls").value,
      turno: window.YA_HORARIO ? "" : tn ? tn.value : "",
      horario: window.YA_HORARIO || "",
      obs: $("lo").value,
      pacote: window.YA_PACOTE ? window.YA_PACOTE() : "",
      pessoas: window.YA_PESSOAS === 2 ? 2 : 1,
      pessoa2: window.YA_PESSOAS === 2 ? $("l2n").value : "",
      consent: cons.checked,
      hp: $("lh").value,
      cf: tsTok("fl")
    })
  })
    .then(function (r) {
      if (!r.ok)
        return responseError(r).then(function (x) {
          throw x;
        });
      return r
        .json()
        .catch(function () {
          return {};
        })
        .then(function (d) {
          var pk = window.YA_PACOTE && window.YA_PACOTE();
          m.textContent =
            (d && d.horario
              ? "Pedido enviado! O horário fica reservado por até " +
                d.prazo_h +
                " horas, até a Yasmim confirmar pelo WhatsApp. Ainda não é uma confirmação."
              : "Solicitação enviada! A Yasmim vai te chamar no WhatsApp em breve.") +
            (pk
              ? " Pacote: nada é cobrado agora. Depois da confirmação, você paga por Pix ou cartão em até 12x e a validade começa a contar a partir do pagamento."
              : "");
          f.reset();
          doisPessoas(false);
          if (window.YA_PACOTE_LIMPAR) window.YA_PACOTE_LIMPAR();
          if (window.YA_AGENDA_LIMPAR) window.YA_AGENDA_LIMPAR();
        });
    })
    .catch(function (x) {
      m.textContent =
        x === 1
          ? "Muitas solicitações agora. Tente de novo em um minuto ou chame no WhatsApp."
          : x === 3
            ? "Falha na verificação de segurança. Atualize a página e tente de novo."
            : x === "whatsapp"
              ? "O WhatsApp informado não é válido. Confira o DDD e o número."
              : x === "nome"
                ? "Informe seu nome completo."
                : x === "endereco"
                  ? "Informe o endereço para atendimento."
                  : x === "bairro"
                    ? "Informe seu bairro."
                    : x === "turno"
                      ? "Selecione o turno de sua preferência."
                      : x === "horario_indisponivel"
                        ? "Esse horário acabou de ser reservado por outra pessoa. Escolha outro horário."
                        : x === "pacote_indisponivel"
                          ? "Esse pacote não está disponível agora. Atualize a página e escolha outro."
                          : x === "pessoa2"
                            ? "Informe o nome da 2ª pessoa."
                            : x === "pacote_uma_pessoa"
                              ? "Pacote é individual. Para 2 pessoas, escolha sessão avulsa."
                              : x === "consentimento"
                                ? "Confirme o consentimento para continuar."
                                : "Não foi possível enviar agora. Confira os campos ou tente novamente mais tarde. Se persistir, chame a Yasmim pelo WhatsApp.";
    })
    .then(function () {
      btn.disabled = false;
      tsReset("fl");
    });
});
fetch("/api/public")
  .then(function (r) {
    return r.ok ? r.json() : null;
  })
  .then(function (d) {
    if (!d) return;
    if (d.google) window.YA_GOOGLE = d.google;
    if (d.catalogo && window.YA_CATALOGO) window.YA_CATALOGO(d.catalogo);
    if (d.ts) tsInit(d.ts);
    if (d.beneficio) {
      document.getElementById("bn").textContent = d.beneficio;
      document.getElementById("indicacao").hidden = false;
    }
    var t = [];
    if (d.concluidos >= 10) t.push("+" + Math.floor(d.concluidos / 10) * 10 + " atendimentos realizados");
    if (d.avaliacoes >= 1 && d.media)
      t.push(
        "★ " +
          d.media.toFixed(1).replace(".", ",") +
          " · " +
          d.avaliacoes +
          (d.avaliacoes === 1 ? " avaliação" : " avaliações")
      );
    if (t.length) {
      var b = $("bdg");
      b.textContent = t.join("  ·  ");
      b.hidden = false;
    }
  })
  .catch(function () {});

/* V38: sessão para 2 pessoas na mesma casa (preço normal x2, um deslocamento, só avulsa) */
function doisPessoas(on) {
  var c = $("l2p");
  if (!c) return;
  c.checked = !!on;
  window.YA_PESSOAS = on ? 2 : 1;
  $("l2w").hidden = !on;
  if (!on) $("l2n").value = "";
  if (window.YA_PACOTE_ATUALIZA) window.YA_PACOTE_ATUALIZA();
  if (window.YA_AGENDA_RECARREGAR) window.YA_AGENDA_RECARREGAR();
}
if ($("l2p"))
  $("l2p").addEventListener("change", function () {
    doisPessoas(this.checked);
    if (this.checked) $("l2n").focus();
  });
/* V38: lista de espera, usando os dados já digitados no formulário */
if ($("lesp"))
  $("lesp").addEventListener("click", function () {
    var b = this,
      m = $("lespm"),
      nm = $("ln"),
      wa = $("lw"),
      w = localWhatsApp(wa.value),
      tn = document.querySelector("#fl input[name=tn]:checked");
    if (nm.value.trim().length < 2) {
      m.textContent = "Para entrar na lista, preencha seu nome e WhatsApp no formulário acima.";
      nm.focus();
      return;
    }
    if (!(w.length === 10 || w.length === 11)) {
      m.textContent = "Confira o WhatsApp com DDD no formulário acima.";
      wa.focus();
      return;
    }
    if (!$("lc").checked) {
      m.textContent = "Marque o consentimento no fim do formulário para entrar na lista.";
      $("lc").focus();
      return;
    }
    var cf = tsTok("fl");
    if (TS.key && !cf) {
      m.textContent = "Aguarde a verificação de segurança no fim do formulário e toque de novo.";
      return;
    }
    b.disabled = true;
    m.textContent = "Enviando...";
    fetch("/api/espera", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        nome: nm.value,
        whatsapp: wa.value,
        bairro: $("lb").value,
        servico: $("ls").value,
        turno: tn ? tn.value : "",
        obs: $("lo").value,
        consent: true,
        hp: $("lh").value,
        cf: cf
      })
    })
      .then(function (r) {
        if (!r.ok)
          return responseError(r).then(function (x) {
            throw x;
          });
        m.textContent = "Pronto! Você está na lista de espera. Quando abrir um horário, a Yasmim te chama no WhatsApp.";
      })
      .catch(function (x) {
        m.textContent =
          x === 1
            ? "Aguarde um minuto e tente de novo."
            : x === 3
              ? "Falha na verificação de segurança. Atualize a página e tente de novo."
              : "Não foi possível entrar na lista agora. Chame a Yasmim no WhatsApp.";
      })
      .then(function () {
        b.disabled = false;
        tsReset("fl");
      });
  });

/* V41: resumo das avaliações abaixo do topo: nota média e até 3 comentários recentes (texto, nunca HTML) */
function avalMini(a) {
  var box = document.getElementById("aval-mini");
  if (!box) return;
  var md =
    a.reduce(function (t, r) {
      return t + Number(r.nota || 0);
    }, 0) / a.length;
  document.getElementById("am-nota").textContent = md.toFixed(1).replace(".", ",");
  document.getElementById("am-qtd").textContent =
    a.length + (a.length === 1 ? " avaliação de paciente" : " avaliações de pacientes");
  var L = document.getElementById("am-lista"),
    c = a
      .filter(function (r) {
        return r.comentario;
      })
      .slice(0, 3);
  c.forEach(function (r) {
    var f = document.createElement("figure");
    f.className = "am-dep";
    var p = document.createElement("p"),
      t = String(r.comentario);
    p.textContent = "“" + (t.length > 160 ? t.slice(0, 157).replace(/\s+\S*$/, "") + "…" : t) + "”";
    var n = document.createElement("small"),
      st = document.createElement("i"),
      k = "";
    for (var i = 0; i < Number(r.nota || 0); i++) k += "★";
    st.textContent = k;
    n.appendChild(st);
    n.appendChild(document.createTextNode(String(r.nome || "Paciente")));
    f.appendChild(p);
    f.appendChild(n);
    L.appendChild(f);
  });
  L.hidden = !c.length;
  box.hidden = false;
}
