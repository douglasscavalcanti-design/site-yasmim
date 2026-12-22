(function () {
  var d = document,
    aj = d.getElementById("aj"),
    avd = d.getElementById("avd");
  var ajo = d.getElementById("ajo");
  if (ajo)
    ajo.addEventListener("click", function () {
      aj.showModal();
    });
  var SV = {
    r: {
      n: "Relaxamento Terapêutico",
      p: "Massagem Relaxante + Ventosaterapia",
      d: "Massagem relaxante associada à ventosaterapia, técnica que utiliza ventosas para promover sucção controlada na pele. Auxilia no relaxamento muscular, na circulação sanguínea local e no alívio das tensões.",
      v: "R$ 50,00",
      s: "Massagem relaxante + Ventosaterapia",
      w: "Indicado para relaxar e aliviar as tensões do dia a dia."
    },
    a: {
      n: "Alívio e Recuperação",
      p: "Liberação Miofascial + Ventosaterapia",
      d: "Combinação de técnicas que auxilia no alívio das tensões musculares, no relaxamento e na melhora da mobilidade, proporcionando mais conforto e bem-estar.",
      v: "R$ 75,00",
      s: "Liberação miofascial + Ventosaterapia",
      w: "Indicado para tensão muscular e para quem quer mais mobilidade."
    },
    i: {
      n: "Recuperação Integrada",
      p: "Ventosaterapia + Liberação Miofascial + Dry Needling",
      d: "Combinação de três técnicas que atua em diferentes aspectos da tensão muscular, auxiliando no relaxamento, na mobilidade e no alívio de pontos de tensão. Inclui avaliação individual para identificar as necessidades de cada paciente.",
      v: "R$ 100,00",
      s: "Ventosa + Liberação + Dry needling",
      w: "Indicado para pontos de tensão persistentes. A avaliação individual já está inclusa."
    }
  };
  function sel() {
    return Array.prototype.map.call(d.querySelectorAll("#ajc [aria-pressed=true]"), function (b) {
      return b.dataset.k;
    });
  }
  function rec() {
    var k = sel(),
      r = d.getElementById("ajr");
    if (!k.length) {
      r.hidden = true;
      return;
    }
    var t = k.indexOf("i") > -1 || k.indexOf("n") > -1 ? "i" : k.indexOf("a") > -1 || k.indexOf("m") > -1 ? "a" : "r",
      o = SV[t],
      alt = { i: "a", a: "i", r: "a" }[t],
      al = SV[alt];
    d.getElementById("rn").textContent = o.n;
    d.getElementById("rp").textContent = o.p;
    d.getElementById("rw").textContent =
      o.w +
      (k.indexOf("n") > -1 && t === "i"
        ? " Como você não tem certeza do que precisa, começar pela avaliação ajuda a entender o melhor caminho."
        : "");
    d.getElementById("rd").textContent = o.d;
    d.getElementById("rm").textContent = "60 minutos · " + o.v;
    d.getElementById("rb").dataset.svc = o.s;
    d.getElementById("ra").textContent = "Outra opção: " + al.n + " (" + al.v + ") — " + al.p + ".";
    r.hidden = false;
  }
  Array.prototype.forEach.call(d.querySelectorAll("#ajc button"), function (b) {
    b.onclick = function () {
      b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true");
      rec();
    };
  });
  function cls(m) {
    return function () {
      m.close();
    };
  }
  d.getElementById("ajx").onclick = cls(aj);
  d.getElementById("ajf").onclick = cls(aj);
  d.getElementById("avx").onclick = cls(avd);
  d.getElementById("avb").onclick = function () {
    avd.showModal();
  };
  var avb2 = d.getElementById("avb2");
  if (avb2)
    avb2.onclick = function () {
      avd.showModal();
    };
  [aj, avd].forEach(function (m) {
    m.addEventListener("click", function (e) {
      if (e.target === m) m.close();
    });
  });
  var agd = d.getElementById("agd"),
    sec = d.getElementById("solicitar"),
    ct = sec.querySelector(".ct"),
    agb = d.getElementById("agb"),
    casa = ct.parentNode,
    depois = ct.nextSibling;
  function abrir(v, pk) {
    if (v) {
      var s = d.getElementById("ls");
      if (s) {
        s.value = v;
        s.dispatchEvent(new Event("change"));
      }
    }
    if (pk && window.YA_PACOTE_ESCOLHER) window.YA_PACOTE_ESCOLHER(pk);
    else if (v && window.YA_PACOTE_LIMPAR) window.YA_PACOTE_LIMPAR();
    if (aj.open) aj.close();
    agb.appendChild(ct);
    agd.showModal();
    agd.scrollTop = 0;
  }
  agd.addEventListener("close", function () {
    casa.insertBefore(ct, depois);
  });
  d.getElementById("agx").onclick = function () {
    agd.close();
  };
  agd.addEventListener("click", function (e) {
    if (e.target === agd) agd.close();
  });
  d.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-svc],a[data-abrir],#aj a[href='#solicitar']");
    if (!a) return;
    e.preventDefault();
    abrir(a.dataset.svc || "", a.dataset.pk || "");
  });
  /* V30: links da Área do paciente — /?avaliar=1 abre a avaliação; /?pacote=ID abre o pedido com o pacote escolhido */
  try {
    var q = new URLSearchParams(location.search),
      SQ = {
        s1: "Massagem relaxante + Ventosaterapia",
        s2: "Liberação miofascial + Ventosaterapia",
        s3: "Ventosa + Liberação + Dry needling"
      };
    if (q.get("avaliar") === "1") avd.showModal();
    else if (SQ[q.get("servico")]) abrir(SQ[q.get("servico")], "");
    else if (window.YA_PACOTE_INICIAL) {
      var pi = window.YA_PACOTE_INICIAL,
        sv = {
          s1: "Massagem relaxante + Ventosaterapia",
          s2: "Liberação miofascial + Ventosaterapia",
          s3: "Ventosa + Liberação + Dry needling"
        }[pi.slice(0, 2)];
      if (sv) abrir(sv, pi);
    }
  } catch (x) {}
})();
