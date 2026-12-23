/* V33 — Pix copia e cola com o valor certo e QR code, por cobrança (padrão BR Code do Banco Central, Pix estático).
 O identificador (YA + número da cobrança) aparece no extrato de alguns bancos e ajuda a Yasmim a achar o pagamento. */
function pixTl(id, v) {
  v = String(v);
  return id + ("0" + v.length).slice(-2) + v;
}
function pixCrc(s) {
  var c = 65535;
  for (var i = 0; i < s.length; i++) {
    c ^= s.charCodeAt(i) << 8;
    for (var j = 0; j < 8; j++) c = c & 32768 ? ((c << 1) ^ 4129) & 65535 : (c << 1) & 65535;
  }
  return ("000" + c.toString(16).toUpperCase()).slice(-4);
}
function pixCodigo(chave, nome, valor, txid) {
  var nm =
      String(nome || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^A-Za-z0-9 ]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .toUpperCase()
        .slice(0, 25) || "YASMIM",
    tx =
      String(txid || "")
        .replace(/[^A-Za-z0-9]/g, "")
        .slice(0, 25) || "***",
    p =
      pixTl("00", "01") +
      pixTl("26", pixTl("00", "br.gov.bcb.pix") + pixTl("01", String(chave).trim())) +
      pixTl("52", "0000") +
      pixTl("53", "986") +
      pixTl("54", (Number(valor) || 0).toFixed(2)) +
      pixTl("58", "BR") +
      pixTl("59", nm) +
      pixTl("60", "RECIFE") +
      pixTl("62", pixTl("05", tx)) +
      "6304";
  return p + pixCrc(p);
}
function pixQr(cod) {
  if (typeof qrcode !== "function") return null;
  var q = qrcode(0, "M");
  q.addData(cod);
  q.make();
  var n = q.getModuleCount(),
    s = 6,
    m = 4,
    c = document.createElement("canvas");
  c.width = c.height = (n + 2 * m) * s;
  var x = c.getContext("2d");
  x.fillStyle = "#fff";
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = "#1F2A17";
  for (var r = 0; r < n; r++)
    for (var k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + m) * s, (r + m) * s, s, s);
  c.className = "pix-qr";
  c.setAttribute("role", "img");
  c.setAttribute("aria-label", "QR code do Pix");
  return c;
}
function pixUI(valor, ids) {
  var px = (DATA && DATA.pix) || {};
  if (!px.chave || !(Number(valor) > 0)) return null;
  var cod = pixCodigo(px.chave, px.nome, valor, "YA" + ids.join("E")),
    box = el("div", "pix-pagar");
  box.appendChild(el("p", "pix-passo", "1. Pague " + money(valor) + " com Pix"));
  var cp = button("Copiar código Pix", "primary small", function () {
    var b = this;
    function ok() {
      b.textContent = "Código copiado ✓";
      setTimeout(function () {
        b.textContent = "Copiar código Pix";
      }, 2500);
    }
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard
        .writeText(cod)
        .then(ok)
        .catch(function () {
          ta.hidden = false;
          ta.select();
        });
    else {
      ta.hidden = false;
      ta.select();
    }
  });
  cp.setAttribute("data-pix", cod);
  var ta = el("textarea", "pix-cod");
  ta.readOnly = true;
  ta.rows = 3;
  ta.value = cod;
  ta.hidden = true;
  ta.setAttribute("aria-label", "Código Pix copia e cola");
  box.append(
    el(
      "p",
      "muted pix-dica",
      "No app do banco: Pix → Pix Copia e Cola → cole o código. O valor e o nome de " +
        (px.nome || "Yasmim Araújo") +
        " já aparecem preenchidos; confira antes de confirmar."
    ),
    cp,
    ta
  );
  var qd = el("details", "pix-qrbox"),
    qs = el("summary", "", "Pagar pelo QR code (outro aparelho)");
  qd.appendChild(qs);
  qd.addEventListener("toggle", function () {
    if (qd.open && !qd.querySelector("canvas")) {
      var c = pixQr(cod);
      if (c) {
        c.setAttribute("aria-label", "QR code do Pix de " + money(valor));
        qd.appendChild(c);
        qd.appendChild(
          el("p", "muted pix-dica", "Abra o app do banco no celular, escolha Pix → Ler QR code e aponte para a tela.")
        );
      } else qd.appendChild(el("p", "muted", "Não foi possível mostrar o QR code. Use o botão Copiar código Pix."));
    }
  });
  if (window.matchMedia && window.matchMedia("(min-width: 760px)").matches) qd.open = true;
  box.appendChild(qd);
  box.appendChild(el("p", "pix-passo", "2. Depois, anexe o comprovante"));
  return box;
}
/* V30 (ajuste antes da publicação): pacote e deslocamento da 1ª sessão pendentes juntos viram UM cartão com UM botão de comprovante (quita os dois). */
function finGrupo(itens, proofs) {
  var pk = itens[0],
    resto = itens.slice(1),
    tot = itens.reduce(function (n, c) {
      return n + Number(c.valor || 0);
    }, 0),
    st = finStatus(pk.status),
    it = el("div", "fin-row fin-grupo"),
    top = el("div", "row"),
    left = el("div", "");
  left.appendChild(el("b", "", "Total a pagar: " + money(tot)));
  var ehPk = pk.tipo === "pacote";
  left.appendChild(el("div", "muted", ehPk ? "Pacote + deslocamento da 1ª sessão" : "Atendimento + deslocamento"));
  var right = el("div", "right");
  right.appendChild(el("span", "status " + st[1], st[0]));
  top.append(left, right);
  it.appendChild(top);
  var ul = el("ul", "fin-itens");
  itens.forEach(function (c) {
    var li = el("li", "");
    li.append(el("span", "", descTxt(c.descricao)), el("span", "", money(c.valor)));
    ul.appendChild(li);
  });
  it.appendChild(ul);
  var ids = itens.map(function (c) {
      return Number(c.id);
    }),
    mine = proofs.filter(function (q) {
      return ids.indexOf(Number(q.lancamento_id)) > -1;
    });
  if (mine.length) it.appendChild(proofLinks(mine));
  var mot = itens.filter(function (c) {
    return c.status === "pendente" && c.motivo;
  })[0];
  if (mot)
    it.appendChild(el("div", "notice err", "Comprovante não aceito: " + mot.motivo + ". Envie um novo comprovante."));
  if (pk.status === "comprovante_enviado") {
    var n = el("p", "muted", "Comprovante enviado. A Yasmim confere e confirma os dois pagamentos juntos.");
    n.style.fontSize = "13px";
    it.appendChild(n);
  } else {
    var n2 = el(
      "p",
      "muted",
      "Faça um único Pix de " +
        money(tot) +
        " e anexe um comprovante: ele quita " +
        (ehPk ? "o pacote" : "o atendimento") +
        " e o deslocamento."
    );
    n2.style.fontSize = "13px";
    it.appendChild(n2);
    if (pk.status === "pendente") {
      var pu = pixUI(tot, ids);
      if (pu) it.appendChild(pu);
    }
    var ui = anexarUI(pk, resto);
    ui[0].firstChild.textContent = "Anexar comprovante (" + money(tot) + ")";
    it.append(ui[0], ui[1]);
  }
  return it;
}
function anexarUI(x, junto) {
  var fb = el("p", "msg hidden", ""),
    inp = el("input", "");
  inp.type = "file";
  inp.hidden = true;
  inp.accept = ".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf";
  var btn = button(
    x.status === "comprovante_enviado" ? "Enviar outro comprovante" : "Anexar comprovante",
    "secondary small",
    function () {
      inp.click();
    }
  );
  inp.addEventListener("change", function () {
    var f0 = inp.files && inp.files[0];
    if (!f0) return;
    inp.value = "";
    btn.disabled = true;
    btn.textContent = "Preparando…";
    /* fotos e prints do celular costumam passar de 900 KB: a imagem é reduzida aqui mesmo antes do envio */
    reduzir(f0)
      .then(function (f) {
        if (f.size > 900000) {
          throw new Error(/pdf/i.test(f.type || f.name) ? "pdf_grande" : "grande");
        }
        var fd = new FormData();
        fd.append("lancamento_id", String(x.id));
        if (junto.length)
          fd.append(
            "tambem",
            junto
              .map(function (c) {
                return c.id;
              })
              .join(",")
          );
        fd.append("arquivo", f, f.name);
        btn.textContent = "Enviando…";
        return upload("/api/paciente/comprovante", fd);
      })
      .then(function (r) {
        msg(
          fb,
          r && r.quitando > 1
            ? "Comprovante enviado para " + r.quitando + " cobranças. Ele ficará aguardando a conferência da Yasmim."
            : "Comprovante enviado. Ele ficará aguardando a conferência da Yasmim.",
          "ok"
        );
        return load();
      })
      .catch(function (er) {
        var m = er && er.message,
          T = {
            pdf_grande: "Esse PDF é grande demais (máximo 900 KB). Envie um print (captura de tela) do comprovante.",
            grande: "Não foi possível reduzir essa imagem. Tente um print (captura de tela) do comprovante.",
            formato: "Envie uma foto, print (JPG, PNG ou WebP) ou PDF do comprovante.",
            arquivo_invalido_limite_900kb_pdf_ou_imagem: "Envie uma foto, print ou PDF de até 900 KB.",
            limite_de_comprovantes_por_cobranca:
              "Este pagamento já recebeu o número máximo de comprovantes. Fale com a Yasmim.",
            lancamento_nao_aceita_comprovante:
              "Este pagamento não aceita comprovante agora. Aguarde a confirmação ou fale com a Yasmim.",
            pacote_nao_aceita_pagamento:
              "Este pacote não aceita pagamento agora (foi cancelado ou já está pago). Atualize a página.",
            aguardando_confirmacao: "Aguarde a Yasmim confirmar o horário antes de pagar."
          };
        msg(
          fb,
          T[m] ||
            "Não foi possível enviar" +
              (m && !/^Falha|Failed|NetworkError/.test(m) ? " (" + m + ")" : ". Verifique a internet e tente de novo") +
              ".",
          "err"
        );
        btn.disabled = false;
        btn.textContent = "Anexar comprovante";
      });
  });
  var act = el("div", "fin-actions");
  act.append(btn, inp);
  return [act, fb];
}
/* Reduz foto/print do comprovante para caber no limite (JPEG, lado maior até 1800 px). PDF e arquivos pequenos seguem como estão. */
function reduzir(f) {
  var tipo = String(f.type || "").toLowerCase(),
    nome = String(f.name || "comprovante");
  if (tipo === "application/pdf" || /\.pdf$/i.test(nome)) return Promise.resolve(f);
  if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(tipo) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(nome))
    return Promise.reject(new Error("formato"));
  if (f.size <= 850000 && /^image\/(jpeg|png|webp)$/.test(tipo)) return Promise.resolve(f);
  return new Promise(function (ok, no) {
    var u = URL.createObjectURL(f),
      im = new Image();
    im.onload = function () {
      URL.revokeObjectURL(u);
      var tent = [
          [1800, 0.82],
          [1600, 0.72],
          [1280, 0.65],
          [1024, 0.6]
        ],
        i = 0;
      (function passo() {
        var lado = tent[i][0],
          q = tent[i][1],
          s = Math.min(1, lado / Math.max(im.naturalWidth, im.naturalHeight)),
          c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(im.naturalWidth * s));
        c.height = Math.max(1, Math.round(im.naturalHeight * s));
        var g = c.getContext("2d");
        g.fillStyle = "#fff";
        g.fillRect(0, 0, c.width, c.height);
        g.drawImage(im, 0, 0, c.width, c.height);
        c.toBlob(
          function (b) {
            if (!b) return no(new Error("grande"));
            if (b.size <= 850000 || i === tent.length - 1) {
              try {
                ok(new File([b], nome.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" }));
              } catch (e) {
                b.name = nome.replace(/\.[^.]+$/, "") + ".jpg";
                ok(b);
              }
            } else {
              i++;
              passo();
            }
          },
          "image/jpeg",
          q
        );
      })();
    };
    im.onerror = function () {
      URL.revokeObjectURL(u);
      no(new Error("formato"));
    };
    im.src = u;
  });
}
