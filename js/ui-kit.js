/* V44: peças de interface do painel e da Área do Paciente.
   - YAUI.toast(mensagem, tipo)      aviso rápido no canto ("ok", "err" ou "info")
   - YAUI.confirmar({...})           janela de confirmação para ações delicadas (devolve uma Promise true/false)
   - YAUI.mostrarTexto({...})        janela com um texto para copiar (quando o navegador bloqueia o WhatsApp)
   - YAUI.esqueleto(alvo, receita)   blocos cinza "carregando" no formato da tela
   Tudo com textContent (nada de HTML vindo de dados) e sem script inline, por causa da CSP. */
(function () {
  "use strict";
  var reduz = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function el(t, c, x) {
    var e = document.createElement(t);
    if (c) e.className = c;
    if (x != null) e.textContent = x;
    return e;
  }

  /* ---------- aviso rápido (toast) ---------- */
  var pilha = null;
  function caixa() {
    if (pilha && document.body.contains(pilha)) return pilha;
    pilha = el("div", "yt-pilha");
    pilha.setAttribute("role", "region");
    pilha.setAttribute("aria-label", "Avisos");
    document.body.appendChild(pilha);
    return pilha;
  }
  function toast(msg, tipo, op) {
    op = op || {};
    tipo = tipo === "err" || tipo === "erro" ? "err" : tipo === "ok" ? "ok" : "info";
    var b = caixa(),
      txt = String(msg == null ? "" : msg);
    while (b.children.length >= 3) b.removeChild(b.firstChild);
    var t = el("div", "yt yt-" + tipo);
    t.setAttribute("role", tipo === "err" ? "alert" : "status");
    var ic = el("span", "yt-ic", tipo === "ok" ? "✓" : tipo === "err" ? "!" : "i");
    ic.setAttribute("aria-hidden", "true");
    var x = el("button", "yt-x", "×");
    x.type = "button";
    x.setAttribute("aria-label", "Fechar aviso");
    t.appendChild(ic);
    t.appendChild(el("span", "yt-tx", txt));
    t.appendChild(x);
    b.appendChild(t);
    var resta = op.duracao || Math.min(12000, Math.max(tipo === "err" ? 7000 : 4200, txt.length * 55)),
      ini = 0,
      tm = 0;
    function sai() {
      clearTimeout(tm);
      if (t.classList.contains("yt-sai")) return;
      t.classList.add("yt-sai");
      setTimeout(
        function () {
          if (t.parentNode) t.parentNode.removeChild(t);
        },
        reduz ? 0 : 220
      );
    }
    function liga() {
      ini = Date.now();
      tm = setTimeout(sai, resta);
    }
    function pausa() {
      clearTimeout(tm);
      resta -= Date.now() - ini;
    }
    t.addEventListener("mouseenter", pausa);
    t.addEventListener("mouseleave", liga);
    t.addEventListener("focusin", pausa);
    t.addEventListener("focusout", liga);
    x.onclick = sai;
    liga();
    return t;
  }

  /* ---------- janela de confirmação ---------- */
  var seq = 0;
  function janela(o, montar) {
    return new Promise(function (res) {
      var antes = document.activeElement,
        id = "yc" + ++seq;
      var fundo = el("div", "yc-fundo"),
        bx = el("div", "yc" + (o.perigo ? " yc-perigo" : ""));
      bx.setAttribute("role", o.papel || "alertdialog");
      bx.setAttribute("aria-modal", "true");
      bx.setAttribute("aria-labelledby", id + "t");
      bx.setAttribute("aria-describedby", id + "d");
      var h = el("h2", "yc-t", o.titulo || "Confirmar");
      h.id = id + "t";
      var d = el("div", "yc-d");
      d.id = id + "d";
      var ac = el("div", "yc-ac");
      bx.appendChild(h);
      bx.appendChild(d);
      bx.appendChild(ac);
      fundo.appendChild(bx);
      document.body.appendChild(fundo);
      document.body.classList.add("yc-trava");
      var feito = false;
      function fecha(v) {
        if (feito) return;
        feito = true;
        document.removeEventListener("keydown", tecla, true);
        if (fundo.parentNode) fundo.parentNode.removeChild(fundo);
        if (!document.querySelector(".yc-fundo")) document.body.classList.remove("yc-trava");
        try {
          if (antes && antes.focus && document.body.contains(antes)) antes.focus();
        } catch (e) {}
        res(v);
      }
      function focaveis() {
        return [].filter.call(bx.querySelectorAll("button,textarea,input,select,a[href]"), function (e) {
          return !e.disabled && e.offsetParent !== null;
        });
      }
      function tecla(e) {
        var todas = document.querySelectorAll(".yc-fundo");
        if (todas[todas.length - 1] !== fundo) return;
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopImmediatePropagation();
          fecha(false);
          return;
        }
        if (e.key === "Tab") {
          var f = focaveis();
          if (!f.length) return;
          var i = f.indexOf(document.activeElement);
          e.preventDefault();
          f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
        }
      }
      document.addEventListener("keydown", tecla, true);
      fundo.addEventListener("mousedown", function (e) {
        if (e.target === fundo) fecha(false);
      });
      var foco = montar(d, ac, fecha);
      setTimeout(function () {
        (foco || focaveis()[0] || bx).focus();
      }, 20);
    });
  }
  function confirmar(o) {
    o = o || {};
    return janela(o, function (d, ac, fecha) {
      if (o.texto) d.appendChild(el("p", "yc-tx", o.texto));
      var itens = (o.itens || []).filter(function (i) {
        return i && i[1] != null && i[1] !== "";
      });
      if (itens.length) {
        var dl = el("dl", "yc-res");
        itens.forEach(function (i) {
          var r = el("div", "yc-li");
          r.appendChild(el("dt", "", i[0]));
          r.appendChild(el("dd", "", String(i[1])));
          dl.appendChild(r);
        });
        d.appendChild(dl);
      }
      if (o.nota) d.appendChild(el("p", "yc-nota", o.nota));
      var nao = el("button", "yc-nao", o.cancelar || "Voltar"),
        sim = el("button", "yc-sim", o.ok || "Confirmar");
      nao.type = sim.type = "button";
      ac.appendChild(nao);
      ac.appendChild(sim);
      nao.onclick = function () {
        fecha(false);
      };
      sim.onclick = function () {
        sim.disabled = nao.disabled = true;
        fecha(true);
        if (typeof o.aoConfirmar === "function") o.aoConfirmar();
      };
      /* ações com dinheiro ou que apagam algo começam com o foco em "Voltar" (um Enter sem querer não confirma) */
      return o.perigo || o.focoVoltar ? nao : sim;
    });
  }
  function mostrarTexto(o) {
    o = o || {};
    return janela({ titulo: o.titulo || "Copie o texto", papel: "dialog" }, function (d, ac, fecha) {
      if (o.dica) d.appendChild(el("p", "yc-tx", o.dica));
      var ta = el("textarea", "yc-copia");
      ta.readOnly = true;
      ta.value = String(o.texto || "");
      ta.rows = Math.min(8, Math.max(3, Math.ceil(ta.value.length / 48)));
      ta.setAttribute("aria-label", "Texto para copiar");
      d.appendChild(ta);
      var fe = el("button", "yc-nao", "Fechar"),
        cp = el("button", "yc-sim", "Copiar");
      fe.type = cp.type = "button";
      ac.appendChild(fe);
      ac.appendChild(cp);
      fe.onclick = function () {
        fecha(true);
      };
      cp.onclick = function () {
        function ok() {
          toast("Copiado.", "ok");
          fecha(true);
        }
        if (navigator.clipboard && navigator.clipboard.writeText)
          navigator.clipboard.writeText(ta.value).then(ok, function () {
            ta.select();
            toast("Selecione o texto e copie.", "info");
          });
        else {
          ta.select();
          try {
            document.execCommand("copy");
            ok();
          } catch (e) {
            toast("Selecione o texto e copie.", "info");
          }
        }
      };
      return cp;
    });
  }

  /* ---------- esqueleto de carregamento ----------
     receita: lista de peças, por exemplo ["titulo", "cartoes:4", "lista:3"]
     peças: titulo, texto, bloco, cartoes:N, lista:N, calendario */
  function esqueleto(alvo, receita, rotulo) {
    if (!alvo) return null;
    var w = el("div", "ys" + (reduz ? " ys-parado" : ""));
    w.setAttribute("aria-hidden", "true");
    (receita || ["titulo", "texto", "lista:3"]).forEach(function (r) {
      var p = String(r).split(":"),
        n = Math.max(1, Math.min(12, Number(p[1]) || 1)),
        i;
      if (p[0] === "titulo") w.appendChild(el("div", "ys-b ys-tit"));
      else if (p[0] === "texto") {
        w.appendChild(el("div", "ys-b ys-lin"));
        w.appendChild(el("div", "ys-b ys-lin ys-curta"));
      } else if (p[0] === "bloco") w.appendChild(el("div", "ys-b ys-bloco"));
      else if (p[0] === "cartoes") {
        var g = el("div", "ys-cartoes");
        for (i = 0; i < n; i++) {
          var c = el("div", "ys-cartao");
          c.appendChild(el("div", "ys-b ys-lin ys-curta"));
          c.appendChild(el("div", "ys-b ys-num"));
          g.appendChild(c);
        }
        w.appendChild(g);
      } else if (p[0] === "lista") {
        for (i = 0; i < n; i++) {
          var l = el("div", "ys-item");
          l.appendChild(el("div", "ys-b ys-bola"));
          var t = el("div", "ys-col");
          t.appendChild(el("div", "ys-b ys-lin"));
          t.appendChild(el("div", "ys-b ys-lin ys-curta"));
          l.appendChild(t);
          w.appendChild(l);
        }
      } else if (p[0] === "calendario") {
        var cal = el("div", "ys-cal");
        for (i = 0; i < 35; i++) cal.appendChild(el("div", "ys-b ys-dia"));
        w.appendChild(cal);
      }
    });
    var sr = el("span", "ys-sr", rotulo || "Carregando…");
    sr.setAttribute("role", "status");
    var box = el("div", "ys-caixa");
    box.appendChild(sr);
    box.appendChild(w);
    alvo.setAttribute("aria-busy", "true");
    alvo.textContent = "";
    alvo.appendChild(box);
    return function tirar() {
      alvo.removeAttribute("aria-busy");
      if (box.parentNode === alvo) alvo.removeChild(box);
    };
  }

  window.YAUI = { toast: toast, confirmar: confirmar, mostrarTexto: mostrarTexto, esqueleto: esqueleto };
})();
