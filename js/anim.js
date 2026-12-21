/* V30: seções surgem ao rolar e o WhatsApp flutuante fica oculto enquanto o topo está na tela.
   Sem JavaScript ou com "reduzir movimento", tudo aparece normalmente. */
(function () {
  "use strict";
  var d = document,
    b = d.body;
  /* V34: no celular, listas longas começam recolhidas (sem JavaScript, ficam abertas) */
  if (window.matchMedia && matchMedia("(max-width:699px)").matches)
    [].forEach.call(d.querySelectorAll("details.dobra"), function (x) {
      x.open = false;
    });
  var topo = d.getElementById("inicio");
  if (topo && "IntersectionObserver" in window) {
    b.classList.add("hero-vis");
    new IntersectionObserver(
      function (e) {
        b.classList.toggle("hero-vis", e[0].isIntersecting);
      },
      { threshold: 0.15 }
    ).observe(topo);
  }
  var calmo = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (calmo || !("IntersectionObserver" in window)) return;
  var alvos = d.querySelectorAll(
    "#atendimentos .atend > div, #pacotes .pk-top, #pacotes .pk-paineis, #pacotes .pk-regras, #domiciliar .como-top, #domiciliar .passos, #domiciliar .fatos, #solicitar .ct, .mais .cartao, footer .rod"
  );
  var alto = window.innerHeight || 800;
  [].forEach.call(alvos, function (x) {
    if (x.getBoundingClientRect().top > alto * 0.9) x.classList.add("rv");
  });
  b.classList.add("rv-on");
  var io = new IntersectionObserver(
    function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.06 }
  );
  [].forEach.call(d.querySelectorAll(".rv"), function (x) {
    io.observe(x);
  });
})();
