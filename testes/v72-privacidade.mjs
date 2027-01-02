// V72: revisão de privacidade (LGPD) de 02/01/2027, ações 1 e 2: o site não pede dados de saúde no formulário
// e a política descreve pagamentos, passkey, notificações e o pedido de eliminação. Uso: node testes/v72-privacidade.mjs
import fs from 'node:fs';
const ROOT = new URL('../', import.meta.url).pathname;
const idx = fs.readFileSync(ROOT + 'index.html', 'utf8'), pol = fs.readFileSync(ROOT + 'privacidade.html', 'utf8'), sm = fs.readFileSync(ROOT + 'sitemap.xml', 'utf8');
let ok = 0, bad = 0; const ck = (n, v, x = '') => { console.log((v ? 'OK    ' : 'FALHA ') + n + (v ? '' : '  ' + x)); v ? ok++ : bad++; };
ck('1. as perguntas frequentes não mandam informar saúde no agendamento', !/No agendamento, informe/.test(idx));
ck('1. e orientam avisar pelo WhatsApp, fora do formulário (2 perguntas + dados para o Google)', (idx.match(/avise a Yasmim pelo WhatsApp \(não pelo formulário do site\)/g) || []).length === 3);
const lo = (idx.match(/id="lo"[^>]*placeholder="([^"]*)"/) || [])[1] || '';
ck('1. campo Observações sem exemplo de saúde', lo && !/desconforto|dor|sente/i.test(lo) && /WhatsApp/.test(lo), lo);
ck('2. política explica pagamentos e comprovantes', /<h3>Pagamentos e comprovantes<\/h3>/.test(pol) && /parte do seu CPF/.test(pol));
ck('2. política explica que digital e rosto ficam só no aparelho', /<h3>Entrar com digital ou rosto \(passkey\)<\/h3>/.test(pol) && /ficam só no seu aparelho/.test(pol));
ck('2. política explica as notificações e quem as transmite', /<h3>Notificações no celular<\/h3>/.test(pol) && /Google, Apple, Mozilla ou Microsoft/.test(pol));
ck('2. prazos de comprovantes, passkeys, notificações e erros', ['Cobranças e comprovantes de pagamento', 'Passkeys', 'Inscrição para notificações', 'Registro de erros técnicos'].every(x => pol.includes('<tr><td>' + x)));
ck('2. política separa remover o acesso de eliminar os dados', /Acesso × eliminação/.test(pol) && /confirma o pedido pelo WhatsApp cadastrado/.test(pol));
ck('2. data da política atualizada e igual ao mapa do site', /Atualizada em 2 de janeiro de 2027/.test(pol) && /privacidade<\/loc><lastmod>2027-01-02</.test(sm));
ck('nunca usa as palavras proibidas', !/fisioterap|clínica/i.test(pol + idx));
console.log('\n' + ok + ' passaram; ' + bad + ' falharam.'); process.exit(bad ? 1 : 0);
