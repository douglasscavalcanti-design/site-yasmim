/* V34: um único pedido por mês, compartilhado entre o calendário e o "próximo horário livre" do topo */
/* V38: com "2 pessoas", pede ao servidor só os horários com 2 horas livres */
window.YA_AG_MES =
  window.YA_AG_MES ||
  (function () {
    var c = {};
    return function (k0, novo) {
      var dois = window.YA_PESSOAS === 2,
        k = k0 + (dois ? "|2" : "");
      if (novo || !c[k])
        c[k] = fetch("/api/agenda?mes=" + k0 + (dois ? "&pessoas=2" : ""), { cache: "no-store" })
          .then(function (r) {
            return r.ok ? r.json() : null;
          })
          .catch(function () {
            delete c[k];
            return null;
          });
      return c[k];
    };
  })();
/* Agenda pública: mostra só os horários que a Yasmim abriu. O servidor decide o que está livre. */
(function () {
  var box = document.getElementById("agbox"),
    f = document.getElementById("fl");
  if (!box || !f) return;
  var cal = document.getElementById("agc"),
    lst = document.getElementById("ags"),
    res = document.getElementById("agr"),
    tit = document.getElementById("agt"),
    prev = document.getElementById("agp"),
    next = document.getElementById("agn"),
    tn = document.getElementById("tnb"),
    tnr = f.querySelector("input[name=tn]");
  var MESES = [
      "janeiro",
      "fevereiro",
      "março",
      "abril",
      "maio",
      "junho",
      "julho",
      "agosto",
      "setembro",
      "outubro",
      "novembro",
      "dezembro"
    ],
    DS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  var hoje = new Date(),
    cur = { a: hoje.getFullYear(), m: hoje.getMonth() },
    dados = {},
    sel = "",
    selDia = "",
    temAlgum = false,
    vazio = false;
  function z(n) {
    return n < 10 ? "0" + n : "" + n;
  }
  function chave(a, m) {
    return a + "-" + z(m + 1);
  }
  function fmtDia(d) {
    var p = d.split("-"),
      dt = new Date(+p[0], +p[1] - 1, +p[2]);
    return DS[dt.getDay()] + ", " + +p[2] + " de " + MESES[+p[1] - 1];
  }
  function define(v) {
    sel = v;
    window.YA_HORARIO = v;
    if (tnr) tnr.required = !v;
    if (res)
      res.textContent = v
        ? "Horário escolhido: " +
          fmtDia(v.slice(0, 10)) +
          ", às " +
          v.slice(11) +
          ". O horário fica reservado até a Yasmim confirmar."
        : "";
  }
  window.YA_AGENDA_LIMPAR = function () {
    define("");
    selDia = "";
    desenha();
    carrega(true);
  };
  /* V44: enquanto os horários do mês chegam, o calendário mostra blocos "carregando" no mesmo formato */
  function esqueleto() {
    var topo = box.querySelector(".ag-top"),
      hint = document.getElementById("agh"),
      i;
    box.hidden = false;
    if (topo) topo.hidden = false;
    cal.hidden = false;
    tit.textContent = MESES[cur.m] + " de " + cur.a;
    cal.textContent = "";
    cal.setAttribute("aria-busy", "true");
    DS.forEach(function (d) {
      var s = document.createElement("span");
      s.className = "ag-h";
      s.textContent = d;
      cal.appendChild(s);
    });
    for (i = 0; i < 35; i++) {
      var b = document.createElement("span");
      b.className = "ag-sk";
      b.setAttribute("aria-hidden", "true");
      cal.appendChild(b);
    }
    lst.textContent = "";
    if (hint) hint.textContent = "Carregando os horários…";
  }
  function carrega(forcar) {
    var k = chave(cur.a, cur.m);
    if (dados[k] && !forcar) {
      desenha();
      return;
    }
    if (!dados[k]) esqueleto();
    window
      .YA_AG_MES(k, !!forcar)
      .then(function (d) {
        cal.removeAttribute("aria-busy");
        if (!d) {
          if (!temAlgum && !sel) box.hidden = true;
          else desenha();
          return;
        }
        dados[k] = d.dias || {};
        if (Object.keys(dados[k]).length) temAlgum = true;
        desenha();
      })
      .catch(function () {});
  }
  function turnoDe(h) {
    var n = +h.slice(0, 2);
    return n < 12 ? "Manhã" : n < 18 ? "Tarde" : "Noite";
  }
  function desenha() {
    var topo = box.querySelector(".ag-top"),
      hint = document.getElementById("agh");
    if (!temAlgum && !sel) {
      if (tnr) tnr.required = true;
      if (!vazio) {
        box.hidden = true;
        return;
      }
      box.hidden = false;
      topo.hidden = true;
      cal.hidden = true;
      lst.textContent = "";
      hint.textContent =
        "No momento não há horários abertos para reservar pelo site. Escolha o turno abaixo e a Yasmim combina o horário com você pelo WhatsApp.";
      return;
    }
    box.hidden = false;
    topo.hidden = false;
    cal.hidden = false;
    if (tn && tn.firstElementChild)
      tn.firstElementChild.textContent = "Nenhum horário serve? Informe o turno de preferência";
    hint.textContent = "Só os dias com horário aberto podem ser escolhidos.";
    var k = chave(cur.a, cur.m),
      dias = dados[k] || {};
    tit.textContent = MESES[cur.m] + " de " + cur.a;
    cal.textContent = "";
    DS.forEach(function (d) {
      var s = document.createElement("span");
      s.className = "ag-h";
      s.textContent = d;
      cal.appendChild(s);
    });
    var p = new Date(cur.a, cur.m, 1).getDay(),
      n = new Date(cur.a, cur.m + 1, 0).getDate(),
      i;
    for (i = 0; i < p; i++) cal.appendChild(document.createElement("span"));
    for (i = 1; i <= n; i++) {
      (function (d) {
        var key = k + "-" + z(d),
          b = document.createElement("button");
        b.type = "button";
        b.textContent = d;
        if (dias[key]) {
          b.className = "ag-d" + (selDia === key ? " on" : "");
          b.setAttribute("aria-label", fmtDia(key) + ", com horários");
          b.onclick = function () {
            selDia = key;
            define("");
            desenha();
          };
        } else {
          b.className = "ag-x";
          b.disabled = true;
          b.setAttribute("aria-label", fmtDia(k + "-" + z(d)) + ", sem horário");
        }
        cal.appendChild(b);
      })(i);
    }
    lst.textContent = "";
    if (selDia && dias[selDia]) {
      var h = document.createElement("p");
      h.className = "ag-t";
      h.textContent = "Horários de " + fmtDia(selDia);
      lst.appendChild(h);
      ["Manhã", "Tarde", "Noite"].forEach(function (t) {
        var hs = dias[selDia].filter(function (x) {
          return turnoDe(x) === t;
        });
        if (!hs.length) return;
        var l = document.createElement("p");
        l.className = "ag-s";
        l.textContent = t;
        lst.appendChild(l);
        var w = document.createElement("div");
        w.className = "ag-w";
        hs.forEach(function (x) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "ag-hr" + (sel === selDia + "T" + x ? " on" : "");
          b.textContent = x;
          b.onclick = function () {
            define(selDia + "T" + x);
            desenha();
          };
          w.appendChild(b);
        });
        lst.appendChild(w);
      });
    }
    var agora = new Date(),
      antes = cur.a === agora.getFullYear() && cur.m <= agora.getMonth();
    prev.disabled = antes;
  }
  prev.onclick = function () {
    cur.m--;
    if (cur.m < 0) {
      cur.m = 11;
      cur.a--;
    }
    carrega();
  };
  next.onclick = function () {
    cur.m++;
    if (cur.m > 11) {
      cur.m = 0;
      cur.a++;
    }
    carrega();
  };
  /* procura o primeiro mês com horário nos próximos 3 meses */
  var tent = 0;
  (function busca() {
    var k = chave(cur.a, cur.m);
    window
      .YA_AG_MES(k)
      .then(function (d) {
        if (!d) return;
        dados[k] = d.dias || {};
        if (Object.keys(dados[k]).length) {
          temAlgum = true;
          desenha();
          return;
        }
        if (++tent < 3) {
          cur.m++;
          if (cur.m > 11) {
            cur.m = 0;
            cur.a++;
          }
          busca();
        } else {
          cur.a = hoje.getFullYear();
          cur.m = hoje.getMonth();
          vazio = true;
          desenha();
        }
      })
      .catch(function () {});
  })();
  window.YA_AGENDA_RECARREGAR = function () {
    dados = {};
    define("");
    selDia = "";
    carrega(true);
  };
  /* usado pelo "Próximo horário livre" do topo: já deixa o horário escolhido */
  window.YA_AGENDA_ESCOLHER = function (v) {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return;
    cur = { a: +v.slice(0, 4), m: +v.slice(5, 7) - 1 };
    selDia = v.slice(0, 10);
    temAlgum = true;
    define(v);
    carrega();
  };
})();
