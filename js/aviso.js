/* V52: aviso discreto sobre armazenamento no navegador (não trava a tela). Some depois de "Entendi". */
(function () {
  "use strict";
  var CH = "ya_aviso";
  try {
    if (localStorage.getItem(CH)) return;
  } catch (_) {
    return;
  }
  function mostrar() {
    var st = document.createElement("style");
    st.textContent =
      ".ya-aviso{position:fixed;left:12px;right:84px;bottom:16px;z-index:60;max-width:380px;background:#fffcf5;color:#1f2a17;border:1px solid #d9d2bf;border-radius:14px;box-shadow:0 8px 28px rgba(0,0,0,.16);padding:12px 14px;font:400 14px/1.45 system-ui,sans-serif}" +
      ".ya-aviso p{margin:0 0 8px}.ya-aviso a{color:#1f2a17;text-decoration:underline}" +
      ".ya-aviso button{font:inherit;font-weight:600;border:0;border-radius:999px;background:#1f2a17;color:#fffcf5;padding:8px 16px;min-height:40px;cursor:pointer}" +
      ".ya-aviso button:focus-visible{outline:3px solid #b8a06a;outline-offset:2px}";
    document.head.appendChild(st);
    var d = document.createElement("div");
    d.className = "ya-aviso";
    d.setAttribute("role", "region");
    d.setAttribute("aria-label", "Aviso de privacidade");
    var p = document.createElement("p");
    p.appendChild(
      document.createTextNode(
        "Este site usa só o necessário para funcionar e uma contagem anônima de visitas. Nada de propaganda. "
      )
    );
    var a = document.createElement("a");
    a.href = "/privacidade#cookies";
    a.textContent = "Saiba mais";
    p.appendChild(a);
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = "Entendi";
    b.addEventListener("click", function () {
      try {
        localStorage.setItem(CH, "1");
      } catch (_) {}
      d.remove();
    });
    d.append(p, b);
    document.body.appendChild(d);
    /* no celular, fica acima da barra fixa de "Agendar" */
    function ajustar() {
      var br = document.querySelector(".barra");
      var h = br && getComputedStyle(br).display !== "none" ? br.getBoundingClientRect().height : 0;
      d.style.bottom = (h ? h + 10 : 16) + "px";
    }
    ajustar();
    addEventListener("resize", ajustar);
    addEventListener("scroll", ajustar, { passive: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mostrar);
  else mostrar();
})();
