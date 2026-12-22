var NCOM = {
    "Massagem relaxante + Ventosaterapia": "Relaxamento Terapêutico",
    "Liberação miofascial + Ventosaterapia": "Alívio e Recuperação",
    "Ventosa + Liberação + Dry needling": "Recuperação Integrada"
  },
  nCom = function (s) {
    return NCOM[s] || s || "";
  },
  descTxt = function (d) {
    d = String(d || "");
    Object.keys(NCOM).forEach(function (k) {
      d = d.split(k).join(NCOM[k]);
    });
    return d;
  };
var svcB = function (sv) {
  var d = el("div", "svc2");
  d.appendChild(el("b", "", nCom(sv)));
  if (NCOM[sv]) d.appendChild(el("small", "tec", sv));
  return d;
};
var pl = function (n, um, varios) {
  n = Number(n) || 0;
  return n + " " + (n === 1 ? um : varios);
};
var maisMenu = function (itens) {
  var d = document.createElement("details");
  d.className = "pk-mais";
  var sm = document.createElement("summary");
  sm.setAttribute("aria-label", "Mais ações do pacote");
  sm.title = "Mais ações";
  sm.textContent = "⋯";
  var box = document.createElement("div");
  box.className = "pk-mais-box";
  itens.forEach(function (b) {
    b.addEventListener("click", function () {
      d.open = false;
    });
    box.appendChild(b);
  });
  d.append(sm, box);
  document.addEventListener("click", function (e) {
    if (d.open && !d.contains(e.target)) d.open = false;
  });
  return d;
};
var $ = function (id) {
    return document.getElementById(id);
  },
  token = new URL(location.href).searchParams.get("ativar") || "",
  RENOVAR = String(new URL(location.href).searchParams.get("renovar") || "").slice(0, 40),
  PRESEL = "",
  PRESVC = "",
  DATA = null;
if (RENOVAR) history.replaceState({}, "", location.pathname + (token ? "?ativar=" + encodeURIComponent(token) : ""));
function toast(t, tipo) {
  if (window.YAUI) return YAUI.toast(t, tipo || "ok");
  var o = document.getElementById("toastYa");
  if (o) o.remove();
  var d = document.createElement("div");
  d.id = "toastYa";
  d.setAttribute("role", "status");
  d.textContent = t;
  d.style.cssText =
    "position:fixed;left:50%;bottom:20px;transform:translateX(-50%);max-width:min(560px,92vw);background:#202B1B;color:#fff;padding:14px 18px;border-radius:10px;z-index:50;font-size:15px;line-height:1.4";
  document.body.appendChild(d);
  setTimeout(function () {
    d.remove();
  }, 12000);
}
/* V44: confirmação com a janela do site (sem a caixa do navegador) */
function pergunta(o) {
  return window.YAUI ? YAUI.confirmar(o) : Promise.resolve(window.confirm(o.texto));
}
function msg(el, text, type) {
  el.textContent = text;
  el.className = "msg " + (type || "");
  el.classList.remove("hidden");
}
function req(path, data) {
  return fetch(path, {
    method: data ? "POST" : "GET",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: data ? JSON.stringify(data) : undefined
  }).then(function (r) {
    return r
      .json()
      .catch(function () {
        return { erro: "resposta_invalida" };
      })
      .then(function (x) {
        if (!r.ok) {
          var e = new Error(x.erro || "Não foi possível concluir a operação.");
          e.status = r.status;
          e.data = x;
          throw e;
        }
        return x;
      });
  });
}
function upload(path, form) {
  return fetch(path, { method: "POST", credentials: "same-origin", body: form }).then(function (r) {
    return r
      .json()
      .catch(function () {
        return { erro: "resposta_invalida" };
      })
      .then(function (x) {
        if (!r.ok) throw new Error(x.erro || "Não foi possível enviar o arquivo.");
        return x;
      });
  });
}
function money(v) {
  return "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function date(v) {
  if (!v) return "Data não informada";
  var s = String(v);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4);
  var d = new Date(s);
  return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString("pt-BR");
}
function el(tag, cls, text) {
  var n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined && text !== null) n.textContent = String(text);
  return n;
}
function button(text, cls, fn) {
  var b = el("button", "btn " + (cls || ""), text);
  b.type = "button";
  b.addEventListener("click", fn);
  return b;
}
function card(title, sub) {
  var c = el("section", "card"),
    h = el("div", "card-head"),
    t = el("h3", "", title);
  h.appendChild(t);
  c.appendChild(h);
  if (sub) c.appendChild(el("p", "muted", sub));
  return c;
}
function statusClass(s) {
  return s === "Agendado" || s === "Concluído"
    ? "ok"
    : s === "Cancelado" || s === "Não compareceu"
      ? "cancel"
      : "wait";
}
