/* ARQUIVO GERADO a partir de src/telas/ — não edite aqui. Edite as partes e rode: node ferramentas/montar-telas.mjs */
var D = null,
  ST = ["Novo", "Em contato", "Agendado", "Concluído", "Cancelado", "Não compareceu"],
  LB = { "Novo": "Aguardando confirmação", "Agendado": "Confirmado" },
  lb = function (x) {
    return LB[x] || x;
  },
  F = { q: "", sv: "", bi: "", st: "", tab: "resp" };
var $ = function (i) {
  return document.getElementById(i);
};
var NCOM = {
  "Massagem relaxante + Ventosaterapia": "Relaxamento Terapêutico",
  "Liberação miofascial + Ventosaterapia": "Alívio e Recuperação",
  "Ventosa + Liberação + Dry needling": "Recuperação Integrada"
};
/* Exibição: nome comercial; as técnicas ficam numa linha secundária menor. O valor gravado não muda. */
function nCom(s) {
  return NCOM[s] || s || "";
}
function descTxt(d) {
  d = String(d || "");
  Object.keys(NCOM).forEach(function (k) {
    d = d.split(k).join(NCOM[k]);
  });
  return d;
}
function tecEl(s) {
  return NCOM[s] ? h("small", { class: "tec" }, s) : "";
}
function svcEl(s) {
  return h("span", { class: "svc2" }, [h("b", 0, nCom(s)), tecEl(s)]);
}
function plural(n, um, varios) {
  n = Number(n) || 0;
  return n + " " + (n === 1 ? um : varios);
}
var ATS = { key: "", widget: null, ready: false, loading: false };
function initAdminTurnstile() {
  if (ATS.started) return;
  ATS.started = true;
  fetch("/api/public", { cache: "no-store" })
    .then(function (r) {
      if (!r.ok) throw 0;
      return r.json();
    })
    .then(function (d) {
      if (d && d.t2) {
        $("l2").hidden = false;
        $("l2c").required = true;
      }
      if (!d || !d.ts) throw 0;
      ATS.key = d.ts;
      function render() {
        if (!window.turnstile || ATS.widget !== null) return;
        try {
          ATS.widget = window.turnstile.render("#login-ts", {
            sitekey: ATS.key,
            theme: "auto",
            callback: function () {},
            "expired-callback": function () {},
            "error-callback": function () {}
          });
          ATS.ready = true;
        } catch (e) {
          ATS.ready = false;
        }
      }
      if (window.turnstile) {
        render();
        return;
      }
      if (ATS.loading) return;
      ATS.loading = true;
      var s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      s.async = true;
      s.defer = true;
      s.onload = render;
      s.onerror = function () {
        ATS.ready = false;
      };
      document.head.appendChild(s);
    })
    .catch(function () {
      ATS.ready = false;
      ATS.started = false;
    });
}
function adminToken() {
  try {
    return ATS.ready && window.turnstile ? window.turnstile.getResponse(ATS.widget) : "";
  } catch (e) {
    return "";
  }
}
function resetAdminToken() {
  try {
    if (ATS.ready && window.turnstile) window.turnstile.reset(ATS.widget);
  } catch (e) {}
}
function h(t, a, c) {
  var e = document.createElement(t);
  for (var k in a || {}) {
    if (k === "class") e.className = a[k];
    else if (k.slice(0, 2) === "on") e[k] = a[k];
    else if (k === "value") e.value = a[k];
    else e.setAttribute(k, a[k]);
  }
  [].concat(c == null ? [] : c).forEach(function (x) {
    e.appendChild(typeof x === "object" ? x : document.createTextNode(String(x)));
  });
  return e;
}
var LOGGED = false;
function api(u, b) {
  return fetch(u, {
    method: b ? "POST" : "GET",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: b ? JSON.stringify(b) : undefined
  }).then(function (r) {
    return r
      .json()
      .catch(function () {
        return { erro: "resposta_invalida" };
      })
      .then(function (d) {
        if (r.status === 401) {
          sair(false);
          var e4 = new Error("Sessão administrativa expirada. Entre novamente.");
          e4.status = 401;
          throw e4;
        }
        if (!r.ok) {
          var er = new Error(d.erro || "Falha HTTP " + r.status);
          er.status = r.status;
          throw er;
        }
        return d;
      });
  });
}
function uploadApi(u, form) {
  return fetch(u, { method: "POST", credentials: "same-origin", body: form }).then(function (r) {
    return r
      .json()
      .catch(function () {
        return { erro: "resposta_invalida" };
      })
      .then(function (d) {
        if (r.status === 401) {
          sair(false);
          var e4 = new Error("Sessão administrativa expirada. Entre novamente.");
          e4.status = 401;
          throw e4;
        }
        if (!r.ok) throw new Error(d.erro || "Falha no envio do comprovante.");
        return d;
      });
  });
}
function showLogin() {
  $("boot").hidden = true;
  $("app").hidden = true;
  $("login").hidden = false;
  initAdminTurnstile();
}
function load() {
  return api("/api/admin/dados")
    .then(function (d) {
      D = d;
      LOGGED = true;
      $("boot").hidden = true;
      $("login").hidden = true;
      $("app").hidden = false;
      render();
    })
    .catch(function (e) {
      if (e && (e === 401 || e.status === 401)) return;
      if (LOGGED) {
        avisoErr("Não foi possível atualizar os dados. Verifique a conexão e tente de novo.");
        return;
      }
      $("login").hidden = true;
      $("boot").hidden = false;
      $("bootmsg").textContent =
        "Não foi possível carregar o painel" +
        (e && e.status ? " (erro " + e.status + (e.message ? ": " + e.message : "") + ")" : "") +
        ". Verifique a conexão e tente de novo.";
      $("bootretry").hidden = false;
    });
}
function sair(revogar) {
  if (revogar && LOGGED) {
    fetch("/api/admin/logout", {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: "{}",
      keepalive: true
    }).catch(function () {});
  }
  LOGGED = false;
  D = null;
  try {
    localStorage.removeItem("ya_tk");
    sessionStorage.removeItem("ya_tk");
  } catch (e) {}
  $("lk").value = "";
  $("l2c").value = "";
  showLogin();
}
$("lgf").onsubmit = function (e) {
  e.preventDefault();
  var er = $("err"),
    bt = e.target.querySelector(".lg-go"),
    mt = $("lm").checked,
    cf = adminToken();
  er.className = "";
  er.textContent = "";
  if (!ATS.key || !ATS.ready || !cf) {
    er.textContent = "Conclua a verificação de segurança antes de entrar. Se ela não aparecer, atualize a página.";
    return;
  }
  bt.disabled = true;
  fetch("/api/admin/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ usuario: $("lu").value, senha: $("lk").value, totp: $("l2c").value, manter: mt, cf: cf })
  })
    .then(function (r) {
      if (r.status === 429) throw "Muitas tentativas. Aguarde alguns minutos e tente de novo.";
      if (r.status === 403) throw "Falha na verificação de segurança. Faça a verificação novamente.";
      if (!r.ok) throw "Usuário ou senha incorretos.";
      return r.json();
    })
    .then(function () {
      return load();
    })
    .catch(function (m) {
      er.textContent = typeof m === "string" ? m : "Não foi possível entrar. Tente novamente.";
    })
    .then(function () {
      resetAdminToken();
      bt.disabled = false;
    });
};
$("olho").onclick = function () {
  var k = $("lk"),
    v = k.type === "password";
  k.type = v ? "text" : "password";
  this.setAttribute("aria-label", v ? "Ocultar senha" : "Mostrar senha");
};
$("esq").onclick = function (e) {
  e.preventDefault();
  $("err").className = "ok";
  $("err").textContent = "A senha é definida no Cloudflare. Peça a quem cuida do site para criar uma nova.";
};
$("sair").onclick = function () {
  sair(true);
};
function tema(t) {
  if (t) localStorage.setItem("ya_tema", t);
  var e = localStorage.getItem("ya_tema") === "escuro";
  document.documentElement.dataset.tema = e ? "escuro" : "";
  $("tema2").textContent = e ? "Tema claro" : "Tema escuro";
}
$("tema1").onclick = $("tema2").onclick = function () {
  tema(localStorage.getItem("ya_tema") === "escuro" ? "claro" : "escuro");
};
tema();
document.querySelectorAll(".tabs button").forEach(function (b) {
  b.onclick = function () {
    var troca = !b.classList.contains("on");
    document.querySelectorAll(".tabs button").forEach(function (x) {
      x.classList.toggle("on", x === b);
    });
    ["p", "s", "h", "a", "m", "c", "f", "i", "k"].forEach(function (i) {
      if ($(i)) $(i).hidden = i !== b.dataset.t;
    });
    /* celular: o menu vira uma faixa que rola para o lado; mantém a aba escolhida à vista e volta ao topo da tela */
    if (troca) {
      try {
        b.scrollIntoView({ block: "nearest", inline: "center" });
      } catch (e) {}
      if (window.scrollY > 0) window.scrollTo(0, 0);
    }
  };
});

