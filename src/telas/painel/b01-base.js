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
