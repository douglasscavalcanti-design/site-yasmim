# Relatório de Auditoria Técnica de Segurança — V27 (base: V26.6)

Data: 17/12/2026. Escopo: ZIP completo da V26.6 (`_worker.js`, painel, Área do Paciente, site público, `_headers`, testes). Método: leitura integral do Worker (457 linhas), buscas no front-end e **bateria adversarial automatizada** (`testes/seguranca.mjs`) executada contra o Worker real com banco SQLite simulando o D1. Linha de base na V26.6: **73 aprovados / 22 reprovados**. Na V27: **95 aprovados / 0 reprovados**.

## A. Diagnóstico geral

Superfície mapeada: 1 Worker (`/api/*` público, `/api/admin/*`, `/api/paciente/*`), D1 (`env.DB`), páginas estáticas, Turnstile, Google Fonts. Não há `package.json`, lockfile nem dependências npm; única biblioteca embutida: `qrcode.js` (MIT). Não foi encontrada vulnerabilidade **crítica** nem **alta**. Foram encontrados 7 achados (2 médios, 5 baixos), todos corrigidos e validados.

Controles já corretos (confirmados por teste): consultas preparadas em todo o código (sem SQL injection, inclusive com payloads no login e formulários); tags `<` `>` removidas e `textContent` no front-end (sem XSS); exportação CSV com proteção contra injeção de fórmula; todos os endpoints do paciente filtrados por `paciente_id` (sem IDOR entre pacientes A e B); todas as rotas `/api/admin/*` retornam 401 sem sessão; cookies forjados, expirados, futuros e gigantes rejeitados; logout revoga sessão no servidor; cookie `__Host-ya` HttpOnly, Secure, SameSite=Strict; Turnstile validado no servidor com checagem de hostname e falha fechada; força bruta bloqueada (429) mesmo com senha certa depois; CSRF (Origin/Sec-Fetch-Site, JSON obrigatório, formulário clássico e text/plain recusados); upload valida assinatura real do arquivo (HTML disfarçado de PNG, SVG e >900 KB recusados); erro genérico 503 sem stack trace; sem CORS; CSP sem `unsafe-inline` em scripts; HSTS, nosniff, X-Frame-Options, Permissions-Policy.

## B. Vulnerabilidades encontradas e correções

| ID | Gravidade | Arquivo | Descrição e impacto | Correção (V27) | Evidência |
|---|---|---|---|---|---|
| S6 | MÉDIA | `_worker.js` | Tudo o que estava no ZIP era público: `/testes/*.mjs`, `/LEIA-ME-*.txt`, `/_gerar/*`, `.zip`, `.sql`, `.env`, `.git`, `.map`. Divulga código de teste, versões, estrutura interna e possíveis backups. | Lista de bloqueio no Worker (404): pastas `docs/testes/_gerar/node_modules`, arquivos ocultos, `LEIA-ME`/`README`/`CHANGELOG`/`LICENSE`, extensões internas; normaliza decodificação (`%74estes`), maiúsculas e barras. Arquivos do site seguem 200. | Antes: 14 caminhos retornavam 200. Depois: todos 404; 16 arquivos públicos continuam 200. |
| S7 | MÉDIA | `_worker.js` | Cada requisição pública gravava no D1 (`rate_events`, `/api/track`) e a Área do Paciente lia o banco mesmo com cookie aleatório: um robô poderia esgotar a cota gratuita diária do D1 (negação de serviço financeira/operacional). | Limitador de rajadas em memória **antes** de qualquer acesso ao banco: 240/min geral, 90/min `track`, 30/min login/ativação, por IP; 429 com `Retry-After`; mapa com tamanho limitado. | Antes: 400 requisições → 0 bloqueios, 400 consultas. Depois: ≥100 bloqueadas, ≤300 consultas. |
| S1 | BAIXA | `_worker.js` (`autorizado`) | Consultava o D1 antes de validar a assinatura do cookie: cookie forjado gerava leituras de banco. | Assinatura HMAC verificada primeiro. | Antes: 30 cookies forjados → 30 consultas; depois: 0. |
| S2 | BAIXA | `_worker.js` (`/api/admin/lead`) | Campo `agendado` aceitava texto livre (30 caracteres) e era usado como data de sessão. Exige sessão admin; impacto = dado inconsistente. | Aceita só vazio, `AAAA-MM-DD` ou `AAAA-MM-DDTHH:MM`; senão 400. | Teste S2 (3 verificações). |
| S3 | BAIXA | `_worker.js` (`fileResp`) | Nome de arquivo com caracteres fora do Latin-1 (“–”, ideogramas) gerava cabeçalho inválido: upload aceito, mas abrir o comprovante dava erro 503. | `filename` ASCII + `filename*=UTF-8''…`. | Antes: abrir = 503; depois: 200 com ambos os parâmetros. |
| S4 | BAIXA/MÉDIA | `_worker.js` (2 uploads) | Corpo sem `Content-Length` (chunked) era lido por inteiro em memória antes de validar tamanho. | Exige `Content-Length` (411) e ≤ 1.000.000 bytes (413) antes de `formData()`. | Antes: 503; depois: 411/413. |
| S5 | BAIXA | `_worker.js` | Paciente logado podia enviar uploads ilimitados (8 → 8 aceitos) e tentar a senha atual sem limite (9 erradas → 9 respostas 400). | `rate("portal_upload",10/h)`, máximo de 5 comprovantes por cobrança (409), `rate("portal_senha",6/15 min)` (429). | Antes: sem bloqueio; depois: bloqueios confirmados. |
| S8 | BAIXA | `admin-ui.js` | `window.open` do WhatsApp sem anular `opener` (tabnabbing). | `win.opener = null` antes de navegar. | Revisão de código. |

