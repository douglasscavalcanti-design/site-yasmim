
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