function wl(l, t) {
  var d = l.whatsapp;
  if (d.indexOf("55") !== 0 || d.length < 12) d = "55" + d;
  return "https://wa.me/" + d + "?text=" + encodeURIComponent(t);
}
function fa(l) {
  var p = l.servico && !/informa/i.test(l.servico) ? " o atendimento de " + nCom(l.servico) : " o seu atendimento";
  return wl(
    l,
    "Olá, " +
      l.nome.split(" ")[0] +
      "! Tudo bem? Aqui é a Yasmim. Foi um prazer realizar" +
      p +
      ". Sua opinião é muito importante para mim: se puder, deixe sua avaliação " +
      (D && D.google_avaliar
        ? "no Google: " + D.google_avaliar + " (ou na sua Área do Paciente)"
        : temAcesso(pacDoLead(l))
          ? "na sua Área do Paciente: " + location.origin + "/paciente"
          : "neste link: " + location.origin + "/?avaliar=1") +
      " . Agradeço desde já!"
  );
}
function msi(o) {
  var d = Math.floor((Date.now() - o.u) / 864e5),
    p = o.s && !/informa/i.test(o.s) ? " o atendimento de " + o.s : " um atendimento";
  return (
    "Olá, " +
    o.n.split(" ")[0] +
    "! Tudo bem? Aqui é a Yasmim. Há " +
    d +
    " dias você realizou" +
    p +
    " comigo. Gostaria de saber como você tem se sentido e se tem interesse em agendar uma nova sessão. Fico à disposição!"
  );
}
var PS = 0,
  SVC = [
    ["Massagem relaxante + Ventosaterapia", 50],
    ["Liberação miofascial + Ventosaterapia", 75],
    ["Ventosa + Liberação + Dry needling", 100]
  ];
function brl(v) {
  return "R$ " + (+v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function crc(s) {
  var c = 65535;
  for (var i = 0; i < s.length; i++) {
    c ^= s.charCodeAt(i) << 8;
    for (var j = 0; j < 8; j++) c = c & 32768 ? ((c << 1) ^ 4129) & 65535 : (c << 1) & 65535;
  }
  return ("000" + c.toString(16).toUpperCase()).slice(-4);
}
function tl(id, v) {
  v = String(v);
  return id + ("0" + v.length).slice(-2) + v;
}
function normalizarChavePix(ch, tipo) {
  var x = String(ch || "").trim();
  if (!x) return "";
  if (tipo === "celular") {
    var d = x.replace(/\D/g, "");
    if (d.indexOf("55") === 0 && d.length >= 12) return "+" + d;
    return d.length === 10 || d.length === 11 ? "+55" + d : x.replace(/[\s().-]/g, "");
  }
  if (tipo === "cpf" || tipo === "cnpj") return x.replace(/\D/g, "");
  if (tipo === "email") return x.toLowerCase();
  if (tipo === "aleatoria") return x.toLowerCase();
  return x;
}
function validarChavePix(ch, tipo) {
  var x = normalizarChavePix(ch, tipo);
  if (tipo === "celular") return /^\+55\d{10,11}$/.test(x);
  if (tipo === "cpf") return /^\d{11}$/.test(x);
  if (tipo === "cnpj") return /^\d{14}$/.test(x);
  if (tipo === "email") return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x);
  if (tipo === "aleatoria") return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x);
  return false;
}
function pix(ch, nome, v) {
  var chave = normalizarChavePix(ch),
    nm =
      String(nome || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^A-Za-z0-9 ]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .toUpperCase()
        .slice(0, 25) || "YASMIM",
    valor = (+v).toFixed(2),
    p =
      tl("00", "01") +
      tl("01", "11") +
      tl("26", tl("00", "br.gov.bcb.pix") + tl("01", chave)) +
      tl("52", "0000") +
      tl("53", "986") +
      tl("54", valor) +
      tl("58", "BR") +
      tl("59", nm) +
      tl("60", "RECIFE") +
      tl("62", tl("05", "***")) +
      "6304";
  return p + crc(p);
}
/* pac() e finAll() agora ficam em admin-ui.js (interface reformulada). */
function refn(c) {
  var x = ((D && D.indicacoes) || []).filter(function (i) {
    return i.codigo === c;
  })[0];
  return x ? x.nome + " (" + c + ")" : c;
}
var QT = [
  ["instagram", "Instagram (bio)"],
  ["panfleto", "Panfleto"],
  ["cartao", "Cartão de visita"],
  ["adesivo", "Adesivo"],
  ["whatsapp", "WhatsApp"],
  ["google", "Google"],
  ["outro", "Outro"]
];
function qrd(tag) {
  var q = qrcode(0, "M");
  q.addData(location.origin + "/?o=" + tag);
  q.make();
  var n = q.getModuleCount(),
    s = 10,
    m = 4,
    c = document.createElement("canvas");
  c.width = c.height = (n + 2 * m) * s;
  var x = c.getContext("2d");
  x.fillStyle = "#fff";
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = "#1F2A17";
  for (var r = 0; r < n; r++)
    for (var k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + m) * s, (r + m) * s, s, s);
  return c;
}
function ind() {
  var e = $("i");
  e.textContent = "";
  var B = D.beneficio || { ativo: 0, texto: "" },
    bt = h("textarea", {
      rows: "3",
      style: "width:100%",
      maxlength: "300",
      placeholder: "Descreva o benefício que vou oferecer aos pacientes."
    }),
    ba = h("input", { type: "checkbox" });
  bt.value = B.texto || "";
  ba.checked = !!B.ativo;
  var sv = function (u, b) {
    api(u, b)
      .then(function () {
        load();
      })
      .catch(function () {
        avisoErr("Não foi possível salvar.");
      });
  };
  var cf = h("div", { class: "k" }, [
    h("h3", 0, "Indique e ganhe (site)"),
    h("p", 0, "Defina o benefício que aparece no site. Enquanto estiver desligado, a seção não aparece."),
    bt,
    h("label", 0, [ba, " Mostrar no site"]),
    h(
      "button",
      {
        class: "s",
        onclick: function () {
          sv("/api/admin/beneficio", { ativo: ba.checked, texto: bt.value });
        }
      },
      "Salvar"
    )
  ]);
  var nm = h("input", { placeholder: "Nome do paciente" }),
    wp = h("input", { placeholder: "WhatsApp (DDD + número)", inputmode: "tel" });
  var gc = h("div", { class: "k" }, [
    h("h3", 0, "Gerar código de indicação"),
    nm,
    wp,
    h(
      "button",
      {
        class: "s",
        onclick: function () {
          if (!nm.value.trim()) return avisoErr("Informe o nome.");
          sv("/api/admin/indicacao", { nome: nm.value, whatsapp: wp.value });
        }
      },
      "Gerar código"
    ),
    h(
      "small",
      { style: "display:block;margin-top:8px" },
      "O código novo aparece na lista abaixo, com o botão de enviar pelo WhatsApp."
    )
  ]);
  var sel = h(
      "select",
      0,
      QT.map(function (x) {
        return h("option", { value: x[0] }, x[1]);
      })
    ),
    pv = h("div", { style: "margin:10px 0" }),
    dl = h("a", { class: "b", style: "display:inline-block" }, "Baixar PNG"),
    lk = h("small", 0, "");
  var up = function () {
    var c = qrd(sel.value);
    c.style.width = "180px";
    c.style.height = "180px";
    pv.textContent = "";
    pv.appendChild(c);
    dl.href = c.toDataURL("image/png");
    dl.download = "qr-yasmim-" + sel.value + ".png";
    lk.textContent = location.origin + "/?o=" + sel.value;
  };
  sel.onchange = up;
  var qc = h("div", { class: "k" }, [
    h("h3", 0, "QR code do site"),
    h("p", 0, "Escolha onde o QR será usado. Quem entrar por ele já aparece com essa origem no formulário."),
    sel,
    pv,
    lk,
    h("br"),
    dl
  ]);
  up();
  var mi = function (i) {
    return (
      "Olá, " +
      i.nome.split(" ")[0] +
      "! Tudo bem? Aqui é a Yasmim. Criei seu código de indicação: " +
      i.codigo +
      ". Quem usar esse código ao solicitar um atendimento no meu site conta como indicação sua." +
      (B.ativo && B.texto ? " " + B.texto.replace(/[.!?\s]*$/, ".") : "") +
      " Obrigada por confiar no meu trabalho!"
    );
  };
  var lt = h("table", 0, [
    h(
      "tr",
      0,
      ["Paciente", "Código", "Indicados", "Concluídos", ""].map(function (x) {
        return h("th", 0, x);
      })
    )
  ]);
  (D.indicacoes || []).forEach(function (i) {
    lt.appendChild(
      h("tr", 0, [
        h("td", 0, i.nome),
        h("td", 0, i.codigo),
        h("td", 0, i.n),
        h("td", 0, i.c),
        h("td", 0, [
          i.whatsapp ? h("a", { class: "b", href: wl(i, mi(i)), target: "_blank", rel: "noopener" }, "WhatsApp") : "",
          h(
            "span",
            { style: "display:inline-block;margin-left:6px;vertical-align:middle" },
            maisBtn([
              {
                t: "Excluir código",
                danger: true,
                f: function () {
                  pergunta(
                    "Excluir código",
                    "Excluir o código " +
                      i.codigo +
                      " (" +
                      i.nome +
                      ")? Ele deixa de valer para novas solicitações. As solicitações já recebidas com esse código continuam no histórico. Esta ação não pode ser desfeita.",
                    "Excluir",
                    true,
                    function () {
                      api("/api/admin/indicacao", { codigo: i.codigo, apagar: 1 })
                        .then(function () {
                          load();
                        })
                        .catch(function () {
                          avisoErr("Não foi possível excluir o código.");
                        });
                    }
                  );
                }
              }
            ])
          )
        ])
      ])
    );
  });
  e.appendChild(
    h("div", { class: "hd" }, [
      h("div", 0, [h("h1", 0, "Indicações e QR"), h("span", 0, "Códigos de indicação, benefício e QR codes do site.")])
    ])
  );
  e.appendChild(h("div", { class: "g2" }, [cf, gc, qc]));
  e.appendChild(
    h("div", { class: "k" }, [
      h("h3", 0, "Códigos criados"),
      (D.indicacoes || []).length ? lt : h("span", 0, "Nenhum código criado ainda.")
    ])
  );
}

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

