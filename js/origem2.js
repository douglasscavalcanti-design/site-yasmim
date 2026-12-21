/* V42: a pergunta "Como você conheceu a Yasmim?" fica só no formulário (o quadro que cobria o topo saiu).
   A resposta é lembrada neste aparelho para vir preenchida na próxima visita. */
(function () {
  var K = "ya_org",
    q = new URLSearchParams(location.search),
    s = document.getElementById("lorg"),
    sv = "";
  if (!s) return;
  try {
    sv = localStorage.getItem(K) || "";
  } catch (e) {}
  function set(v) {
    var ex = Array.prototype.filter.call(s.options, function (x) {
      return x.text === v;
    })[0];
    if (!ex) {
      ex = document.createElement("option");
      ex.textContent = v;
      s.appendChild(ex);
    }
    s.value = ex.value;
  }
  if (sv && sv !== "x" && !q.get("o")) set(sv);
  s.addEventListener("change", function () {
    if (!s.value) return;
    var t = s.options[s.selectedIndex].text;
    try {
      localStorage.setItem(K, t);
    } catch (e) {}
    window.ORG = t;
    if (typeof track === "function") track("org");
  });
})();
