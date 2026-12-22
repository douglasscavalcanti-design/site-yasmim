function wl(l, t) {
  var d = l.whatsapp;
  if (d.indexOf("55") !== 0 || d.length < 12) d = "55" + d;
  return "https://wa.me/" + d + "?text=" + encodeURIComponent(t);
}
function fa(l) {
  var p = l.servico && !/informa/i.test(l.servico) ? " o atendimento de " + nCom(l.servico) : " o seu atendimento";
  return wl(
    l,
    "Olá, " +
      l.nome.split(" ")[0] +
      "! Tudo bem? Aqui é a Yasmim. Foi um prazer realizar" +
      p +
      ". Sua opinião é muito importante para mim: se puder, deixe sua avaliação " +
      (D && D.google_avaliar
        ? "no Google: " + D.google_avaliar + " (ou na sua Área do Paciente)"
        : temAcesso(pacDoLead(l))
          ? "na sua Área do Paciente: " + location.origin + "/paciente"
          : "neste link: " + location.origin + "/?avaliar=1") +
      " . Agradeço desde já!"
  );
}
function msi(o) {
  var d = Math.floor((Date.now() - o.u) / 864e5),
    p = o.s && !/informa/i.test(o.s) ? " o atendimento de " + o.s : " um atendimento";
  return (
    "Olá, " +
    o.n.split(" ")[0] +
    "! Tudo bem? Aqui é a Yasmim. Há " +
    d +
    " dias você realizou" +
    p +
    " comigo. Gostaria de saber como você tem se sentido e se tem interesse em agendar uma nova sessão. Fico à disposição!"
  );
}
var PS = 0,
  SVC = [
    ["Massagem relaxante + Ventosaterapia", 60],
    ["Liberação miofascial + Ventosaterapia", 80],
    ["Ventosa + Liberação + Dry needling", 120]
  ];