function uniq(k) {
  var o = {};
  D.leads.forEach(function (l) {
    if (l[k]) o[l[k]] = 1;
  });
  return Object.keys(o).sort();
}
function sel(id, arr, ph, key) {
  var s = h(
    "select",
    {
      "aria-label": ph,
      onchange: function () {
        F[key] = s.value;
        lista();
      }
    },
    [h("option", { value: "" }, ph)].concat(
      arr.map(function (x) {
        return h("option", { value: x }, key === "st" ? lb(x) : key === "sv" ? nCom(x) : x);
      })
    )
  );
  s.value = F[key];
  return s;
}
/* ---------- Solicitações (V28.4): abas por etapa, um botão principal por cartão; nada muda sem clicar em Salvar ---------- */
var ABAS = [
  ["resp", "Precisam de resposta", ["Novo", "Em contato"]],
  ["conf", "Confirmados", ["Agendado"]],
  ["enc", "Encerrados", ["Concluído", "Cancelado", "Não compareceu"]],
  ["todos", "Todos", ST]
];
var STC = {
  "Novo": "wait",
  "Em contato": "info",
  "Agendado": "ok",
  "Concluído": "muted",
  "Cancelado": "cancel",
  "Não compareceu": "cancel"
};
var VAZIO = {
  resp: ["Nenhum pedido esperando resposta.", "Pedidos novos do site e da Área do Paciente aparecem aqui."],
  conf: ["Nenhum atendimento confirmado.", "Pedidos confirmados aparecem aqui até você concluir o atendimento."],
  enc: ["Nenhum pedido encerrado.", "Concluídos, cancelados e faltas aparecem aqui."],
  todos: ["Nenhuma solicitação.", "Os pedidos feitos pelo site aparecem aqui."]
};
/* Mudanças de situação que mexem com cobrança, agenda ou aviso ao paciente: sempre pedem confirmação. */
var AVISO = {
  "Cancelado": [
    "Cancelar pedido",
    function (l) {
      return (
        "Cancelar o pedido de " +
        l.nome +
        "? As cobranças ainda não pagas deste pedido são canceladas, o horário volta a ficar livre no site e, se a pessoa tiver Área do Paciente, ela recebe um aviso."
      );
    },
    "Cancelar pedido",
    true
  ],
  "Não compareceu": [
    "Não compareceu",
    function (l) {
      return (
        "Registrar que " +
        l.nome +
        " não compareceu? O horário volta a ficar livre e, se a pessoa tiver Área do Paciente, ela recebe um aviso. As cobranças continuam como estão."
      );
    },
    "Registrar falta",
    true
  ],
  "Concluído": [
    "Concluir atendimento",
    function (l) {
      var q = quandoTx(l);
      return (
        "Concluir o atendimento de " +
        l.nome +
        (q ? " (" + q + ")" : "") +
        "? Ele entra no histórico do paciente e, se a pessoa tiver Área do Paciente, ela recebe o aviso de atendimento concluído."
      );
    },
    "Concluir",
    false
  ]
};
function salvaLead(l, dados, bt, msg) {
  var b = { id: l.id, status: l.status, agendado: l.agendado || "", notas: l.notas || "", deslocamento: "" };
  for (var k in dados) b[k] = dados[k];
  var p = api("/api/admin/lead", b);
  return window.__ui
    ? __ui.run(bt, p, msg)
    : p.then(load).catch(function (e) {
        avisoErr(erroTxt(e));
      });
}
function mudar(l, novo, bt) {
  var dados = { status: novo };
  if (novo === "Concluído" && !l.agendado) dados.agendado = quandoIso(l);
  var msg =
    {
      "Em contato": "Marcado como em contato.",
      "Concluído": "Atendimento concluído.",
      "Cancelado": "Pedido cancelado.",
      "Não compareceu": "Falta registrada."
    }[novo] || "Solicitação atualizada.";
  var go = function () {
    salvaLead(l, dados, bt, msg);
  };
  if (AVISO[novo]) pergunta(AVISO[novo][0], AVISO[novo][1](l), AVISO[novo][2], AVISO[novo][3], go);
  else go();
}
function apagarLead(l) {
  pergunta(
    "Apagar pedido",
    "Apagar o pedido de " +
      l.nome +
      "? Ele sai da lista e as cobranças ainda não pagas dele são canceladas. Esta ação não pode ser desfeita.",
    "Apagar",
    true,
    function () {
      var p = api("/api/admin/lead", { id: l.id, apagar: 1 });
      if (window.__ui) __ui.run(null, p, "Pedido apagado.");
      else p.then(load);
    }
  );
}
function cadastrarLead(l) {
  var p = api("/api/admin/paciente", {
    nome: l.nome,
    whatsapp: l.whatsapp,
    endereco: l.endereco,
    bairro: l.bairro
  }).then(function (r) {
    PS = r.id;
    return r;
  });
  if (window.__ui) __ui.run(null, p, "Paciente cadastrado. A ficha está em Pacientes.");
  else
    p.then(load).catch(function () {
      avisoErr("Não foi possível cadastrar.");
    });
}
function maisBtn(itens) {
  return window.__ui && __ui.moreBtn ? __ui.moreBtn(itens) : h("span");
}
function campo(t, i, dica) {
  return h(
    "label",
    { class: "fld" },
    [h("span", { class: "fl" }, t), i].concat(dica ? [h("small", { class: "fh" }, dica)] : [])
  );
}
var LT = {
  "Novo": ["Em contato", "Agendado", "Cancelado"],
  "Em contato": ["Novo", "Agendado", "Cancelado"],
  "Agendado": ["Concluído", "Não compareceu", "Cancelado"],
  "Concluído": [],
  "Cancelado": [],
  "Não compareceu": []
};
function ehPacote(l) {
  var k = l.pacote_id ? pkDe(l.pacote_id) : null;
  return !!(snapL(l) || (k && k.status));
}
function editarLead(l) {
  /* V30: em pedido de pacote, a situação só oferece as mudanças que a máquina de estados permite */
  var ops = ehPacote(l) ? [l.status].concat(LT[l.status] || []) : ST;
  var d = h("details", { class: "sol-ed" }),
    st = h(
      "select",
      0,
      ops.map(function (x) {
        return h("option", { value: x }, lb(x));
      })
    );
  st.value = l.status;
  var ag0 = quandoIso(l),
    ag = h("input", { type: "datetime-local", value: ag0 }),
    dl = h("input", {
      type: "number",
      min: "0",
      max: "500",
      step: "0.01",
      inputmode: "decimal",
      placeholder: "A combinar",
      value: Number(l.deslocamento) > 0 ? l.deslocamento : "",
      "aria-label": "Deslocamento em reais"
    }),
    nt = h("input", { placeholder: "Só você vê", value: l.notas || "", maxlength: "500" });
  var sv = h("button", { class: "s", type: "button" }, "Salvar alterações");
  sv.onclick = function () {
    var novo = st.value,
      dados = { status: novo, agendado: ag.value, notas: nt.value, deslocamento: dl.value };
    /* pedido com horário da agenda: mudar a data remarca o horário reservado (só se estiver aberto em Meus horários e livre) */
    if (l.hdia && ["Novo", "Em contato", "Agendado"].indexOf(l.status) > -1 && ag.value && ag.value !== ag0)
      dados.horario = ag.value.slice(0, 16);
    var go = function () {
      salvaLead(l, dados, sv, "Solicitação atualizada.");
    };
    if (novo !== l.status && AVISO[novo])
      pergunta(AVISO[novo][0], AVISO[novo][1](l), AVISO[novo][2], AVISO[novo][3], go);
    else go();
  };
  d.appendChild(h("summary", 0, "Editar pedido (situação, data, deslocamento, anotações)"));
  d.appendChild(
    h("div", { class: "sol-form" }, [
      campo("Situação", st),
      campo("Data e hora do atendimento", ag, l.hdia ? "Mudar a data remarca o horário na agenda." : ""),
      campo("Deslocamento (R$)", dl, "Valor combinado. Se mudar, a cobrança pendente do deslocamento muda junto."),
      campo("Anotações (só você vê)", nt)
    ])
  );
  d.appendChild(h("div", { class: "a" }, [sv, h("small", 0, "Nada muda até você clicar em Salvar alterações.")]));
  if (l.aceite)
    d.appendChild(h("small", { class: "sol-ac" }, "Aceitou a política de privacidade em " + dt(l.aceite) + "."));
  return d;
}
/* V38.1: mostra se quem pediu já é paciente e se já tem acesso à Área do Paciente (pelo cadastro ou pelo WhatsApp). */
function cadEl(pid, acesso) {
  return h(
    "div",
    { class: "sol-cad " + (acesso ? "ok" : pid ? "meio" : "novo") },
    acesso
      ? "✓ Já é paciente e tem acesso à Área do Paciente"
      : pid
        ? "Já é paciente · ainda sem acesso à Área do Paciente"
        : "Paciente novo · ainda não cadastrado"
  );
}
function cartao(l, o) {
  var fic = !!(o && o.ficha),
    cm = function () {
      confirmarModal(l, fic ? { ficha: true } : null);
    };
  var ativo = ["Novo", "Em contato", "Agendado"].indexOf(l.status) > -1,
    pid = pacDoLead(l),
    acesso = temAcesso(pid),
    q = quandoTx(l),
    acoes = [],
    mais = [];
  var bt = function (t, cls, fn, tit) {
    var b = h("button", { class: cls, type: "button" }, t);
    b.onclick = function () {
      fn(b);
    };
    if (tit) b.title = tit;
    return b;
  };
  if (l.status === "Novo" || l.status === "Em contato")
    acoes.push(
      acesso
        ? bt(
            "Confirmar atendimento",
            "s",
            cm,
            "O paciente já tem acesso à Área do Paciente: confirma o pedido e abre o WhatsApp com a mensagem pronta, sem novo convite."
          )
        : bt(
            "Confirmar e enviar acesso",
            "s",
            cm,
            "Confirma o pedido, cria a ficha se faltar, gera o acesso à Área do Paciente e abre o WhatsApp com a mensagem pronta."
          )
    );
  if (l.status === "Agendado") {
    if (!acesso)
      acoes.push(
        bt(
          "Enviar acesso",
          "s",
          cm,
          "Cria a ficha se faltar, gera o convite da Área do Paciente e abre o WhatsApp com a mensagem pronta."
        )
      );
    acoes.push(
      bt("Concluir atendimento", acesso ? "s" : "t", function (b) {
        mudar(l, "Concluído", b);
      })
    );
  }
  if (l.status === "Concluído")
    acoes.push(h("a", { class: "b", href: fa(l), target: "_blank", rel: "noopener" }, "Pedir avaliação"));
  acoes.push(h("a", { class: "b", href: fz(l), target: "_blank", rel: "noopener" }, "WhatsApp"));
  if (pid && !fic)
    acoes.push(
      bt(
        "Ficha do paciente",
        "t",
        function () {
          irFicha(pid);
        },
        "Abre a ficha: pacotes, cobranças, comprovantes e histórico."
      )
    );
  if (l.status === "Agendado" && iniMs(l) > Date.now()) {
    mais.push({
      t: "Lembrar pelo WhatsApp",
      f: function () {
        window.open(wl(l, lembreteTx(l)), "_blank", "noopener");
      }
    });
    mais.push({
      t: "Pôr na minha agenda (Google)",
      f: function () {
        window.open(gcal(l), "_blank", "noopener");
      }
    });
  }
  if (pid)
    mais.push({
      t: "Nova cobrança para este paciente",
      f: function () {
        __ui.novoLancModal(pid, { servico: l.servico });
      }
    });
  if (l.status === "Novo")
    mais.push({
      t: "Marcar como “Em contato”",
      f: function () {
        mudar(l, "Em contato");
      }
    });
  if (!pid)
    mais.push({
      t: ativo ? "Só cadastrar o paciente (sem confirmar)" : "Cadastrar paciente",
      f: function () {
        cadastrarLead(l);
      }
    });
  if (l.status === "Agendado")
    mais.push({
      t: "Registrar que não compareceu",
      danger: true,
      f: function () {
        mudar(l, "Não compareceu");
      }
    });
  if (ativo)
    mais.push({
      t: l.status === "Agendado" ? "Cancelar atendimento" : "Cancelar pedido",
      danger: true,
      f: function () {
        mudar(l, "Cancelado");
      }
    });
  mais.push({
    t: "Apagar pedido",
    danger: true,
    f: function () {
      apagarLead(l);
    }
  });
  var reserva =
    (l.status === "Novo" || l.status === "Em contato") && l.hdia && Number(l.reserva_expira) > 0
      ? " · reservado até " + dt(l.reserva_expira)
      : "";
  return h("div", { class: "l sol", "data-id": l.id }, [
    h("div", { class: "h" }, [
      h("div", { class: "sol-t" }, [
        h("b", 0, l.nome),
        h("span", { class: "chip " + (STC[l.status] || "") }, lb(l.status))
      ]),
      h("small", 0, "Pedido em " + dt(l.criado))
    ]),
    h("div", 0, fm(l.whatsapp) + " · " + nCom(l.servico) + (l.turno ? " · " + l.turno : "")),
    tecEl(l.servico),
    cadEl(pid, acesso),
    Number(l.pessoas) === 2
      ? h(
          "div",
          { class: "sol-2p" },
          "2 pessoas: " +
            l.nome.split(" ")[0] +
            " e " +
            (l.pessoa2 || "2ª pessoa") +
            " · " +
            brl(l.valor) +
            " + 1 deslocamento · cerca de 2 horas"
        )
      : "",
    pkLinha(l) ? h("div", { class: "sol-pk" }, pkLinha(l)) : "",
    h(
      "small",
      { class: "sol-end" },
      [l.endereco, l.bairro, "Origem: " + (l.origem || "não informada"), l.ref ? "Indicação: " + refn(l.ref) : ""]
        .filter(Boolean)
        .join(" · ")
    ),
    l.obs ? h("div", { class: "sol-obs" }, "“" + l.obs + "”") : "",
    h("div", { class: "sol-q" + (q ? "" : " vazio") }, q ? "Horário: " + q + reserva : "Sem horário marcado"),
    h("div", { class: "hzl" }, [h("b", 0, "Situação: "), faseA(l)]),
    l.status === "Agendado" && iniMs(l) > Date.now()
      ? (function (x) {
          return h("small", { class: "prox-l " + x[1] }, x[0]);
        })(lembreteSit(l))
      : h("span"),
    pgL(l),
    h("div", { class: "a" }, acoes.concat([maisBtn(mais)])),
    editarLead(l)
  ]);
}
function ordem(a, R) {
  var t = function (l) {
    return quandoIso(l) || "9999";
  };
  if (a === "resp")
    R.sort(function (x, y) {
      return x.criado - y.criado;
    });
  else if (a === "conf")
    R.sort(function (x, y) {
      return t(x) < t(y) ? -1 : t(x) > t(y) ? 1 : 0;
    });
  else
    R.sort(function (x, y) {
      return y.criado - x.criado;
    });
  return R;
}
function sol() {
  var s = $("s");
  s.textContent = "";
  s.appendChild(
    h("div", { class: "hd" }, [
      h("div", 0, [
        h("h1", 0, "Solicitações"),
        h("span", 0, "Pedidos de atendimento feitos pelo site e pela Área do Paciente.")
      ]),
      h(
        "button",
        {
          class: "t sm",
          type: "button",
          title: "Baixa uma planilha com todos os pedidos (contém dados pessoais)",
          onclick: csv
        },
        "Exportar planilha (CSV)"
      )
    ])
  );
  var q = h("input", {
    class: "srch",
    placeholder: "Buscar por nome ou WhatsApp",
    value: F.q,
    "aria-label": "Buscar por nome ou WhatsApp",
    oninput: function () {
      F.q = q.value;
      lista();
    }
  });
  s.appendChild(h("div", { class: "chips sol-abas", id: "sabas", role: "tablist", "aria-label": "Etapas" }));
  s.appendChild(
    h("div", { class: "f" }, [
      q,
      sel("sv", uniq("servico"), "Todos os serviços", "sv"),
      sel("bi", uniq("bairro"), "Todos os bairros", "bi")
    ])
  );
  s.appendChild(h("div", { id: "lst" }));
  lista();
}
function lista() {
  var box = $("lst");
  if (!box) return;
  box.textContent = "";
  var q = F.q.toLowerCase(),
    qd = q.replace(/\D/g, "");
  var base = D.leads.filter(function (l) {
    return (
      (!q || l.nome.toLowerCase().indexOf(q) > -1 || (qd && l.whatsapp.indexOf(qd) > -1)) &&
      (!F.sv || l.servico === F.sv) &&
      (!F.bi || l.bairro === F.bi)
    );
  });
  var A =
      ABAS.filter(function (a) {
        return a[0] === F.tab;
      })[0] || ABAS[0],
    ab = $("sabas");
  if (ab) {
    ab.textContent = "";
    ABAS.forEach(function (a) {
      var n = base.filter(function (l) {
        return a[2].indexOf(l.status) > -1;
      }).length;
      ab.appendChild(
        h(
          "button",
          {
            type: "button",
            role: "tab",
            class: "chipb" + (a === A ? " on" : ""),
            "aria-selected": a === A ? "true" : "false",
            onclick: function () {
              F.tab = a[0];
              lista();
            }
          },
          [a[1] + " ", h("i", 0, String(n))]
        )
      );
    });
  }
  var R = ordem(
    A[0],
    base.filter(function (l) {
      return A[2].indexOf(l.status) > -1;
    })
  );
  if (!R.length) {
    var v = VAZIO[A[0]];
    box.appendChild(
      h("div", { class: "l empty" }, [
        h("b", 0, v[0]),
        h("span", 0, q || F.sv || F.bi ? "Nada encontrado com essa busca ou filtro." : v[1])
      ])
    );
  }
  R.forEach(function (l) {
    box.appendChild(cartao(l));
  });
}
function csv() {
  pergunta(
    "Planilha com dados pessoais",
    "O arquivo exportado contém dados pessoais dos clientes (nome, telefone e endereço). Guarde em local privado e apague quando não precisar mais.",
    "Baixar planilha",
    false,
    csv2
  );
}
function csv2() {
  var c = [
      "Data",
      "Nome",
      "WhatsApp",
      "Endereço",
      "Bairro",
      "Serviço",
      "Turno",
      "Observações",
      "Status",
      "Agendado",
      "Anotações",
      "Origem",
      "Aceite da política",
      "Código de indicação"
    ],
    rows = [c].concat(
      D.leads.map(function (l) {
        return [
          dt(l.criado),
          l.nome,
          l.whatsapp,
          l.endereco,
          l.bairro,
          l.servico,
          l.turno,
          l.obs,
          l.status,
          l.agendado,
          l.notas,
          l.origem,
          l.aceite ? dt(l.aceite) : "",
          l.ref || ""
        ];
      })
    );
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
  var a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([t], { type: "text/csv;charset=utf-8" }));
  a.download = "solicitacoes.csv";
  a.click();
  if (window.__ui) __ui.toast("Planilha baixada.", "ok");
}

