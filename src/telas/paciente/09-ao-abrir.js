if (token) {
  $("authTitle").textContent = "Ative seu acesso";
  $("authDesc").textContent = "Crie uma senha pessoal para acessar sua área. Este convite é individual e temporário.";
  $("loginForm").classList.add("hidden");
  $("activateForm").classList.remove("hidden");
  history.replaceState({}, "", location.pathname);
  showAuth();
}
$("login").addEventListener("click", function () {
  var b = this;
  if (!$("wa").value.trim() || !$("pw").value) return msg($("feedback"), "Informe seu WhatsApp e sua senha.", "err");
  b.disabled = true;
  req("/api/paciente/login", { whatsapp: $("wa").value, senha: $("pw").value })
    .then(showPortal)
    .catch(function () {
      msg($("feedback"), "WhatsApp ou senha incorretos.", "err");
    })
    .finally(function () {
      b.disabled = false;
    });
});
/* V65: entrar com passkey (digital, rosto ou PIN), sem WhatsApp e senha */
if (window.YAPK && YAPK.existe() && $("pkw")) {
  $("pkw").classList.remove("hidden");
  $("pkb").addEventListener("click", function () {
    var b = this;
    b.disabled = true;
    YAPK.entrar("paciente")
      .then(function (r) {
        showPortal();
        if (r && r.nome) toast("Você entrou como " + r.nome + ". Não é você? Toque em Sair.");
      })
      .catch(function (e) {
        if (e && e.cancelado) return;
        msg(
          $("feedback"),
          e && (e.message === "passkey_desconhecida" || e.message === "passkey_senha_trocada")
            ? "Essa passkey não vale mais. Entre com WhatsApp e senha e crie outra no seu Perfil."
            : e && e.message === "muitas_tentativas"
              ? "Muitas tentativas. Aguarde um minuto e tente de novo."
              : "Não foi possível entrar com a passkey. Tente de novo ou use WhatsApp e senha.",
          "err"
        );
      })
      .finally(function () {
        b.disabled = false;
      });
  });
}
$("activate").addEventListener("click", function () {
  var a = $("newpw").value;
  if (a.length < 10 || a !== $("confpw").value)
    return msg($("feedback"), "Use pelo menos 10 caracteres e confirme a mesma senha.", "err");
  var b = this;
  b.disabled = true;
  req("/api/paciente/ativar", { token: token, senha: a })
    .then(function () {
      token = "";
      showPortal();
    })
    .catch(function (er) {
      msg($("feedback"), "Convite inválido, expirado ou já utilizado. " + er.message, "err");
    })
    .finally(function () {
      b.disabled = false;
    });
});
$("logout").addEventListener("click", function () {
  req("/api/paciente/sair", {}).finally(function () {
    location.reload();
  });
});
document.querySelectorAll(".nav button").forEach(function (b) {
  b.addEventListener("click", function () {
    setPage(b.dataset.page);
  });
});
if (!token)
  (function boot() {
    req("/api/paciente/dados")
      .then(showPortal)
      .catch(function (e) {
        if (e && e.status === 401) return showAuth();
        $("bootmsg").textContent = "Não foi possível carregar agora. Verifique a conexão.";
        $("bootretry").classList.remove("hidden");
      });
  })();
$("bootretry").addEventListener("click", function () {
  location.reload();
});
