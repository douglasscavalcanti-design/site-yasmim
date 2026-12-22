/* V30 — Pacotes no site público: abas por atendimento, cartões com economia e escolha Avulso/Pacote no formulário.
   Os valores vêm do catálogo do painel (/api/public). Sem resposta, vale a tabela padrão abaixo (a mesma do servidor). */
(function () {
  "use strict";
  var d = document;
  var SV = [
    [
      "s1",
      "Massagem relaxante + Ventosaterapia",
      "Relaxamento Terapêutico",
      "Relaxamento",
      60,
      "Massagem relaxante e ventosaterapia"
    ],
    [
      "s2",
      "Liberação miofascial + Ventosaterapia",
      "Alívio e Recuperação",
      "Alívio",
      80,
      "Liberação miofascial e ventosaterapia"
    ],
    [
      "s3",
      "Ventosa + Liberação + Dry needling",
      "Recuperação Integrada",
      "Integrada",
      120,
      "Ventosaterapia, liberação miofascial e dry needling, com avaliação individual"
    ]
  ];
  var PAD = [
      [220, 420, 600],
      [300, 590, 870],
      [460, 900, 1320]
    ],
    PL = [
      ["essencial", "Essencial", 4, 45],
      ["equilibrio", "Equilíbrio", 8, 90],
      ["completo", "Completo", 12, 120]
    ];
  var CAT = [];
  SV.forEach(function (s, i) {
    PL.forEach(function (p, j) {
      CAT.push({
        id: s[0] + "-" + p[0],
        servico: s[1],
        atendimento: s[2],
        plano: p[0],
        nome: p[1],
        sessoes: p[2],
        valor: PAD[i][j],
        validade: p[3],
        ativo: 1,
        destaque: p[0] === "equilibrio" ? 1 : 0,
        avulso: s[4]
      });
    });
  });

  function brl(v) {
    v = Number(v) || 0;
    return "R$ " + v.toLocaleString("pt-BR", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
  }
  function el(t, c, x) {
    var e = d.createElement(t);
    if (c) e.className = c;
    if (x != null) e.textContent = String(x);
    return e;
  }
  function itensDe(svc) {
    return CAT.filter(function (x) {
      return x.servico === svc && Number(x.ativo);
    });
  }

  /* ---------- seção Pacotes ---------- */
  var tabs = d.getElementById("pk-abas"),
    box = d.getElementById("pk-paineis");
  function cartao(it) {
    var a = el("article", "pk-c" + (Number(it.destaque) ? " dest" : ""));
    if (Number(it.destaque)) a.appendChild(el("p", "pk-selo", "Mais escolhido"));
    a.appendChild(el("h3", "", it.nome));
    /* V54: o cartão diz o que é o pacote (atendimento e técnicas), como acontece na sessão avulsa */
    var sv = SV.filter(function (x) {
      return x[1] === it.servico;
    })[0];
    a.appendChild(el("p", "pk-oque", it.sessoes + " sessões de " + (sv ? sv[2] : it.atendimento || "")));
    if (sv) a.appendChild(el("p", "pk-tec", sv[5] + " · 60 minutos cada"));
    a.appendChild(el("p", "pk-ses", "Validade de " + it.validade + " dias"));
    var cheio = Number(it.avulso) * Number(it.sessoes),
      eco = cheio - Number(it.valor);
    var pr = el("p", "pk-pr");
    if (eco > 0) {
      var s = el("s", "", brl(cheio));
      s.setAttribute("aria-label", "Preço avulso " + brl(cheio));
      pr.appendChild(s);
    }
    pr.appendChild(el("b", "", brl(it.valor)));
    a.appendChild(pr);
    a.appendChild(el("p", "pk-un", brl(Math.round((it.valor / it.sessoes) * 100) / 100) + " por sessão"));
    if (eco > 0) a.appendChild(el("p", "pk-eco", "Você economiza " + brl(eco)));
    a.appendChild(el("p", "pk-rec", "Recomendado: 1 sessão por semana"));
    var b = el("a", "btn" + (Number(it.destaque) ? "" : " line"), "Agendar este pacote");
    b.href = "#solicitar";
    b.setAttribute("data-svc", it.servico);
    b.setAttribute("data-pk", it.id);
    b.setAttribute("aria-label", "Quero o pacote " + it.nome + " de " + it.atendimento);
    a.appendChild(b);
    return a;
  }
  function desenha(ativa) {
    if (!tabs || !box) return;
    tabs.textContent = "";
    box.textContent = "";
    var vis = SV.filter(function (s) {
      return itensDe(s[1]).length;
    });
    d.getElementById("pacotes").hidden = !vis.length;
    if (!vis.length) return;
    if (
      !vis.some(function (s) {
        return s[0] === ativa;
      })
    )
      ativa = vis[0][0];
    vis.forEach(function (s) {
      var t = el("button", "pk-aba", s[3]);
      t.type = "button";
      t.id = "pka-" + s[0];
      t.setAttribute("role", "tab");
      t.setAttribute("aria-controls", "pkp-" + s[0]);
      var on = s[0] === ativa;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      t.onclick = function () {
        mostra(s[0], true);
      };
      tabs.appendChild(t);
      var p = el("div", "pk-painel");
      p.id = "pkp-" + s[0];
      p.setAttribute("role", "tabpanel");
      p.setAttribute("aria-labelledby", "pka-" + s[0]);
      p.hidden = !on;
      var cab = el("div", "pk-cab");
      cab.appendChild(el("b", "", s[2]));
      cab.appendChild(el("span", "", s[5] + ". Sessão avulsa: " + brl(s[4]) + "."));
      p.appendChild(cab);
      var g = el("div", "pk-g");
      itensDe(s[1]).forEach(function (it) {
        g.appendChild(cartao(it));
      });
      p.appendChild(g);
      /* V37: no celular os cartões ficam lado a lado; os pontos mostram qual está na tela */
      var pts = el("div", "pk-pts");
      [].forEach.call(g.children, function (cc, i) {
        var bt = el("button");
        bt.type = "button";
        bt.setAttribute("aria-label", "Ver o pacote " + cc.querySelector("h3").textContent);
        bt.onclick = function () {
          g.scrollTo({ left: cc.offsetLeft - (g.clientWidth - cc.offsetWidth) / 2, behavior: "smooth" });
        };
        pts.appendChild(bt);
      });
      p.appendChild(pts);
      var dc = el("p", "pk-dica");
      dc.setAttribute("aria-hidden", "true");
      dc.append(
        el("span", "pk-seta pk-seta-e", "‹"),
        el("span", "", "Arraste para o lado e compare os 3 pacotes"),
        el("span", "pk-seta pk-seta-d", "›")
      );
      p.insertBefore(dc, g);
      g.addEventListener(
        "scroll",
        function () {
          if (Math.abs(g.scrollLeft - (g._ini || 0)) > 20) p.classList.add("pk-mexeu");
        },
        { passive: true }
      );
      g.addEventListener(
        "scroll",
        function () {
          pontos(g);
        },
        { passive: true }
      );
      box.appendChild(p);
    });
    centra(ativa);
  }
  /* V37: no celular, a faixa começa no pacote em destaque (Equilíbrio), com os vizinhos aparecendo nas bordas */
  function centra(sid) {
    var p = d.getElementById("pkp-" + sid),
      g = p && p.querySelector(".pk-g");
    if (!g || g.scrollWidth <= g.clientWidth + 2) {
      if (g) pontos(g);
      return;
    }
    var c = g.querySelector(".pk-c.dest") || g.children[0];
    if (c) g.scrollLeft = g._ini = c.offsetLeft - (g.clientWidth - c.offsetWidth) / 2;
    pontos(g);
  }
  function pontos(g) {
    var pts = g.parentNode.querySelector(".pk-pts");
    if (!pts) return;
    var meio = g.scrollLeft + g.clientWidth / 2,
      k = 0,
      best = 1e9;
    [].forEach.call(g.children, function (c, i) {
      var dd = Math.abs(c.offsetLeft + c.offsetWidth / 2 - meio);
      if (dd < best) {
        best = dd;
        k = i;
      }
    });
    [].forEach.call(pts.children, function (x, i) {
      x.className = i === k ? "on" : "";
      x.setAttribute("aria-current", i === k ? "true" : "false");
    });
  }
  function mostra(sid, foco) {
    [].forEach.call(tabs.children, function (t) {
      var on = t.id === "pka-" + sid;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      if (on && foco) t.focus();
    });
    [].forEach.call(box.children, function (p) {
      p.hidden = p.id !== "pkp-" + sid;
    });
    centra(sid);
  }
  if (tabs)
    tabs.addEventListener("keydown", function (e) {
      var bs = [].slice.call(tabs.children),
        i = bs.indexOf(d.activeElement);
      if (i < 0) return;
      var j =
        e.key === "ArrowRight"
          ? (i + 1) % bs.length
          : e.key === "ArrowLeft"
            ? (i - 1 + bs.length) % bs.length
            : e.key === "Home"
              ? 0
              : e.key === "End"
                ? bs.length - 1
                : -1;
      if (j > -1) {
        e.preventDefault();
        mostra(bs[j].id.slice(4), true);
      }
    });
  /* "Ver pacotes deste atendimento" nos cartões de atendimento */
  d.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-ver-pk]");
    if (!a) return;
    var sid = a.getAttribute("data-ver-pk");
    if (d.getElementById("pka-" + sid)) mostra(sid, false);
  });

  /* ---------- formulário: Avulso ou Pacote ---------- */
  var ls = d.getElementById("ls"),
    lpk = d.getElementById("lpk"),
    wrap = d.getElementById("lpkw"),
    info = d.getElementById("lpki"),
    modoP = d.getElementById("lmp"),
    modoA = d.getElementById("lma"),
    ajuda = d.getElementById("lmh"),
    lista = d.getElementById("lpkl"),
    rotA = d.getElementById("lmat"),
    fsModo = d.getElementById("lmf");
  /* V53: nome do atendimento escolhido (o menu não mostra mais o preço; o preço aparece uma vez só, na escolha) */
  function nomeSv() {
    var s = SV.filter(function (x) {
      return x[1] === (ls && ls.value);
    })[0];
    return s ? s[2] : "";
  }
  function modo() {
    return modoP && modoP.checked ? "pacote" : "avulso";
  }
  function preco() {
    var s = SV.filter(function (x) {
      return x[1] === (ls && ls.value);
    })[0];
    return s ? s[4] : 0;
  }
  function atualiza(pref) {
    if (!ls || !lpk) return;
    var its = itensDe(ls.value),
      temPk = its.length > 0;
    var dois = window.YA_PESSOAS === 2;
    if (modoP) {
      modoP.disabled = !temPk || dois;
      if ((!temPk || dois) && modoP.checked) modoA.checked = true;
    }
    var atual = pref || lpk.value;
    lpk.textContent = "";
    its.forEach(function (it) {
      var o = el("option", "", it.nome + " · " + it.sessoes + " sessões · " + brl(it.valor));
      o.value = it.id;
      lpk.appendChild(o);
    });
    if (
      its.some(function (x) {
        return x.id === atual;
      })
    )
      lpk.value = atual;
    else {
      var dd = its.filter(function (x) {
        return Number(x.destaque);
      })[0];
      if (dd) lpk.value = dd.id;
    }
    var p = modo() === "pacote",
      pr = preco();
    wrap.hidden = !p;
    if (fsModo) fsModo.hidden = !pr;
    if (rotA) rotA.textContent = pr ? "Sessão avulsa · " + brl(pr) : "Sessão avulsa";
    if (lista) {
      lista.textContent = "";
      its.forEach(function (it) {
        var lb = el("label"),
          r = el("input");
        r.type = "radio";
        r.name = "lpkr";
        r.value = it.id;
        r.checked = it.id === lpk.value;
        r.addEventListener("change", function () {
          lpk.value = it.id;
          atualiza();
        });
        var t = el("span");
        t.appendChild(el("b", "", it.nome));
        t.appendChild(
          el("small", "", it.sessoes + " sessões · " + brl(Math.round((it.valor / it.sessoes) * 100) / 100) + " cada")
        );
        lb.append(r, t, el("span", "v", brl(it.valor)));
        lista.appendChild(lb);
      });
    }
    var it = its.filter(function (x) {
      return x.id === lpk.value;
    })[0];
    if (p && it) {
      var eco = it.avulso * it.sessoes - it.valor;
      info.textContent =
        (eco > 0 ? "Você economiza " + brl(eco) + ". " : "") +
        "Validade de " +
        it.validade +
        " dias a partir do pagamento. Nada é cobrado agora: depois da confirmação, você paga por Pix ou cartão em até 12x.";
    }
    if (ajuda)
      ajuda.textContent = !pr
        ? "A Yasmim responde com os valores pelo WhatsApp."
        : p && it
          ? "Seu pedido: " +
            nomeSv() +
            ", pacote " +
            it.nome +
            " (" +
            it.sessoes +
            " sessões) · " +
            brl(it.valor) +
            " + deslocamento."
          : dois
            ? "Seu pedido: " +
              nomeSv() +
              " para 2 pessoas · 2 × " +
              brl(pr) +
              " = " +
              brl(pr * 2) +
              " + um deslocamento. Pacote é individual."
            : "Seu pedido: " + nomeSv() + ", sessão avulsa · " + brl(pr) + " + deslocamento.";
  }
  [ls, lpk, modoP, modoA].forEach(function (x) {
    if (x)
      x.addEventListener("change", function () {
        atualiza();
      });
  });
  window.YA_PACOTE_ATUALIZA = function () {
    atualiza();
  };
  window.YA_PACOTE = function () {
    return modo() === "pacote" && lpk && lpk.value ? lpk.value : "";
  };
  window.YA_PACOTE_ESCOLHER = function (id) {
    var it = CAT.filter(function (x) {
      return x.id === id;
    })[0];
    if (!it || !modoP) return;
    ls.value = it.servico;
    modoP.checked = true;
    atualiza(id);
  };
  window.YA_PACOTE_LIMPAR = function () {
    if (modoA) modoA.checked = true;
    atualiza();
  };
  window.YA_CATALOGO = function (c) {
    if (Array.isArray(c) && c.length) {
      CAT = c.map(function (x) {
        var s = SV.filter(function (y) {
          return y[1] === x.servico;
        })[0];
        if (s && !x.avulso) x.avulso = s[4];
        return x;
      });
    }
    var ab = tabs && tabs.querySelector("[aria-selected=true]");
    desenha(ab ? ab.id.slice(4) : "s1");
    atualiza();
  };
  /* chegada pela Área do paciente: /?pacote=s1-equilibrio abre o pedido com o pacote escolhido */
  try {
    var q = new URLSearchParams(location.search).get("pacote");
    if (q && /^s\d-[a-z]+$/.test(q)) window.YA_PACOTE_INICIAL = q;
  } catch (e) {}
  desenha("s1");
  atualiza();
  /* V37: na primeira vez que a faixa aparece no celular, ela "balança" para o lado e volta, mostrando que dá para arrastar */
  var balancou = false;
  function balanca() {
    if (
      balancou ||
      !(window.matchMedia && matchMedia("(max-width:899px)").matches) ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    var ab = tabs && tabs.querySelector("[aria-selected=true]"),
      p = ab && d.getElementById("pkp-" + ab.id.slice(4)),
      g = p && p.querySelector(".pk-g");
    if (!g || g.scrollWidth <= g.clientWidth + 2) return;
    balancou = true;
    var ini = g.scrollLeft;
    g._ini = ini + 70;
    g.style.scrollSnapType = "none";
    g.scrollTo({ left: ini + 70, behavior: "smooth" });
    setTimeout(function () {
      g.scrollTo({ left: ini, behavior: "smooth" });
      setTimeout(function () {
        g.style.scrollSnapType = "";
        g._ini = ini;
      }, 600);
    }, 650);
  }
  if ("IntersectionObserver" in window && box)
    new IntersectionObserver(
      function (es, ob) {
        es.forEach(function (e) {
          if (e.isIntersecting) {
            setTimeout(balanca, 350);
            ob.disconnect();
          }
        });
      },
      { threshold: 0.6 }
    ).observe(box);
  window.addEventListener("load", function () {
    var ab = tabs && tabs.querySelector("[aria-selected=true]");
    if (ab) centra(ab.id.slice(4));
  });
})();
