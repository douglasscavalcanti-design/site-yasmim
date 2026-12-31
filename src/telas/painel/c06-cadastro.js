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
