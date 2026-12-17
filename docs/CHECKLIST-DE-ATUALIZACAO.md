# Checklist de atualização (regra permanente)

Vale para **toda** versão, V27, V28, V29 e as seguintes. Uma alteração só é considerada **concluída** quando todos os itens abaixo estiverem cumpridos.

## Antes de dar a versão como concluída

- [ ] O código está implementado.
- [ ] A funcionalidade foi **testada** (testes da pasta `testes/` passando e o novo comportamento verificado).
- [ ] **Manual Operacional** atualizado: capítulos afetados, passo a passo, cuidados, problemas comuns; capturas refeitas se a tela mudou.
- [ ] **Catálogo de Funcionalidades** atualizado: item criado, alterado ou marcado como removido, com status correto.
- [ ] **Histórico de Versões** atualizado: nova ficha (adicionado, alterado, removido, correções, mudanças de experiência, instruções, treinamento, pendências).
- [ ] Versão (`versao:`) atualizada nos **3** arquivos `.md`.
- [ ] `node docs/_gerar/gerar_docs.js` executado (gera PDF e Word).
- [ ] `node testes/docs.mjs` passando (bloqueio de `/docs`, estrutura, coerência, sem segredos).
- [ ] O **ZIP final inclui a pasta `docs/`**.

## Como atualizar na prática

1. Edite os `.md` correspondentes (mantendo o formato: `#` capítulo, `##` seção, tabelas, alertas `> [!NOTE]`, `> [!WARNING]`, `> [!TIP]`).
2. Para refazer capturas: `python3 docs/_gerar/capturas.py` (usa dados de exemplo). Imagens em `docs/img/`; no Markdown: `![Título](img/arquivo.png "maxW=620 maxH=560")` seguido da legenda numerada.
3. Gere os arquivos: `node docs/_gerar/gerar_docs.js`.
4. Rode os testes e monte o ZIP.

## Funcionalidade removida

Só com autorização da proprietária. No Catálogo, mude o status para "Não implementada" (ou remova o item) e registre a remoção no Histórico, com a explicação.

## O que nunca documentar

- Funcionalidade inexistente ou cuja operação não foi comprovada (registrar como pendência de validação).
- Senhas, chaves Pix, códigos 2FA, tokens, variáveis secretas do Cloudflare, dados reais de pacientes.