function brl(v) {
  return "R$ " + (+v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function crc(s) {
  var c = 65535;
  for (var i = 0; i < s.length; i++) {
    c ^= s.charCodeAt(i) << 8;
    for (var j = 0; j < 8; j++) c = c & 32768 ? ((c << 1) ^ 4129) & 65535 : (c << 1) & 65535;
  }
  return ("000" + c.toString(16).toUpperCase()).slice(-4);
}
function tl(id, v) {
  v = String(v);
  return id + ("0" + v.length).slice(-2) + v;
}
function normalizarChavePix(ch, tipo) {
  var x = String(ch || "").trim();
  if (!x) return "";
  if (tipo === "celular") {
    var d = x.replace(/\D/g, "");
    if (d.indexOf("55") === 0 && d.length >= 12) return "+" + d;
    return d.length === 10 || d.length === 11 ? "+55" + d : x.replace(/[\s().-]/g, "");
  }
  if (tipo === "cpf" || tipo === "cnpj") return x.replace(/\D/g, "");
  if (tipo === "email") return x.toLowerCase();
  if (tipo === "aleatoria") return x.toLowerCase();
  return x;
}
function validarChavePix(ch, tipo) {
  var x = normalizarChavePix(ch, tipo);
  if (tipo === "celular") return /^\+55\d{10,11}$/.test(x);
  if (tipo === "cpf") return /^\d{11}$/.test(x);
  if (tipo === "cnpj") return /^\d{14}$/.test(x);
  if (tipo === "email") return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x);
  if (tipo === "aleatoria") return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x);
  return false;
}
function pix(ch, nome, v) {
  var chave = normalizarChavePix(ch),
    nm =
      String(nome || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^A-Za-z0-9 ]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .toUpperCase()
        .slice(0, 25) || "YASMIM",
    valor = (+v).toFixed(2),
    p =
      tl("00", "01") +
      tl("01", "11") +
      tl("26", tl("00", "br.gov.bcb.pix") + tl("01", chave)) +
      tl("52", "0000") +
      tl("53", "986") +
      tl("54", valor) +
      tl("58", "BR") +
      tl("59", nm) +
      tl("60", "RECIFE") +
      tl("62", tl("05", "***")) +
      "6304";
  return p + crc(p);
}
/* pac() e finAll() agora ficam em admin-ui.js (interface reformulada). */
function refn(c) {
  var x = ((D && D.indicacoes) || []).filter(function (i) {
    return i.codigo === c;
  })[0];
  return x ? x.nome + " (" + c + ")" : c;
}
var QT = [
  ["instagram", "Instagram (bio)"],
  ["panfleto", "Panfleto"],
  ["cartao", "Cartão de visita"],
  ["adesivo", "Adesivo"],
  ["whatsapp", "WhatsApp"],
  ["google", "Google"],
  ["outro", "Outro"]
];
function qrd(tag) {
  var q = qrcode(0, "M");
  q.addData(location.origin + "/?o=" + tag);
  q.make();
  var n = q.getModuleCount(),
    s = 10,
    m = 4,
    c = document.createElement("canvas");
  c.width = c.height = (n + 2 * m) * s;
  var x = c.getContext("2d");
  x.fillStyle = "#fff";
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = "#1F2A17";
  for (var r = 0; r < n; r++)
    for (var k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + m) * s, (r + m) * s, s, s);
  return c;
}
function ind() {
  var e = $("i");
  e.textContent = "";
  var B = D.beneficio || { ativo: 0, texto: "" },
    bt = h("textarea", {
      rows: "3",
      style: "width:100%",
      maxlength: "300",
      placeholder: "Descreva o benefício que vou oferecer aos pacientes."
    }),
    ba = h("input", { type: "checkbox" });
  bt.value = B.texto || "";
  ba.checked = !!B.ativo;
  var sv = function (u, b) {
    api(u, b)
      .then(function () {
        load();
      })
      .catch(function () {
        avisoErr("Não foi possível salvar.");
      });
  };
  var cf = h("div", { class: "k" }, [
    h("h3", 0, "Indique e ganhe (site)"),
    h("p", 0, "Defina o benefício que aparece no site. Enquanto estiver desligado, a seção não aparece."),
    bt,
    h("label", 0, [ba, " Mostrar no site"]),
    h(
      "button",
      {
        class: "s",
        onclick: function () {
          sv("/api/admin/beneficio", { ativo: ba.checked, texto: bt.value });
        }
      },
      "Salvar"
    )
  ]);
  var nm = h("input", { placeholder: "Nome do paciente" }),
    wp = h("input", { placeholder: "WhatsApp (DDD + número)", inputmode: "tel" });
  var gc = h("div", { class: "k" }, [
    h("h3", 0, "Gerar código de indicação"),
    nm,
    wp,
    h(
      "button",
      {
        class: "s",
        onclick: function () {
          if (!nm.value.trim()) return avisoErr("Informe o nome.");
          sv("/api/admin/indicacao", { nome: nm.value, whatsapp: wp.value });
        }
      },
      "Gerar código"
    ),
    h(
      "small",
      { style: "display:block;margin-top:8px" },
      "O código novo aparece na lista abaixo, com o botão de enviar pelo WhatsApp."
    )
  ]);
  var sel = h(
      "select",
      0,
      QT.map(function (x) {
        return h("option", { value: x[0] }, x[1]);
      })
    ),
    pv = h("div", { style: "margin:10px 0" }),
    dl = h("a", { class: "b", style: "display:inline-block" }, "Baixar PNG"),
    lk = h("small", 0, "");
  var up = function () {
    var c = qrd(sel.value);
    c.style.width = "180px";
    c.style.height = "180px";
    pv.textContent = "";
    pv.appendChild(c);
    dl.href = c.toDataURL("image/png");
    dl.download = "qr-yasmim-" + sel.value + ".png";
    lk.textContent = location.origin + "/?o=" + sel.value;
  };
  sel.onchange = up;
  var qc = h("div", { class: "k" }, [
    h("h3", 0, "QR code do site"),
    h("p", 0, "Escolha onde o QR será usado. Quem entrar por ele já aparece com essa origem no formulário."),
    sel,
    pv,
    lk,
    h("br"),
    dl
  ]);
  up();
  var mi = function (i) {
    return (
      "Olá, " +
      i.nome.split(" ")[0] +
      "! Tudo bem? Aqui é a Yasmim. Criei seu código de indicação: " +
      i.codigo +
      ". Quem usar esse código ao solicitar um atendimento no meu site conta como indicação sua." +
      (B.ativo && B.texto ? " " + B.texto.replace(/[.!?\s]*$/, ".") : "") +
      " Obrigada por confiar no meu trabalho!"
    );
  };
  var lt = h("table", 0, [
    h(
      "tr",
      0,
      ["Paciente", "Código", "Indicados", "Concluídos", ""].map(function (x) {
        return h("th", 0, x);
      })
    )
  ]);
  (D.indicacoes || []).forEach(function (i) {
    lt.appendChild(
      h("tr", 0, [
        h("td", 0, i.nome),
        h("td", 0, i.codigo),
        h("td", 0, i.n),
        h("td", 0, i.c),
        h("td", 0, [
          i.whatsapp ? h("a", { class: "b", href: wl(i, mi(i)), target: "_blank", rel: "noopener" }, "WhatsApp") : "",
          h(
            "span",
            { style: "display:inline-block;margin-left:6px;vertical-align:middle" },
            maisBtn([
              {
                t: "Excluir código",
                danger: true,
                f: function () {
                  pergunta(
                    "Excluir código",
                    "Excluir o código " +
                      i.codigo +
                      " (" +
                      i.nome +
                      ")? Ele deixa de valer para novas solicitações. As solicitações já recebidas com esse código continuam no histórico. Esta ação não pode ser desfeita.",
                    "Excluir",
                    true,
                    function () {
                      api("/api/admin/indicacao", { codigo: i.codigo, apagar: 1 })
                        .then(function () {
                          load();
                        })
                        .catch(function () {
                          avisoErr("Não foi possível excluir o código.");
                        });
                    }
                  );
                }
              }
            ])
          )
        ])
      ])
    );
  });
  e.appendChild(
    h("div", { class: "hd" }, [
      h("div", 0, [h("h1", 0, "Indicações e QR"), h("span", 0, "Códigos de indicação, benefício e QR codes do site.")])
    ])
  );
  e.appendChild(h("div", { class: "g2" }, [cf, gc, qc]));
  e.appendChild(
    h("div", { class: "k" }, [
      h("h3", 0, "Códigos criados"),
      (D.indicacoes || []).length ? lt : h("span", 0, "Nenhum código criado ainda.")
    ])
  );
}