function aval() {
  var a = $("a");
  a.textContent = "";
  a.appendChild(
    h("div", { class: "l gcfg" }, [
      h("b", 0, "Avaliações no Google"),
      h(
        "small",
        0,
        D.google_avaliar
          ? "Link salvo: quem dá 4 ou 5 estrelas pela Área do Paciente é convidado a avaliar também no Google."
          : "Quando o perfil da empresa no Google estiver verificado, cole aqui o link de avaliação. Até lá, as avaliações ficam só no site."
      ),
      h("div", { class: "a" }, [
        h(
          "button",
          { class: "t", type: "button", onclick: googleModal },
          D.google_avaliar ? "Trocar link do Google" : "Colar link do Google"
        )
      ])
    ])
  );
  if (!D.reviews.length) a.appendChild(h("p", 0, "Nenhuma avaliação ainda."));
  D.reviews.forEach(function (r) {
    var s = "";
    for (var i = 0; i < r.nota; i++) s += "★";
    var act = function (x) {
      return function () {
        var p = api("/api/admin/review", { id: r.id, acao: x }),
          ok = {
            aprovar: "Avaliação publicada no site.",
            ocultar: "Avaliação ocultada do site.",
            apagar: "Avaliação apagada."
          }[x];
        if (window.__ui) __ui.run(null, p, ok);
        else p.then(load);
      };
    };
    var pub = function () {
        pergunta(
          "Publicar avaliação",
          "A avaliação de " +
            r.nome +
            " (" +
            r.nota +
            " " +
            (r.nota === 1 ? "estrela" : "estrelas") +
            ") vai aparecer no site, para qualquer pessoa ver.",
          "Publicar no site",
          false,
          act("aprovar")
        );
      },
      ocu = function () {
        pergunta(
          "Ocultar do site",
          "A avaliação de " + r.nome + " sai do site, mas continua guardada aqui. Você pode publicar de novo depois.",
          "Ocultar",
          false,
          act("ocultar")
        );
      };
    a.appendChild(
      h("div", { class: "l" }, [
        h("div", { class: "h" }, [
          h("b", 0, s + " " + r.nome),
          h("span", { class: "tag" }, r.aprovada ? "Publicada" : "Aguardando")
        ]),
        h("small", 0, (r.atendimento || "") + " · " + dt(r.criado)),
        h("p", 0, r.comentario || "(sem comentário)"),
        h("div", { class: "a" }, [
          r.aprovada
            ? h("button", { class: "t", onclick: ocu }, "Ocultar do site")
            : h("button", { class: "s", onclick: pub }, "Aprovar e publicar"),
          maisBtn([
            {
              t: "Apagar avaliação",
              danger: true,
              f: function () {
                pergunta(
                  "Apagar avaliação",
                  "Apagar a avaliação de " + r.nome + "? Ela sai do painel e do site. Esta ação não pode ser desfeita.",
                  "Apagar",
                  true,
                  act("apagar")
                );
              }
            }
          ])
        ])
      ])
    );
  });
}
function msgs() {
  var a = $("m");
  a.textContent = "";
  if (!D.mensagens.length) a.appendChild(h("p", 0, "Nenhuma mensagem ainda."));
  D.mensagens.forEach(function (r) {
    var d = r.contato.replace(/\D/g, ""),
      em = r.contato.indexOf("@") > 0,
      link = "";
    if (!em && d.length >= 10)
      link = h(
        "a",
        {
          class: "b",
          href:
            "https://wa.me/" +
            (d.indexOf("55") === 0 && d.length >= 12 ? d : "55" + d) +
            "?text=" +
            encodeURIComponent("Olá, " + r.nome.split(" ")[0] + "! Aqui é a Yasmim, recebi sua mensagem pelo site."),
          target: "_blank",
          rel: "noopener"
        },
        "WhatsApp"
      );
    else if (em)
      link = h(
        "a",
        { class: "b", style: "background:#1F2A17", href: "mailto:" + encodeURIComponent(r.contato.split("?")[0]) },
        "Responder por e-mail"
      );
    a.appendChild(
      h("div", { class: "l" }, [
        h("div", { class: "h" }, [h("b", 0, r.nome), h("span", { class: "tag" }, r.lida ? "Lida" : "Nova")]),
        h("small", 0, (!em && d.length >= 10 ? fm(d) : r.contato) + " · " + dt(r.criado)),
        h("p", 0, r.mensagem),
        h("div", { class: "a" }, [
          link,
          r.lida
            ? ""
            : h(
                "button",
                {
                  class: "s",
                  onclick: function () {
                    api("/api/admin/msg", { id: r.id, lida: 1 }).then(load);
                  }
                },
                "Marcar como lida"
              ),
          maisBtn([
            {
              t: "Apagar mensagem",
              danger: true,
              f: function () {
                pergunta(
                  "Apagar mensagem",
                  "Apagar a mensagem de " + r.nome + "? Esta ação não pode ser desfeita.",
                  "Apagar",
                  true,
                  function () {
                    api("/api/admin/msg", { id: r.id, apagar: 1 }).then(load);
                  }
                );
              }
            }
          ])
        ])
      ])
    );
  });
}
$("bootretry").onclick = function () {
  $("bootretry").hidden = true;
  $("bootmsg").textContent = "Verificando sua sessão…";
  load();
};
load();
var IDLE = null;
function idleReset() {
  clearTimeout(IDLE);
  IDLE = setTimeout(
    function () {
      if (LOGGED) {
        sair(true);
        $("err").className = "ok";
        $("err").textContent = "Sessão encerrada por inatividade. Entre novamente.";
      }
    },
    30 * 60 * 1000
  );
}
["click", "keydown", "touchstart", "mousemove", "scroll"].forEach(function (ev) {
  document.addEventListener(ev, idleReset, { passive: true });
});
idleReset();

