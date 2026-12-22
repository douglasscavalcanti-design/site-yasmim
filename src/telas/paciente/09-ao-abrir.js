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
