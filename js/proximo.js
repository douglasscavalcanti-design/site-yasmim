/* Topo do site: mostra o próximo horário livre (mesma fonte do calendário) e, ao clicar, abre o pedido com ele já escolhido. */
(function () {
  var box = document.getElementById("prox"),
    lk = document.getElementById("proxb");
  if (!box || !lk) return;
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
    DS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  function z(n) {
    return n < 10 ? "0" + n : "" + n;
  }
  var h = new Date(),
    a = h.getFullYear(),
    m = h.getMonth(),
    tent = 0,
    v = "";
  function busca() {
    (window.YA_AG_MES
      ? window.YA_AG_MES(a + "-" + z(m + 1))
      : fetch("/api/agenda?mes=" + a + "-" + z(m + 1), { cache: "no-store" }).then(function (r) {
          return r.ok ? r.json() : null;
        })
    )
      .then(function (d) {
        var dias = (d && d.dias) || {},
          ks = Object.keys(dias).sort();
        for (var i = 0; i < ks.length; i++) {
          var hs = (dias[ks[i]] || []).slice().sort();
          if (hs.length) {
            mostra(ks[i], hs[0]);
            return;
          }
        }
        if (++tent < 3) {
          m++;
          if (m > 11) {
            m = 0;
            a++;
          }
          busca();
        }
      })
      .catch(function () {});
  }
  function mostra(dia, hora) {
    var p = dia.split("-"),
      dt = new Date(+p[0], +p[1] - 1, +p[2]);
    v = dia + "T" + hora;
    lk.textContent = DS[dt.getDay()] + ", " + +p[2] + " de " + MESES[+p[1] - 1] + ", às " + hora;
    box.hidden = false;
  }
  lk.addEventListener("click", function () {
    if (v && window.YA_AGENDA_ESCOLHER) window.YA_AGENDA_ESCOLHER(v);
  });
  busca();
  /* celular: a barra de baixo (Agendar + WhatsApp) some enquanto os botões do topo estão na tela */
  var ac = document.querySelector(".topo-acoes");
  if (ac && "IntersectionObserver" in window)
    new IntersectionObserver(function (e) {
      document.body.classList.toggle("no-topo", e[0].isIntersecting);
    }).observe(ac);
})();