/* V28.5: lembretes e ligações entre telas. */
function abaDe(st) {
  for (var i = 0; i < ABAS.length - 1; i++) if (ABAS[i][2].indexOf(st) > -1) return ABAS[i][0];
  return "todos";
}
function irPedido(l) {
  F.tab = abaDe(l.status);
  F.q = l.nome || "";
  F.sv = "";
  F.bi = "";
  if (window.__ui) __ui.abrirAba("s");
  sol();
  window.scrollTo(0, 0);
}
function irFicha(pid) {
  if (window.abrirFicha) abrirFicha(pid);
  else if (window.__ui) __ui.abrirAba("c");
}
function iniMs(l) {
  var a = l.hdia ? l.hdia + "T" + l.hhora : String(l.agendado || "");
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(a)) return 0;
  var t = Date.parse(a.slice(0, 16) + ":00-03:00");
  return isNaN(t) ? 0 : t;
}
function quandoCurto(l) {
  var t = iniMs(l);
  if (!t) return "";
  var d = l.hdia || String(l.agendado).slice(0, 10),
    hj = (D.agora_recife && D.agora_recife.dia) || D.hoje,
    am = new Date(Date.parse(hj + "T12:00:00Z") + 864e5).toISOString().slice(0, 10),
    h = l.hhora || String(l.agendado).slice(11, 16);
  return (d === hj ? "hoje" : d === am ? "amanhã" : d.split("-").reverse().slice(0, 2).join("/")) + " às " + h;
}
function lembreteTx(l) {
  return (
    "Olá, " +
    String(l.nome || "").split(" ")[0] +
    "! Passando para lembrar do seu atendimento" +
    (l.servico && !/informa/i.test(l.servico) ? " de " + nCom(l.servico) : "") +
    " " +
    quandoCurto(l) +
    ". Qualquer imprevisto, me avise por aqui. Até lá! – Yasmim"
  );
}
function gcal(l) {
  var t = iniMs(l);
  if (!t) return "";
  var u = function (x) {
    return new Date(x)
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  };
  return (
    "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" +
    encodeURIComponent("Atendimento: " + l.nome + (l.servico ? " – " + nCom(l.servico) : "")) +
    "&dates=" +
    u(t) +
    "/" +
    u(t + 36e5) +
    "&details=" +
    encodeURIComponent("WhatsApp: " + fm(l.whatsapp) + (l.notas ? "\nAnotações: " + l.notas : "")) +
    "&location=" +
    encodeURIComponent([l.endereco, l.bairro].filter(Boolean).join(" – "))
  );
}
function lembreteSit(l) {
  var t = iniMs(l),
    lb = Number(l.lembrete) || 0;
  if (!l.paciente_id) return ["Sem Área do Paciente: lembre pelo WhatsApp.", "attn"];
  if (lb === -2) return ["O lembrete automático não chegou ao celular: lembre pelo WhatsApp.", "attn"];
  if (lb > 0) return ["Lembrete automático enviado ✓", "ok"];
  if (t && t - Date.now() <= 26 * 36e5) return ["Lembrete automático sai em instantes.", "info"];
  return ["Lembrete automático: 1 dia antes.", "info"];
}
function proximos(pro) {
  var c = h("div", { class: "k prox" }),
    hd = h("div", { class: "prox-hd" }, [
      h("h3", 0, "Próximos atendimentos"),
      h(
        "button",
        { type: "button", class: "t sm", onclick: agendaCelular },
        D.agenda_link ? "Agenda no celular ✓" : "Pôr na agenda do celular"
      ),
      h("button", { type: "button", class: "t sm", onclick: avisosCelular }, "Avisos no celular"),
      h(
        "button",
        {
          type: "button",
          class: "t sm",
          onclick: function () {
            passkeysModal();
          }
        },
        "Entrar com digital"
      )
    ]);
  c.appendChild(hd);
  if (!pro.length) {
    c.appendChild(h("span", { class: "muted" }, "Nenhum atendimento confirmado com data."));
    return c;
  }
  pro.slice(0, 6).forEach(function (l) {
    var sit = lembreteSit(l),
      r = h("div", { class: "prox-it" });
    r.appendChild(
      h("div", { class: "prox-q" }, [
        h("strong", { class: "prox-d" }, quandoCurto(l) || dt(new Date(l.agendado).getTime())),
        h("span", 0, " · " + l.nome + (l.bairro ? " · " + l.bairro : ""))
      ])
    );
    r.appendChild(h("small", { class: "prox-l " + sit[1] }, sit[0]));
    var ac = h("div", { class: "prox-a" });
    ac.appendChild(
      h("a", { class: "t sm", href: wl(l, lembreteTx(l)), target: "_blank", rel: "noopener" }, "Lembrar pelo WhatsApp")
    );
    ac.appendChild(
      h(
        "button",
        {
          type: "button",
          class: "t sm",
          onclick: function () {
            irPedido(l);
          }
        },
        "Ver pedido"
      )
    );
    if (l.paciente_id)
      ac.appendChild(
        h(
          "button",
          {
            type: "button",
            class: "t sm",
            onclick: function () {
              irFicha(l.paciente_id);
            }
          },
          "Ficha"
        )
      );
    r.appendChild(ac);
    c.appendChild(r);
  });
  if (pro.length > 6)
    c.appendChild(
      h(
        "button",
        {
          type: "button",
          class: "t sm",
          onclick: function () {
            F.tab = "conf";
            F.q = "";
            __ui.abrirAba("s");
            sol();
          }
        },
        "Ver todos os confirmados (" + pro.length + ")"
      )
    );
  return c;
}
function agendaCelular() {
  var U = window.__ui;
  U.modal("Atendimentos na agenda do celular", function (bd, close) {
    var link = D.agenda_link || "";
    bd.appendChild(
      U.el(
        "p",
        "muted",
        "Seus atendimentos confirmados aparecem sozinhos na agenda do seu celular, com aviso 1 dia antes e 2 horas antes. Quando você confirma, remarca ou cancela no painel, a agenda acompanha."
      )
    );
    if (!link) {
      bd.appendChild(
        U.el(
          "p",
          "muted",
          "Clique em Criar meu link. Ele é secreto: quem tiver o link vê os nomes e endereços dos atendimentos, então não compartilhe."
        )
      );
      var a0 = U.actions(bd);
      a0.append(
        U.btn("Fechar", "t", close),
        U.btn("Criar meu link", "s", function () {
          var b = this;
          b.disabled = true;
          api("/api/admin/agenda-celular", { gerar: 1 })
            .then(function (r) {
              D.agenda_link = r.link;
              close();
              agendaCelular();
              load();
            })
            .catch(function (e) {
              b.disabled = false;
              U.toast(U.msgErr(e), "err");
            });
        })
      );
      return;
    }
    var w = link.replace(/^https:/, "webcal:"),
      g = "https://calendar.google.com/calendar/r?cid=" + encodeURIComponent(w);
    var box = U.el("div", "agc");
    box.append(
      U.el("b", "", "iPhone"),
      U.el("p", "muted", "Toque no botão abaixo pelo iPhone e confirme “Assinar”."),
      h("a", { class: "s sm", href: w }, "Adicionar no iPhone"),
      U.el("b", "", "Android / Google Agenda"),
      U.el(
        "p",
        "muted",
        "Abra pelo computador ou navegador, entre na sua conta Google e confirme “Adicionar”. O Google atualiza a cada algumas horas; o painel continua sendo o registro principal."
      ),
      h("a", { class: "s sm", href: g, target: "_blank", rel: "noopener" }, "Adicionar no Google Agenda"),
      U.el("b", "", "Ou copie o link"),
      (function () {
        var i = U.inp("text", link);
        i.readOnly = true;
        i.onclick = function () {
          i.select();
        };
        return i;
      })()
    );
    bd.appendChild(box);
    var ac = U.actions(bd);
    ac.append(
      U.btn("Copiar link", "t", function () {
        (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(
          function () {
            U.toast("Link copiado.");
          },
          function () {
            U.toast("Selecione o link e copie.", "err");
          }
        );
      }),
      U.btn("Trocar o link", "t", function () {
        close();
        U.ask(
          "Trocar o link?",
          "O link antigo para de funcionar e você precisará adicionar o novo no celular.",
          "Trocar link",
          false,
          function () {
            api("/api/admin/agenda-celular", { gerar: 1 })
              .then(function (r) {
                D.agenda_link = r.link;
                agendaCelular();
                load();
              })
              .catch(function (e) {
                U.toast(U.msgErr(e), "err");
              });
          }
        );
      }),
      U.btn("Desligar", "t", function () {
        close();
        U.ask(
          "Desligar a agenda no celular?",
          "Os atendimentos param de aparecer na agenda do celular.",
          "Desligar",
          true,
          function () {
            api("/api/admin/agenda-celular", { desligar: 1 })
              .then(function () {
                D.agenda_link = "";
                load();
                U.toast("Agenda no celular desligada.");
              })
              .catch(function (e) {
                U.toast(U.msgErr(e), "err");
              });
          }
        );
      }),
      U.btn("Fechar", "s", close)
    );
  });
}

/* V38: link de avaliação do Google (perfil da empresa) */
function googleModal() {
  var U = window.__ui;
  U.modal("Link de avaliação do Google", function (bd, close) {
    var i = U.inp("url", D.google_avaliar || "", "https://g.page/r/…/review");
    bd.append(
      h(
        "p",
        { class: "muted" },
        "No perfil da empresa no Google, toque em “Pedir avaliações” e copie o link. Cole aqui. Para desligar, apague o campo e salve."
      ),
      U.fld("Link", i)
    );
    var a = U.actions(bd);
    a.append(
      U.btn("Cancelar", "t", close),
      U.btn("Salvar", "s", function () {
        U.run(
          this,
          api("/api/admin/google", { url: i.value.trim() }),
          i.value.trim() ? "Link do Google salvo." : "Link do Google removido."
        ).then(function (x) {
          if (x) close();
        });
      })
    );
  });
}

/* V61: notificações no celular da Yasmim (pedido novo, comprovante, mensagem, lista de espera). */
function avisosCelular() {
  var U = window.__ui;
  U.modal("Avisos no celular", function (bd, close) {
    bd.appendChild(
      U.el(
        "p",
        "muted",
        "Receba no celular, na hora, quando chegar um pedido novo, um comprovante de pagamento, uma mensagem pelo site ou alguém entrar na lista de espera. Ao tocar no aviso, o painel abre."
      )
    );
    var t = U.el("p", "muted", ""),
      a = U.actions(bd);
    bd.insertBefore(t, a);
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent),
      standalone =
        (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      t.textContent =
        ios && !standalone
          ? "No iPhone: abra o painel no Safari, toque em Compartilhar e em “Adicionar à Tela de Início”. Depois abra o painel pelo ícone criado e ative aqui."
          : "Este navegador não permite notificações. Abra o painel no Chrome (Android) ou pelo ícone na tela de início (iPhone).";
      a.append(U.btn("Fechar", "t", close));
      return;
    }
    if (Notification.permission === "denied") {
      t.textContent =
        "As notificações estão bloqueadas para este site nas configurações do navegador. Libere lá e tente de novo.";
      a.append(U.btn("Fechar", "t", close));
      return;
    }
    function chave(b64) {
      var p = "=".repeat((4 - (b64.length % 4)) % 4),
        r = atob((b64 + p).replace(/-/g, "+").replace(/_/g, "/")),
        u = new Uint8Array(r.length);
      for (var i = 0; i < r.length; i++) u[i] = r.charCodeAt(i);
      return u;
    }
    var bt = U.btn("Ativar neste celular", "s", null);
    a.append(U.btn("Fechar", "t", close), bt);
    t.textContent = "Verificando este aparelho…";
    bt.disabled = true;
    navigator.serviceWorker
      .register("/sw-admin.js", { scope: "/admin" })
      .then(function (reg) {
        return reg.pushManager.getSubscription().then(function (sub) {
          function estado(on) {
            bt.textContent = on ? "Desativar neste celular" : "Ativar neste celular";
            bt.className = on ? "t" : "s";
            t.textContent = on
              ? "Ativado neste aparelho ✓. O aviso mostra só um resumo (primeiro nome e o que chegou); os detalhes ficam no painel, protegidos pela sua senha."
              : "Toque em Ativar e permita as notificações quando o celular perguntar.";
            bt.disabled = false;
          }
          estado(!!sub);
          bt.onclick = function () {
            bt.disabled = true;
            if (sub) {
              var ep = sub.endpoint;
              sub
                .unsubscribe()
                .then(function () {
                  return api("/api/admin/push", { endpoint: ep, ativo: false });
                })
                .then(function () {
                  sub = null;
                  estado(false);
                  U.toast("Avisos desativados neste celular.");
                })
                .catch(function (e) {
                  bt.disabled = false;
                  U.toast(U.msgErr(e), "err");
                });
              return;
            }
            Notification.requestPermission().then(function (pm) {
              if (pm !== "granted") {
                t.textContent = "Permissão não concedida. Você pode ativar depois.";
                bt.disabled = false;
                return;
              }
              return api("/api/admin/push")
                .then(function (k) {
                  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave(k.chave) });
                })
                .then(function (s2) {
                  sub = s2;
                  return api("/api/admin/push", { endpoint: s2.endpoint, ativo: true });
                })
                .then(function () {
                  estado(true);
                  U.toast("Avisos ativados neste celular.");
                })
                .catch(function (e) {
                  bt.disabled = false;
                  t.textContent = "Não foi possível ativar agora. Tente de novo.";
                  U.toast(U.msgErr(e), "err");
                });
            });
          };
        });
      })
      .catch(function () {
        t.textContent = "Não foi possível preparar os avisos neste navegador.";
      });
  });
}

