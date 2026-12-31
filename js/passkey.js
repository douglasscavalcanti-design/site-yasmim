/* V65: passkeys (entrar com digital, rosto ou PIN do aparelho). Usado pelo painel e pela Área do Paciente.
   window.YAPK.suportado() → Promise<boolean>; entrar(area, extra) e criar(area, nome, senha) → Promise (erro com .message). */
(function () {
  "use strict";
  function b64u(b) {
    var t = "",
      a = new Uint8Array(b);
    for (var i = 0; i < a.length; i++) t += String.fromCharCode(a[i]);
    return btoa(t).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function deB64u(s) {
    var t = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)),
      o = new Uint8Array(t.length);
    for (var i = 0; i < t.length; i++) o[i] = t.charCodeAt(i);
    return o;
  }
  function post(u, d) {
    return fetch(u, {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(d || {})
    }).then(function (r) {
      return r
        .json()
        .catch(function () {
          return {};
        })
        .then(function (x) {
          if (!r.ok) {
            var e = new Error(x.erro || (r.status === 429 ? "muitas_tentativas" : "falha"));
            e.status = r.status;
            throw e;
          }
          return x;
        });
    });
  }
  /* o aparelho cancelou ou a pessoa desistiu: não é erro do site */
  function traduz(e) {
    var n = e && e.name;
    if (n === "NotAllowedError" || n === "AbortError") {
      var x = new Error("cancelado");
      x.cancelado = true;
      return x;
    }
    if (n === "InvalidStateError") return new Error("passkey_ja_cadastrada");
    if (n === "SecurityError" || n === "NotSupportedError") return new Error("sem_suporte");
    return e;
  }
  var YAPK = {
    suportado: function () {
      if (!window.PublicKeyCredential || !navigator.credentials || !window.isSecureContext)
        return Promise.resolve(false);
      var f = PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable;
      return typeof f === "function"
        ? f.call(PublicKeyCredential).catch(function () {
            return false;
          })
        : Promise.resolve(false);
    },
    /* existe algum jeito de usar passkey (inclusive de outro aparelho, pelo QR code)? */
    existe: function () {
      return !!(window.PublicKeyCredential && navigator.credentials && window.isSecureContext);
    },
    entrar: function (area, extra) {
      var base = "/api/" + area + "/passkey/";
      return post(base + "opcoes-entrar").then(function (o) {
        return navigator.credentials
          .get({
            publicKey: {
              challenge: deB64u(o.desafio),
              rpId: o.rpId,
              userVerification: "required",
              timeout: 120000,
              allowCredentials: []
            }
          })
          .then(
            function (c) {
              var r = c.response,
                d = {
                  id: c.id,
                  clientDataJSON: b64u(r.clientDataJSON),
                  authenticatorData: b64u(r.authenticatorData),
                  signature: b64u(r.signature),
                  userHandle: r.userHandle ? b64u(r.userHandle) : ""
                };
              for (var k in extra || {}) d[k] = extra[k];
              return post(base + "entrar", d);
            },
            function (e) {
              throw traduz(e);
            }
          );
      });
    },
    /* V70: criar pede a senha atual (quem pegou o aparelho desbloqueado não consegue criar sem saber a senha) */
    criar: function (area, nome, senha) {
      var base = "/api/" + area + "/passkey/";
      return post(base + "opcoes-criar", { senha: senha || "" }).then(function (o) {
        return navigator.credentials
          .create({
            publicKey: {
              challenge: deB64u(o.desafio),
              rp: { id: o.rpId, name: "Yasmim Araújo" },
              user: { id: deB64u(o.usuario.id), name: o.usuario.nome, displayName: o.usuario.exibir },
              pubKeyCredParams: [
                { type: "public-key", alg: -7 },
                { type: "public-key", alg: -257 }
              ],
              authenticatorSelection: {
                residentKey: "required",
                requireResidentKey: true,
                userVerification: "required"
              },
              attestation: "none",
              timeout: 120000,
              excludeCredentials: (o.excluir || []).map(function (id) {
                return { type: "public-key", id: deB64u(id) };
              })
            }
          })
          .then(
            function (c) {
              return post(base + "criar", {
                id: c.id,
                clientDataJSON: b64u(c.response.clientDataJSON),
                attestationObject: b64u(c.response.attestationObject),
                nome: nome || ""
              });
            },
            function (e) {
              throw traduz(e);
            }
          );
      });
    },
    lista: function (area) {
      return fetch("/api/" + area + "/passkeys", { credentials: "same-origin" }).then(function (r) {
        if (!r.ok) throw new Error("falha");
        return r.json();
      });
    },
    remover: function (area, id) {
      return post("/api/" + area + "/passkey/remover", { id: id });
    },
    /* nome do aparelho para a lista: "iPhone", "Android", "Windows"… */
    aparelho: function () {
      var u = navigator.userAgent || "";
      if (/iPhone/.test(u)) return "iPhone";
      if (/iPad/.test(u)) return "iPad";
      if (/Android/.test(u)) return "Android";
      if (/Macintosh/.test(u)) return "Mac";
      if (/Windows/.test(u)) return "Windows";
      return "Este aparelho";
    }
  };
  window.YAPK = YAPK;
})();
