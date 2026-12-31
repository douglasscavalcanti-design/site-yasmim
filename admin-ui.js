/* ARQUIVO GERADO a partir de src/telas/ — não edite aqui. Edite as partes e rode: node ferramentas/montar-telas.mjs */
/* Yasmim Araújo — painel administrativo V26 (interface reformulada).
   Carrega depois de admin.js: substitui as telas Pacientes e Financeiro e acrescenta
   avisos, gráficos interativos e indicadores no Dashboard. */
(function () {
  "use strict";
  var UI = { pt: "resumo", chip: "todos", q: "", lim: 40, pq: "" };
  window.UI = UI;

  /* ---------- utilitários ---------- */
  function el(t, c, x) {
    var e = document.createElement(t);
    if (c) e.className = c;
    if (x != null) e.textContent = String(x);
    return e;
  }
  function pnome(id) {
    var p = (D.pacientes || []).filter(function (x) {
      return Number(x.id) === Number(id);
    })[0];
    return p ? p.nome : "Paciente";
  }
  function dstr(s) {
    s = String(s == null ? "" : s);
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4);
    var d = new Date(/^\d+$/.test(s) ? +s : s);
    return isNaN(d) ? "" : d.toLocaleDateString("pt-BR");
  }
  function sum(a) {
    return a.reduce(function (n, x) {
      return n + (Number(x.valor) || 0);
    }, 0);
  }
  function toast(m, k) {
    if (window.YAUI) return YAUI.toast(m, k);
    var t = el("div", "toast " + (k || ""), m);
    t.setAttribute("role", "status");
    document.body.appendChild(t);
    setTimeout(function () {
      t.classList.add("out");
      setTimeout(function () {
        t.remove();
      }, 300);
    }, 3400);
  }
  var ERR = {
    whatsapp_em_uso: "Esse WhatsApp já pertence a outro paciente. Abra a ficha dele em vez de criar ou alterar esta.",
    pacote_pendente_pagamento: "Este pacote ainda está com o pagamento pendente. Confirme o pagamento antes de usá-lo.",
    pacote_nao_cobre_servico: "O serviço escolhido não está incluído nesse pacote.",
    pacote_inativo_ou_invalido: "Este pacote está desativado.",
    lancamento_de_pacote_ativo: "Esse lançamento pertence a um pacote ativo. Arquive ou exclua o pacote para removê-lo.",
    registro_automatico_do_pacote: "É um registro automático do pacote e não pode ser excluído aqui.",
    confirme_exclusao_de_pagamento: "Confirme a exclusão do pagamento.",
    quantidade_menor_que_sessoes_utilizadas: "A quantidade não pode ser menor que as sessões já usadas.",
    arquivo_ilegivel_peca_para_anexar_novamente: "O arquivo não pôde ser lido. Peça um novo comprovante ao paciente.",
    arquivo_invalido_limite_900kb_pdf_ou_imagem: "Use PDF, JPG, PNG ou WebP de até 900 KB.",
    horario_indisponivel:
      "Esse horário não está aberto em Meus horários ou já está ocupado por outro pedido. Abra o horário em Meus horários ou escolha outro.",
    horario: "Horário inválido. Use, por exemplo, 15:00 ou 15:30.",
    data_invalida: "Data inválida. Confira o dia e a hora.",
    deslocamento_invalido: "O deslocamento deve ficar entre R$ 0 e R$ 500.",
    solicitacao_nao_encontrada: "Esta solicitação não existe mais. A lista foi atualizada.",
    pacote_indisponivel_para_conclusao: "O pacote deste pedido está desativado. Reative o pacote antes de concluir.",
    pacote_sem_sessoes_para_conclusao: "O pacote deste pedido não tem mais sessões disponíveis.",
    transicao_invalida: "Essa mudança de situação não é permitida a partir da situação atual. A lista foi atualizada.",
    ja_prorrogado: "Este pacote já foi prorrogado uma vez.",
    pacote_vencido: "A validade deste pacote terminou.",
    pacote_nao_ativo: "O pacote ainda não está ativo (falta confirmar o pagamento).",
    data_fora_da_validade: "A data escolhida fica depois do fim da validade do pacote.",
    horario_ou_saldo_indisponivel: "O horário foi ocupado ou o pacote ficou sem saldo. Escolha outro horário.",
    pacote_sem_sessoes: "O pacote não tem mais sessões disponíveis.",
    pacote_com_agendamentos_abertos: "Há sessões abertas deste pacote. Cancele ou conclua as sessões antes.",
    use_as_acoes_do_pacote: "Use as ações do pacote (Prorrogar, Encerrar ou Cancelar).",
    pacote_so_editavel_antes_do_pagamento:
      "Depois do pagamento, o pacote não pode ser editado. Use Prorrogar ou Encerrar.",
    pacote_ja_em_uso: "Este pacote já tem sessões usadas; o pagamento não pode ser desfeito.",
    use_encerrar_com_devolucao: 'Pacote pago: use "Encerrar com devolução".',
    cancelamento_tardio: "Faltam menos de 12 horas: cancelar agora gasta a sessão.",
    valores_invalidos: "Confira os valores: preço, sessões e validade precisam ser números positivos.",
    item_invalido: "Esse item do catálogo não existe ou está desativado.",
    armazenamento_nao_configurado: "O armazenamento de arquivos ainda não foi ligado no Cloudflare.",
    falha_ao_gravar_arquivo:
      "O armazenamento de arquivos não confirmou a gravação. Nada foi apagado; tente de novo mais tarde.",
    copia_muito_grande: "A cópia ficou grande demais. Tente de novo.",
    mes_invalido: "Escolha um mês válido.",
    horario_ocupado: "Já existe um atendimento nesse horário (contando o intervalo entre atendimentos). Escolha outro.",
    data_no_passado: "Essa data já passou. Para um atendimento que já aconteceu, use Registrar atendimento realizado.",
    servico: "Escolha o serviço."
  };
  function msgErr(er) {
    var m = er && er.message;
    return (
      ERR[m] ||
      "Não foi possível concluir" +
        (m && !/^Falha|Failed|NetworkError/.test(m) ? " (" + m + ")" : ". Verifique a conexão e tente de novo") +
        "."
    );
  }
  /* V71: código de envio de uma janela: salvar de novo depois de um erro de internet não duplica o registro */
  function codigoEnvio() {
    var a = new Uint8Array(12);
    (window.crypto || window.msCrypto).getRandomValues(a);
    return Array.prototype.map
      .call(a, function (x) {
        return ("0" + x.toString(16)).slice(-2);
      })
      .join("");
  }
  /* V69: fecha a janela só quando a gravação deu certo; se deu erro, a janela fica aberta com o que foi digitado */
  function fecharSeDeuCerto(close) {
    return function (r) {
      if (r) close();
      return r;
    };
  }
  /* executa uma ação, avisa e recarrega os dados */
  function run(btn, p, ok) {
    if (btn) btn.disabled = true;
    return p
      .then(function (r) {
        if (ok) toast(ok, "ok");
        return load().then(function () {
          return r;
        });
      })
      .catch(function (er) {
        toast(msgErr(er), "err");
        throw er;
      })
      .then(
        function (r) {
          if (btn) btn.disabled = false;
          return r;
        },
        function () {
          if (btn) btn.disabled = false;
        }
      );
  }
  function btn(txt, cls, fn) {
    var b = el("button", cls || "", txt);
    b.type = "button";
    if (fn) b.onclick = fn;
    return b;
  }
  function inp(type, val, ph, ex) {
    var i = el("input");
    i.type = type;
    if (val != null) i.value = val;
    if (ph) i.placeholder = ph;
    for (var k in ex || {}) i.setAttribute(k, ex[k]);
    return i;
  }
  function sel(opts, val) {
    var s = el("select");
    opts.forEach(function (o) {
      var op = el("option", "", o[1]);
      op.value = o[0];
      s.appendChild(op);
    });
    if (val != null) s.value = val;
    return s;
  }
  function fld(label, input, hint) {
    var w = el("label", "fld");
    w.appendChild(el("span", "fl", label));
    w.appendChild(input);
    if (hint) w.appendChild(el("small", "fh", hint));
    return w;
  }

  /* ---------- janela (modal) ---------- */
  function modal(title, build, wide) {
    var ov = el("div", "mdl"),
      box = el("div", "mdl-box" + (wide ? " wide" : "")),
      hd = el("div", "mdl-hd"),
      bd = el("div", "mdl-bd"),
      x = el("button", "mdl-x", "×");
    x.type = "button";
    x.setAttribute("aria-label", "Fechar");
    hd.append(el("h3", "", title), x);
    box.append(hd, bd);
    ov.appendChild(box);
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    function close() {
      ov.remove();
      document.removeEventListener("keydown", key);
      if (!document.querySelector(".mdl")) document.body.classList.remove("nomdl");
    }
    function key(e) {
      if (e.key === "Escape") {
        var all = document.querySelectorAll(".mdl");
        if (all[all.length - 1] === ov) close();
      }
    }
    x.onclick = close;
    ov.addEventListener("mousedown", function (e) {
      if (e.target === ov) close();
    });
    document.addEventListener("keydown", key);
    document.body.appendChild(ov);
    document.body.classList.add("nomdl");
    build(bd, close);
    var f = bd.querySelector("input:not([type=file]):not([type=checkbox]),select,textarea");
    if (f)
      setTimeout(function () {
        f.focus();
      }, 30);
    return close;
  }
  /* V44: confirmação com a janela do kit (resumo + foco em "Voltar" nas ações delicadas). extra = { itens, nota, focoVoltar } */
  function confirma(o) {
    if (window.YAUI) return YAUI.confirmar(o);
    return new Promise(function (res) {
      ask0(o.titulo, o.texto, o.ok, o.perigo, function () {
        res(true);
        if (o.aoConfirmar) o.aoConfirmar();
      });
    });
  }
  function ask(title, text, okTxt, danger, fn, extra) {
    extra = extra || {};
    if (window.YAUI)
      return YAUI.confirmar({
        titulo: title,
        texto: text,
        ok: okTxt,
        perigo: !!danger,
        itens: extra.itens,
        nota: extra.nota,
        focoVoltar: extra.focoVoltar,
        aoConfirmar: fn
      });
    return ask0(title, text, okTxt, danger, fn);
  }
  function ask0(title, text, okTxt, danger, fn) {
    modal(title, function (bd, close) {
      bd.appendChild(el("p", "ask", text));
      var ac = el("div", "mdl-ac");
      ac.append(
        btn("Cancelar", "t", close),
        btn(okTxt, danger ? "r" : "s", function () {
          close();
          fn();
        })
      );
      bd.appendChild(ac);
    });
  }
  function actions(bd) {
    var ac = el("div", "mdl-ac");
    bd.appendChild(ac);
    return ac;
  }

  /* ---------- menu "⋯" ---------- */
  function menu(anchor, items) {
    [].forEach.call(document.querySelectorAll(".mnu"), function (m) {
      m.remove();
    });
    var m = el("div", "mnu");
    m.setAttribute("role", "menu");
    items.filter(Boolean).forEach(function (it) {
      var b = el("button", it.danger ? "danger" : "", it.t);
      b.type = "button";
      b.setAttribute("role", "menuitem");
      b.onclick = function () {
        m.remove();
        it.f();
      };
      m.appendChild(b);
    });
    document.body.appendChild(m);
    var r = anchor.getBoundingClientRect(),
      w = m.offsetWidth,
      vw = document.documentElement.clientWidth;
    m.style.top = window.scrollY + r.bottom + 4 + "px";
    m.style.left = Math.max(8, Math.min(window.scrollX + r.right - w, window.scrollX + vw - w - 8)) + "px";
    setTimeout(function () {
      function off(e) {
        if (!m.contains(e.target)) {
          m.remove();
          document.removeEventListener("mousedown", off, true);
        }
      }
      document.addEventListener("mousedown", off, true);
    }, 0);
  }
  function moreBtn(items) {
    var b = el("button", "more", "⋯");
    b.type = "button";
    b.setAttribute("aria-label", "Mais ações");
    b.onclick = function (e) {
      e.stopPropagation();
      menu(b, items);
    };
    return b;
  }

  /* ---------- financeiro: modelos ---------- */
  var FS = {
    pendente: ["A receber", "wait"],
    comprovante_enviado: ["Conferir", "attn"],
    pago: ["Pago", "ok"],
    incluido_no_pacote: ["No pacote", "muted"],
    sem_status: ["Sem registro", "muted"],
    cancelado: ["Cancelado", "cancel"],
    estornado: ["Devolvido", "muted"]
  };
  function fStat(x) {
    return FS[x.status] || FS.pendente;
  }
  function tipoLabel(x) {
    return x.tipo === "pacote"
      ? "Pacote"
      : x.servico === "Deslocamento"
        ? "Deslocamento"
        : x.tipo === "avulso"
          ? "Sessão avulsa"
          : x.tipo === "pacote_sessao"
            ? "Uso de pacote"
            : "Outro";
  }
  function lancs() {
    return D.lancamentos || [];
  }
  function lancById(id) {
    return lancs().filter(function (l) {
      return Number(l.id) === Number(id);
    })[0];
  }
  function proofsOf(id) {
    return (D.comprovantes || []).filter(function (z) {
      return Number(z.lancamento_id) === Number(id);
    });
  }
  var FORMAS = [
    ["", "Não informada"],
    ["Pix", "Pix"],
    ["Dinheiro", "Dinheiro"],
    ["Cartão de crédito", "Cartão de crédito"],
    ["Cartão de débito", "Cartão de débito"],
    ["Outro", "Outro"]
  ];

  /* Reduz foto/print para caber no limite (JPEG, lado maior até 1800 px). PDF e arquivos pequenos seguem como estão. */
  function reduzirImg(f) {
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
          k = 0;
        (function passo() {
          var s = Math.min(1, tent[k][0] / Math.max(im.naturalWidth, im.naturalHeight)),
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
              if (b.size <= 850000 || k === tent.length - 1) {
                var nm = nome.replace(/\.[^.]+$/, "") + ".jpg";
                try {
                  ok(new File([b], nm, { type: "image/jpeg" }));
                } catch (e) {
                  b.name = nm;
                  ok(b);
                }
              } else {
                k++;
                passo();
              }
            },
            "image/jpeg",
            tent[k][1]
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
  function pickFile(onFile) {
    var i = inp("file", null, null, {
      accept: ".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
    });
    i.hidden = true;
    i.onchange = function () {
      var f0 = i.files && i.files[0];
      if (!f0) return;
      i.value = "";
      /* foto ou print grande do celular: reduz aqui antes de enviar */
      reduzirImg(f0)
        .then(function (f) {
          if (f.size > 900000) throw new Error(/pdf/i.test(f.type || f.name) ? "pdf_grande" : "grande");
          onFile(f);
        })
        .catch(function (er) {
          toast(
            er && er.message === "pdf_grande"
              ? "Esse PDF passa de 900 KB. Use um print (captura de tela) do comprovante."
              : er && er.message === "formato"
                ? "Use foto, print (JPG, PNG ou WebP) ou PDF."
                : "Não foi possível preparar o arquivo. Tente um print do comprovante.",
            "err"
          );
        });
    };
    document.body.appendChild(i);
    i.click();
    setTimeout(function () {
      i.remove();
    }, 60000);
  }
  function anexar(lid) {
    pickFile(function (f) {
      var fd = new FormData();
      fd.append("lancamento_id", String(lid));
      fd.append("arquivo", f);
      toast("Enviando comprovante…");
      uploadApi("/api/admin/comprovante", fd)
        .then(function () {
          toast("Comprovante anexado e pagamento confirmado.", "ok");
          return load();
        })
        .catch(function (er) {
          toast(msgErr(er), "err");
        });
    });
  }

  /* ---------- linha de lançamento (compacta) ---------- */
  function lancRow(x, o) {
    o = o || {};
    var st = fStat(x),
      r = el("div", "lrow st-" + st[1]),
      main = el("div", "lmain");
    if (o.pac) {
      var nb = el("button", "lnk lpac", pnome(x.paciente_id));
      nb.type = "button";
      nb.title = "Abrir a ficha do paciente";
      nb.onclick = function () {
        if (window.abrirFicha) abrirFicha(x.paciente_id, "financeiro");
      };
      main.appendChild(nb);
    } else main.appendChild(el("b", "", descTxt(x.descricao)));
    main.appendChild(
      el(
        "small",
        "",
        (o.pac ? descTxt(x.descricao) + " · " : "") +
          dstr(x.criado) +
          " · " +
          tipoLabel(x) +
          (x.forma_pagamento ? " · " + x.forma_pagamento : "")
      )
    );
    var pr = proofsOf(x.id);
    if (pr.length)
      main.appendChild(el("small", "lproof", "📎 " + pr.length + (pr.length > 1 ? " comprovantes" : " comprovante")));
    var act = el("div", "lact"),
      primary;
    if (x.status === "comprovante_enviado")
      primary = btn("Conferir", "s sm", function () {
        lancModal(x.id);
      });
    else if (x.status === "pendente" || x.status === "sem_status")
      primary = btn("Receber", "s sm", function () {
        receberModal(x.id);
      });
    else
      primary = btn("Detalhes", "t sm", function () {
        lancModal(x.id);
      });
    act.append(primary, moreBtn(lancMenu(x, o)));
    r.append(main, el("div", "lval", brl(x.valor)), el("span", "chip " + st[1], st[0]), act);
    return r;
  }
  function lancMenu(x, o) {
    var s = x.status,
      items = [
        {
          t: "Detalhes e comprovantes",
          f: function () {
            lancModal(x.id);
          }
        }
      ];
    if (Number(x.valor) > 0 && s !== "cancelado")
      items.push({
        t: "Anexar comprovante / recibo",
        f: function () {
          anexar(x.id);
        }
      });
    if (o && o.pac)
      items.push({
        t: "Abrir ficha do paciente",
        f: function () {
          UI.pt = "financeiro";
          PS = Number(x.paciente_id);
          abrirAba("c");
        }
      });
    if (dePaciente(x))
      items.push(
        {
          t: "Aprovar pagamento",
          f: function () {
            aprovarModal(x.id);
          }
        },
        {
          t: "Recusar comprovante (com motivo)",
          f: function () {
            recusarModal(x.id);
          }
        }
      );
    if (s === "pago" || s === "comprovante_enviado")
      items.push({
        t: "Marcar como pendente",
        f: function () {
          confirma({
            titulo: "Voltar para pendente",
            texto: "Este pagamento deixa de contar como recebido e volta para “a receber”.",
            itens: [
              ["Paciente", pnome(x.paciente_id)],
              ["Valor", brl(x.valor)],
              ["Cobrança", descTxt(x.descricao)]
            ],
            ok: "Marcar como pendente",
            perigo: true
          }).then(function (sim) {
            if (sim)
              run(
                null,
                api("/api/admin/lancamento", { id: x.id, status: "pendente" }),
                "Lançamento marcado como pendente."
              );
          });
        }
      });
    if (s === "pendente" || s === "comprovante_enviado" || s === "sem_status")
      items.push({
        t: "Cancelar lançamento",
        f: function () {
          ask(
            "Cancelar lançamento",
            "O lançamento “" + descTxt(x.descricao) + "” ficará como cancelado e sairá dos valores a receber.",
            "Cancelar lançamento",
            true,
            function () {
              run(null, api("/api/admin/lancamento", { id: x.id, status: "cancelado" }), "Lançamento cancelado.");
            }
          );
        }
      });
    if (s !== "incluido_no_pacote")
      items.push({
        t: "Excluir registro",
        danger: true,
        f: function () {
          excluirLanc(x);
        }
      });
    return items;
  }
  function excluirLanc(x) {
    var pago = x.status === "pago",
      n = proofsOf(x.id).length;
    ask(
      pago ? "Excluir pagamento recebido" : "Excluir lançamento",
      "Excluir “" +
        x.descricao +
        "” (" +
        brl(x.valor) +
        ")" +
        (n ? " e " + (n === 1 ? "1 comprovante anexado" : n + " comprovantes anexados") : "") +
        "? " +
        (pago ? "Este pagamento está CONFIRMADO: o total recebido vai diminuir. " : "") +
        "Esta ação não pode ser desfeita.",
      "Excluir definitivamente",
      true,
      function () {
        run(null, api("/api/admin/lancamento", { id: x.id, apagar: 1, confirmar_pago: pago }), "Lançamento excluído.");
      }
    );
  }

  /* ---------- comprovante (prévia + abrir/baixar) ---------- */
  function proofItem(z) {
    var w = el("div", "proof"),
      m = el("div", "pm");
    m.append(
      el("b", "", z.nome || "Comprovante"),
      el(
        "small",
        "",
        (z.enviado_por === "paciente" ? "Enviado pelo paciente" : "Anexado pela administração") +
          " · " +
          dstr(z.criado) +
          " · " +
          Math.max(1, Math.round((z.tamanho || 0) / 1024)) +
          " KB"
      )
    );
    var ln = el("div", "pl"),
      a = el("a", "lnk", "Abrir");
    a.href = "/api/admin/comprovante/" + z.id;
    a.target = "_blank";
    a.rel = "noopener";
    var d = el("a", "lnk", "Baixar");
    d.href = "/api/admin/comprovante/" + z.id + "?baixar=1";
    ln.append(a, d);
    if (/^image\//.test(z.mime || "")) {
      var im = el("img", "pv");
      im.alt = "Prévia do comprovante";
      w.appendChild(im);
      fetch(a.href, { credentials: "same-origin" })
        .then(function (r) {
          return r.ok ? r.blob() : Promise.reject();
        })
        .then(function (b) {
          im.src = URL.createObjectURL(b);
        })
        .catch(function () {
          im.remove();
        });
    } else w.appendChild(el("div", "pdfbadge", z.mime === "application/pdf" ? "PDF" : "ARQ"));
    w.append(m, ln);
    return w;
  }
  function lancModal(id) {
    var x = lancById(id);
    if (!x) return;
    modal(
      "Lançamento",
      function (bd, close) {
        var st = fStat(x),
          top = el("div", "lm-top");
        top.append(el("div", "lm-val", brl(x.valor)), el("span", "chip " + st[1], st[0]));
        bd.appendChild(top);
        var dl = el("dl", "facts");
        [
          ["Paciente", pnome(x.paciente_id)],
          ["Descrição", descTxt(x.descricao)],
          ["Tipo", tipoLabel(x)],
          ["Criado em", dstr(x.criado)],
          ["Forma de pagamento", x.forma_pagamento || "Não informada"]
        ]
          .concat(Number(x.sessoes) > 0 ? [["Sessões", x.sessoes]] : [])
          .forEach(function (f) {
            dl.append(el("dt", "", f[0]), el("dd", "", f[1]));
          });
        bd.appendChild(dl);
        var pr = proofsOf(x.id),
          cb = el("div", "proofbox");
        cb.appendChild(el("h4", "", "Comprovantes"));
        if (!pr.length) cb.appendChild(el("p", "muted", "Nenhum comprovante anexado."));
        pr.forEach(function (z) {
          cb.appendChild(proofItem(z));
        });
        bd.appendChild(cb);
        var ac = actions(bd),
          s = x.status;
        if (dePaciente(x)) {
          /* V37: aprovar e recusar direto aqui (antes um botão só abria outra janela) */
          var lt = loteDe(x),
            tot = lt.reduce(function (a, l) {
              return a + (Number(l.valor) || 0);
            }, 0);
          if (lt.length > 1) {
            var ul = el("ul", "lote");
            lt.forEach(function (l) {
              ul.appendChild(el("li", "", descTxt(l.descricao) + " — " + brl(l.valor)));
            });
            bd.insertBefore(fld("Este comprovante paga " + lt.length + " cobranças (total " + brl(tot) + ")", ul), ac);
          }
          ac.append(
            btn("Aprovar pagamento", "s", function () {
              aprovar(x, lt, this).then(function (r) {
                if (r) close();
              });
            }),
            btn("Recusar comprovante", "r", function () {
              close();
              recusarModal(x.id);
            })
          );
        } else if (s !== "pago" && s !== "cancelado" && s !== "incluido_no_pacote" && s !== "estornado")
          ac.appendChild(
            btn("Confirmar pagamento", "s", function () {
              close();
              receberModal(x.id);
            })
          );
        if (Number(x.valor) > 0 && s !== "cancelado")
          ac.appendChild(
            btn("Anexar comprovante", "t", function () {
              close();
              anexar(x.id);
            })
          );
        if (s === "pago" || s === "comprovante_enviado")
          ac.appendChild(
            btn("Marcar pendente", "t", function () {
              close();
              confirma({
                titulo: "Voltar para pendente",
                texto: "Este pagamento deixa de contar como recebido e volta para “a receber”.",
                itens: [
                  ["Paciente", pnome(x.paciente_id)],
                  ["Valor", brl(x.valor)],
                  ["Cobrança", descTxt(x.descricao)]
                ],
                ok: "Marcar como pendente",
                perigo: true
              }).then(function (sim) {
                if (sim)
                  run(
                    null,
                    api("/api/admin/lancamento", { id: x.id, status: "pendente" }),
                    "Lançamento marcado como pendente."
                  );
              });
            })
          );
        var lk = el("div", "lm-links"),
          mref = /^(?:lead|desl):(\d+)$/.exec(String(x.referencia || "")),
          ld = mref
            ? (D.leads || []).filter(function (l) {
                return Number(l.id) === Number(mref[1]);
              })[0]
            : null;
        lk.appendChild(
          btn("Abrir ficha do paciente", "t sm", function () {
            close();
            if (window.abrirFicha) abrirFicha(x.paciente_id, "financeiro");
          })
        );
        if (ld && window.irPedido)
          lk.appendChild(
            btn("Ver pedido de origem", "t sm", function () {
              close();
              irPedido(ld);
            })
          );
        bd.appendChild(lk);
        if (s !== "incluido_no_pacote")
          ac.appendChild(
            btn("Excluir", "r", function () {
              close();
              excluirLanc(x);
            })
          );
      },
      true
    );
  }
  /* V30: comprovante enviado pelo paciente — aprovar (quita todo o lote) ou recusar com motivo */
  function loteDe(x) {
    var z = proofsOf(x.id).filter(function (p) {
      return p.enviado_por === "paciente";
    })[0];
    if (!z || !z.lote) return [x];
    var ids = (D.comprovantes || [])
      .filter(function (p) {
        return p.lote === z.lote;
      })
      .map(function (p) {
        return Number(p.lancamento_id);
      });
    return lancs().filter(function (l) {
      return ids.indexOf(Number(l.id)) > -1;
    });
  }
  function aprovar(x, lt, b) {
    var tot = lt.reduce(function (a, l) {
      return a + (Number(l.valor) || 0);
    }, 0);
    return confirma({
      titulo: "Confirmar recebimento",
      texto: "Você conferiu no aplicativo do banco que o Pix caiu na sua conta?",
      itens: [
        ["Paciente", pnome(x.paciente_id)],
        ["Valor", brl(tot)],
        [lt.length > 1 ? "Cobranças" : "Cobrança", lt.length > 1 ? lt.length + " cobranças" : descTxt(x.descricao)]
      ],
      nota:
        "Ao confirmar, " +
        (lt.length > 1 ? "as cobranças ficam pagas" : "a cobrança fica paga") +
        " e o paciente recebe o aviso de pagamento confirmado.",
      ok: "Sim, o Pix caiu",
      focoVoltar: true
    }).then(function (sim) {
      if (!sim) return false;
      return run(
        b,
        api("/api/admin/lancamento", { id: x.id, acao: "aprovar" }),
        "Pagamento aprovado" + (lt.length > 1 ? " (" + lt.length + " cobranças)" : "") + ". O paciente foi avisado."
      );
    });
  }
  function dePaciente(x) {
    return (
      x.status === "comprovante_enviado" &&
      proofsOf(x.id).some(function (p) {
        return p.enviado_por === "paciente";
      })
    );
  }
  function aprovarModal(id) {
    var x = lancById(id);
    if (!x) return;
    var lt = loteDe(x),
      tot = lt.reduce(function (a, l) {
        return a + (Number(l.valor) || 0);
      }, 0);
    modal(
      "Conferir comprovante",
      function (bd, close) {
        bd.appendChild(el("p", "ask", pnome(x.paciente_id) + " enviou um comprovante de Pix."));
        var ul = el("ul", "lote");
        lt.forEach(function (l) {
          ul.appendChild(el("li", "", descTxt(l.descricao) + " — " + brl(l.valor)));
        });
        bd.appendChild(
          fld(
            lt.length > 1 ? "Este comprovante paga " + lt.length + " cobranças (total " + brl(tot) + ")" : "Cobrança",
            ul
          )
        );
        var pr = proofsOf(x.id);
        if (pr.length) {
          var cb = el("div", "proofbox");
          pr.forEach(function (z) {
            cb.appendChild(proofItem(z));
          });
          bd.appendChild(cb);
        }
        var ac = actions(bd);
        ac.append(
          btn("Voltar", "t", close),
          btn("Recusar comprovante", "t", function () {
            close();
            recusarModal(id);
          }),
          btn("Aprovar pagamento", "s", function () {
            aprovar(x, lt, this).then(function (r) {
              if (r) close();
            });
          })
        );
      },
      true
    );
  }
  function recusarModal(id) {
    var x = lancById(id);
    if (!x) return;
    modal(
      "Recusar comprovante",
      function (bd, close) {
        bd.appendChild(
          el(
            "p",
            "ask",
            "O comprovante volta para o paciente, que vê o motivo e pode enviar de novo. As cobranças ficam a receber."
          )
        );
        var mt = inp("text", "", "Ex.: valor diferente do total", { maxlength: 200 });
        bd.appendChild(fld("Motivo (o paciente vê)", mt));
        var ac = actions(bd);
        ac.append(
          btn("Voltar", "t", close),
          btn("Recusar comprovante", "r", function () {
            if (!mt.value.trim()) return toast("Escreva o motivo para o paciente entender.", "err");
            var b = this;
            run(
              b,
              api("/api/admin/lancamento", { id: x.id, acao: "recusar", motivo: mt.value.trim() }),
              "Comprovante recusado. O paciente foi avisado."
            ).then(fecharSeDeuCerto(close));
          })
        );
      },
      true
    );
  }
  function receberModal(id) {
    var x = lancById(id);
    if (!x) return;
    if (dePaciente(x)) return aprovarModal(id);
    modal(
      "Confirmar recebimento",
      function (bd, close) {
        bd.appendChild(el("p", "ask", brl(x.valor) + " · " + pnome(x.paciente_id) + " — " + descTxt(x.descricao)));
        var pr = proofsOf(x.id);
        if (pr.length) {
          var cb = el("div", "proofbox");
          cb.appendChild(el("h4", "", "Comprovante enviado"));
          pr.forEach(function (z) {
            cb.appendChild(proofItem(z));
          });
          bd.appendChild(cb);
        }
        var fm = sel(FORMAS, x.forma_pagamento || (pr.length ? "Pix" : ""));
        bd.appendChild(fld("Forma de pagamento", fm));
        var ac = actions(bd);
        ac.append(
          btn("Cancelar", "t", close),
          btn("Confirmar pagamento", "s", function () {
            var b = this;
            confirma({
              titulo: "Confirmar recebimento",
              texto: "Você já recebeu este valor?",
              itens: [
                ["Paciente", pnome(x.paciente_id)],
                ["Valor", brl(x.valor)],
                ["Cobrança", descTxt(x.descricao)],
                ["Forma", fm.value || "não informada"]
              ],
              nota: "Ao confirmar, a cobrança fica paga e entra no recebido do Financeiro.",
              ok: "Sim, recebi",
              focoVoltar: true
            }).then(function (sim) {
              if (sim)
                run(
                  b,
                  api("/api/admin/lancamento", { id: x.id, status: "pago", forma_pagamento: fm.value }),
                  "Pagamento confirmado."
                ).then(fecharSeDeuCerto(close));
            });
          })
        );
      },
      true
    );
  }

  var NOME_SVC = {
    "Massagem relaxante + Ventosaterapia": "Relaxamento Terapêutico",
    "Liberação miofascial + Ventosaterapia": "Alívio e Recuperação",
    "Ventosa + Liberação + Dry needling": "Recuperação Integrada"
  };
  function nomeSvc(s) {
    return NOME_SVC[s] || s || "";
  }
  function precoSvc(s) {
    var x = (window.SVC || []).filter(function (y) {
      return y[0] === s;
    })[0];
    return x ? Number(x[1]) : 0;
  }
  /* Novo lançamento: escolha o que está cobrando; descrição e valor vêm preenchidos (pode mudar). opt = { tipo, servico, valor, descricao } */
  function novoLancModal(preId, opt) {
    opt = opt || {};
    modal("Novo lançamento", function (bd, close) {
      var envio = codigoEnvio(),
        ps = (D.pacientes || []).slice().sort(function (a, b) {
          return String(a.nome).localeCompare(String(b.nome), "pt-BR");
        });
      var sp = sel(
        [["", "Escolha o paciente"]].concat(
          ps.map(function (p) {
            return [p.id, p.nome];
          })
        ),
        preId || ""
      );
      var OPC = (window.SVC || [])
        .map(function (x) {
          return { k: "svc:" + x[0], t: nomeSvc(x[0]), s: brl(x[1]) + " · sessão", svc: x[0], v: Number(x[1]) };
        })
        .concat([
          { k: "pacote", t: "Pacote de sessões", s: "várias sessões, um pagamento" },
          { k: "desl", t: "Deslocamento", s: "valor a combinar" },
          { k: "outro", t: "Outro valor", s: "cobrança avulsa, você define" }
        ]);
      /* V62: as opções podem ser combinadas (atendimento + deslocamento + outro valor) numa cobrança só,
         para o paciente pagar tudo num Pix. O pacote continua sozinho (ele cria o pacote na ficha). */
      var pac = opt.tipo === "pacote",
        svcK = pac || opt.tipo === "desl" || opt.tipo === "outro" ? "" : opt.servico || (window.SVC || [[""]])[0][0],
        des = opt.tipo === "desl",
        out = opt.tipo === "outro",
        cur = "",
        grid = el("div", "opc"),
        bts = {};
      function qtd() {
        return (svcK ? 1 : 0) + (des ? 1 : 0) + (out ? 1 : 0);
      }
      function chaveAtual() {
        return pac ? "pacote" : svcK ? "svc:" + svcK : des ? "desl" : out ? "outro" : "";
      }
      OPC.forEach(function (o) {
        var b = el("button", "opc-b");
        b.type = "button";
        b.append(el("b", "", o.t), el("small", "", o.s));
        b.onclick = function () {
          guardaUnico();
          if (o.k === "pacote") {
            pac = !pac;
            if (pac) svcK = "";
            if (pac) des = out = false;
          } else {
            pac = false;
            if (o.svc) svcK = svcK === o.svc ? "" : o.svc;
            else if (o.k === "desl") des = !des;
            else out = !out;
            if (o.svc && svcK) ivS.dataset.auto = "1";
          }
          desc.dataset.auto = "1";
          val.dataset.auto = "1";
          aplica();
        };
        bts[o.k] = b;
        grid.appendChild(b);
      });
      var desc = inp("text", opt.descricao || "", "Ex.: Sessão – Relaxamento Terapêutico", { maxlength: 180 }),
        val = inp("number", opt.valor != null ? opt.valor : "", "0,00", { min: 0, step: "0.01", inputmode: "decimal" });
      desc.classList.add("lc-desc");
      desc.dataset.auto = opt.descricao ? "0" : "1";
      val.dataset.auto = opt.valor != null ? "0" : "1";
      desc.oninput = function () {
        desc.dataset.auto = "0";
      };
      val.oninput = function () {
        val.dataset.auto = "0";
        dica();
      };
      /* Itens da cobrança combinada: um valor para cada parte. */
      var num = function (ph) {
          return inp("number", "", ph || "0,00", { min: 0, step: "0.01", inputmode: "decimal" });
        },
        ivS = num(),
        ivD = num("A combinar"),
        ivO = num(),
        odO = inp("text", "", "O que é (ex.: Óleo essencial)", { maxlength: 60 });
      ivS.dataset.auto = "1";
      [ivS, ivD, ivO, odO].forEach(function (x) {
        x.oninput = function () {
          if (x === ivS) ivS.dataset.auto = "0";
          aplica();
        };
      });
      var lS = el("span", "cmb-n"),
        rS = el("div", "cmb-l"),
        rD = el("div", "cmb-l"),
        rO = el("div", "cmb-l cmb-o");
      rS.append(lS, ivS);
      rD.append(el("span", "cmb-n", "Deslocamento"), ivD);
      rO.append(odO, ivO);
      var cmb = el("div", "cmb");
      cmb.append(el("div", "fl", "Valor de cada parte"), rS, rD, rO);
      function numv(x) {
        return Number(String(x.value).replace(",", "."));
      }
      /* Ao passar de uma opção para duas, o valor e o texto já digitados acompanham. */
      function guardaUnico() {
        if (qtd() !== 1 || pac) return;
        if (svcK && val.dataset.auto === "0") {
          ivS.value = val.value;
          ivS.dataset.auto = "0";
        }
        if (des && String(val.value).trim() !== "") ivD.value = val.value;
        if (out) {
          if (String(val.value).trim() !== "") ivO.value = val.value;
          if (desc.dataset.auto === "0") odO.value = desc.value;
        }
      }
      var qt = inp("number", "5", "5", { min: 1, max: 100 }),
        psv = sel(
          [["", "Qualquer serviço"]].concat(
            (window.SVC || []).map(function (x) {
              return [x[0], nomeSvc(x[0]) + " (" + brl(x[1]) + ")"];
            })
          ),
          (window.SVC || [[""]])[0][0]
        );
      var pkw = el("div", "opc-pk");
      pkw.append(
        fld("Quantidade de sessões", qt),
        fld("Serviço do pacote", psv, "O pacote só poderá ser usado neste serviço.")
      );
      qt.oninput = psv.onchange = function () {
        aplica();
      };
      var hint = el("p", "fh opc-h");
      var pg = el("input");
      pg.type = "checkbox";
      var pgl = el("label", "chk");
      pgl.append(pg, document.createTextNode(" Já foi pago"));
      var fm = sel(FORMAS, "Pix");
      var fmw = fld("Forma de pagamento", fm);
      fmw.hidden = true;
      pg.onchange = function () {
        fmw.hidden = !pg.checked;
        dica();
      };
      var res = el("p", "muted opc-r");
      var valw = fld("Valor (R$)", val);
      /* V63: espelho no histórico de atendimentos (vem desmarcado quando a cobrança nasce de um pedido,
         porque o pedido concluído já registra o atendimento). */
      var atc = el("input"),
        atd = inp("date", D.hoje || new Date().toISOString().slice(0, 10)),
        atw = el("div", "at-esp"),
        atl = el("label", "chk");
      atc.type = "checkbox";
      atc.checked = !opt.servico;
      atl.append(atc, document.createTextNode(" Lançar também no histórico de atendimentos"));
      var atdw = fld("Data do atendimento", atd);
      atw.append(atl, atdw);
      atdw.hidden = !atc.checked;
      atc.onchange = function () {
        atdw.hidden = !atc.checked;
      };
      bd.append(
        fld("Paciente", sp),
        el("div", "fl", "O que você está cobrando?"),
        el("p", "fh opc-dc", "Pode marcar mais de um (ex.: sessão + deslocamento): vira uma cobrança só."),
        grid,
        pkw,
        cmb,
        fld("Descrição (aparece para o paciente)", desc),
        valw,
        hint,
        atw,
        pgl,
        fmw,
        res
      );
      function sugerido() {
        if (cur.indexOf("svc:") === 0) {
          var s = cur.slice(4);
          return {
            d: "Sessão – " + nomeSvc(s),
            v: precoSvc(s),
            info: "Valor do site: " + brl(precoSvc(s)) + ". Pode mudar se combinou outro preço."
          };
        }
        if (cur === "pacote") {
          var n = Math.max(1, parseInt(qt.value, 10) || 1),
            s2 = psv.value,
            pr = precoSvc(s2);
          return {
            d: "Pacote " + plural(n, "sessão", "sessões") + (s2 ? " – " + nomeSvc(s2) : ""),
            v: pr ? pr * n : null,
            info: pr
              ? n + " × " + brl(pr) + " = " + brl(pr * n) + ". Se der desconto, é só mudar o valor."
              : "Informe o valor total do pacote."
          };
        }
        if (cur === "desl")
          return {
            d: "Deslocamento",
            v: null,
            info: "O deslocamento é a combinar: digite o valor que você combinou com o paciente."
          };
        if (cur === "combinado") {
          var partes = [],
            tot = 0,
            falta = false;
          if (svcK) {
            var vs = numv(ivS);
            partes.push("Sessão – " + nomeSvc(svcK) + (vs > 0 ? " (" + brl(vs) + ")" : ""));
            if (vs > 0) tot += vs;
            else falta = true;
          }
          if (des) {
            var vd = numv(ivD);
            partes.push("Deslocamento" + (vd > 0 ? " (" + brl(vd) + ")" : ""));
            if (vd > 0) tot += vd;
            else falta = true;
          }
          if (out) {
            var vo = numv(ivO);
            partes.push((odO.value.trim() || "Outro") + (vo > 0 ? " (" + brl(vo) + ")" : ""));
            if (vo > 0) tot += vo;
            else falta = true;
          }
          return {
            d: partes.join(" + "),
            v: tot,
            info: falta
              ? "Preencha o valor de cada parte. O total é somado sozinho."
              : "Total: " + brl(tot) + ". O paciente paga tudo de uma vez."
          };
        }
        if (cur === "") return { d: "", v: null, info: "Escolha acima o que está cobrando (pode marcar mais de um)." };
        return { d: "", v: null, info: "Escreva o que está sendo cobrado e o valor." };
      }
      function dica() {
        var v = Number(String(val.value).replace(",", "."));
        res.textContent = !(v > 0)
          ? ""
          : pg.checked
            ? "Fica registrado como pago."
            : cur === "pacote"
              ? "Cria o pacote na ficha do paciente e uma cobrança Pix de " + brl(v) + " na Área do Paciente."
              : cur === "combinado"
                ? "Vai aparecer como uma única cobrança Pix de " + brl(v) + " na Área do Paciente."
                : "Vai aparecer como cobrança Pix de " + brl(v) + " na Área do Paciente.";
      }
      function aplica() {
        cur = !pac && qtd() > 1 ? "combinado" : chaveAtual();
        Object.keys(bts).forEach(function (k) {
          var on = k === "pacote" ? pac : k === "desl" ? des : k === "outro" ? out : k === "svc:" + svcK;
          bts[k].classList.toggle("on", on);
          bts[k].setAttribute("aria-pressed", on ? "true" : "false");
        });
        var cb = cur === "combinado";
        cmb.hidden = !cb;
        atw.hidden = pac || !svcK;
        rS.hidden = !svcK;
        rD.hidden = !des;
        rO.hidden = !out;
        if (svcK) {
          lS.textContent = "Sessão – " + nomeSvc(svcK);
          if (ivS.dataset.auto === "1") ivS.value = precoSvc(svcK) || "";
        }
        val.readOnly = cb;
        var vl = valw.querySelector(".fl");
        if (vl) vl.textContent = cb ? "Total (R$)" : "Valor (R$)";
        var g = sugerido();
        pkw.hidden = cur !== "pacote";
        pgl.hidden = cur === "pacote";
        if (cur === "pacote") {
          pg.checked = false;
          fmw.hidden = true;
        }
        if (desc.dataset.auto === "1") desc.value = g.d;
        if (cb) val.value = g.v > 0 ? Math.round(g.v * 100) / 100 : "";
        else if (val.dataset.auto === "1") val.value = g.v != null ? g.v : "";
        val.placeholder = cur === "desl" ? "A combinar" : "0,00";
        hint.textContent = g.info;
        dica();
      }
      aplica();
      var ac = actions(bd);
      ac.append(
        btn("Cancelar", "t", close),
        btn("Salvar lançamento", "s", function () {
          var v = Number(String(val.value).replace(",", "."));
          if (!sp.value) return toast("Escolha o paciente.", "err");
          if (!cur) return toast("Escolha o que está cobrando.", "err");
          if (cur === "combinado") {
            if (svcK && !(numv(ivS) > 0)) return toast("Informe o valor da sessão.", "err");
            if (des && !(numv(ivD) > 0)) return toast("Informe o valor do deslocamento.", "err");
            if (out && !odO.value.trim()) return toast("Escreva o que é o outro valor.", "err");
            if (out && !(numv(ivO) > 0)) return toast("Informe o outro valor.", "err");
          }
          if (!desc.value.trim()) return toast("Informe a descrição.", "err");
          if (String(val.value).trim() === "" || !isFinite(v) || v < 0) return toast("Informe um valor válido.", "err");
          var b = this,
            pid = Number(sp.value);
          if (cur === "pacote") {
            var n = parseInt(qt.value, 10);
            if (!(n >= 1 && n <= 100)) return toast("A quantidade deve ficar entre 1 e 100.", "err");
            return run(
              b,
              api("/api/admin/pacote", {
                paciente_id: pid,
                nome: desc.value.trim(),
                total: n,
                valor: v,
                servico: psv.value
              }),
              "Pacote criado. A cobrança aparece na Área do Paciente."
            ).then(fecharSeDeuCerto(close));
          }
          var svc = svcK || (des ? "Deslocamento" : ""),
            cb2 = cur === "combinado";
          if (svcK && atc.checked && !atd.value) return toast("Informe a data do atendimento.", "err");
          run(
            b,
            api("/api/admin/lancamento", {
              criar: 1,
              envio: envio,
              paciente_id: pid,
              descricao: desc.value.trim(),
              tipo: "avulso",
              servico: svc,
              valor: v,
              sessoes: svcK ? 1 : 0,
              atendimento: svcK && atc.checked ? 1 : 0,
              data: atd.value,
              valor_sessao: cb2 ? numv(ivS) : v,
              deslocamento: cb2 && des ? numv(ivD) : 0,
              pago: pg.checked,
              forma_pagamento: pg.checked ? fm.value : ""
            }),
            (cb2 ? "Cobrança única criada (" + brl(v) + ")." : "Lançamento criado.") +
              (svcK && atc.checked ? " Atendimento lançado no histórico." : "")
          ).then(fecharSeDeuCerto(close));
        })
      );
    });
  }

  /* ---------- Pix (chave do recebedor) ---------- */
  function pixModal() {
    var cur = D.pix || { chave: "", nome: "" };
    modal("Chave Pix para cobranças", function (bd, close) {
      var guess = /^\+55\d{10,11}$/.test(cur.chave)
        ? "celular"
        : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cur.chave)
          ? "email"
          : /^\d{14}$/.test(cur.chave)
            ? "cnpj"
            : /^\d{11}$/.test(cur.chave)
              ? "cpf"
              : cur.chave
                ? "aleatoria"
                : "celular";
      var tp = sel(
          [
            ["celular", "Celular"],
            ["cpf", "CPF"],
            ["cnpj", "CNPJ"],
            ["email", "E-mail"],
            ["aleatoria", "Chave aleatória"]
          ],
          guess
        ),
        ch = inp("text", cur.chave || "", "Sua chave Pix"),
        nm = inp("text", cur.nome || "Yasmim Araújo", "Nome do recebedor", { maxlength: 60 });
      bd.append(
        el("p", "muted", "Usada para gerar o código Pix copia e cola e mostrada ao paciente na Área do Paciente."),
        fld("Tipo da chave", tp),
        fld("Chave", ch),
        fld("Nome do recebedor", nm)
      );
      var ac = actions(bd);
      ac.append(
        btn("Cancelar", "t", close),
        btn("Salvar chave", "s", function () {
          if (!validarChavePix(ch.value, tp.value))
            return toast("A chave não parece válida para o tipo escolhido.", "err");
          if (!nm.value.trim()) return toast("Informe o nome do recebedor.", "err");
          var b = this;
          run(
            b,
            api("/api/admin/pix", { chave: normalizarChavePix(ch.value, tp.value), nome: nm.value.trim() }),
            "Chave Pix salva."
          ).then(fecharSeDeuCerto(close));
        })
      );
    });
  }

  /* ---------- V31: cópia de segurança e onde ficam os comprovantes ---------- */
  function baixarJson(obj, nome) {
    var u = URL.createObjectURL(new Blob([JSON.stringify(obj)], { type: "application/json" })),
      a = document.createElement("a");
    a.href = u;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(u);
      a.remove();
    }, 2000);
  }
  function hojeIso() {
    return new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  }
  function diasDesde(ms) {
    return ms ? Math.floor((Date.now() - ms) / 864e5) : -1;
  }
  function mbTxt(b) {
    return (
      (Number(b || 0) / 1048576).toLocaleString("pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + " MB"
    );
  }
  function copiaPendente() {
    var d = diasDesde(Number(D.copia_ultima) || 0);
    return d < 0 || d >= 30;
  }
  function copiaModal() {
    modal("Cópia de segurança", function (bd, close) {
      var ult = el("p", "copia-ult"),
        sit = el("div", "copia-sit");
      function mostraUlt() {
        var u = Number(D.copia_ultima) || 0,
          d = diasDesde(u);
        ult.className = "copia-ult" + (d < 0 || d >= 30 ? " attn" : "");
        ult.textContent = u
          ? "Última cópia: " +
            new Date(u).toLocaleDateString("pt-BR") +
            (d >= 30
              ? " (faz " + plural(d, "dia", "dias") + "). Baixe uma nova."
              : d === 0
                ? " (hoje)."
                : " (faz " + plural(d, "dia", "dias") + ").")
          : "Nenhuma cópia baixada ainda.";
      }
      mostraUlt();
      bd.append(
        ult,
        el(
          "p",
          "muted",
          "Baixe uma vez por mês e guarde num lugar seu e seguro (pendrive ou nuvem pessoal). O arquivo tem dados pessoais dos pacientes: não envie por WhatsApp nem por e-mail."
        )
      );
      var b1 = btn("Baixar cópia dos dados", "s", function () {
        b1.disabled = true;
        b1.textContent = "Preparando…";
        api("/api/admin/copia", { parte: "dados" })
          .then(function (d) {
            baixarJson(d, "copia-yasmim-" + hojeIso() + ".json");
            D.copia_ultima = d.gerado;
            mostraUlt();
            toast("Cópia baixada. Guarde o arquivo num lugar seguro.", "ok");
            if (typeof finAll === "function" && $("f")) finAll();
          })
          .catch(function (e) {
            toast(msgErr(e), "err");
          })
          .then(function () {
            b1.disabled = false;
            b1.textContent = "Baixar cópia dos dados";
          });
      });
      bd.append(
        el("h3", "copia-h", "Dados"),
        el(
          "p",
          "muted",
          "Pacientes, pedidos, agenda, pacotes, sessões, financeiro e configurações. Não inclui senhas nem acessos: depois de uma restauração, cada paciente recebe um novo convite."
        ),
        b1
      );
      var meses = [],
        hj = new Date(Date.now() - 3 * 3600e3);
      for (var i = 0; i < 13; i++) {
        var dt = new Date(Date.UTC(hj.getUTCFullYear(), hj.getUTCMonth() - i, 1)),
          v = dt.toISOString().slice(0, 7);
        meses.push([v, dt.toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" })]);
      }
      var ms = sel(meses, meses[0][0]);
      ms.setAttribute("aria-label", "Mês dos comprovantes");
      var b2 = btn("Baixar comprovantes do mês", "t", function () {
        var mes = ms.value,
          todos = [],
          apos = 0;
        b2.disabled = true;
        b2.textContent = "Baixando…";
        (function passo() {
          return api("/api/admin/copia", { parte: "comprovantes", mes: mes, apos: apos }).then(function (d) {
            todos = todos.concat(d.arquivos || []);
            if (d.proximo) {
              apos = d.proximo;
              return passo();
            }
            if (!todos.length) return toast("Nenhum comprovante nesse mês.", "ok");
            baixarJson(
              { tipo: "copia-yasmim-comprovantes", formato: 1, mes: mes, gerado: Date.now(), arquivos: todos },
              "comprovantes-yasmim-" + mes + ".json"
            );
            var ileg = todos.filter(function (x) {
              return x.ilegivel;
            }).length;
            toast(
              plural(todos.length, "comprovante baixado", "comprovantes baixados") +
                (ileg ? " (" + plural(ileg, "ilegível", "ilegíveis") + ")" : "") +
                ".",
              "ok"
            );
          });
        })()
          .catch(function (e) {
            toast(msgErr(e), "err");
          })
          .then(function () {
            b2.disabled = false;
            b2.textContent = "Baixar comprovantes do mês";
          });
      });
      var lin = el("div", "copia-mes");
      lin.append(ms, b2);
      bd.append(
        el("h3", "copia-h", "Comprovantes"),
        el("p", "muted", "As imagens e PDFs dos comprovantes, um mês por arquivo."),
        lin
      );
      bd.append(el("h3", "copia-h", "Onde ficam os comprovantes"), sit);
      function desenha(x) {
        sit.textContent = "";
        var tam = x.banco_bytes ? "Banco de dados: " + mbTxt(x.banco_bytes) + " de 500 MB. " : "";
        if (!x.armazenamento) {
          sit.append(
            el(
              "p",
              "muted",
              tam +
                "Os comprovantes ficam dentro do banco de dados (" +
                mbTxt(x.bytes_no_banco) +
                " em " +
                plural(x.total, "comprovante", "comprovantes") +
                "). O armazenamento de arquivos ainda não foi ligado; quando for, os novos comprovantes passam a ir para lá sozinhos."
            )
          );
          return;
        }
        sit.append(
          el(
            "p",
            "muted",
            tam +
              plural(x.no_arquivo, "comprovante", "comprovantes") +
              " no armazenamento de arquivos · " +
              plural(x.no_banco, "ainda no banco", "ainda no banco") +
              "."
          )
        );
        if (x.no_banco > 0) {
          var bm = btn("Mover comprovantes antigos para o armazenamento", "t", function () {
            var apos = 0,
              mov = 0,
              ileg = 0;
            bm.disabled = true;
            (function passo() {
              return api("/api/admin/arquivos", { acao: "mover", apos: apos }).then(function (r) {
                mov += r.movidos;
                ileg += r.ilegiveis;
                apos = r.apos;
                bm.textContent = "Movendo… " + mov;
                if (!r.fim) return passo();
                desenha(r);
                toast(
                  plural(mov, "comprovante movido", "comprovantes movidos") +
                    (ileg ? "; " + plural(ileg, "ilegível ficou", "ilegíveis ficaram") + " no banco" : "") +
                    ".",
                  "ok"
                );
              });
            })().catch(function (e) {
              toast(msgErr(e), "err");
              bm.disabled = false;
              bm.textContent = "Mover comprovantes antigos para o armazenamento";
            });
          });
          sit.append(
            el(
              "p",
              "muted",
              "Mover não apaga nada que não tenha sido gravado e conferido no armazenamento. Pode fechar e continuar depois."
            ),
            bm
          );
        }
      }
      sit.append(el("p", "muted", "Consultando…"));
      api("/api/admin/arquivos", { acao: "situacao" })
        .then(desenha)
        .catch(function (e) {
          sit.textContent = "";
          sit.append(el("p", "muted", msgErr(e)));
        });
      var ac = actions(bd);
      ac.append(btn("Fechar", "t", close));
    });
  }

  /* ---------- V32: planilhas de Pacientes e do Financeiro (abrem no Excel e no Google Planilhas) ---------- */
  function salvarPlanilha(rows, nome) {
    var safe = function (x) {
      var v = String(x == null ? "" : x);
      return /^[\s\u0000-\u001f]*[=+\-@]/.test(v) ? "'" + v : v;
    };
    var t =
      "\ufeff" +
      rows
        .map(function (r) {
          return r
            .map(function (x) {
              return '"' + safe(x).replace(/"/g, '""') + '"';
            })
            .join(";");
        })
        .join("\r\n");
    var u = URL.createObjectURL(new Blob([t], { type: "text/csv;charset=utf-8" })),
      a = document.createElement("a");
    a.href = u;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(u);
      a.remove();
    }, 2000);
  }
  function avisoDados(fn) {
    ask(
      "Planilha com dados pessoais",
      "A planilha contém dados pessoais dos pacientes. Guarde num lugar seu e seguro, não envie por WhatsApp nem por e-mail e apague quando não precisar mais.",
      "Baixar planilha",
      false,
      fn
    );
  }
  function dataBr(ms) {
    return ms ? new Date(Number(ms)).toLocaleDateString("pt-BR", { timeZone: "America/Recife" }) : "";
  }
  function num(v) {
    return (+v || 0).toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
      useGrouping: false
    });
  }
  function mesRecife(ms) {
    return new Date(Number(ms) - 3 * 3600e3).toISOString().slice(0, 7);
  }
  function planilhaPacientes() {
    var Ps = (D.pacientes || []).slice();
    if (!Ps.length) return toast("Nenhum paciente cadastrado.", "err");
    avisoDados(function () {
      var contas = D.contas || [],
        ses = D.sessoes || [],
        L = lancs(),
        pks = D.pacotes || [];
      var rows = [
        [
          "Nome",
          "WhatsApp",
          "Endereço",
          "Bairro",
          "Observações",
          "Acesso à Área do paciente",
          "Pacotes em andamento",
          "Sessões disponíveis",
          "Atendimentos registrados",
          "Último atendimento",
          "Total pago (R$)",
          "Em aberto (R$)"
        ]
      ];
      Ps.sort(function (a, b) {
        return String(a.nome || "").localeCompare(String(b.nome || ""), "pt-BR");
      }).forEach(function (pc) {
        var id = Number(pc.id),
          meus = pks.filter(function (k) {
            return Number(k.paciente_id) === id;
          });
        var anda = meus.filter(function (k) {
          return k.status
            ? ["aguardando_pagamento", "em_conferencia", "ativo"].indexOf(k.status) > -1
            : Number(k.ativo) === 1;
        });
        var saldo = anda.reduce(function (t, k) {
          var usados = k.status
            ? (Number(k.consumidas) || 0) + (Number(k.reservadas) || 0)
            : ses.filter(function (x) {
                return Number(x.pacote_id) === Number(k.id);
              }).length;
          return t + Math.max(0, Number(k.total) - usados);
        }, 0);
        var at = ses.filter(function (x) {
            return Number(x.paciente_id) === id;
          }),
          ult =
            at
              .map(function (x) {
                return String(x.data || "");
              })
              .sort()
              .pop() || "";
        var ml = L.filter(function (x) {
          return Number(x.paciente_id) === id;
        });
        var pago = ml
          .filter(function (x) {
            return x.status === "pago";
          })
          .reduce(function (t, x) {
            return t + (+x.valor || 0);
          }, 0);
        var aberto = ml
          .filter(function (x) {
            return x.status === "pendente" || x.status === "comprovante_enviado";
          })
          .reduce(function (t, x) {
            return t + (+x.valor || 0);
          }, 0);
        rows.push([
          pc.nome,
          fm(String(pc.whatsapp || "")),
          pc.endereco,
          pc.bairro,
          pc.obs,
          contas.indexOf(id) > -1 ? "Sim" : "Não",
          anda
            .map(function (k) {
              return (k.nome || "Pacote") + " · " + nCom(k.servico || "");
            })
            .join(" | "),
          saldo,
          at.length,
          ult ? ult.slice(8, 10) + "/" + ult.slice(5, 7) + "/" + ult.slice(0, 4) : "",
          num(pago),
          num(aberto)
        ]);
      });
      salvarPlanilha(rows, "pacientes-yasmim-" + hojeIso() + ".csv");
      toast(plural(Ps.length, "paciente exportado", "pacientes exportados") + ".", "ok");
    });
  }
  window.planilhaPacientes = planilhaPacientes;
  function planilhaFinanceiro(mes) {
    var nomes = {};
    (D.pacientes || []).forEach(function (p) {
      nomes[Number(p.id)] = p.nome;
    });
    var L = lancs()
      .filter(function (x) {
        return mes === "tudo" || mesRecife(x.criado) === mes;
      })
      .sort(function (a, b) {
        return Number(a.criado) - Number(b.criado);
      });
    if (!L.length) return toast("Nenhum lançamento nesse período.", "err");
    avisoDados(function () {
      var rows = [
        [
          "Data",
          "Paciente",
          "Descrição",
          "Atendimento",
          "Sessões",
          "Valor (R$)",
          "Situação",
          "Forma de pagamento",
          "Atualizado em",
          "Motivo"
        ]
      ];
      L.forEach(function (x) {
        rows.push([
          dataBr(x.criado),
          nomes[Number(x.paciente_id)] || "",
          descTxt(x.descricao),
          x.servico ? nCom(x.servico) : "",
          x.sessoes || "",
          num(x.valor),
          (FS[x.status] || [x.status])[0],
          x.forma_pagamento || "",
          dataBr(x.atualizado),
          x.motivo || ""
        ]);
      });
      var soma = function (st) {
        return L.filter(function (x) {
          return st.indexOf(x.status) > -1;
        }).reduce(function (t, x) {
          return t + (+x.valor || 0);
        }, 0);
      };
      rows.push(
        [],
        ["", "", "Total pago", "", "", num(soma(["pago"]))],
        ["", "", "Total a receber", "", "", num(soma(["pendente"]))],
        ["", "", "Total em conferência", "", "", num(soma(["comprovante_enviado"]))]
      );
      salvarPlanilha(rows, "financeiro-yasmim-" + (mes === "tudo" ? "completo-" + hojeIso() : mes) + ".csv");
      toast(plural(L.length, "lançamento exportado", "lançamentos exportados") + ".", "ok");
    });
  }
  function planilhaFinModal() {
    modal("Planilha do Financeiro", function (bd, close) {
      var meses = [],
        hj = new Date(Date.now() - 3 * 3600e3);
      for (var i = 0; i < 13; i++) {
        var d = new Date(Date.UTC(hj.getUTCFullYear(), hj.getUTCMonth() - i, 1));
        meses.push([
          d.toISOString().slice(0, 7),
          d.toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" })
        ]);
      }
      meses.push(["tudo", "Todos os lançamentos"]);
      var ms = sel(meses, meses[0][0]);
      ms.setAttribute("aria-label", "Período da planilha");
      bd.append(
        el(
          "p",
          "muted",
          "Uma linha por lançamento, com data, paciente, valor e situação, e os totais no fim. Abre no Excel e no Google Planilhas; serve para a contabilidade e para conferir o mês."
        ),
        fld("Período", ms)
      );
      var ac = actions(bd);
      ac.append(
        btn("Cancelar", "t", close),
        btn("Baixar planilha", "s", function () {
          planilhaFinanceiro(ms.value);
          close();
        })
      );
    });
  }

  /* ---------- aba Financeiro ---------- */
  function abrirAba(t) {
    var b = document.querySelector('.tabs button[data-t="' + t + '"]');
    if (b) b.click();
  }
  function kpi(label, value, sub, tone, fn) {
    var k = el(fn ? "button" : "div", "kpi " + (tone || ""));
    if (fn) {
      k.type = "button";
      k.onclick = fn;
    }
    k.append(el("small", "", label), el("strong", "", value));
    if (sub) k.appendChild(el("span", "", sub));
    return k;
  }
  var CHIPS = [
    ["todos", "Todos"],
    ["pendente", "A receber"],
    ["comprovante_enviado", "Conferir"],
    ["pago", "Pagos"],
    ["cancelado", "Cancelados"],
    ["outros", "Pacotes e antigos"]
  ];
  function chipMatch(x, c) {
    return (
      c === "todos" || (c === "outros" ? x.status === "incluido_no_pacote" || x.status === "sem_status" : x.status === c)
    );
  }
  function finAll() {
    var root = $("f");
    root.textContent = "";
    var L = lancs()
      .slice()
      .sort(function (a, b) {
        return Number(b.criado) - Number(a.criado);
      });
    var open = L.filter(function (x) {
        return x.status === "pendente";
      }),
      conf = L.filter(function (x) {
        return x.status === "comprovante_enviado";
      }),
      paid = L.filter(function (x) {
        return x.status === "pago";
      });
    var now = new Date(),
      ym = now.getFullYear() * 12 + now.getMonth(),
      pm = paid.filter(function (x) {
        var d = new Date(Number(x.atualizado) || Number(x.criado));
        return d.getFullYear() * 12 + d.getMonth() === ym;
      });
    var hd = el("div", "hd"),
      t = el("div");
    t.append(el("h1", "", "Financeiro"), el("span", "", "Cobranças, pagamentos e comprovantes."));
    var tb = el("div", "tbar");
    tb.append(
      btn(
        copiaPendente() ? "Cópia de segurança ⚠" : "Cópia de segurança",
        "t" + (copiaPendente() ? " copia-alerta" : ""),
        copiaModal
      ),
      btn("Planilha", "t", planilhaFinModal),
      btn(D.pix && D.pix.chave ? "Chave Pix ✓" : "Cadastrar chave Pix", "t", pixModal),
      btn("+ Novo lançamento", "s", function () {
        novoLancModal();
      })
    );
    hd.append(t, tb);
    root.appendChild(hd);
    var kp = el("div", "kpis");
    kp.append(
      kpi("A receber", brl(sum(open)), plural(open.length, "lançamento", "lançamentos"), "wait", function () {
        UI.chip = "pendente";
        finAll();
      }),
      kpi(
        "Para conferir",
        String(conf.length),
        conf.length ? brl(sum(conf)) + " com comprovante" : "nada pendente",
        conf.length ? "attn" : "",
        function () {
          UI.chip = "comprovante_enviado";
          finAll();
        }
      ),
      kpi("Recebido no mês", brl(sum(pm)), plural(pm.length, "pagamento", "pagamentos"), "ok"),
      kpi("Total recebido", brl(sum(paid)), plural(paid.length, "pagamento", "pagamentos"))
    );
    root.appendChild(kp);
    var bar = el("div", "chips");
    CHIPS.forEach(function (c) {
      var n = L.filter(function (x) {
          return chipMatch(x, c[0]);
        }).length,
        b = el("button", "chipb" + (UI.chip === c[0] ? " on" : ""), c[1] + " ");
      b.type = "button";
      b.appendChild(el("i", "", n));
      b.onclick = function () {
        UI.chip = c[0];
        UI.lim = 40;
        finAll();
      };
      bar.appendChild(b);
    });
    var q = inp("search", UI.q, "Buscar paciente ou descrição…");
    q.className = "srch";
    q.oninput = function () {
      UI.q = q.value;
      UI.lim = 40;
      drawList();
    };
    var tools = el("div", "ftools");
    tools.append(bar, q);
    root.appendChild(tools);
    var box = el("div", "k lbox");
    root.appendChild(box);
    function drawList() {
      box.textContent = "";
      var qq = UI.q.toLowerCase().trim();
      var rows = L.filter(function (x) {
        return (
          chipMatch(x, UI.chip) &&
          (!qq ||
            pnome(x.paciente_id).toLowerCase().indexOf(qq) > -1 ||
            String(x.descricao || "")
              .toLowerCase()
              .indexOf(qq) > -1)
        );
      });
      if (!rows.length) {
        var em = el("div", "empty");
        em.append(
          el("b", "", "Nenhum lançamento encontrado"),
          el(
            "span",
            "",
            UI.chip !== "todos" || qq ? "Tente outro filtro ou limpe a busca." : "Crie o primeiro em “Novo lançamento”."
          )
        );
        box.appendChild(em);
        return;
      }
      rows.slice(0, UI.lim).forEach(function (x) {
        box.appendChild(lancRow(x, { pac: true }));
      });
      if (rows.length > UI.lim)
        box.appendChild(
          btn("Mostrar mais (" + (rows.length - UI.lim) + ")", "t more-rows", function () {
            UI.lim += 40;
            drawList();
          })
        );
    }
    drawList();
  }
  window.finAll = finAll;
  window.__ui = {
    el: el,
    modal: modal,
    ask: ask,
    confirma: confirma,
    actions: actions,
    btn: btn,
    inp: inp,
    sel: sel,
    fld: fld,
    run: run,
    toast: toast,
    menu: menu,
    moreBtn: moreBtn,
    lancRow: lancRow,
    novoLancModal: novoLancModal,
    receberModal: receberModal,
    lancModal: lancModal,
    pixModal: pixModal,
    pnome: pnome,
    dstr: dstr,
    sum: sum,
    proofsOf: proofsOf,
    lancs: lancs,
    abrirAba: abrirAba,
    kpi: kpi,
    msgErr: msgErr,
    fecharSeDeuCerto: fecharSeDeuCerto,
    codigoEnvio: codigoEnvio,
    fStat: fStat,
    FORMAS: FORMAS,
    nomeSvc: nomeSvc,
    precoSvc: precoSvc,
    aprovarModal: aprovarModal,
    recusarModal: recusarModal
  };
})();
/* V45: quanto falta do pacote — sessões e dias até vencer (data do Recife) */
window.__ui.faltamPk = function (k) {
  return Math.max(0, (Number(k.total) || 0) - (Number(k.consumidas) || 0));
};
window.__ui.prazoPk = function (k) {
  var st = k.status,
    v = Number(k.validade) || 0;
  if (st === "aguardando_pagamento" || st === "em_conferencia")
    return v ? { t: "Validade de " + v + (v === 1 ? " dia" : " dias") + " após o pagamento", tom: "" } : null;
  if (!k.vence || ["concluido", "cancelado", "encerrado_devolucao"].indexOf(st) > -1) return null;
  var hoje = new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10),
    d = Math.round((Date.parse(k.vence) - Date.parse(hoje)) / 864e5),
    dt = String(k.vence).split("-").reverse().join("/");
  if (d < 0) return { t: "Venceu em " + dt, tom: "err", d: d };
  return {
    t:
      (d === 0 ? "Vence hoje" : d === 1 ? "Vence amanhã" : "Vence em " + d + " dias") +
      " (" +
      dt +
      ")" +
      (Number(k.prorrogado) ? " · prorrogado" : ""),
    tom: d <= 7 ? "warn" : "",
    d: d
  };
};
/* Aba Pacientes: lista + ficha com abas (Resumo, Pacotes, Financeiro, Histórico, Contato e acesso). */
(function () {
  "use strict";
  var U = window.__ui,
    el = U.el,
    btn = U.btn,
    inp = U.inp,
    sel = U.sel,
    fld = U.fld,
    run = U.run,
    toast = U.toast,
    modal = U.modal,
    ask = U.ask,
    confirma = U.confirma,
    actions = U.actions,
    moreBtn = U.moreBtn,
    UI = window.UI;
  var nomeSvc = U.nomeSvc,
    dstr = U.dstr,
    msgErr = U.msgErr,
    fecharSeDeuCerto = U.fecharSeDeuCerto,
    codigoEnvio = U.codigoEnvio,
    aprovarModal = U.aprovarModal,
    receberModal = U.receberModal;
  var cmp = function (a, b) {
    return String(a.nome).localeCompare(String(b.nome), "pt-BR");
  };

  /* ---------- consultas ---------- */
  function byId(id) {
    return (D.pacientes || []).filter(function (x) {
      return Number(x.id) === Number(id);
    })[0];
  }
  function mine(arr, id) {
    return (arr || []).filter(function (x) {
      return Number(x.paciente_id) === Number(id);
    });
  }
  function used(k) {
    if (k.status) return Number(k.consumidas) || 0;
    return (D.sessoes || []).filter(function (s) {
      return Number(s.pacote_id) === Number(k.id);
    }).length;
  }
  function pkPay(k) {
    var l = U.lancs()
      .filter(function (x) {
        return Number(x.pacote_id) === Number(k.id) && x.tipo === "pacote";
      })
      .sort(function (a, b) {
        return b.id - a.id;
      })[0];
    return l ? l.status : "sem_status";
  }
  /* Saldo único (V30): a mesma regra no cartão do pacote e no resumo da ficha — total − usadas − agendadas. */
  function pkSaldo(k) {
    if (k.status) return Math.max(0, Number(k.total) - (Number(k.consumidas) || 0) - (Number(k.reservadas) || 0));
    return Math.max(0, Number(k.total) - used(k));
  }
  function pkConta(k) {
    if (k.status) return ["aguardando_pagamento", "em_conferencia", "ativo"].indexOf(k.status) > -1;
    return pkUsable(k);
  }
  function pkUsable(k) {
    if (k.status) return ["ativo", "vencido"].indexOf(k.status) > -1 && Number(k.saldo) > 0;
    return Number(k.ativo) !== 0 && used(k) < Number(k.total) && (pkPay(k) === "pago" || pkPay(k) === "sem_status");
  }
  function openAmt(id) {
    return U.sum(
      mine(U.lancs(), id).filter(function (x) {
        return x.status === "pendente" || x.status === "comprovante_enviado";
      })
    );
  }
  function toConf(id) {
    return mine(U.lancs(), id).filter(function (x) {
      return x.status === "comprovante_enviado";
    });
  }
  function nextAppt(P) {
    var now = Date.now() - 3 * 36e5;
    return (D.leads || [])
      .filter(function (l) {
        return (
          (Number(l.paciente_id) === Number(P.id) ||
            String(l.whatsapp || "").slice(-9) === String(P.whatsapp || "").slice(-9)) &&
          l.status === "Agendado" &&
          l.agendado &&
          new Date(l.agendado).getTime() >= now
        );
      })
      .sort(function (a, b) {
        return new Date(a.agendado) - new Date(b.agendado);
      })[0];
  }
  function lastSess(id) {
    return mine(D.sessoes, id).sort(function (a, b) {
      return String(b.data).localeCompare(String(a.data));
    })[0];
  }
  function fmWa(P) {
    return typeof fm === "function" ? fm(String(P.whatsapp || "")) : P.whatsapp;
  }
  function inic(n) {
    var p = String(n || "?")
      .trim()
      .split(/\s+/);
    return ((p[0] || "?")[0] + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
  }
  var PASSOS = { ok: "ok", wait: "wait" };

  /* ---------- aba ---------- */
  function pac() {
    var e = $("c");
    e.textContent = "";
    var wrap = el("div", "pt-wrap" + (PS && byId(PS) ? " sel" : ""));
    wrap.append(lista(), ficha());
    e.appendChild(wrap);
  }
  window.pac = pac;
  window.abrirFicha = function (pid, aba) {
    PS = Number(pid);
    UI.pt = aba || "resumo";
    U.abrirAba("c");
    pac();
    window.scrollTo(0, 0);
  };

  function lista() {
    var side = el("aside", "pt-list k"),
      hd = el("div", "pt-lh"),
      Ps = (D.pacientes || []).slice().sort(cmp);
    var t = el("div");
    t.append(el("h2", "", "Pacientes"), el("small", "", Ps.length + (Ps.length === 1 ? " cadastrado" : " cadastrados")));
    var hb = el("div", "pac-hd-ac");
    hb.append(
      btn("Planilha", "t sm", function () {
        window.planilhaPacientes();
      }),
      btn("+ Novo", "s sm", novoPacModal)
    );
    hd.append(t, hb);
    side.appendChild(hd);
    var q = inp("search", UI.pq, "Buscar por nome ou WhatsApp…");
    q.className = "srch";
    side.appendChild(q);
    var box = el("div", "pt-items");
    side.appendChild(box);
    function draw() {
      box.textContent = "";
      var qq = UI.pq.toLowerCase().trim(),
        qd = qq.replace(/\D/g, "");
      var rows = Ps.filter(function (p) {
        return !qq || String(p.nome).toLowerCase().indexOf(qq) > -1 || (qd && String(p.whatsapp).indexOf(qd) > -1);
      });
      if (!rows.length) {
        box.appendChild(
          el("p", "muted pad", Ps.length ? "Nenhum paciente encontrado." : "Nenhum paciente ainda. Use “+ Novo”.")
        );
        return;
      }
      rows.forEach(function (p) {
        var it = el("button", "pt-item" + (Number(PS) === Number(p.id) ? " on" : ""));
        it.type = "button";
        var tx = el("span", "pt-tx");
        tx.appendChild(el("b", "", p.nome));
        var ss = mine(D.sessoes, p.id).length,
          oa = openAmt(p.id),
          sub = ss + (ss === 1 ? " atendimento" : " atendimentos") + (oa > 0 ? " · " + brl(oa) + " em aberto" : "");
        tx.appendChild(el("small", "", sub));
        it.append(el("span", "av", inic(p.nome)), tx);
        if (toConf(p.id).length) it.appendChild(el("span", "chip attn", "Conferir"));
        it.onclick = function () {
          PS = Number(p.id);
          UI.pt = "resumo";
          pac();
          window.scrollTo(0, 0);
        };
        box.appendChild(it);
      });
    }
    q.oninput = function () {
      UI.pq = q.value;
      draw();
    };
    draw();
    return side;
  }

  function ficha() {
    var P = PS ? byId(PS) : null,
      sec = el("section", "pt-ficha");
    if (!P) {
      var em = el("div", "k empty big");
      em.append(
        el("b", "", "Selecione um paciente"),
        el(
          "span",
          "",
          "Escolha alguém na lista para ver pacotes, financeiro, histórico e contato. Ou cadastre um novo paciente."
        )
      );
      em.appendChild(btn("+ Novo paciente", "s", novoPacModal));
      sec.appendChild(em);
      return sec;
    }
    var back = btn("← Pacientes", "t sm back", function () {
      PS = 0;
      pac();
    });
    sec.appendChild(back);
    var hd = el("div", "k pt-hd"),
      id = el("div", "pt-id");
    id.append(el("span", "av big", inic(P.nome)));
    var nm = el("div");
    nm.append(el("h2", "", P.nome), el("small", "", fmWa(P) + (P.bairro ? " · " + P.bairro : "")));
    id.appendChild(nm);
    hd.appendChild(id);
    var ac = el("div", "pt-acts"),
      wa = el("a", "b", "WhatsApp");
    wa.href =
      "https://wa.me/" +
      (String(P.whatsapp).indexOf("55") === 0 && String(P.whatsapp).length >= 12 ? P.whatsapp : "55" + P.whatsapp);
    wa.target = "_blank";
    wa.rel = "noopener";
    ac.append(
      wa,
      moreBtn([
        {
          t: "Editar dados",
          f: function () {
            editPacModal(P);
          }
        },
        {
          t: "Excluir paciente e histórico",
          danger: true,
          f: function () {
            excluirPac(P);
          }
        }
      ])
    );
    hd.appendChild(ac);
    sec.appendChild(hd);
    /* indicadores */
    var ps = mine(D.pacotes, P.id),
      saldo = ps.filter(pkConta).reduce(function (n, k) {
        return n + pkSaldo(k);
      }, 0),
      saldoPend = ps
        .filter(function (k) {
          return k.status === "aguardando_pagamento" || k.status === "em_conferencia";
        })
        .reduce(function (n, k) {
          return n + pkSaldo(k);
        }, 0),
      ls = lastSess(P.id),
      oa = openAmt(P.id);
    var tiles = el("div", "kpis small");
    tiles.append(
      U.kpi("Atendimentos", String(mine(D.sessoes, P.id).length), ls ? "último em " + U.dstr(ls.data) : "nenhum ainda"),
      U.kpi(
        "Saldo de pacotes",
        String(saldo),
        (saldo === 1 ? "sessão restante" : "sessões restantes") +
          (saldoPend ? " · " + saldoPend + " aguardando pagamento" : "")
      ),
      U.kpi("Em aberto", brl(oa), oa ? "a receber" : "tudo pago", oa ? "wait" : "ok"),
      U.kpi(
        "Próximo atendimento",
        (function () {
          var n = nextAppt(P);
          return n ? new Date(n.agendado).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) : "—";
        })(),
        (function () {
          var n = nextAppt(P);
          return n
            ? new Date(n.agendado).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
            : "nada agendado";
        })()
      )
    );
    sec.appendChild(tiles);
    /* abas */
    var TABS = [
        ["resumo", "Resumo"],
        ["pacotes", "Pacotes" + (ps.length ? " (" + ps.length + ")" : "")],
        ["financeiro", "Financeiro"],
        ["historico", "Histórico"],
        ["saude", "Ficha de saúde" + (temFicha(P.id) ? " ✓" : "")],
        ["contato", "Contato e acesso"]
      ],
      tabs = el("div", "tabs2"),
      body = el("div", "pt-body");
    TABS.forEach(function (t) {
      var b = el("button", UI.pt === t[0] ? "on" : "", t[1]);
      b.type = "button";
      b.onclick = function () {
        UI.pt = t[0];
        pac();
      };
      tabs.appendChild(b);
    });
    sec.append(tabs, body);
    (
      ({
        resumo: tabResumo,
        pacotes: tabPacotes,
        financeiro: tabFin,
        historico: tabHist,
        saude: tabSaude,
        contato: tabContato
      })[UI.pt] || tabResumo
    )(P, body);
    return sec;
  }

  /* ---------- V38: Ficha de saúde (só a Yasmim preenche e vê; o paciente não tem acesso) ---------- */
  var FICHA_COND = [
    ["gestante", "Está grávida ou suspeita de gestação"],
    ["pressao", "Pressão alta ou baixa"],
    ["diabetes", "Diabetes"],
    ["medicamento", "Usa algum medicamento"],
    ["anticoagulante", "Anticoagulantes ou tendência a hematomas"],
    ["alergia_pele", "Alergias ou pele sensível"],
    ["lesao_pele", "Feridas, inflamações ou lesões na pele"],
    ["cirurgia", "Lesão ou cirurgia recente"],
    ["febre", "Febre ou infecção"],
    ["outra", "Outra condição que possa interferir"]
  ];
  function temFicha(pid) {
    return (D.fichas || []).some(function (f) {
      return Number(f.paciente_id) === Number(pid);
    });
  }
  window.temFichaSaude = temFicha;
  function tabSaude(P, body) {
    var head = el("div", "tabhead");
    head.append(el("h3", "", "Ficha de saúde"));
    body.appendChild(head);
    var c = el("div", "k ficha-s");
    c.appendChild(el("p", "muted", "Carregando…"));
    body.appendChild(c);
    api("/api/admin/ficha", { paciente_id: P.id })
      .then(function (r) {
        var f = (r && r.ficha) || null,
          d = (f && f.dados) || {};
        c.textContent = "";
        c.appendChild(
          el(
            "p",
            "muted",
            "Só você vê esta ficha. O paciente não tem acesso a ela." +
              (f
                ? " Atualizada em " +
                  new Date(Number(f.atualizado)).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) +
                  "."
                : " Ainda não preenchida: preencha na conversa antes da 1ª sessão.")
          )
        );
        var cg = el("fieldset", "ficha-cond");
        cg.appendChild(el("legend", "", "O paciente informou que:"));
        var marc = {};
        FICHA_COND.forEach(function (x) {
          var l = el("label", "chk"),
            i = el("input");
          i.type = "checkbox";
          i.checked = (d.condicoes || []).indexOf(x[0]) > -1;
          marc[x[0]] = i;
          l.append(i, el("span", "", x[1]));
          cg.appendChild(l);
        });
        var dor = sel(
          [["", "Não informado"]].concat(
            [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) {
              return [String(n), String(n) + (n === 0 ? " (sem dor)" : n === 10 ? " (dor máxima)" : "")];
            })
          ),
          d.dor == null ? "" : String(d.dor)
        );
        var ta = function (v, ph, mx) {
          var t = el("textarea");
          t.rows = 2;
          t.maxLength = mx;
          t.value = v || "";
          t.placeholder = ph;
          return t;
        };
        var queixa = ta(d.queixa, "O que a pessoa sente e quer melhorar", 500),
          reg = inp("text", d.regioes || "", "Ex.: lombar, ombros, pescoço", { maxlength: 200 }),
          med = ta(d.medicamentos, "Nomes dos remédios em uso", 300),
          ale = inp("text", d.alergias || "", "Ex.: látex, óleos, cremes", { maxlength: 200 }),
          cir = ta(d.cirurgias, "Lesões ou cirurgias, com a data aproximada", 300),
          out = ta(d.outras, "Outras observações de saúde", 500),
          em = inp("text", d.emergencia || "", "Nome e telefone", { maxlength: 120 });
        var ac = el("label", "chk ficha-ok"),
          aci = el("input");
        aci.type = "checkbox";
        aci.checked = !!f;
        ac.append(
          aci,
          el("span", "", "O paciente autorizou o registro destas informações de saúde, só para o atendimento (LGPD).")
        );
        c.append(
          cg,
          fld("Queixa principal", queixa),
          fld("Regiões do corpo", reg),
          fld("Nível de dor (0 a 10)", dor),
          fld("Medicamentos", med),
          fld("Alergias", ale),
          fld("Lesões ou cirurgias", cir),
          fld("Outras observações", out),
          fld("Contato de emergência", em),
          ac
        );
        var bar = actions(c);
        if (f)
          bar.appendChild(
            btn("Apagar ficha", "t danger", function () {
              ask(
                "Apagar ficha de saúde",
                "Apagar a ficha de saúde de " +
                  P.nome +
                  "? Use quando o paciente pedir. Esta ação não pode ser desfeita.",
                "Apagar",
                true,
                function () {
                  run(null, api("/api/admin/ficha", { paciente_id: P.id, acao: "apagar" }), "Ficha apagada.").then(
                    function () {
                      UI.pt = "saude";
                      pac();
                    }
                  );
                }
              );
            })
          );
        bar.appendChild(
          btn("Salvar ficha", "s", function () {
            if (!aci.checked) return toast("Marque que o paciente autorizou o registro.", "err");
            var cond = FICHA_COND.filter(function (x) {
              return marc[x[0]].checked;
            }).map(function (x) {
              return x[0];
            });
            run(
              this,
              api("/api/admin/ficha", {
                paciente_id: P.id,
                acao: "salvar",
                aceite: true,
                condicoes: cond,
                dor: dor.value === "" ? "" : Number(dor.value),
                queixa: queixa.value,
                regioes: reg.value,
                medicamentos: med.value,
                alergias: ale.value,
                cirurgias: cir.value,
                outras: out.value,
                emergencia: em.value
              }),
              "Ficha de saúde salva."
            ).then(function (x) {
              if (x) {
                UI.pt = "saude";
                pac();
              }
            });
          })
        );
      })
      .catch(function (e) {
        c.textContent = "";
        c.appendChild(el("p", "err", msgErr(e)));
      });
  }

  /* ---------- Resumo ---------- */
  function tabResumo(P, body) {
    var ps = mine(D.pacotes, P.id),
      itens = [],
      cf = toConf(P.id),
      oa = U.sum(
        mine(U.lancs(), P.id).filter(function (x) {
          return x.status === "pendente";
        })
      );
    if (cf.length)
      itens.push([
        "attn",
        cf.length + (cf.length === 1 ? " comprovante aguardando conferência" : " comprovantes aguardando conferência"),
        "Conferir",
        function () {
          U.lancModal(cf[0].id);
        }
      ]);
    if (oa > 0)
      itens.push([
        "wait",
        brl(oa) + " a receber",
        "Ver cobranças",
        function () {
          UI.pt = "financeiro";
          pac();
        }
      ]);
    ps.filter(function (k) {
      return Number(k.ativo) !== 0 && pkPay(k) === "pendente";
    }).forEach(function (k) {
      itens.push([
        "wait",
        "Pacote “" + k.nome + "” aguardando pagamento",
        "Receber",
        function () {
          var l = U.lancs().filter(function (x) {
            return Number(x.pacote_id) === Number(k.id) && x.tipo === "pacote";
          })[0];
          if (l) U.receberModal(l.id);
        }
      ]);
    });
    ps.filter(function (k) {
      var r = k.total - used(k);
      return pkUsable(k) && r === 1;
    }).forEach(function (k) {
      itens.push([
        "info",
        "Pacote “" + k.nome + "” tem só 1 sessão restante",
        "Oferecer novo",
        function () {
          pacModal(P);
        }
      ]);
    });
    if (!temFicha(P.id))
      itens.push([
        nextAppt(P) ? "attn" : "info",
        "Ficha de saúde ainda não preenchida",
        "Preencher",
        function () {
          UI.pt = "saude";
          pac();
        }
      ]);
    if ((D.contas || []).indexOf(P.id) < 0)
      itens.push([
        "info",
        "Ainda não tem acesso à Área do Paciente",
        "Convidar",
        function () {
          UI.pt = "contato";
          pac();
        }
      ]);
    var PL = (D.leads || []).filter(function (l) {
      return (
        Number(l.paciente_id) === Number(P.id) ||
        (!l.paciente_id && String(l.whatsapp || "").slice(-9) === String(P.whatsapp || "").slice(-9))
      );
    });
    PL.filter(function (l) {
      return l.status === "Novo" || l.status === "Em contato";
    }).forEach(function (l) {
      itens.unshift([
        "attn",
        "Pedido aguardando confirmação (" +
          (l.servico ? nomeSvc(l.servico) : "atendimento") +
          (window.quandoCurto && quandoCurto(l) ? " · " + quandoCurto(l) : "") +
          ")",
        "Confirmar",
        function () {
          if (window.confirmarModal) confirmarModal(l, { ficha: true });
        },
        l
      ]);
    });
    var c = el("div", "k");
    c.appendChild(el("h3", "", "Precisa de atenção"));
    if (!itens.length) c.appendChild(el("p", "okline", "✓ Tudo em dia com este paciente."));
    itens.forEach(function (i) {
      var r = el("div", "att " + i[0]);
      r.append(el("span", "", i[1]));
      if (i[4]) {
        var g = el("span", "att-acs");
        g.append(
          btn("Confirmar", "s sm", i[3]),
          btn("Recusar", "t sm", function () {
            if (window.recusarLead) recusarLead(i[4]);
          })
        );
        r.appendChild(g);
      } else r.appendChild(btn(i[2], "t sm", i[3]));
      c.appendChild(r);
    });
    var q = el("div", "k");
    q.appendChild(el("h3", "", "Ações rápidas"));
    var row = el("div", "qa");
    row.append(
      btn("Agendar atendimento", "s", function () {
        agendarModal(P);
      }),
      btn("Registrar atendimento realizado", "t", function () {
        sessaoModal(P);
      }),
      btn("Novo pacote", "t", function () {
        pacModal(P);
      }),
      btn("Novo lançamento (cobrar)", "t", function () {
        U.novoLancModal(P.id);
      })
    );
    q.appendChild(row);
    var info = el("div", "k");
    info.appendChild(el("h3", "", "Dados"));
    var dl = el("dl", "facts");
    [
      ["WhatsApp", fmWa(P)],
      ["Endereço", P.endereco || "Não informado"],
      ["Bairro", P.bairro || "Não informado"]
    ]
      .concat(P.obs ? [["Observações", P.obs]] : [])
      .forEach(function (f) {
        dl.append(el("dt", "", f[0]), el("dd", "", f[1]));
      });
    info.appendChild(dl);
    info.appendChild(
      btn("Editar dados", "t sm", function () {
        editPacModal(P);
      })
    );
    var pd = el("div", "k");
    pd.appendChild(el("h3", "", "Pedidos e atendimentos"));
    var at = PL.filter(function (l) {
      return ["Novo", "Em contato", "Agendado"].indexOf(l.status) > -1;
    }).sort(function (a, b) {
      return b.id - a.id;
    });
    if (!at.length)
      pd.appendChild(
        el(
          "p",
          "muted",
          PL.length
            ? "Nenhum pedido em andamento. " +
                PL.length +
                (PL.length === 1 ? " pedido anterior." : " pedidos anteriores.")
            : "Nenhum pedido feito pelo site."
        )
      );
    at.forEach(function (l) {
      var r = el("div", "att " + (l.status === "Agendado" ? "ok" : "attn")),
        tx = el(
          "span",
          "",
          (l.servico ? nomeSvc(l.servico) : "Atendimento") +
            " · " +
            (l.status === "Agendado" ? "confirmado" : "aguardando confirmação") +
            (window.quandoCurto && quandoCurto(l) ? " · " + quandoCurto(l) : "")
        );
      if (l.status === "Agendado" && window.lembreteSit && window.iniMs && iniMs(l) > Date.now()) {
        tx.appendChild(el("br"));
        tx.appendChild(el("small", "prox-l " + lembreteSit(l)[1], lembreteSit(l)[0]));
      }
      if (window.cartao) {
        pd.appendChild(cartao(l, { ficha: true }));
        return;
      }
      var g = el("span", "att-acs");
      g.appendChild(
        btn("Ver pedido", "t sm", function () {
          if (window.irPedido) irPedido(l);
        })
      );
      r.append(tx, g);
      pd.appendChild(r);
    });
    /* V38.1: o último atendimento concluído também aparece completo (para pedir avaliação ou ver o pagamento) */
    var fim = PL.filter(function (l) {
      return l.status === "Concluído";
    }).sort(function (a, b) {
      return b.id - a.id;
    })[0];
    if (fim && window.cartao) {
      pd.appendChild(el("p", "muted sub-s", "Último atendimento concluído"));
      pd.appendChild(cartao(fim, { ficha: true }));
    }
    if (PL.length > at.length && at.length)
      pd.appendChild(
        btn("Ver todos os pedidos deste paciente", "t sm", function () {
          if (window.F) {
            F.tab = "todos";
            F.q = P.nome;
          }
          U.abrirAba("s");
          if (window.sol) sol();
        })
      );
    body.append(c, pd, q, info);
  }

  /* ---------- Pacotes ---------- */
  function tabPacotes(P, body) {
    var head = el("div", "tabhead");
    head.append(
      el("h3", "", "Pacotes"),
      btn("+ Novo pacote", "s sm", function () {
        pacModal(P);
      })
    );
    body.appendChild(head);
    var ps = mine(D.pacotes, P.id);
    if (!ps.length) {
      var em = el("div", "k empty");
      em.append(el("b", "", "Nenhum pacote"), el("span", "", "Crie um pacote de sessões para este paciente."));
      body.appendChild(em);
      return;
    }
    ps.sort(function (a, b) {
      return Number(b.ativo !== 0) - Number(a.ativo !== 0) || b.id - a.id;
    }).forEach(function (k) {
      if (k.status) {
        body.appendChild(pkCard(P, k));
        return;
      }
      var u = used(k),
        ativo = Number(k.ativo) !== 0,
        pay = pkPay(k),
        pst = U.fStat({ status: pay }),
        c = el("div", "k pk" + (ativo ? "" : " off"));
      var top = el("div", "pk-top"),
        nm = el("div");
      nm.append(el("b", "", k.nome), el("small", "", (k.servico ? nomeSvc(k.servico) + " · " : "") + brl(k.valor)));
      var chips = el("div", "chips1");
      chips.appendChild(
        el(
          "span",
          "chip " + (ativo ? (u >= k.total ? "ok" : "ok") : "muted"),
          ativo ? (u >= k.total ? "Concluído" : "Ativo") : "Arquivado"
        )
      );
      if (pay !== "pago" && pay !== "sem_status") chips.appendChild(el("span", "chip " + pst[1], pst[0]));
      else if (pay === "pago") chips.appendChild(el("span", "chip ok", "Pago"));
      top.append(nm, chips);
      c.appendChild(top);
      var pg = el("div", "prog");
      pg.appendChild(el("i"));
      pg.firstChild.style.width = Math.min(100, Math.round((u / Math.max(1, k.total)) * 100)) + "%";
      c.appendChild(pg);
      c.appendChild(el("small", "pk-n", u + " de " + k.total + " sessões usadas · saldo " + pkSaldo(k)));
      var ac = el("div", "pk-ac");
      if (pkUsable(k))
        ac.append(
          btn("Agendar sessão", "s sm", function () {
            agendarModal(P, k.id);
          }),
          btn("Registrar sessão realizada", "t sm", function () {
            sessaoModal(P, k.id);
          })
        );
      else if (pay === "pendente")
        ac.appendChild(
          btn("Confirmar pagamento", "s sm", function () {
            var l = U.lancs().filter(function (x) {
              return Number(x.pacote_id) === Number(k.id) && x.tipo === "pacote";
            })[0];
            if (l) U.receberModal(l.id);
          })
        );
      ac.append(
        btn("Editar", "t sm", function () {
          pacModal(P, k);
        }),
        moreBtn([
          {
            t: ativo ? "Desativar pacote" : "Reativar pacote",
            f: function () {
              ask(
                ativo ? "Desativar pacote" : "Reativar pacote",
                "Deseja " + (ativo ? "desativar" : "reativar") + " o pacote “" + k.nome + "”?",
                ativo ? "Desativar" : "Reativar",
                false,
                function () {
                  run(
                    null,
                    api("/api/admin/pacote", { id: k.id, ativo: ativo ? 0 : 1 }),
                    ativo ? "Pacote desativado." : "Pacote reativado."
                  );
                }
              );
            }
          },
          {
            t: u > 0 ? "Arquivar pacote" : "Excluir pacote",
            danger: true,
            f: function () {
              ask(
                u > 0 ? "Arquivar pacote" : "Excluir pacote",
                u > 0
                  ? "Este pacote tem " +
                      (u === 1 ? "1 sessão registrada" : u + " sessões registradas") +
                      ". Ele será arquivado e o histórico continua preservado."
                  : "Este pacote não tem sessões e será excluído definitivamente, junto com o lançamento financeiro ainda não pago.",
                u > 0 ? "Arquivar" : "Excluir",
                true,
                function () {
                  run(
                    null,
                    api("/api/admin/pacote", { id: k.id, apagar: 1 }).then(function (r) {
                      toast(
                        r.acao === "arquivado" ? "Pacote arquivado. O histórico foi preservado." : "Pacote excluído.",
                        "ok"
                      );
                      return r;
                    }),
                    null
                  );
                }
              );
            }
          }
        ])
      );
      c.appendChild(ac);
      body.appendChild(c);
    });
  }
  /* ---------- V30: pacote com máquina de estados ---------- */
  var PKC = {
    aguardando_pagamento: "wait",
    em_conferencia: "attn",
    ativo: "ok",
    concluido: "muted",
    vencido: "cancel",
    cancelado: "cancel",
    encerrado_devolucao: "muted"
  };
  function dbr(d) {
    return d ? d.split("-").reverse().join("/") : "";
  }
  function pkLanc(k) {
    return U.lancs()
      .filter(function (x) {
        return Number(x.pacote_id) === Number(k.id) && x.tipo === "pacote";
      })
      .sort(function (a, b) {
        return b.id - a.id;
      })[0];
  }
  function pkCard(P, k) {
    var c = el("div", "k pk pk-" + k.status),
      top = el("div", "pk-top"),
      nm = el("div"),
      chips = el("div", "chips1");
    nm.append(
      el("b", "", k.nome + " · " + plural(k.total, "sessão", "sessões")),
      el(
        "small",
        "",
        nomeSvc(k.servico) +
          " · " +
          brl(k.valor) +
          (k.vence
            ? " · vale até " + dbr(k.vence) + (Number(k.prorrogado) ? " (prorrogado)" : "")
            : k.status === "aguardando_pagamento" || k.status === "em_conferencia"
              ? " · validade de " + k.validade + " dias após o pagamento"
              : "")
      )
    );
    chips.appendChild(
      el("span", "chip " + (PKC[k.status] || "muted"), (D.pacote_status && D.pacote_status[k.status]) || k.status)
    );
    top.append(nm, chips);
    c.appendChild(top);
    var pg = el("div", "prog");
    pg.appendChild(el("i"));
    pg.firstChild.style.width = Math.min(100, Math.round((k.consumidas / Math.max(1, k.total)) * 100)) + "%";
    c.appendChild(pg);
    var fk = U.faltamPk(k),
      pz = U.prazoPk(k),
      rs = el("div", "pk-resumo");
    if (["ativo", "vencido", "aguardando_pagamento", "em_conferencia"].indexOf(k.status) > -1) {
      var b1 = el("div", "pk-num");
      b1.append(
        el("b", "", fk === 0 ? "Nenhuma sessão" : fk === 1 ? "Falta 1 sessão" : "Faltam " + fk + " sessões"),
        el(
          "small",
          "",
          "de " +
            plural(k.total, "sessão", "sessões") +
            (Number(k.reservadas) ? " · " + plural(k.reservadas, "já agendada", "já agendadas") : "")
        )
      );
      rs.appendChild(b1);
      if (pz) {
        var b2 = el("div", "pk-num" + (pz.tom ? " " + pz.tom : ""));
        b2.append(
          el("b", "", pz.t.split(" (")[0]),
          el(
            "small",
            "",
            pz.d != null && pz.d >= 0
              ? "válido até " + dbr(k.vence) + (Number(k.prorrogado) ? " (prorrogado)" : "")
              : pz.d != null
                ? "o saldo não pode mais ser usado"
                : "a contagem começa quando você confirmar o pagamento"
          )
        );
        rs.appendChild(b2);
      }
      c.appendChild(rs);
    }
    c.appendChild(
      el(
        "small",
        "pk-n",
        plural(k.consumidas, "usada", "usadas") +
          " · " +
          plural(k.reservadas, "agendada", "agendadas") +
          " · saldo " +
          pkSaldo(k) +
          " de " +
          k.total
      )
    );
    var ac = el("div", "pk-ac"),
      lc = pkLanc(k),
      mais = [];
    if (k.status === "em_conferencia" && lc)
      ac.appendChild(
        btn("Conferir comprovante", "s sm", function () {
          aprovarModal(lc.id);
        })
      );
    if (k.status === "aguardando_pagamento" && lc)
      ac.appendChild(
        btn("Confirmar pagamento", "s sm", function () {
          receberModal(lc.id);
        })
      );
    if (pkUsable(k)) {
      if (k.status !== "vencido")
        ac.appendChild(
          btn("Agendar sessão", "s sm", function () {
            agendarModal(P, k.id);
          })
        );
      ac.appendChild(
        btn("Registrar sessão realizada", "t sm", function () {
          sessaoModal(P, k.id);
        })
      );
    }
    if (["ativo", "vencido"].indexOf(k.status) > -1 && !Number(k.prorrogado) && k.vence)
      mais.push({
        t: "Prorrogar +15 dias (só 1 vez)",
        f: function () {
          ask(
            "Prorrogar pacote",
            "A validade passa de " +
              dbr(k.vence) +
              " para 15 dias depois. Isso só pode ser feito uma vez e fica no histórico. O paciente é avisado.",
            "Prorrogar",
            false,
            function () {
              run(null, api("/api/admin/pacote", { id: k.id, acao: "prorrogar" }), "Pacote prorrogado por 15 dias.");
            }
          );
        }
      });
    if (["ativo", "vencido"].indexOf(k.status) > -1)
      mais.push({
        t: "Encerrar com devolução",
        danger: true,
        f: function () {
          encerrarModal(k);
        }
      });
    if (["aguardando_pagamento", "em_conferencia"].indexOf(k.status) > -1)
      mais.push({
        t: "Cancelar pacote (antes do pagamento)",
        danger: true,
        f: function () {
          cancelarPkModal(k);
        }
      });
    if (k.status === "aguardando_pagamento")
      mais.push({
        t: "Editar pacote",
        f: function () {
          pacModal(P, k);
        }
      });
    mais.push({
      t: "Histórico do pacote",
      f: function () {
        histPkModal(k);
      }
    });
    ac.appendChild(moreBtn(mais));
    c.appendChild(ac);
    return c;
  }
  function encerrarModal(k) {
    modal(
      "Encerrar com devolução",
      function (bd, close) {
        var box = el("div", "calc");
        box.appendChild(el("p", "muted", "Calculando…"));
        bd.appendChild(box);
        var ok = btn("Encerrar e registrar devolução", "r", function () {});
        ok.disabled = true;
        api("/api/admin/pacote", { id: k.id, acao: "encerrar", previa: true })
          .then(function (r) {
            box.textContent = "";
            var dl = el("dl", "facts");
            [
              ["Valor pago", brl(r.pago)],
              ["Sessões usadas", r.consumidas + " × " + brl(r.avulso) + " (preço avulso) = " + brl(r.usado)],
              ["Devolução", brl(r.devolucao)]
            ].forEach(function (f) {
              dl.append(el("dt", "", f[0]), el("dd", "", f[1]));
            });
            box.append(
              dl,
              el(
                "p",
                "muted",
                "A devolução é o valor pago menos as sessões usadas pelo preço avulso (nunca menos que R$ 0). Os horários ainda reservados deste pacote são liberados. O Pix da devolução você faz por fora; aqui fica registrado."
              )
            );
            ok.disabled = false;
            ok.onclick = function () {
              run(
                ok,
                api("/api/admin/pacote", { id: k.id, acao: "encerrar" }),
                "Pacote encerrado. Devolução de " + brl(r.devolucao) + " registrada."
              ).then(fecharSeDeuCerto(close));
            };
          })
          .catch(function (e) {
            box.textContent = msgErr(e);
          });
        actions(bd).append(btn("Voltar", "t", close), ok);
      },
      true
    );
  }
  function cancelarPkModal(k) {
    modal(
      "Cancelar pacote",
      function (bd, close) {
        bd.appendChild(
          el(
            "p",
            "ask",
            "Cancelar o pacote " +
              k.nome +
              " antes do pagamento? As cobranças ficam canceladas e os horários reservados são liberados. O paciente é avisado."
          )
        );
        var mt = inp("text", "", "Opcional", { maxlength: 200 });
        bd.appendChild(fld("Motivo (o paciente vê)", mt));
        actions(bd).append(
          btn("Voltar", "t", close),
          btn("Cancelar pacote", "r", function () {
            var b = this;
            run(
              b,
              api("/api/admin/pacote", { id: k.id, acao: "cancelar", motivo: mt.value.trim() }),
              "Pacote cancelado."
            ).then(fecharSeDeuCerto(close));
          })
        );
      },
      true
    );
  }
  function histPkModal(k) {
    modal(
      "Histórico do pacote",
      function (bd, close) {
        var hs = (D.pacote_historico || []).filter(function (x) {
          return Number(x.pacote_id) === Number(k.id);
        });
        if (!hs.length) bd.appendChild(el("p", "muted", "Sem registros."));
        hs.forEach(function (x) {
          bd.appendChild(
            el(
              "p",
              "hrow",
              dstr(x.ts) +
                " · " +
                (x.quem === "admin" ? "Você" : x.quem === "paciente" ? "Paciente" : "Sistema") +
                " · " +
                x.detalhe
            )
          );
        });
        actions(bd).append(btn("Fechar", "t", close));
      },
      true
    );
  }
  function pacModal(P, k) {
    modal(k ? "Editar pacote" : "Novo pacote", function (bd, close) {
      var nm = inp("text", k ? k.nome : "", "Ex.: Pacote 5 sessões", { maxlength: 80 }),
        tt = inp("number", k ? k.total : "", "10", { min: 1, max: 100 }),
        vl = inp("number", k ? k.valor : "", "0,00", { min: 0, step: "0.01", inputmode: "decimal" });
      var sv = sel(
        [["", "Qualquer serviço (pacote livre)"]].concat(
          SVC.map(function (x) {
            return [x[0], nomeSvc(x[0])];
          })
        ),
        k ? k.servico || "" : ""
      );
      var cat = null;
      if (!k) {
        cat = sel(
          [["", "Pacote livre (preencher à mão, como antes)"]].concat(
            (D.catalogo || [])
              .filter(function (x) {
                return x.ativo;
              })
              .map(function (x) {
                return [
                  x.id,
                  nomeSvc(x.servico) +
                    " · " +
                    x.nome +
                    " · " +
                    plural(x.sessoes, "sessão", "sessões") +
                    " · " +
                    brl(x.valor)
                ];
              })
          ),
          ""
        );
        cat.onchange = function () {
          var it = (D.catalogo || []).filter(function (x) {
            return x.id === cat.value;
          })[0];
          [nm, tt, sv].forEach(function (i) {
            i.disabled = !!it;
          });
          if (it) {
            nm.value = it.nome;
            tt.value = it.sessoes;
            vl.value = it.valor;
            sv.value = it.servico;
          }
        };
        bd.append(
          fld(
            "Escolher do catálogo",
            cat,
            "Com item do catálogo, o pacote segue as regras novas: validade de " +
              "45/90/120 dias após o pagamento, saldo, prorrogação e devolução. O valor ainda pode ser ajustado."
          )
        );
      }
      bd.append(
        fld("Nome do pacote", nm),
        fld("Quantidade de sessões", tt),
        fld("Valor total (R$)", vl),
        fld("Serviço incluído", sv, "Se escolher um serviço, o pacote só poderá ser usado nele.")
      );
      var ac = actions(bd);
      ac.append(
        btn("Cancelar", "t", close),
        btn(k ? "Salvar alterações" : "Criar pacote", "s", function () {
          var n = parseInt(tt.value, 10),
            v = Number(String(vl.value).replace(",", ".")) || 0;
          if (!nm.value.trim()) return toast("Informe o nome do pacote.", "err");
          if (!(n >= 1 && n <= 100)) return toast("A quantidade deve ficar entre 1 e 100.", "err");
          if (v < 0) return toast("Valor inválido.", "err");
          var b = this,
            body_ = k
              ? { id: k.id, editar: 1, nome: nm.value.trim(), total: n, valor: v, servico: sv.value }
              : { paciente_id: P.id, nome: nm.value.trim(), total: n, valor: v, servico: sv.value };
          if (!k && cat && cat.value) body_.item = cat.value;
          run(
            b,
            api("/api/admin/pacote", body_),
            k ? "Pacote atualizado." : "Pacote criado. O pagamento fica pendente até você confirmar."
          ).then(fecharSeDeuCerto(close));
        })
      );
    });
  }

  /* ---------- Financeiro do paciente ---------- */
  function tabFin(P, body) {
    var L = mine(U.lancs(), P.id).sort(function (a, b) {
        return Number(b.criado) - Number(a.criado);
      }),
      head = el("div", "tabhead");
    head.append(
      el("h3", "", "Financeiro"),
      btn("+ Novo lançamento", "s sm", function () {
        U.novoLancModal(P.id);
      })
    );
    body.appendChild(head);
    var c = el("div", "k lbox");
    if (!L.length) {
      var em = el("div", "empty");
      em.append(el("b", "", "Nenhum lançamento"), el("span", "", "Cobranças de pacotes e sessões aparecem aqui."));
      c.appendChild(em);
    }
    L.forEach(function (x) {
      c.appendChild(U.lancRow(x, {}));
    });
    body.appendChild(c);
  }

  /* ---------- Histórico ---------- */
  function tabHist(P, body) {
    var head = el("div", "tabhead");
    head.append(
      el("h3", "", "Histórico de atendimentos"),
      (function () {
        var w = el("div", "tabhead-ac");
        w.append(
          btn("+ Agendar atendimento", "s sm", function () {
            agendarModal(P);
          }),
          btn("+ Registrar atendimento realizado", "t sm", function () {
            sessaoModal(P);
          })
        );
        return w;
      })()
    );
    body.appendChild(head);
    var S = mine(D.sessoes, P.id).sort(function (a, b) {
        return String(b.data).localeCompare(String(a.data)) || b.id - a.id;
      }),
      c = el("div", "k lbox");
    if (!S.length) {
      var em = el("div", "empty");
      em.append(
        el("b", "", "Nenhum atendimento registrado"),
        el("span", "", "Registre o primeiro para começar o histórico.")
      );
      c.appendChild(em);
    }
    S.forEach(function (s) {
      var pk = s.pacote_id
          ? (D.pacotes || []).filter(function (k) {
              return Number(k.id) === Number(s.pacote_id);
            })[0]
          : null,
        r = el("div", "lrow"),
        m = el("div", "lmain");
      m.append(
        el("b", "", nomeSvc(s.servico)),
        el("small", "tec", s.servico !== nomeSvc(s.servico) ? s.servico : ""),
        el(
          "small",
          "",
          U.dstr(s.data) +
            (pk ? " · Pacote: " + pk.nome : " · Avulso") +
            (Number(s.deslocamento) > 0 ? " · deslocamento " + brl(s.deslocamento) : "")
        )
      );
      var dsl = Number(s.deslocamento) || 0,
        chip =
          pk && !dsl
            ? el("span", "chip muted", "No pacote")
            : el("span", "chip " + (s.pago ? "ok" : "wait"), s.pago ? "Pago" : "A receber"),
        ac = el("div", "lact");
      ac.appendChild(
        moreBtn([
          (!pk || dsl) && !s.pago
            ? {
                t: "Marcar como pago",
                f: function () {
                  confirma({
                    titulo: "Registrar pagamento",
                    texto: "Você já recebeu o pagamento deste atendimento?",
                    itens: [
                      ["Paciente", P.nome],
                      ["Atendimento", nomeSvc(s.servico) + " · " + U.dstr(s.data)],
                      [
                        "Valor",
                        (pk ? 0 : Number(s.valor) || 0) + dsl > 0 ? brl((pk ? 0 : Number(s.valor) || 0) + dsl) : ""
                      ]
                    ],
                    nota: "Ao confirmar, o atendimento fica pago e, se veio de um pedido do site, a cobrança dele também.",
                    ok: "Sim, recebi",
                    focoVoltar: true
                  }).then(function (sim) {
                    if (sim) run(null, api("/api/admin/sessao", { id: s.id, pago: 1 }), "Pagamento registrado.");
                  });
                }
              }
            : null,
          {
            t: "Excluir registro",
            danger: true,
            f: function () {
              ask(
                "Excluir atendimento",
                "Excluir o atendimento de " +
                  U.dstr(s.data) +
                  " (" +
                  nomeSvc(s.servico) +
                  ")? Se for de pacote, a sessão volta ao saldo. Esta ação não pode ser desfeita.",
                "Excluir",
                true,
                function () {
                  /* V67: se a cobrança deste atendimento já foi paga (ou tem comprovante), o servidor pede confirmação; pergunta de novo */
                  api("/api/admin/sessao", { id: s.id, apagar: 1 })
                    .then(function () {
                      toast("Atendimento excluído.", "ok");
                      return load();
                    })
                    .catch(function (er) {
                      if (!er || er.message !== "confirme_exclusao_de_pagamento") return toast(msgErr(er), "err");
                      ask(
                        "Este atendimento já tem pagamento",
                        "A cobrança deste atendimento já foi paga ou tem comprovante enviado. Excluir também apaga o pagamento e o comprovante, e o total recebido vai diminuir. Excluir mesmo assim?",
                        "Excluir com o pagamento",
                        true,
                        function () {
                          run(
                            null,
                            api("/api/admin/sessao", { id: s.id, apagar: 1, confirmar_pago: true }),
                            "Atendimento excluído."
                          );
                        }
                      );
                    });
                }
              );
            }
          }
        ])
      );
      r.append(m, el("div", "lval", pk ? (dsl ? brl(dsl) : "—") : brl((Number(s.valor) || 0) + dsl)), chip, ac);
      c.appendChild(r);
    });
    body.appendChild(c);
  }
  function sessaoModal(P, pkId) {
    modal("Registrar atendimento realizado", function (bd, close) {
      var envio = codigoEnvio(),
        hoje0 = D.hoje || new Date().toISOString().slice(0, 10),
        d = inp("date", hoje0);
      d.max = hoje0;
      bd.appendChild(
        el(
          "p",
          "fh reg-aviso",
          "Para um atendimento que JÁ ACONTECEU. Ele entra no histórico como realizado. Para marcar um horário que ainda vai acontecer, use Agendar atendimento."
        )
      );
      var sv = sel(
        SVC.map(function (x) {
          return [x[0], x[0]];
        }),
        SVC[1][0]
      );
      var ps = mine(D.pacotes, P.id).filter(pkUsable),
        sk = sel(
          [["", "Atendimento avulso (sem pacote)"]].concat(
            ps.map(function (k) {
              return [k.id, k.nome + " — " + (k.total - used(k)) + " restantes"];
            })
          ),
          pkId || ""
        );
      var vl = inp("number", "", "0,00", { min: 0, step: "0.01", inputmode: "decimal" }),
        dl = inp("number", "", "A combinar", { min: 0, step: "0.01", inputmode: "decimal" }),
        dlc = el("input"),
        tt = el("p", "muted opc-r"),
        pg = el("input");
      /* V63: caixinha de deslocamento; o valor vai junto para o Financeiro e a Área do Paciente. */
      dlc.type = "checkbox";
      var dll = el("label", "chk");
      dll.append(dlc, document.createTextNode(" Teve deslocamento"));
      var dlw = fld("Deslocamento (R$)", dl);
      dlw.hidden = true;
      dlc.onchange = function () {
        dlw.hidden = !dlc.checked;
        pgl.hidden = !!sk.value && !dlc.checked;
        if (dlc.checked) dl.focus();
        total();
      };
      dl.oninput = total;
      vl.oninput = total;
      function total() {
        var a = sk.value ? 0 : Number(vl.value) || 0,
          b2 = dlc.checked ? Number(dl.value) || 0 : 0;
        tt.textContent = !(b2 > 0)
          ? ""
          : sk.value
            ? "O pacote cobre a sessão. Vai para o Financeiro uma cobrança de " + brl(b2) + " (deslocamento)."
            : "Vai para o Financeiro uma cobrança só de " +
              brl(a + b2) +
              " (sessão " +
              brl(a) +
              " + deslocamento " +
              brl(b2) +
              "): o paciente paga uma vez.";
      }
      pg.type = "checkbox";
      var pgl = el("label", "chk");
      pgl.append(pg, document.createTextNode(" Pagamento já recebido"));
      function recalc() {
        var k = ps.filter(function (x) {
          return String(x.id) === sk.value;
        })[0];
        if (k && k.servico) {
          sv.value = k.servico;
          sv.disabled = true;
        } else sv.disabled = false;
        var x = SVC.filter(function (y) {
          return y[0] === sv.value;
        })[0];
        vl.value = k ? 0 : x ? x[1] : 0;
        vl.disabled = !!k;
        pgl.hidden = !!k && !dlc.checked;
        total();
      }
      sk.onchange = recalc;
      sv.onchange = recalc;
      recalc();
      bd.append(
        fld("Data do atendimento", d),
        fld("Serviço", sv),
        fld("Pacote", sk),
        fld("Valor (R$)", vl, "Atendimentos de pacote não geram nova cobrança da sessão."),
        dll,
        dlw,
        tt,
        pgl
      );
      var ac = actions(bd);
      ac.append(
        btn("Cancelar", "t", close),
        btn("Registrar", "s", function () {
          if (!d.value) return toast("Informe a data do atendimento.", "err");
          if (d.value > hoje0)
            return toast("Essa data ainda não chegou. Para marcar um horário futuro, use Agendar atendimento.", "err");
          if (dlc.checked && !(Number(dl.value) > 0)) return toast("Informe o valor do deslocamento.", "err");
          var b = this;
          run(
            b,
            api("/api/admin/sessao", {
              paciente_id: P.id,
              pacote_id: sk.value ? +sk.value : null,
              data: d.value,
              servico: sv.value,
              valor: +vl.value || 0,
              deslocamento: dlc.checked ? +dl.value || 0 : 0,
              pago: pg.checked && (!sk.value || dlc.checked) ? 1 : 0,
              envio: envio
            }),
            "Atendimento registrado."
          ).then(fecharSeDeuCerto(close));
        })
      );
    });
  }

  /* V64: agendar um atendimento futuro pelo painel. Vira um pedido Agendado (como um pedido do site confirmado):
     aparece em Próximos atendimentos, na Área do Paciente, na agenda do celular, no lembrete e ocupa o horário no site.
     Depois, em Solicitações → Confirmados, marque Concluído (vira "Realizado" no histórico), Cancelado ou Não compareceu. */
  function agendarModal(P, pkId) {
    modal("Agendar atendimento", function (bd, close) {
      var hoje0 = D.hoje || new Date().toISOString().slice(0, 10);
      bd.appendChild(
        el(
          "p",
          "fh reg-aviso",
          "Para marcar um atendimento que AINDA VAI ACONTECER. O paciente vê como Agendado e recebe o lembrete 1 dia antes. Depois do atendimento, marque como Concluído."
        )
      );
      var d = inp("date", ""),
        hr = inp("time", "", "", { step: 300 }),
        sv = sel(
          SVC.map(function (x) {
            return [x[0], nomeSvc(x[0]) + " (" + brl(x[1]) + ")"];
          }),
          SVC[0][0]
        );
      d.min = hoje0;
      var ps = mine(D.pacotes, P.id).filter(function (k) {
          return pkUsable(k) && k.status !== "vencido";
        }),
        sk = sel(
          [["", "Atendimento avulso (sem pacote)"]].concat(
            ps.map(function (k) {
              return [k.id, k.nome + " — " + pkSaldo(k) + " para agendar"];
            })
          ),
          pkId || ""
        );
      var dl = inp("number", "", "A combinar", { min: 0, step: "0.01", inputmode: "decimal" }),
        dlc = el("input"),
        ob = inp("text", "", "Opcional (aparece para o paciente)", { maxlength: 200 }),
        tt = el("p", "muted opc-r");
      dlc.type = "checkbox";
      var dll = el("label", "chk");
      dll.append(dlc, document.createTextNode(" Tem deslocamento"));
      var dlw = fld("Deslocamento (R$)", dl);
      dlw.hidden = true;
      function preco() {
        var x = SVC.filter(function (y) {
          return y[0] === sv.value;
        })[0];
        return x ? Number(x[1]) || 0 : 0;
      }
      function total() {
        var k = ps.filter(function (x) {
          return String(x.id) === sk.value;
        })[0];
        if (k && k.servico) {
          sv.value = k.servico;
          sv.disabled = true;
        } else sv.disabled = false;
        var a = k ? 0 : preco(),
          b2 = dlc.checked ? Number(dl.value) || 0 : 0;
        tt.textContent = k
          ? b2 > 0
            ? "Sessão do pacote " + k.nome + ". Cobrança só do deslocamento: " + brl(b2) + "."
            : "Sessão do pacote " + k.nome + ". Nada a cobrar agora."
          : "Cobrança que vai para o Financeiro e a Área do Paciente: " +
            brl(a + b2) +
            (b2 > 0 ? " (sessão " + brl(a) + " + deslocamento " + brl(b2) + ", um pagamento só)." : ".");
      }
      dlc.onchange = function () {
        dlw.hidden = !dlc.checked;
        if (dlc.checked) dl.focus();
        total();
      };
      dl.oninput = sk.onchange = sv.onchange = total;
      var linha = el("div", "ag-dh");
      linha.append(fld("Dia", d), fld("Horário", hr));
      bd.append(linha, fld("Serviço", sv), fld("Pacote", sk), dll, dlw, fld("Observação", ob), tt);
      total();
      var ac = actions(bd);
      ac.append(
        btn("Cancelar", "t", close),
        btn("Agendar", "s", function () {
          if (!d.value || !hr.value) return toast("Escolha o dia e o horário.", "err");
          if (d.value < hoje0)
            return toast(
              "Essa data já passou. Para um atendimento que já aconteceu, use Registrar atendimento realizado.",
              "err"
            );
          if (dlc.checked && !(Number(dl.value) > 0)) return toast("Informe o valor do deslocamento.", "err");
          var b = this;
          b.disabled = true;
          var novo = 0;
          api("/api/admin/agendar", {
            paciente_id: P.id,
            data: d.value,
            hora: hr.value,
            servico: sv.value,
            pacote_id: sk.value ? +sk.value : null,
            obs: ob.value
          })
            .then(function (r) {
              novo = r.id;
              return api("/api/admin/lead", {
                id: novo,
                status: "Agendado",
                agendado: "",
                notas: "",
                deslocamento: dlc.checked ? +dl.value || 0 : ""
              });
            })
            .then(function () {
              toast("Atendimento agendado para " + U.dstr(d.value) + " às " + hr.value + ".");
              close();
              load();
            })
            .catch(function (e) {
              b.disabled = false;
              if (novo) api("/api/admin/lead", { id: novo, apagar: 1 }).catch(function () {});
              toast(msgErr(e), "err");
            });
        })
      );
    });
  }

  /* ---------- Contato e acesso ---------- */
  function tabContato(P, body) {
    var nome = String(P.nome).split(" ")[0];
    /* acesso */
    var tem = (D.contas || []).indexOf(P.id) >= 0,
      st = el("small", "msg-acesso"),
      c1 = el("div", "k");
    c1.appendChild(el("h3", "", "Área do Paciente"));
    c1.appendChild(
      el(
        "p",
        "muted",
        tem
          ? "Senha criada. Se o paciente esquecer, redefina: a senha atual deixa de funcionar e um novo convite é gerado."
          : "Gere um convite individual (válido por 48 horas) para o paciente criar a senha e acessar a área."
      )
    );
    var r1 = el("div", "qa");
    r1.append(
      el("span", "chip " + (tem ? "ok" : "muted"), tem ? "Senha criada" : "Sem senha"),
      btn(tem ? "Redefinir e enviar novo convite" : "Convidar pelo WhatsApp", "s", function () {
        acesso(P, tem, this, st, function () {
          tem = true;
        });
      })
    );
    c1.append(r1, st);
    /* lembrete */
    var c2 = el("div", "k");
    c2.appendChild(el("h3", "", "Lembrete de atendimento"));
    var ld = inp("datetime-local", ""),
      r2 = el("div", "qa");
    r2.append(
      ld,
      btn("Enviar pelo WhatsApp", "s", function () {
        if (!ld.value) return toast("Escolha a data e a hora.", "err");
        var d = new Date(ld.value);
        window.open(
          wl(
            P,
            "Olá, " +
              nome +
              "! Tudo bem? Passando para lembrar do nosso atendimento em " +
              d.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit" }) +
              " às " +
              d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) +
              ". Se precisar ajustar, é só me avisar. Até lá!"
          ),
          "_blank"
        );
      })
    );
    c2.appendChild(r2);
    /* cobrança Pix */
    var c3 = el("div", "k");
    c3.appendChild(el("h3", "", "Cobrança via Pix"));
    var px = D.pix || {};
    if (!px.chave) {
      c3.append(
        el("p", "muted", "Cadastre sua chave Pix para gerar o código copia e cola."),
        btn("Cadastrar chave Pix", "s", U.pixModal)
      );
    } else {
      var oa = openAmt(P.id),
        vv = inp("number", oa || "", "Valor (R$)", { min: 0, step: "0.01", inputmode: "decimal" }),
        code = el("textarea", "pix-code");
      code.readOnly = true;
      code.rows = 3;
      code.placeholder = "O código copia e cola aparece aqui.";
      var cur = "";
      function gen() {
        var v = +vv.value;
        cur = v > 0 ? pix(px.chave, px.nome, v) : "";
        code.value = cur;
      }
      vv.oninput = gen;
      gen();
      var r3 = el("div", "qa");
      r3.append(
        btn("Copiar código", "t", function () {
          if (!cur) return toast("Informe um valor maior que zero.", "err");
          if (navigator.clipboard && navigator.clipboard.writeText)
            navigator.clipboard.writeText(cur).then(function () {
              toast("Código Pix copiado.", "ok");
            });
          else {
            code.select();
            toast("Selecione e copie o código.", "");
          }
        }),
        btn("Enviar pelo WhatsApp", "s", function () {
          if (!cur) return toast("Informe um valor maior que zero.", "err");
          window.open(
            wl(
              P,
              "Olá, " +
                nome +
                "! Segue o código Pix copia e cola para o pagamento de " +
                brl(+vv.value) +
                ":\n\n" +
                cur +
                "\n\nDepois de pagar, você pode anexar o comprovante na sua Área do Paciente. Obrigada!"
            ),
            "_blank"
          );
        })
      );
      c3.append(
        fld("Valor da cobrança (R$)", vv, oa ? "Sugerido: valor em aberto deste paciente." : null),
        code,
        r3,
        el("small", "muted", "Confira o valor e o recebedor no aplicativo do banco antes de pagar.")
      );
    }
    body.append(c1, c2, c3);
  }
  function acesso(P, redefinir, bt, st, done) {
    function go() {
      var win = window.open("about:blank", "_blank");
      try {
        if (win) win.opener = null;
      } catch (e) {}
      bt.disabled = true;
      st.textContent = "";
      api(redefinir ? "/api/admin/redefinir-senha" : "/api/admin/convite", { paciente_id: P.id })
        .then(function (r) {
          var nome = String(P.nome).split(" ")[0],
            msg = redefinir
              ? "Olá, " +
                nome +
                "! Aqui é a Yasmim. Preparei um novo acesso à sua Área do Paciente, e a senha anterior não funciona mais.\n\n" +
                r.url +
                "\n\nO link é individual, vale por 24 horas e pode ser usado uma única vez."
              : "Olá, " +
                nome +
                "! Aqui é a Yasmim. Preparei seu acesso à Área do Paciente:\n\n" +
                r.url +
                "\n\nO convite é individual, válido por 48 horas e pode ser utilizado uma única vez.";
          if (win) win.location.href = wl(P, msg);
          else if (window.YAUI)
            YAUI.mostrarTexto({
              titulo: "Envie pelo WhatsApp",
              dica:
                "O navegador bloqueou a abertura do WhatsApp. Copie a mensagem e envie para " +
                String(P.nome).split(" ")[0] +
                ".",
              texto: msg
            });
          st.textContent = redefinir
            ? "Acesso redefinido. Senha anterior invalidada; novo convite válido por 24 horas."
            : "Convite gerado, válido por 48 horas.";
          if (done) done();
        })
        .catch(function (er) {
          if (win) win.close();
          toast(
            er && er.status === 409
              ? "Este paciente já tem senha. Use “Redefinir”."
              : "Não foi possível gerar o convite.",
            "err"
          );
        })
        .then(function () {
          bt.disabled = false;
        });
    }
    if (redefinir)
      ask(
        "Redefinir acesso",
        "A senha atual de " +
          String(P.nome).split(" ")[0] +
          " deixa de funcionar, os acessos abertos são encerrados e os convites anteriores são cancelados. O novo convite vale por 24 horas.",
        "Redefinir e gerar convite",
        false,
        go
      );
    else go();
  }

  /* ---------- cadastro ---------- */
  function pacForm(P, bd, close) {
    var nm = inp("text", P ? P.nome : "", "Nome completo", { maxlength: 80 }),
      wa = inp("tel", P ? P.whatsapp : "", "DDD + número", { inputmode: "tel" }),
      en = inp("text", P ? P.endereco || "" : "", "Rua, número", { maxlength: 200 }),
      bi = inp("text", P ? P.bairro || "" : "", "Bairro", { maxlength: 60 }),
      ob = el("textarea");
    ob.rows = 2;
    ob.value = P ? P.obs || "" : "";
    ob.maxLength = 500;
    ob.placeholder = "Apenas informações administrativas. Evite dados de saúde.";
    bd.append(
      fld("Nome", nm),
      fld("WhatsApp", wa),
      fld("Endereço", en),
      fld("Bairro", bi),
      fld("Observações administrativas", ob)
    );
    var ac = actions(bd);
    ac.append(
      btn("Cancelar", "t", close),
      btn(P ? "Salvar alterações" : "Cadastrar paciente", "s", function () {
        if (!nm.value.trim()) return toast("Informe o nome.", "err");
        if (String(wa.value).replace(/\D/g, "").length < 10) return toast("Informe o WhatsApp com DDD.", "err");
        var b = this,
          d = {
            nome: nm.value.trim(),
            whatsapp: wa.value,
            endereco: en.value.trim(),
            bairro: bi.value.trim(),
            obs: ob.value.trim()
          };
        if (P) d.id = P.id;
        run(
          b,
          api("/api/admin/paciente", d).then(function (r) {
            if (!P && r && r.id) PS = Number(r.id);
            return r;
          }),
          P ? "Dados atualizados." : "Paciente cadastrado."
        ).then(fecharSeDeuCerto(close));
      })
    );
  }
  function novoPacModal() {
    modal("Novo paciente", function (bd, close) {
      pacForm(null, bd, close);
    });
  }
  function editPacModal(P) {
    modal("Editar dados", function (bd, close) {
      pacForm(P, bd, close);
    });
  }
  function excluirPac(P) {
    ask(
      "Excluir paciente",
      "Excluir definitivamente " +
        P.nome +
        ", com pacotes, histórico, lançamentos, comprovantes, acesso à área e as solicitações e indicações do mesmo WhatsApp? Esta ação não pode ser desfeita.",
      "Excluir tudo",
      true,
      function () {
        run(
          null,
          api("/api/admin/paciente", { id: P.id, apagar: 1 }).then(function (r) {
            PS = 0;
            return r;
          }),
          "Paciente excluído."
        );
      }
    );
  }
  window.__ui.pacModal = pacModal;
  window.__ui.sessaoModal = sessaoModal;
  window.__ui.agendarModal = agendarModal;
})();
/* Dashboard: avisos do dia, gráficos interativos (passe o mouse ou toque) e selos de pendências no menu. */
(function () {
  "use strict";
  var U = window.__ui,
    el = U.el,
    btn = U.btn,
    run = U.run,
    confirma = U.confirma,
    actions = U.actions,
    UI = window.UI,
    NS = "http://www.w3.org/2000/svg";
  function S(tag, a, p) {
    var e = document.createElementNS(NS, tag);
    for (var k in a || {}) e.setAttribute(k, a[k]);
    if (p) p.appendChild(e);
    return e;
  }
  var MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  function short(v) {
    v = Number(v) || 0;
    return v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 0 : 1).replace(".", ",") + " mil" : String(Math.round(v));
  }
  function niceMax(m) {
    if (m <= 0) return 4;
    var p = Math.pow(10, Math.floor(Math.log10(m))),
      f = m / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 4 ? 4 : f <= 5 ? 5 : 10) * p;
  }

  /* ---------- dica flutuante ---------- */
  function tipBox(wrap) {
    var t = el("div", "tip");
    t.hidden = true;
    wrap.appendChild(t);
    return t;
  }
  function showTip(wrap, tip, x, y, head, rows) {
    tip.textContent = "";
    tip.appendChild(el("b", "", head));
    rows.forEach(function (r) {
      var d = el("div", "tr");
      var i = el("i");
      i.style.background = r[0];
      d.append(i, document.createTextNode(r[1] + ": "), el("strong", "", r[2]));
      tip.appendChild(d);
    });
    tip.hidden = false;
    var w = tip.offsetWidth,
      W = wrap.clientWidth;
    tip.style.left = Math.max(4, Math.min(x - w / 2, W - w - 4)) + "px";
    tip.style.top = Math.max(0, y - tip.offsetHeight - 12) + "px";
  }

  /* ---------- gráfico de linhas/área ---------- */
  function iline(o) {
    var wrap = el("div", "ch"),
      leg = el("div", "chart-legend2"),
      host = el("div", "chs"),
      tip = tipBox(wrap),
      off = {},
      n = o.labels.length;
    wrap.append(leg, host);
    function draw() {
      host.textContent = "";
      var W = 640,
        H = o.h || 220,
        pl = 46,
        pr = 12,
        pt = 12,
        pb = 26,
        w = W - pl - pr,
        h = H - pt - pb;
      var vis = o.series.filter(function (s) {
          return !off[s.name];
        }),
        mx = niceMax(
          Math.max.apply(
            null,
            [0].concat(
              vis.map(function (s) {
                return Math.max.apply(null, s.data.concat([0]));
              })
            )
          )
        );
      var svg = S(
        "svg",
        { viewBox: "0 0 " + W + " " + H, class: "chsvg", role: "img", "aria-label": o.title || "Gráfico" },
        host
      );
      var X = function (i) {
          return pl + (n > 1 ? i / (n - 1) : 0.5) * w;
        },
        Y = function (v) {
          return pt + h - (v / mx) * h;
        };
      for (var g = 0; g <= 4; g++) {
        var yy = pt + h - (g * h) / 4;
        S("line", { x1: pl, x2: W - pr, y1: yy, y2: yy, class: "gl" }, svg);
        var tx = S("text", { x: pl - 8, y: yy + 4, "text-anchor": "end", class: "ax" }, svg);
        tx.textContent = (o.money ? "R$ " : "") + short((mx * g) / 4);
      }
      var step = Math.max(1, Math.ceil(n / 7));
      o.labels.forEach(function (l, i) {
        if (i % step === 0 || i === n - 1) {
          var t = S(
            "text",
            { x: X(i), y: H - 6, "text-anchor": i === 0 ? "start" : i === n - 1 ? "end" : "middle", class: "ax" },
            svg
          );
          t.textContent = l;
        }
      });
      var gid = "gr" + Math.random().toString(36).slice(2, 7),
        df = S("defs", {}, svg);
      vis.forEach(function (s, si) {
        var pts = s.data.map(function (v, i) {
          return X(i).toFixed(1) + "," + Y(v).toFixed(1);
        });
        if (si === 0 && n > 1) {
          var lg = S("linearGradient", { id: gid, x1: 0, x2: 0, y1: 0, y2: 1 }, df);
          S("stop", { offset: "0%", "stop-color": s.color, "stop-opacity": ".28" }, lg);
          S("stop", { offset: "100%", "stop-color": s.color, "stop-opacity": "0" }, lg);
          S(
            "polygon",
            {
              points: X(0) + "," + (pt + h) + " " + pts.join(" ") + " " + X(n - 1) + "," + (pt + h),
              fill: "url(#" + gid + ")"
            },
            svg
          );
        }
        S(
          "polyline",
          {
            points: pts.join(" "),
            fill: "none",
            stroke: s.color,
            "stroke-width": 2.6,
            "stroke-linecap": "round",
            "stroke-linejoin": "round"
          },
          svg
        );
      });
      var guide = S("line", { y1: pt, y2: pt + h, class: "guide" }, svg);
      guide.style.display = "none";
      var dots = vis.map(function (s) {
        var c = S("circle", { r: 4.5, fill: s.color, stroke: "#fff", "stroke-width": 2 }, svg);
        c.style.display = "none";
        return c;
      });
      var ov = S("rect", { x: pl, y: pt, width: w, height: h, fill: "transparent", class: "ov" }, svg);
      function move(ev) {
        var r = svg.getBoundingClientRect(),
          px = ((ev.clientX - r.left) / r.width) * W,
          i = n > 1 ? Math.round(((px - pl) / w) * (n - 1)) : 0;
        i = Math.max(0, Math.min(n - 1, i));
        guide.setAttribute("x1", X(i));
        guide.setAttribute("x2", X(i));
        guide.style.display = "";
        vis.forEach(function (s, k) {
          dots[k].setAttribute("cx", X(i));
          dots[k].setAttribute("cy", Y(s.data[i]));
          dots[k].style.display = "";
        });
        var wr = wrap.getBoundingClientRect();
        showTip(
          wrap,
          tip,
          r.left - wr.left + (X(i) / W) * r.width,
          r.top -
            wr.top +
            (Y(
              Math.max.apply(
                null,
                vis
                  .map(function (s) {
                    return s.data[i];
                  })
                  .concat([0])
              )
            ) /
              H) *
              r.height,
          o.full ? o.full[i] : o.labels[i],
          vis.map(function (s) {
            return [s.color, s.name, s.fmt ? s.fmt(s.data[i]) : String(s.data[i])];
          })
        );
      }
      function out() {
        guide.style.display = "none";
        dots.forEach(function (d) {
          d.style.display = "none";
        });
        tip.hidden = true;
      }
      ov.addEventListener("pointermove", move);
      ov.addEventListener("pointerdown", move);
      ov.addEventListener("pointerleave", out);
    }
    leg.textContent = "";
    o.series.forEach(function (s) {
      var tot =
          s.total != null
            ? s.total
            : s.data.reduce(function (a, b) {
                return a + b;
              }, 0),
        b = el("button", "lgd");
      b.type = "button";
      b.setAttribute("aria-pressed", "true");
      var i = el("i");
      i.style.background = s.color;
      b.append(i, document.createTextNode(s.name + " "), el("strong", "", s.fmt ? s.fmt(tot) : String(tot)));
      b.onclick = function () {
        off[s.name] = !off[s.name];
        b.classList.toggle("off", !!off[s.name]);
        b.setAttribute("aria-pressed", String(!off[s.name]));
        draw();
      };
      leg.appendChild(b);
    });
    draw();
    return wrap;
  }

  /* ---------- barras empilhadas (meses) ---------- */
  function ibar(o) {
    var wrap = el("div", "ch"),
      leg = el("div", "chart-legend2"),
      host = el("div", "chs"),
      tip = tipBox(wrap),
      n = o.labels.length;
    wrap.append(leg, host);
    o.series.forEach(function (s) {
      var b = el("span", "lgd static"),
        i = el("i");
      i.style.background = s.color;
      b.append(i, document.createTextNode(s.name));
      leg.appendChild(b);
    });
    var W = 640,
      H = o.h || 230,
      pl = 52,
      pr = 8,
      pt = 12,
      pb = 26,
      w = W - pl - pr,
      h = H - pt - pb,
      tot = o.labels.map(function (_, i) {
        return o.series.reduce(function (a, s) {
          return a + s.data[i];
        }, 0);
      }),
      mx = niceMax(Math.max.apply(null, tot.concat([0])));
    var svg = S(
        "svg",
        { viewBox: "0 0 " + W + " " + H, class: "chsvg", role: "img", "aria-label": o.title || "Gráfico" },
        host
      ),
      bw = w / n;
    for (var g = 0; g <= 4; g++) {
      var yy = pt + h - (g * h) / 4;
      S("line", { x1: pl, x2: W - pr, y1: yy, y2: yy, class: "gl" }, svg);
      var tx = S("text", { x: pl - 8, y: yy + 4, "text-anchor": "end", class: "ax" }, svg);
      tx.textContent = "R$ " + short((mx * g) / 4);
    }
    o.labels.forEach(function (l, i) {
      var x = pl + i * bw + bw * 0.2,
        bwid = bw * 0.6,
        y0 = pt + h,
        grp = S("g", { class: "bar" }, svg);
      S("rect", { x: pl + i * bw, y: pt, width: bw, height: h, fill: "transparent" }, grp);
      o.series.forEach(function (s) {
        var hh = (s.data[i] / mx) * h;
        if (hh > 0) {
          S("rect", { x: x, y: y0 - hh, width: bwid, height: hh, rx: 3, fill: s.color }, grp);
          y0 -= hh;
        }
      });
      var t = S("text", { x: pl + i * bw + bw / 2, y: H - 6, "text-anchor": "middle", class: "ax" }, svg);
      t.textContent = l;
      function show() {
        var r = svg.getBoundingClientRect(),
          wr = wrap.getBoundingClientRect();
        [].forEach.call(svg.querySelectorAll(".bar"), function (b) {
          b.classList.remove("hot");
        });
        grp.classList.add("hot");
        showTip(
          wrap,
          tip,
          r.left - wr.left + ((pl + i * bw + bw / 2) / W) * r.width,
          r.top - wr.top + ((pt + h - (tot[i] / mx) * h) / H) * r.height,
          o.full ? o.full[i] : l,
          o.series
            .map(function (s) {
              return [s.color, s.name, brl(s.data[i])];
            })
            .concat([["#8a8f80", "Total", brl(tot[i])]])
        );
      }
      grp.addEventListener("pointermove", show);
      grp.addEventListener("pointerdown", show);
      grp.addEventListener("pointerleave", function () {
        grp.classList.remove("hot");
        tip.hidden = true;
      });
    });
    return wrap;
  }

  /* ---------- rosca ---------- */
  function idonut(o) {
    var wrap = el("div", "ch donut"),
      host = el("div", "dsv"),
      lg = el("div", "dleg"),
      tip = tipBox(wrap),
      total = o.items.reduce(function (a, b) {
        return a + b.value;
      }, 0);
    wrap.append(host, lg);
    if (!total) {
      wrap.appendChild(el("p", "muted pad", o.empty || "Sem dados no período."));
      host.remove();
      lg.remove();
      return wrap;
    }
    var R = 70,
      r0 = 44,
      cx = 90,
      cy = 90,
      svg = S("svg", { viewBox: "0 0 180 180", class: "dsvg", role: "img", "aria-label": o.title || "Gráfico" }, host),
      ang = -Math.PI / 2,
      ctr = S("text", { x: cx, y: cy - 2, "text-anchor": "middle", class: "dnum" }, svg),
      cl = S("text", { x: cx, y: cy + 16, "text-anchor": "middle", class: "dlab" }, svg);
    function rest() {
      ctr.textContent = o.center(total);
      cl.textContent = o.centerLabel || "total";
    }
    rest();
    o.items.forEach(function (it) {
      var a1 = ang,
        a2 = ang + (it.value / total) * Math.PI * 2;
      ang = a2;
      if (!it.value) return;
      var big = a2 - a1 > Math.PI ? 1 : 0,
        P = function (r, a) {
          return (cx + r * Math.cos(a)).toFixed(2) + " " + (cy + r * Math.sin(a)).toFixed(2);
        };
      var d =
        it.value === total
          ? "M" +
            P(R, 0) +
            " A" +
            R +
            " " +
            R +
            " 0 1 1 " +
            P(R, Math.PI) +
            " A" +
            R +
            " " +
            R +
            " 0 1 1 " +
            P(R, 0) +
            " L" +
            P(r0, 0) +
            " A" +
            r0 +
            " " +
            r0 +
            " 0 1 0 " +
            P(r0, Math.PI) +
            " A" +
            r0 +
            " " +
            r0 +
            " 0 1 0 " +
            P(r0, 0) +
            "Z"
          : "M" +
            P(R, a1) +
            " A" +
            R +
            " " +
            R +
            " 0 " +
            big +
            " 1 " +
            P(R, a2) +
            " L" +
            P(r0, a2) +
            " A" +
            r0 +
            " " +
            r0 +
            " 0 " +
            big +
            " 0 " +
            P(r0, a1) +
            "Z";
      var seg = S("path", { d: d, fill: it.color, class: "seg" }, svg);
      function on() {
        [].forEach.call(svg.querySelectorAll(".seg"), function (s) {
          s.classList.remove("hot");
        });
        seg.classList.add("hot");
        ctr.textContent = Math.round((it.value / total) * 100) + "%";
        cl.textContent = it.label;
      }
      function offf() {
        seg.classList.remove("hot");
        rest();
      }
      seg.addEventListener("pointerenter", on);
      seg.addEventListener("pointerdown", on);
      seg.addEventListener("pointerleave", offf);
    });
    o.items.forEach(function (it) {
      var r = el("div", "dl"),
        i = el("i");
      i.style.background = it.color;
      r.append(
        i,
        el("span", "", it.label),
        el("strong", "", o.fmt ? o.fmt(it.value) : String(it.value)),
        el("small", "", total ? Math.round((it.value / total) * 100) + "%" : "")
      );
      lg.appendChild(r);
    });
    return wrap;
  }

  /* ---------- dados ---------- */
  function dayKey(ts) {
    var d = new Date(Number(ts) || 0);
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  function paidTs(x) {
    return Number(x.atualizado) || Number(x.criado) || 0;
  }
  function days(n) {
    var base = new Date();
    base.setHours(0, 0, 0, 0);
    var a = [];
    for (var i = n - 1; i >= 0; i--) {
      var d = new Date(base.getTime() - i * 864e5);
      a.push({
        k: dayKey(d.getTime()),
        l: ("0" + d.getDate()).slice(-2) + "/" + ("0" + (d.getMonth() + 1)).slice(-2),
        f: d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" })
      });
    }
    return a;
  }
  function visitsChart() {
    var ds = days(PD),
      M = {};
    (D.vis || []).forEach(function (x) {
      M[x.dia] = x;
    });
    var L = {};
    (D.leads || []).forEach(function (l) {
      var k = dayKey(l.criado);
      L[k] = (L[k] || 0) + 1;
    });
    return iline({
      title: "Visitas, cliques e solicitações",
      labels: ds.map(function (d) {
        return d.l;
      }),
      full: ds.map(function (d) {
        return d.f;
      }),
      series: [
        {
          name: "Visitantes",
          color: "#526B45",
          data: ds.map(function (d) {
            return M[d.k] ? +M[d.k].unicos || 0 : 0;
          })
        },
        {
          name: "Cliques no WhatsApp",
          color: "#B8A06A",
          data: ds.map(function (d) {
            return M[d.k] ? +M[d.k].wa || 0 : 0;
          })
        },
        {
          name: "Solicitações",
          color: "#A3392A",
          data: ds.map(function (d) {
            return L[d.k] || 0;
          })
        }
      ]
    });
  }
  function revenueChart() {
    var ds = days(PD),
      idx = {};
    ds.forEach(function (d, i) {
      idx[d.k] = i;
    });
    var rec = ds.map(function () {
        return 0;
      }),
      aber = ds.map(function () {
        return 0;
      });
    U.lancs().forEach(function (x) {
      var v = Number(x.valor) || 0;
      if (x.status === "pago") {
        var i = idx[dayKey(paidTs(x))];
        if (i != null) rec[i] += v;
      } else if (x.status === "pendente" || x.status === "comprovante_enviado") {
        var j = idx[dayKey(x.criado)];
        if (j != null) aber[j] += v;
      }
    });
    return iline({
      title: "Receita por dia",
      money: true,
      labels: ds.map(function (d) {
        return d.l;
      }),
      full: ds.map(function (d) {
        return d.f;
      }),
      series: [
        { name: "Recebido", color: "#526B45", data: rec, fmt: brl },
        { name: "A receber (lançado)", color: "#B8A06A", data: aber, fmt: brl }
      ]
    });
  }
  function monthsChart() {
    var now = new Date(),
      ms = [];
    for (var i = 11; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      ms.push({
        k: d.getFullYear() * 12 + d.getMonth(),
        l: MESES[d.getMonth()],
        f: d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })
      });
    }
    var idx = {};
    ms.forEach(function (m, i) {
      idx[m.k] = i;
    });
    var rec = ms.map(function () {
        return 0;
      }),
      aber = ms.map(function () {
        return 0;
      });
    U.lancs().forEach(function (x) {
      var v = Number(x.valor) || 0,
        t = new Date(x.status === "pago" ? paidTs(x) : Number(x.criado)),
        i = idx[t.getFullYear() * 12 + t.getMonth()];
      if (i == null) return;
      if (x.status === "pago") rec[i] += v;
      else if (x.status === "pendente" || x.status === "comprovante_enviado") aber[i] += v;
    });
    return ibar({
      title: "Receita por mês",
      labels: ms.map(function (m) {
        return m.l;
      }),
      full: ms.map(function (m) {
        return m.f;
      }),
      series: [
        { name: "Recebido", color: "#526B45", data: rec },
        { name: "A receber", color: "#B8A06A", data: aber }
      ]
    });
  }
  function tipoDonut() {
    var g = { pacote: 0, avulso: 0, outro: 0 };
    U.lancs().forEach(function (x) {
      if (x.status !== "pago") return;
      var v = Number(x.valor) || 0;
      if (x.tipo === "pacote") g.pacote += v;
      else if (x.tipo === "avulso") g.avulso += v;
      else g.outro += v;
    });
    return idonut({
      title: "Recebido por tipo",
      empty: "Nenhum pagamento confirmado ainda.",
      center: function (t) {
        return "R$ " + short(t);
      },
      centerLabel: "recebido",
      fmt: brl,
      items: [
        { label: "Pacotes", value: g.pacote, color: "#526B45" },
        { label: "Sessões avulsas", value: g.avulso, color: "#B8A06A" },
        { label: "Outros", value: g.outro, color: "#8a8f80" }
      ]
    });
  }

  /* ---------- avisos do dia ---------- */
  function goFin(chip) {
    UI.chip = chip;
    U.abrirAba("f");
    finAll();
  }
  /* V51: lista dos erros do servidor (onde e quando). Não mostra dados de pacientes. */
  function areaErro(r) {
    r = String(r || "");
    if (/^\/api\/admin/.test(r)) return "Painel";
    if (/^\/api\/paciente/.test(r)) return "Área do Paciente";
    if (/^\/api\/(lead|agenda)/.test(r)) return "Agendamento pelo site";
    if (/^\/api\/reviews/.test(r)) return "Avaliações";
    return "Site";
  }
  function quandoErro(t) {
    try {
      return new Date(Number(t)).toLocaleString("pt-BR", {
        timeZone: "America/Recife",
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch (_) {
      return "";
    }
  }
  function errosModal() {
    U.modal("Erros do site", function (bd, close) {
      bd.appendChild(
        el(
          "p",
          "ask",
          "Quando algo dá errado no site, fica anotado aqui. Se continuar acontecendo, avise quem cuida do site e mande um print desta tela."
        )
      );
      var ul = el("ul", "erros-lista");
      (D.erros || []).forEach(function (x) {
        var li = el("li");
        li.append(
          el("b", "", areaErro(x.rota) + " · " + quandoErro(x.ultimo) + (x.vezes > 1 ? " · " + x.vezes + " vezes" : "")),
          el("br"),
          el("small", "", (x.metodo || "") + " " + (x.rota || "") + " — " + (x.msg || ""))
        );
        ul.appendChild(li);
      });
      bd.appendChild(ul);
      var acs = actions(bd);
      acs.append(btn("Fechar", "t", close));
      var ok = btn("Marcar como visto", "s", function () {
        run(ok, api("/api/admin/erros", { todos: 1 }), "Erros marcados como vistos").then(function (r) {
          if (!r) return;
          close();
          if (window.painel) painel();
        });
      });
      acs.append(ok);
    });
  }
  function atencao() {
    var itens = [],
      nv = (D.leads || []).filter(function (l) {
        return l.status === "Novo" || l.status === "Em contato";
      }),
      novos = nv.length,
      velhos = nv.filter(function (l) {
        return Date.now() - l.criado > 864e5;
      }).length,
      conf = U.lancs().filter(function (x) {
        return x.status === "comprovante_enviado";
      }),
      pend = U.lancs().filter(function (x) {
        return x.status === "pendente";
      }),
      msgs = (D.mensagens || []).filter(function (m) {
        return !m.lida;
      }).length;
    if (novos)
      itens.push([
        velhos ? "attn" : "info",
        novos +
          (novos === 1 ? " solicitação" : " solicitações") +
          " para responder" +
          (velhos ? " (" + velhos + " há mais de 24 horas)" : ""),
        "Abrir",
        function () {
          if (window.F) F.tab = "resp";
          U.abrirAba("s");
          if (window.lista) lista();
        }
      ]);
    /* V51: erros do servidor ainda não vistos */
    var errs = D.erros || [];
    if (errs.length) {
      var vz = errs.reduce(function (t, x) {
        return t + (Number(x.vezes) || 1);
      }, 0);
      itens.unshift([
        "attn",
        "O site teve " +
          (vz === 1 ? "1 erro" : vz + " erros") +
          " recentemente. Pode ter atrapalhado alguém: veja onde aconteceu.",
        "Ver",
        errosModal
      ]);
    }
    if (conf.length)
      itens.push([
        "attn",
        conf.length +
          (conf.length === 1 ? " comprovante para conferir" : " comprovantes para conferir") +
          " (" +
          brl(U.sum(conf)) +
          ")",
        "Conferir",
        function () {
          goFin("comprovante_enviado");
        }
      ]);
    var hoje = dayKey(Date.now()),
      amanha = dayKey(Date.now() + 864e5);
    (D.leads || [])
      .filter(function (l) {
        return l.status === "Agendado" && l.agendado && [hoje, amanha].indexOf(String(l.agendado).slice(0, 10)) > -1;
      })
      .sort(function (a, b) {
        return String(a.agendado).localeCompare(String(b.agendado));
      })
      .slice(0, 4)
      .forEach(function (l) {
        var d = new Date(l.agendado);
        itens.push([
          "ok",
          (String(l.agendado).slice(0, 10) === hoje ? "Hoje" : "Amanhã") +
            " às " +
            d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) +
            " — " +
            l.nome +
            (l.servico && !/informa/i.test(l.servico) ? " · " + nCom(l.servico) : ""),
          "WhatsApp",
          function () {
            window.open(
              wl(
                l,
                "Olá, " +
                  String(l.nome).split(" ")[0] +
                  "! Passando para lembrar do nosso atendimento " +
                  (String(l.agendado).slice(0, 10) === hoje ? "hoje" : "amanhã") +
                  " às " +
                  d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) +
                  ". Até já!"
              ),
              "_blank"
            );
          }
        ]);
      });
    /* V30 P4c: 1ª sessão de pacote em até 24h sem pagamento confirmado. A Yasmim decide; o sistema não cancela sozinho. */
    (D.pacotes || [])
      .filter(function (k) {
        return ["aguardando_pagamento", "em_conferencia"].indexOf(k.status) > -1;
      })
      .forEach(function (k) {
        var l = (D.leads || []).filter(function (x) {
            return Number(x.id) === Number(k.lead_id) && x.status === "Agendado";
          })[0],
          t = l && window.iniMs ? iniMs(l) : 0;
        if (t && t > Date.now() && t - Date.now() <= 24 * 3600e3)
          itens.unshift([
            "attn",
            "Pagamento pendente para a sessão de " +
              (dayKey(t) === hoje ? "hoje" : "amanhã") +
              " — " +
              l.nome +
              " · pacote " +
              k.nome +
              (k.status === "em_conferencia" ? " (comprovante para conferir)" : ""),
            "Decidir",
            function () {
              if (window.irPedido) irPedido(l);
            }
          ]);
      });
    (D.pacotes || [])
      .filter(function (k) {
        return k.status === "ativo" && k.vence && k.saldo > 0 && k.vence <= dayKey(Date.now() + 7 * 864e5);
      })
      .forEach(function (k) {
        itens.push([
          "info",
          "Pacote " +
            k.nome +
            " de " +
            U.pnome(k.paciente_id) +
            " — " +
            U.prazoPk(k).t.replace(/^V/, "v") +
            ", ainda " +
            (U.faltamPk(k) === 1 ? "falta 1 sessão" : "faltam " + U.faltamPk(k) + " sessões"),
          "Ver ficha",
          function () {
            if (window.abrirFicha) abrirFicha(k.paciente_id, "pacotes");
          }
        ]);
      });
    /* V38: atendimento confirmado nos próximos 3 dias sem ficha de saúde */
    (D.leads || [])
      .filter(function (l) {
        var t = window.iniMs ? iniMs(l) : 0,
          pid = window.pacDoLead ? pacDoLead(l) : l.paciente_id;
        return (
          l.status === "Agendado" &&
          t > Date.now() &&
          t - Date.now() <= 3 * 864e5 &&
          pid &&
          !(window.temFichaSaude && temFichaSaude(pid))
        );
      })
      .slice(0, 4)
      .forEach(function (l) {
        var pid = window.pacDoLead ? pacDoLead(l) : l.paciente_id;
        itens.push([
          "info",
          "Ficha de saúde de " +
            l.nome +
            " ainda não preenchida (atendimento " +
            (window.quandoCurto ? quandoCurto(l) : "em breve") +
            ")",
          "Preencher",
          function () {
            if (window.abrirFicha) abrirFicha(pid, "saude");
          }
        ]);
      });
    if ((D.espera || []).length)
      itens.push([
        "info",
        D.espera.length + (D.espera.length === 1 ? " pessoa na lista de espera" : " pessoas na lista de espera"),
        "Ver lista",
        esperaModal
      ]);
    if (msgs)
      itens.push([
        "info",
        msgs + (msgs === 1 ? " mensagem nova" : " mensagens novas") + " pelo site",
        "Abrir",
        function () {
          U.abrirAba("m");
        }
      ]);
    if (pend.length)
      itens.push([
        "wait",
        brl(U.sum(pend)) + " a receber em " + pend.length + (pend.length === 1 ? " lançamento" : " lançamentos"),
        "Ver",
        function () {
          goFin("pendente");
        }
      ]);
    var c = el("div", "k atencao");
    c.appendChild(el("h3", "", "O que fazer hoje"));
    if (!itens.length) c.appendChild(el("p", "okline", "✓ Tudo em dia. Nenhuma pendência no momento."));
    itens.forEach(function (i) {
      var r = el("div", "att " + i[0]);
      r.append(el("span", "", i[1]), U.btn(i[2], "t sm", i[3]));
      c.appendChild(r);
    });
    return c;
  }
  /* V38: lista de espera (site e Área do Paciente). Ao abrir horários, quem tem Área do Paciente já recebe aviso; os outros, pelo WhatsApp. */
  function esperaModal() {
    U.modal("Lista de espera", function (bd, close) {
      var L = D.espera || [];
      bd.appendChild(
        el(
          "p",
          "muted",
          "Pessoas que não acharam horário. Quando você abrir horários, quem tem Área do Paciente recebe um aviso sozinho. Para os outros, chame pelo WhatsApp."
        )
      );
      if (!L.length) bd.appendChild(el("p", "", "Ninguém na lista agora."));
      L.forEach(function (e) {
        var r = el("div", "lrow"),
          m = el("div", "lmain"),
          w = String(e.whatsapp || ""),
          wa = el("a", "b", "WhatsApp"),
          txt =
            "Olá, " +
            String(e.nome || "").split(" ")[0] +
            "! Aqui é a Yasmim. Abri novos horários na agenda" +
            (e.turno ? " (você preferia " + String(e.turno).toLowerCase() + ")" : "") +
            ". Quer marcar? Pode agendar pelo site ou me responder por aqui.";
        wa.href =
          "https://wa.me/" +
          (w.indexOf("55") === 0 && w.length >= 12 ? w : "55" + w) +
          "?text=" +
          encodeURIComponent(txt);
        wa.target = "_blank";
        wa.rel = "noopener";
        m.append(
          el("b", "", e.nome),
          el(
            "small",
            "",
            [
              window.nCom ? nCom(e.servico) : e.servico,
              e.turno ? "prefere " + e.turno : "",
              e.bairro,
              e.paciente_id ? "tem Área do Paciente" : "",
              "desde " + new Date(Number(e.criado)).toLocaleDateString("pt-BR")
            ]
              .filter(Boolean)
              .join(" · ")
          )
        );
        if (e.obs) m.appendChild(el("small", "", "“" + e.obs + "”"));
        var ac = el("div", "lact");
        ac.append(
          wa,
          btn("Tirar da lista", "t sm", function () {
            var b = this;
            confirma({
              titulo: "Tirar da lista de espera",
              texto: e.nome + " sai da lista e não recebe mais aviso quando abrir horário.",
              ok: "Tirar da lista"
            }).then(function (sim) {
              if (sim)
                run(b, api("/api/admin/espera", { id: e.id, acao: "remover" }), "Removido da lista.").then(function (x) {
                  if (x) {
                    close();
                    esperaModal();
                  }
                });
            });
          })
        );
        r.append(m, ac);
        bd.appendChild(r);
      });
      var a = actions(bd);
      a.appendChild(btn("Fechar", "t", close));
    });
  }
  window.esperaModal = esperaModal;
  function card(title, sub, node, cls) {
    var c = el("div", "k " + (cls || ""));
    c.appendChild(el("h3", "", title));
    if (sub) c.appendChild(el("small", "", sub));
    c.appendChild(node);
    return c;
  }

  var painel0 = window.painel;
  window.painel = function () {
    painel0();
    try {
      /* painel() marca os lugares: avisos do dia, receita por mês e os dois gráficos diários */
      var p = $("p"),
        sa = p.querySelector("[data-slot=atencao]"),
        sm = p.querySelector("[data-slot=meses]");
      if (sa) sa.replaceWith(atencao());
      if (sm) {
        var row = el("div", "g2");
        row.append(
          card("Receita por mês", "Últimos 12 meses · passe o mouse ou toque nas barras", monthsChart()),
          card("Recebido por tipo", "Pagamentos confirmados", tipoDonut())
        );
        sm.replaceWith(row);
      }
      [
        ["vis", visitsChart],
        ["rev", revenueChart]
      ].forEach(function (x) {
        var n = p.querySelector("[data-chart=" + x[0] + "]");
        if (n) n.replaceWith(x[1]());
      });
    } catch (e) {
      if (window.console) console.error(e);
    }
  };

  /* ---------- selos no menu ---------- */
  window.badges = function () {
    var map = {
      s: (D.leads || []).filter(function (l) {
        return l.status === "Novo" || l.status === "Em contato";
      }).length,
      f: U.lancs().filter(function (x) {
        return x.status === "comprovante_enviado";
      }).length,
      m: (D.mensagens || []).filter(function (x) {
        return !x.lida;
      }).length
    };
    [].forEach.call(document.querySelectorAll(".tabs button"), function (b) {
      var o = b.querySelector(".bdg");
      if (o) o.remove();
      var n = map[b.dataset.t];
      if (n) b.appendChild(el("span", "bdg", n));
    });
  };
})();
