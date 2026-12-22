const SEC = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "X-Permitted-Cross-Domain-Policies": "none",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self'; frame-src https://challenges.cloudflare.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'; worker-src 'self'; manifest-src 'self'; upgrade-insecure-requests"
};
const headersSafe = (headers, admin = false, api = false) => {
  const h = new Headers(headers);
  for (const [k, v] of Object.entries(SEC)) h.set(k, v);
  h.set("Strict-Transport-Security", "max-age=31536000");
  if (admin) h.set("Cache-Control", "no-store");
  if (admin || api) h.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  if (api) h.set("Cross-Origin-Resource-Policy", "same-origin");
  return h;
};
const J = (d, s = 200, x) =>
  new Response(JSON.stringify(d), {
    status: s,
    headers: headersSafe(
      Object.assign({ "content-type": "application/json;charset=utf-8", "cache-control": "no-store" }, x || {}),
      false,
      true
    )
  });
/* Arquivos que viajam no ZIP mas NUNCA devem ser públicos (testes, documentação, notas internas, backups, dotfiles). */
const privado = (p) => {
  let d = p;
  try {
    d = decodeURIComponent(p);
  } catch (_) {}
  d = d
    .toLowerCase()
    .replace(/\\/g, "/")
    .replace(/\/{2,}/g, "/")
    .replace(/\/\.\//g, "/");
  if (/^\/(docs|testes|_gerar|node_modules|src|ferramentas)(?:[\/.]|$)/.test(d)) return true;
  if (/\/\.(?!well-known(?:\/|$))/.test(d)) return true;
  if (/\/(?:leia-me|readme|changelog|license)[^\/]*$/.test(d)) return true;
  if (
    /\.(?:mjs|cjs|ts|tsx|jsx|md|py|sh|zip|gz|tgz|tar|7z|rar|sql|sqlite|db|env|log|bak|old|orig|swp|map|docx|pdf|csv|json|yml|yaml|toml)$/.test(
      d
    )
  )
    return true;
  if (/\.txt$/.test(d) && d !== "/robots.txt" && d !== "/llms.txt") return true;
  return false;
};
const NF = () =>
  new Response("Não encontrado", {
    status: 404,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow",
      "x-content-type-options": "nosniff"
    }
  });

export { SEC, headersSafe, J, privado, NF };