/* V64: destaque no topo do Início enquanto este aparelho não recebe os avisos. "Agora não" esconde por 7 dias. */
function avisosDestaque(box) {
  try {
    var ate = Number(localStorage.getItem("ya_avcel_depois") || 0);
    if (ate > Date.now()) return;
  } catch (e) {}
  if (typeof Notification !== "undefined" && Notification.permission === "denied") return;
  function mostra() {
    box.textContent = "";
    box.appendChild(
      h("div", { class: "av-cel-tx" }, [
        h("b", 0, "Receba os pedidos no celular"),
        h(
          "span",
          0,
          "Pedido novo, comprovante, mensagem e lista de espera chegam como notificação, sem abrir o painel."
        )
      ])
    );
    box.appendChild(
      h("div", { class: "av-cel-ac" }, [
        h("button", { type: "button", class: "s sm", onclick: avisosCelular }, "Ativar avisos"),
        h(
          "button",
          {
            type: "button",
            class: "t sm",
            onclick: function () {
              try {
                localStorage.setItem("ya_avcel_depois", String(Date.now() + 7 * 864e5));
              } catch (e) {}
              box.hidden = true;
            }
          },
          "Agora não"
        )
      ])
    );
    box.hidden = false;
  }
  if (!("serviceWorker" in navigator)) return mostra();
  navigator.serviceWorker
    .getRegistration("/admin")
    .then(function (reg) {
      return reg && reg.pushManager ? reg.pushManager.getSubscription() : null;
    })
    .then(function (sub) {
      if (!sub) mostra();
    })
    .catch(mostra);
}