## C. Melhorias preventivas e itens informativos (sem alteração de código ou com trade-off)

- Bloqueio de conta do paciente após 10 falhas/hora permite que um atacante que saiba o e-mail trave o paciente temporariamente (trade-off aceito frente a força bruta).
- `/api/public` expõe se o 2FA está ativo e a *sitekey* do Turnstile (públicos por desenho).
- Não há expiração por inatividade no servidor (apenas 30 min no navegador); sessão limitada a 8 h / 3 dias e revogável.
- Sem bloqueio global distribuído de login: mitigado por Turnstile, chave ≥16 caracteres e 2FA.
- PBKDF2 limitado a 100 mil iterações (teto do Workers); senhas de paciente ≥10 caracteres.
- CSP mantém `style-src 'unsafe-inline'`; Google Fonts e Turnstile externos sem SRI.
- HSTS sem `includeSubDomains`/`preload` até haver domínio próprio.
- `qrcode.js` embutido sem versão identificável; sem processo de atualização automática.
- LGPD: não há rotina automática de descarte de leads e mensagens antigas; recomenda-se definir prazo e apagar periodicamente. A Política de Privacidade merece revisão jurídica; não há Termos de Uso.
- Anexo de comprovante pela administração marca a cobrança como paga (intencional; documentado).

## D. Testes executados

`testes/seguranca.mjs` (95 verificações: acesso administrativo, cookies forjados, logout, login, Turnstile, força bruta, CSRF, injeção/XSS, IDOR, uploads, S1–S7, cabeçalhos) + regressão completa: `test` 42/42; `consentimento`; `rota-paciente`; `financeiro-integrado` 12/12; `migracao-financeiro`; `pacote-exclusao`; `portal-funcionalidades` 6/6; `comprovante-d1` 17/17; `seo`; `docs`. Todos aprovados. Os testes de upload foram ajustados para enviar `Content-Length`, como um navegador faz.

**Não foi possível executar (exigem ambiente real):** comportamento no Cloudflare/D1 reais (o banco é simulado em SQLite); validação real do Turnstile; regras WAF; cabeçalhos aplicados pela borda do Cloudflare (`_headers`); limitador em memória em vários isolates reais (a contagem é por instância); teste de carga real; e-mail/domínio.

## E. Pendências no Cloudflare (manuais)

1. **WAF → Regras de limitação de taxa:** criar regra para caminhos que começam com `/api/` (ex.: 100 requisições/minuto por IP → bloquear por 10 min); regra mais rígida para `/api/admin/login` e `/api/paciente/login`.
2. **Segurança → Bots:** ativar *Bot Fight Mode*.
3. Após o deploy, abrir no navegador `/testes/test.mjs`, `/LEIA-ME-SEGURANCA.txt` e `/docs/README.md`: todos devem mostrar “Não encontrado”.
4. Conferir que **Preview** não usa o D1 de produção e que as variáveis existentes (ADMIN_USER, ADMIN_KEY, SESSION_SECRET, TURNSTILE_SECRET, TURNSTILE_SITEKEY, ADMIN_TOTP_SECRET) continuam definidas. **Nenhuma variável nova nem alteração de banco** é necessária.
5. Futuro: Cloudflare Access (plano pago) e, com domínio próprio, HSTS com `includeSubDomains`.

## F. Resultado final

Todos os achados reproduzidos foram corrigidos e validados em simulação. Permanece dependente de configuração manual: regras WAF/Bot Fight Mode. Permanece dependente de validação em ambiente real: tudo o que foi testado só em simulação (seção D). Funcionalidades, layout e Cloudflare Pages foram preservados; V26.6 não foi sobrescrita.

## Arquivos modificados

`_worker.js` (S1–S7), `admin-ui.js` (S8), `testes/seguranca.mjs` (novo), `testes/comprovante-d1.mjs` e `testes/financeiro-integrado.mjs` (envio com Content-Length), `docs/01…`, `docs/02…`, `docs/03…` (+ PDF/DOCX regenerados), `docs/README.md`, `docs/RELATORIO-AUDITORIA-SEGURANCA-V27.md` (novo), `LEIA-ME-V27-SEGURANCA.txt` (novo).

## Como publicar (Cloudflare Pages)

1. Pages → projeto `yasmim-araujo` → **Create deployment / Upload assets** → enviar o ZIP da V27 (substitui a implantação atual; a V26.6 continua no seu computador para voltar atrás).
2. Não altere variáveis, secrets nem o D1 (o Worker cria/migra tabelas sozinho como antes).
3. Teste: login do painel, envio de solicitação, Área do Paciente, abrir um comprovante e os três endereços do item E.3.
