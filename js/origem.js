(function () {
  var q = new URLSearchParams(location.search),
    o = (q.get("o") || "")
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "")
      .slice(0, 30),
    r = (q.get("ref") || "").toUpperCase().slice(0, 20),
    M = {
      instagram: "Instagram",
      panfleto: "Panfleto",
      cartao: "Cartão de visita",
      adesivo: "Adesivo",
      whatsapp: "WhatsApp",
      google: "Google",
      indicacao: "Indicação de amigo ou familiar",
      outro: "Outro"
    };
  if (o) {
    var s = document.getElementById("lorg"),
      v = M[o] || o.charAt(0).toUpperCase() + o.slice(1),
      ex = Array.prototype.filter.call(s.options, function (x) {
        return x.text === v;
      })[0];
    if (!ex) {
      ex = document.createElement("option");
      ex.textContent = v;
      s.appendChild(ex);
    }
    s.value = ex.value;
  }
  if (r) document.getElementById("lref").value = r;
})();