/* V65: passkeys do painel (entrar com digital, rosto ou PIN do aparelho, sem digitar a senha). */
function pkErro(e) {
  var m = e && e.message;
  if (m === "passkey_ja_cadastrada") return "Este aparelho já tem uma passkey do painel.";
  if (m === "limite_de_passkeys") return "Limite de 10 passkeys. Remova uma antiga antes.";
  if (m === "senha_necessaria") return "Digite a senha do painel para criar a passkey.";
  if (m === "senha_incorreta") return "Senha incorreta. Nada foi criado.";
  if (m === "muitas_tentativas") return "Muitas tentativas. Espere 15 minutos.";
  if (m === "sem_suporte") return "Este navegador não permite passkey. Use o Chrome, o Safari ou o Edge atualizados.";
  return "Não foi possível criar a passkey. Tente de novo.";
}
function passkeysModal(aoMudar) {
  var U = window.__ui;
  U.modal("Entrar com digital ou rosto (passkey)", function (bd, close) {
    bd.appendChild(
      U.el(
        "p",
        "muted",
        "Com a passkey você entra no painel usando a digital, o rosto ou o PIN deste aparelho, sem digitar a senha. Ela fica guardada só no aparelho (ou na sua conta Google/Apple) e não funciona em sites falsos. A senha continua valendo."
      )
    );
    var ls = U.el("div", "ps-lista"),
      t = U.el("p", "muted", ""),
      sn = U.inp("password", "", "Senha do painel", { autocomplete: "current-password", maxlength: 128 }),
      a = U.actions(bd);
    bd.insertBefore(ls, a);
    bd.insertBefore(U.fld("Para criar, confirme a senha do painel", sn), a);
    bd.insertBefore(t, a);
    var bt = U.btn("Criar passkey neste aparelho", "s", null);
    a.append(U.btn("Fechar", "t", close), bt);
    function lista() {
      ls.textContent = "Carregando…";
      return YAPK.lista("admin")
        .then(function (r) {
          ls.textContent = "";
          if (!r.passkeys.length) {
            ls.appendChild(U.el("p", "muted", "Nenhuma passkey criada ainda."));
            return;
          }
          r.passkeys.forEach(function (k) {
            var li = U.el("div", "ps-item");
            li.append(
              U.el(
                "span",
                "",
                k.nome +
                  " · criada em " +
                  U.dstr(k.criado) +
                  (k.ultimo ? " · último uso " + U.dstr(k.ultimo) : " · ainda não usada")
              ),
              U.btn("Remover", "t sm", function () {
                U.confirma({
                  titulo: "Remover esta passkey?",
                  texto: "Este aparelho volta a entrar só com a senha.",
                  ok: "Remover",
                  perigo: true
                }).then(function (ok) {
                  if (!ok) return;
                  YAPK.remover("admin", k.id)
                    .then(function () {
                      U.toast("Passkey removida.");
                      lista();
                      if (aoMudar) aoMudar();
                    })
                    .catch(function () {
                      U.toast("Não foi possível remover. Tente de novo.", "err");
                    });
                });
              })
            );
            ls.appendChild(li);
          });
        })
        .catch(function () {
          ls.textContent = "Não foi possível carregar a lista.";
        });
    }
    lista();
    if (!YAPK.existe()) {
      bt.disabled = true;
      t.textContent = "Este navegador não permite passkey. Use o Chrome, o Safari ou o Edge atualizados.";
      return;
    }
    bt.onclick = function () {
      if (!sn.value) {
        t.textContent = "Digite a senha do painel para criar a passkey.";
        sn.focus();
        return;
      }
      bt.disabled = true;
      t.textContent = "Siga o que aparecer no aparelho (digital, rosto ou PIN)…";
      YAPK.criar("admin", YAPK.aparelho(), sn.value)
        .then(function () {
          sn.value = "";
          t.textContent = "Pronto ✓. Na próxima vez, toque em “Entrar com passkey” na tela de entrada.";
          U.toast("Passkey criada.");
          try {
            localStorage.setItem("ya_pk_admin", "1");
          } catch (e) {}
          lista();
          if (aoMudar) aoMudar();
        })
        .catch(function (e) {
          t.textContent = e && e.cancelado ? "Cancelado. Nada foi criado." : pkErro(e);
        })
        .then(function () {
          bt.disabled = false;
        });
    };
  });
}
/* Destaque no Início para quem ainda não criou passkey neste aparelho. "Agora não" esconde por 30 dias. */
function passkeyDestaque(box) {
  if (!window.YAPK) return;
  try {
    if (localStorage.getItem("ya_pk_admin") === "1") return;
    if (Number(localStorage.getItem("ya_pk_depois") || 0) > Date.now()) return;
  } catch (e) {}
  YAPK.suportado().then(function (ok) {
    if (!ok) return;
    box.textContent = "";
    box.append(
      h("div", { class: "av-cel-tx" }, [
        h("b", 0, "Entre com a digital ou o rosto"),
        h("span", 0, "Crie uma passkey neste aparelho e entre no painel sem digitar a senha. É mais seguro.")
      ]),
      h("div", { class: "av-cel-ac" }, [
        h(
          "button",
          {
            type: "button",
            class: "s sm",
            onclick: function () {
              passkeysModal(function () {
                box.hidden = true;
              });
            }
          },
          "Criar passkey"
        ),
        h(
          "button",
          {
            type: "button",
            class: "t sm",
            onclick: function () {
              try {
                localStorage.setItem("ya_pk_depois", String(Date.now() + 30 * 864e5));
              } catch (e) {}
              box.hidden = true;
            }
          },
          "Agora não"
        )
      ])
    );
    box.hidden = false;
  });
}
/* Tela de entrada: botão "Entrar com passkey". */
(function () {
  var w = $("pkw"),
    b = $("pkb");
  if (!w || !b || !window.YAPK || !YAPK.existe()) return;
  w.hidden = false;
  b.onclick = function () {
    var er = $("err");
    er.className = "";
    er.textContent = "";
    b.disabled = true;
    YAPK.entrar("admin", { manter: $("lm").checked })
      .then(function () {
        try {
          localStorage.setItem("ya_pk_admin", "1");
        } catch (e) {}
        return load();
      })
      .catch(function (e) {
        var m = e && e.message;
        if (e && e.cancelado) return;
        er.textContent =
          m === "passkey_desconhecida" || m === "passkey_senha_trocada"
            ? "Essa passkey não vale mais (a senha mudou ou ela foi removida). Entre com a senha e crie outra."
            : m === "muitas_tentativas"
              ? "Muitas tentativas. Aguarde um minuto e tente de novo."
              : "Não foi possível entrar com a passkey. Tente de novo ou use a senha.";
      })
      .then(function () {
        b.disabled = false;
      });
  };
})();
