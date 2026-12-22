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
