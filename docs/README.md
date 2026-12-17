# Documentação da plataforma Yasmim Araújo – Práticas Integrativas

Esta pasta é a documentação **operacional**, escrita para a proprietária (Yasmim), não para desenvolvedores. Ela faz parte do projeto e viaja dentro do ZIP de **todas** as versões.

**Versão documentada:** 28 (17/12/2026)

| Documento | Para que serve | Leitura |
|---|---|---|
| [Manual Operacional](01-manual-operacional.md) | Como usar o painel, a Área do Paciente e o site, passo a passo | [PDF](pdf/01-manual-operacional.pdf) · [Word](docx/01-manual-operacional.docx) |
| [Catálogo de Funcionalidades](02-catalogo-de-funcionalidades.md) | O que cada recurso faz, regras, dependências e status | [PDF](pdf/02-catalogo-de-funcionalidades.pdf) · [Word](docx/02-catalogo-de-funcionalidades.docx) |
| [Histórico de Versões](03-historico-de-versoes.md) | O que mudou em cada versão e se precisa de treinamento | [PDF](pdf/03-historico-de-versoes.pdf) · [Word](docx/03-historico-de-versoes.docx) |
| [Checklist de atualização](CHECKLIST-DE-ATUALIZACAO.md) | Regra permanente: o que conferir antes de dar uma versão como concluída | — |

## Estrutura

```
docs/
  README.md                          este índice
  CHECKLIST-DE-ATUALIZACAO.md        regra permanente
  01-manual-operacional.md           FONTE editável (Markdown)
  02-catalogo-de-funcionalidades.md  FONTE editável (Markdown)
  03-historico-de-versoes.md         FONTE editável (Markdown)
  img/                               capturas reais de tela (dados de exemplo)
  pdf/  docx/                        gerados dos .md (não editar à mão)
  _gerar/                            gerador e roteiro das capturas
```

## Regras

1. O **Markdown é a fonte**. PDF e Word são gerados dele com `node docs/_gerar/gerar_docs.js`. Se editar o Word à mão, a mudança se perde na próxima geração.
2. **Esta pasta não é pública.** O Worker responde 404 para `/docs`, mesmo estando no ZIP enviado ao Cloudflare Pages. Há teste para isso (`testes/docs.mjs`).
3. Só se documenta o que **existe e foi testado**. O que não existe fica registrado como "Não implementada" no Catálogo.
4. As capturas usam **dados de exemplo** (pacientes fictícios). Nunca inserir dados reais, chaves Pix, senhas ou códigos de acesso.
5. **Regra permanente:** toda alteração (adicionar, modificar ou remover) atualiza Manual, Catálogo e Histórico. Veja o checklist.

## Como a documentação continua em outra conversa

Envie o ZIP da versão mais recente (com a pasta `docs/`). A nova versão parte dessa documentação e a atualiza, em vez de recomeçar.
