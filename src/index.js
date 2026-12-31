import { headersSafe, J, NF, privado } from "./base/resposta.js";
import { netKey, burst } from "./base/rede.js";
import { preparar } from "./banco.js";
import { criarContexto } from "./contexto.js";
import { publicas } from "./rotas/publicas.js";
import { paciente } from "./rotas/paciente.js";
import { admin } from "./rotas/admin.js";
import { registrarErro } from "./base/erros.js";

/* Servidor do site (Cloudflare). O arquivo _worker.js é GERADO a partir desta pasta: node ferramentas/montar-worker.mjs */
export default {
  async fetch(req, env, ctx) {
    try {
      const url = new URL(req.url),
        p = url.pathname,
        m = req.method;
      /* V36: domínio próprio. O endereço antigo (pages.dev) e o www levam ao domínio principal; as APIs continuam respondendo nos dois. */
      if (
        (url.hostname === "yasmim-araujo.pages.dev" || url.hostname === "www.yasmimaraujointegrativa.com.br") &&
        (m === "GET" || m === "HEAD") &&
        !p.startsWith("/api/") &&
        !privado(p)
      )
        return new Response(null, {
          status: 301,
          headers: {
            "Location": "https://yasmimaraujointegrativa.com.br" + p + url.search,
            "Cache-Control": "public, max-age=3600"
          }
        });
      if (!p.startsWith("/api/")) {
        if (privado(p)) return NF();
        const r = await env.ASSETS.fetch(req),
          admin =
            p === "/admin.html" ||
            p === "/admin" ||
            p === "/admin.js" ||
            p === "/admin-ui.js" ||
            p === "/admin-ui.css" ||
            p === "/paciente.html" ||
            p === "/paciente" ||
            p === "/paciente/";
        const sh = headersSafe(r.headers, admin, false);
        if (r.status === 200) {
          const TY = {
            "/favicon.ico": "image/x-icon",
            "/favicon.svg": "image/svg+xml",
            "/sitemap.xml": "application/xml; charset=utf-8",
            "/robots.txt": "text/plain; charset=utf-8",
            "/llms.txt": "text/plain; charset=utf-8",
            "/apple-touch-icon.png": "image/png",
            "/og.png": "image/png"
          };
          if (TY[p]) sh.set("Content-Type", TY[p]);
        }
        return new Response(r.body, { status: r.status, statusText: r.statusText, headers: sh });
      }
      {
        const k = netKey(req.headers.get("cf-connecting-ip"));
        if (
          !burst("api|" + k, 240, 60000) ||
          (p === "/api/track" && !burst("trk|" + k, 30, 60000)) ||
          (/^\/api\/(admin\/login|paciente\/(login|ativar))$/.test(p) && !burst("aut|" + k, 30, 60000))
        )
          return J({ erro: "muitas_requisicoes" }, 429, { "Retry-After": "30" });
      }
      const MT = {
        "/api/track": "POST",
        "/api/public": "GET",
        "/api/reviews": "GET, POST",
        "/api/lead": "POST",
        "/api/agenda": "GET",
        "/api/paciente/avisos": "GET",
        "/api/paciente/push": "GET, POST",
        "/api/contato": "POST",
        "/api/admin/login": "POST",
        "/api/admin/logout": "POST",
        "/api/admin/dados": "GET",
        "/api/admin/comprovante": "POST",
        "/api/admin/lancamento": "POST",
        "/api/lembretes": "GET, POST"
      };
      const need =
        MT[p] ||
        (/^\/api\/admin\/(lead|review|msg|indicacao|beneficio|paciente|pacote|sessao|pix|convite|redefinir-senha|lancamento|comprovante|horarios|agenda-celular|catalogo|copia|arquivos|erros)$/.test(
          p
        )
          ? "POST"
          : /^\/api\/admin\/comprovante\/\d+$/.test(p)
            ? "GET"
            : "");
      if (need && !need.split(", ").includes(m)) {
        const r = J({ erro: "metodo nao permitido" }, 405);
        r.headers.set("Allow", need);
        return r;
      }
      if (p.startsWith("/api/admin/")) {
        const sf = req.headers.get("sec-fetch-site"),
          og = req.headers.get("origin");
        if ((sf && sf !== "same-origin") || (og && og !== url.origin)) return J({ erro: "requisicao invalida" }, 403);
      }
      if (!env.DB) return J({ erro: "Banco D1 nao configurado" }, 503);
      const db = env.DB;
      await preparar(db);
      const c = { req, env, ctx, url, p, m, db };
      Object.assign(c, criarContexto(c));
      return (await publicas(c)) || (await paciente(c)) || (await admin(c));
    } catch (e) {
      console.error("Worker request failed", e);
      if (env && env.DB) {
        const reg = registrarErro(env.DB, req.method, new URL(req.url).pathname, e);
        if (ctx && ctx.waitUntil) ctx.waitUntil(reg);
        else await reg;
      }
      return J({ erro: "servico temporariamente indisponivel" }, 503);
    }
  }
};
