/* V41: fundo do topo com profundidade.
   Computador: a imagem gira e desliza de leve acompanhando o mouse, com uma luz que segue o ponteiro.
   Celular: a imagem desce mais devagar que a página ao rolar (parallax).
   Quem pediu menos movimento no aparelho não vê nada disso. */
(function () {
  "use strict";
  var topo = document.querySelector(".topo"),
    fundo = topo && topo.querySelector(".topo-fundo");
  if (!fundo || !window.matchMedia || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var st = fundo.style,
    pend = false,
    alvo = null;
  function aplica() {
    pend = false;
    if (!alvo) return;
    for (var k in alvo) st.setProperty(k, alvo[k]);
  }
  function agenda(v) {
    alvo = v;
    if (!pend) {
      pend = true;
      requestAnimationFrame(aplica);
    }
  }
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    topo.addEventListener("pointermove", function (e) {
      var r = topo.getBoundingClientRect(),
        x = (e.clientX - r.left) / r.width,
        y = (e.clientY - r.top) / r.height,
        dx = x * 2 - 1,
        dy = y * 2 - 1;
      agenda({
        "--tx": (-dx * 16).toFixed(1) + "px",
        "--ty": (-dy * 10).toFixed(1) + "px",
        "--ry": (dx * 1.6).toFixed(2) + "deg",
        "--rx": (-dy * 1.6).toFixed(2) + "deg",
        "--lx": (x * 100).toFixed(1) + "%",
        "--ly": (y * 100).toFixed(1) + "%"
      });
    });
    topo.addEventListener("pointerleave", function () {
      agenda({ "--tx": "0px", "--ty": "0px", "--ry": "0deg", "--rx": "0deg", "--lx": "72%", "--ly": "28%" });
    });
  } else {
    var rola = function () {
      var h = topo.offsetHeight,
        y = window.scrollY || 0;
      if (y > h) return;
      agenda({
        "--ty": (y * 0.22).toFixed(1) + "px",
        "--rx": ((y / h) * 3).toFixed(2) + "deg",
        "--ly": (28 + (y / h) * 40).toFixed(1) + "%"
      });
    };
    addEventListener("scroll", rola, { passive: true });
    rola();
  }
})();
