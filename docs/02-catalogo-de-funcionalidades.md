---
titulo: Catálogo de Funcionalidades e Regras de Negócio
subtitulo: Yasmim Araújo – Práticas Integrativas
versao: "72"
data: 23/12/2026
---

# Como ler o catálogo

Este catálogo lista todas as funcionalidades encontradas na análise da plataforma (versão **28**), com objetivo, funcionamento, usuários, dependências, regras, resultado esperado, limitações e **status**. Nada foi inventado: o que não existe aparece como **Não implementada**.

| Status | Quando é usado |
|---|---|
| Implementada e funcional | Funciona sem configuração externa além da hospedagem. |
| Implementada, depende de configuração | Funciona somente se uma configuração (variável, conta ou serviço) estiver feita. |
| Parcialmente implementada | Existe, mas com limites importantes. |
| Apenas visual | Aparece na tela sem efeito real. (Nenhum caso foi encontrado.) |
| Não implementada | Não existe no sistema. |

> [!WARNING]
> **Validação pendente**
>
> Este catálogo descreve a versão 26.6 (código da 26.5 + pasta docs/ + bloqueio de /docs). Todos os testes foram em simulação: a validação final no ambiente real do Cloudflare continua pendente.

# A. Site público

### A1 Páginas e seções do site

| Item | Descrição |
|---|---|
| Objetivo | Apresentar a profissional, os atendimentos e o atendimento domiciliar. |
| Como funciona | Página única (visual da V29, acabamento da V30), na ordem: topo com título, linha curta, botões Agendar horário e Conversar no WhatsApp, linha de confiança e próximo horário livre; Atendimentos (foto de cada técnica, link Ver pacotes deste atendimento); Pacotes (abas e cartões); O atendimento vai até você; Sobre (“Quem vai até você”, V34); Solicite seu atendimento; Perguntas frequentes (V34; desde a V37 “Quem não pode fazer?” traz a lista de condições); Avaliações (só com 3 aprovadas); Ficou com dúvida? (V37: botão do WhatsApp e e-mail); rodapé. Botões de WhatsApp; no celular, barra fixa Agendar horário + WhatsApp; modo claro ou escuro conforme o aparelho; seção “Indique e ganhe” só aparece se ativada no painel. No celular (V34), regras dos pacotes começam recolhidas; na V37, texto dos atendimentos em Ver detalhes e pacotes lado a lado para deslizar, começando no Equilíbrio. |
| Quem utiliza | Visitantes |
| Dependências | Hospedagem Cloudflare Pages. |
| Regras de negócio | Preço avulso fixo no código (R$ 50, 75 e 100 desde a V59; 60 min). Preços dos pacotes vêm do catálogo do painel (D8). Avaliações só aparecem com 3 ou mais aprovadas. Fontes e imagens servidas pelo próprio site (AVIF com reserva em WebP). |
| Resultado esperado | Visitante entende os serviços e consegue pedir atendimento. |
| Limitações | Serviços e preço avulso não editáveis no painel. Fotos provisórias de banco de imagens (Unsplash/Pexels, licença gratuita); trocar por fotos reais exige alteração técnica. |
| Status | **Implementada e funcional** |

### A2 Formulário “Solicite seu atendimento”

| Item | Descrição |
|---|---|
| Objetivo | Receber pedidos de atendimento. |
| Como funciona | Campos: Nome completo, WhatsApp, Endereço de atendimento, Bairro, Serviço, Como prefere fazer? (Sessão avulsa ou Pacote de sessões, com a escolha do pacote), dia e horário ou turno, Mais informações (opcional: como conheceu, código de indicação, observações), aceite da política e Turnstile. Botão Enviar solicitação. |
| Quem utiliza | Visitantes |
| Dependências | Banco D1; Turnstile (TURNSTILE_SITEKEY e SECRET). |
| Regras de negócio | Aceite da política obrigatório; anti-robô obrigatório (falha = recusa); limite de envios; bloqueio de duplicado do mesmo número por 10 min; campo oculto anti-spam. Pedido de pacote guarda uma cópia do pacote escolhido (preço, sessões, validade) e só aceita pacote ativo do catálogo. O código de indicação é apenas registrado, sem desconto (versão 30). A caixa anti-robô só aparece quando a Cloudflare pede interação. |
| Resultado esperado | Solicitação gravada com status Novo, aparece em Solicitações. |
| Limitações | Sem notificação automática para a Yasmim (por decisão do cliente). |
| Status | **Implementada, depende de configuração** |

### A2b Topo com fundo em profundidade e avaliações em destaque (V41)

| Item | Descrição |
|---|---|
| Objetivo | Topo mais marcante e mostrar logo de cara o que as pacientes acham. |
| Como funciona | O topo da página inicial usa a foto das ventosas de fundo. No computador, a imagem gira e desliza de leve acompanhando o mouse, com uma luz suave que segue o ponteiro. No celular, a imagem se move mais devagar que a página ao rolar. Abaixo do topo, um resumo das avaliações aprovadas (nota média, quantidade e até 3 comentários recentes). |
| Quem utiliza | Visitantes do site |
| Dependências | Avaliações aprovadas no painel. |
| Regras de negócio | Resumo e seção de avaliações aparecem a partir de 1 avaliação aprovada; nunca há avaliação inventada. Comentários aparecem só como texto. Quem ativou “reduzir movimento” no aparelho vê a imagem parada. |
| Resultado esperado | Mais confiança para quem chega pelo Google. |
| Limitações | A imagem enviada tem 984 px de largura; em telas muito grandes fica um pouco suave. |
| Status | **Implementada e funcional** |


### A2c Revisão de uso – UX/UI (V42)

| Item | Descrição |
|---|---|
| Objetivo | Deixar o site e a Área do Paciente mais fáceis de usar, sem nada atrapalhando o agendamento. |
| Como funciona | Saiu o quadro “Como você conheceu a Yasmim?” que cobria o topo. Os botões usam os mesmos nomes em todo o site: “Agendar horário”, “Agendar este atendimento”, “Agendar este pacote” e “Conversar no WhatsApp”. Os comentários do resumo do começo não se repetem na seção de avaliações do fim. No celular, a página ficou mais curta (sem a faixa repetida de informações em “O atendimento vai até você” e sem as letras “YA” em “Quem vai até você”). Na Área do Paciente: mesmas letras do site, “Sair” pequeno no canto, as 6 abas em 2 linhas sem corte, quadrinhos com zero escondidos e sem as linhas técnicas de “Situação”. |
| Quem utiliza | Visitantes e pacientes |
| Dependências | — |
| Regras de negócio | Nenhuma regra de agendamento ou pagamento mudou. |
| Resultado esperado | Menos distração e mais pedidos de agendamento. |
| Status | **Implementada** |
### A3 Formulário de avaliação

| Item | Descrição |
|---|---|
| Objetivo | Coletar depoimentos. |
| Como funciona | Botão Avaliar meu atendimento: nome (opcional), atendimento realizado, comentário e nota; botão Enviar avaliação. |
| Quem utiliza | Visitantes/pacientes |
| Dependências | D1; moderação no painel. |
| Regras de negócio | Fica “Aguardando” até aprovação; o site exibe no máximo 20 aprovadas. |
| Resultado esperado | Avaliação chega em Avaliações. |
| Limitações | Não verifica se quem avaliou foi paciente. |
| Status | **Implementada e funcional** |

### A4 Formulário de contato

| Item | Descrição |
|---|---|
| Objetivo | Receber dúvidas. |
| Como funciona | Enviar mensagem: nome, WhatsApp ou e-mail e mensagem. |
| Quem utiliza | Visitantes |
| Dependências | D1; limites de envio. |
| Regras de negócio | Limite de envios por pessoa. |
| Resultado esperado | Mensagem em Mensagens. |
| Limitações | Sem resposta automática. |
| Status | **Implementada e funcional** |

### A5 Guia “Não sabe qual escolher?” e pop-up “como conheceu”

| Item | Descrição |
|---|---|
| Objetivo | Ajudar a escolher o serviço e medir a origem. |
| Como funciona | Assistente simples no site. A origem (“Como conheceu a Yasmim?”) é perguntada só no formulário, em “Mais informações (opcional)”; desde a V42 não há mais quadro aparecendo por cima do topo. A resposta fica lembrada no aparelho para a próxima visita. |
| Quem utiliza | Visitantes |
| Dependências | — |
| Regras de negócio | Resposta do pop-up é opcional. |
| Resultado esperado | Origem registrada quando respondida. |
| Limitações | Origem pode ficar “não informada”. |
| Status | **Implementada e funcional** |

### A6 Estatísticas anônimas de visita

| Item | Descrição |
|---|---|
| Objetivo | Medir visitas, cliques no WhatsApp e origem. |
| Como funciona | Contagens sem identificar a pessoa. |
| Quem utiliza | Sistema / Yasmim (Dashboard) |
| Dependências | D1. |
| Regras de negócio | Dados anônimos; origem pelo parâmetro ?o= dos QR codes. |
| Resultado esperado | Números no Dashboard. |
| Limitações | Não são pacientes nem pessoas únicas reais. |
| Status | **Implementada e funcional** |

### A7 Política de Privacidade

| Item | Descrição |
|---|---|
| Objetivo | Informar o tratamento de dados (LGPD). |
| Como funciona | Página /privacidade, atualizada em 16/12/2026; ligada ao formulário. |
| Quem utiliza | Visitantes |
| Dependências | — |
| Regras de negócio | Aceite registrado com data/hora. |
| Resultado esperado | Transparência. |
| Limitações | Texto não é parecer jurídico; sem revisão profissional. |
| Status | **Parcialmente implementada** |

### A8 Termos de Uso

| Item | Descrição |
|---|---|
| Objetivo | Definir regras de uso. |
| Como funciona | — |
| Quem utiliza | — |
| Dependências | — |
| Regras de negócio | — |
| Resultado esperado | — |
| Limitações | Página não existe. |
| Status | **Não implementada** |

### A9 SEO e identidade (favicon, sitemap, robots, dados estruturados)

| Item | Descrição |
|---|---|
| Objetivo | Ajudar o Google e compartilhamentos. |
| Como funciona | Meta description, canonical, JSON-LD, favicon, apple-touch-icon, robots.txt, sitemap.xml, imagem social, verificação do Google Search Console. O Worker força o tipo de conteúdo correto desses arquivos. |
| Quem utiliza | Google / visitantes |
| Dependências | Domínio atual pages.dev; Search Console. |
| Regras de negócio | A marca de verificação do Google não pode ser removida. |
| Resultado esperado | Site indexável e com ícone. |
| Limitações | Sitemap pode demorar a ser lido pelo Google; mudar de domínio exige atualizar tudo. |
| Status | **Implementada, depende de configuração** |

### A10 Próximo horário livre (topo do site)

| Item | Descrição |
|---|---|
| Objetivo | Mostrar logo no topo quando há horário livre e encurtar o caminho até o pedido. |
| Como funciona | O site busca a mesma agenda do calendário (Meus horários) do mês atual e dos 2 seguintes e mostra o primeiro horário livre. Ao tocar, abre o formulário com esse dia e hora já escolhidos. |
| Quem utiliza | Visitantes |
| Dependências | Meus horários (horários abertos pela Yasmim); banco D1. |
| Regras de negócio | Só mostra horário aberto, fora da antecedência mínima e sem pedido ativo no mesmo horário (mesma regra do calendário). |
| Resultado esperado | Visitante vê “Próximo horário livre: dia, data, às hora”. |
| Limitações | Sem horário aberto nos próximos 3 meses, a linha não aparece. |
| Status | **Implementada e funcional** |

### A11 Seção Pacotes de sessões

| Item | Descrição |
|---|---|
| Objetivo | Mostrar os pacotes com preço fechado e levar ao pedido. |
| Como funciona | Abas por atendimento (Relaxamento, Alívio, Integrada), 3 cartões por aba (Essencial 4 sessões/45 dias, Equilíbrio 8/90 em destaque “Mais escolhido”, Completo 12/120), com preço avulso riscado, preço por sessão, “Você economiza R$ X”, validade, “Recomendado: 1 sessão por semana” e botão Agendar este pacote, que abre o formulário com o pacote escolhido. Regras em texto curto abaixo. Funciona com teclado. |
| Quem utiliza | Visitantes |
| Dependências | Catálogo de pacotes (D8); formulário (A2). |
| Regras de negócio | Deslocamento à parte; Pix integral antes da 1ª sessão; cancelamento com menos de 12h usa a sessão; pacote pessoal e de um só atendimento; desistência devolve pago − usadas × avulso. |
| Resultado esperado | Visitante pede o pacote certo já no formulário. |
| Limitações | Sem pagamento online; o Pix é feito depois da confirmação. |
| Status | **Implementada e funcional** |

### A12 Páginas das técnicas (V34)

| Item | Descrição |
|---|---|
| Objetivo | Aparecer no Google em buscas como “ventosaterapia Recife”, “liberação miofascial Recife” e “dry needling Recife”. |
| Como funciona | Três páginas: /ventosaterapia-recife, /liberacao-miofascial-recife e /dry-needling-recife. Cada uma tem: o que é, como é a sessão em casa, aviso de saúde, em quais atendimentos está (com preço), perguntas frequentes e botões Agendar horário e WhatsApp. O Agendar abre o pedido na página inicial com o atendimento escolhido (/?servico=s1, s2 ou s3). Estão no sitemap, com dados estruturados (serviço, trilha e perguntas). Desde a V39 há também a página de massagem relaxante (/massagem-relaxante-recife). |
| Quem utiliza | Visitantes / Google |
| Dependências | Página inicial (A1, A2); sitemap (A9). |
| Regras de negócio | Sem as palavras fisioterapia, fisioterapeuta ou clínica. Preços iguais aos da página inicial. O texto é gerado por ferramentas/gerar-paginas-tecnicas.py (não público). |
| Resultado esperado | Mais visitas vindas do Google e pedidos com o atendimento já escolhido. |
| Limitações | O Google leva semanas para mostrar páginas novas. Mudar textos ou preços exige alteração técnica. |
| Status | **Implementada e funcional** |

### A13 Sessão para 2 pessoas (V38)

| Item | Descrição |
|---|---|
| Objetivo | Atender duas pessoas da mesma casa numa visita. |
| Como funciona | Caixa “Somos 2 pessoas na mesma casa” no formulário e no Agendar da Área do Paciente; nome da 2ª pessoa obrigatório. |
| Quem utiliza | Visitantes/pacientes; Yasmim |
| Dependências | Agenda (Meus horários). |
| Regras de negócio | Valor normal × 2 e um deslocamento; ocupa 2 horas na agenda; não vale com pacote. |
| Resultado esperado | Pedido chega com as duas pessoas e o valor certo. |
| Limitações | Só 2 pessoas; pacote é individual. |
| Status | **Implementada e funcional** |

### A14 Lista de espera (V38)

| Item | Descrição |
|---|---|
| Objetivo | Não perder quem não achou horário. |
| Como funciona | Botão “Nenhum horário serve? Entrar na lista de espera” no site e na Área do Paciente. |
| Quem utiliza | Visitantes/pacientes; Yasmim |
| Dependências | Turnstile e aceite da política (site). |
| Regras de negócio | Uma entrada por WhatsApp; sai sozinho ao agendar; até 300 pessoas. |
| Resultado esperado | Pessoa aparece na lista do Início. |
| Limitações | Aviso automático só para quem tem Área do Paciente; os demais pelo WhatsApp. |
| Status | **Implementada e funcional** |

# B. Acesso e segurança do painel

### B1 Login do painel

| Item | Descrição |
|---|---|
| Objetivo | Restringir o painel à Yasmim. |
| Como funciona | Tela “Bem-vinda de volta”: E-mail ou usuário, Senha, opção Manter conectado, link Esqueci a senha, botão Entrar. |
| Quem utiliza | Yasmim |
| Dependências | Variáveis ADMIN_USER, ADMIN_KEY, SESSION_SECRET. |
| Regras de negócio | Limite de tentativas (por visitante e por rajada); a assinatura da sessão é verificada antes de qualquer consulta ao banco; sessão de 8 h (3 dias com Manter conectado); saída após 30 min sem uso; cookie seguro __Host-ya. |
| Resultado esperado | Acesso ao Dashboard. |
| Limitações | Troca de senha só via Cloudflare/suporte. |
| Status | **Implementada, depende de configuração** |

### B2 2FA (autenticador)

| Item | Descrição |
|---|---|
| Objetivo | Segundo fator de segurança. |
| Como funciona | Campo “Código do app autenticador (2FA)” aparece quando ADMIN_TOTP_SECRET está definido. |
| Quem utiliza | Yasmim |
| Dependências | ADMIN_TOTP_SECRET no Cloudflare; app autenticador. |
| Regras de negócio | Código de 6 dígitos válido por poucos segundos. |
| Resultado esperado | Login só com senha + código. |
| Limitações | Perda do celular exige suporte técnico. |
| Status | **Implementada, depende de configuração** |

### B11 Textos de privacidade (V72)

- Perguntas frequentes “Quem não pode fazer?” e “Preciso informar minha saúde?” (também nos dados para o Google) pedem para avisar condições de saúde pelo WhatsApp, não pelo formulário; o exemplo do campo Observações não cita desconforto.
- Política de privacidade (02/01/2027): pagamentos e comprovantes, passkey (biometria fica no aparelho), notificações no celular (serviço do fabricante recebe aviso vazio), prazos dessas informações e do registro de erros (60 dias), e “Acesso × eliminação” com confirmação pelo WhatsApp cadastrado.
- Base legal não foi alterada: depende da assessoria jurídica (perguntas no relatório de revisão de 02/01/2027).
- Teste: `testes/v72-privacidade.mjs`.

### B10 Funcionamento: datas, conclusão, lembretes e gravação (V71)

- Datas: só datas que existem, entre 2020 e 2100, em atendimento registrado, lançamento com atendimento, confirmação de pedido (hora até 23:59) e pedido da paciente (`data_invalida`).
- Concluir pedido que estava em “Novo”: liga à paciente pelo WhatsApp, cria o atendimento no histórico e a cobrança.
- Confirmar pedido com dia e hora digitados ocupa a agenda (recusa conflito com `horario_indisponivel`); mudar dia/hora de pedido confirmado avisa a paciente e refaz o lembrete.
- Lembrete: se gravar falhar, volta para a fila; se não chegar a nenhum celular, fica “não chegou” (−2), a Yasmim recebe aviso e o painel mostra em Próximos atendimentos.
- Atendimento registrado e lançamento com atendimento: sessão e cobrança gravadas juntas (lote do banco); código de envio por janela (`envio`, migração 7) evita duplicar ao salvar de novo.
- Teste: `testes/v71-funcionamento.mjs` (26; 18 falham na V70).

### B9 Segurança: passkey, lista de espera, formulário e cota (V70)

- Criar passkey (painel e Área do Paciente) pede a senha atual; 6 tentativas a cada 15 minutos. A passkey guarda uma impressão da senha de quando foi criada: trocar a senha do painel (no Cloudflare) ou a da paciente (ela mesma ou a Yasmim redefinindo) faz as passkeys antigas pararem de entrar (`passkey_senha_trocada`). Trocar a senha na Área do Paciente também apaga as passkeys dela. Passkeys de antes da V70 ficam presas à senha atual no primeiro uso.
- Lista de espera pelo site: se o WhatsApp já está na lista, nada é alterado (antes qualquer visitante trocava os dados).
- Pedido com horário: o reenvio só é reconhecido nos 10 minutos seguintes; depois, o WhatsApp de uma paciente recebe a mesma resposta que qualquer pessoa (antes revelava se ela tinha atendimento naquele horário).
- Cota grátis do banco: calendário lê só o mês pedido (faixa de datas com índice); índices novos em pedidos (data e situação) e avaliações; contador de visitas até 30 por minuto e 300 por dia por pessoa. Regra de limite no próprio Cloudflare não foi criada (mudança de configuração, pede aprovação).
- Teste: `testes/v70-seguranca.mjs`.

### B8 Restauração da cópia de segurança (V68)

- `ferramentas/restaurar-copia.mjs` gera o arquivo de comandos para um banco novo. Reconhece o próprio arquivo também no Windows (antes gerava arquivo vazio sem erro). Texto com mais de 30 mil caracteres entra vazio e é completado em pedaços, para nenhum comando passar dos 100 mil bytes do D1; se algum passar, a ferramenta para com erro.
- A cópia baixada pelo painel não leva passkeys nem o aparelho de avisos da Yasmim; a ferramenta também ignora essas tabelas em cópias antigas.
- Ensaio: `testes/v68-restauracao.mjs` (cópia → comandos → banco novo → comprovante de 300 KB abre igual ao original). Também ensaiado no banco simulado do Cloudflare (wrangler `--local`): a versão antiga falha com “statement too long”, a nova restaura tudo.

### B7 Regras de dinheiro num só lugar (V67)

- Quando um pedido muda de situação (paciente cancela, reserva expira, Yasmim cancela, confirma de novo ou apaga), o que acontece com as cobranças é decidido por `src/servicos/cobrancas.js`; quando a paciente pode cancelar, por `src/regras/pedido.js`.
- Paciente não cancela atendimento confirmado depois do horário de início, nem pacote com sessão realizada; cobrança com comprovante enviado não é cancelada sozinha.
- Reconfirmar pedido cancelado reativa a cobrança e confere conflito de horário. Reserva expirada cancela a cobrança junto; cobranças abertas de pedidos já cancelados são consertadas sozinhas.
- Excluir atendimento com cobrança paga pede confirmação e apaga o comprovante. Excluir paciente apaga ficha de saúde, lista de espera, histórico do portal, avaliação e histórico da agenda.
- Teste: `testes/v67-dinheiro.mjs`.

### B6 Passkey: entrar com digital, rosto ou PIN (V65)

| Item | Descrição |
|---|---|
| Objetivo | Entrar no painel e na Área do Paciente sem digitar senha, com uma chave guardada no aparelho (WebAuthn), resistente a sites falsos. |
| Como funciona | Criar depois de entrar (painel: destaque no Início ou “Entrar com digital” em Próximos atendimentos; paciente: Perfil). Entrar pelo botão na tela de entrada, sem digitar nada (passkey “detectável”). Lista com nome do aparelho, criação, último uso e Remover. |
| Quem utiliza | Yasmim e pacientes com acesso |
| Dependências | Navegador com passkey (Chrome, Safari, Edge atuais); tabelas `passkeys` e `passkey_desafios` (migração 5). |
| Regras de negócio | Exige verificação da pessoa (digital, rosto ou PIN); desafio de uso único válido por 5 minutos; confere domínio, origem e assinatura (ES256 ou RS256) no servidor; contador do aparelho não pode voltar; identidade do aparelho (área + dono) tem de ser igual à do dono da passkey; passkey do painel não entra na Área do Paciente e vice-versa; até 10 por pessoa; Redefinir senha, trocar o WhatsApp da ficha e apagar paciente apagam as passkeys dele; números de paciente nunca são reaproveitados. No celular, o nome mostra primeiro nome, inicial e final do WhatsApp; ao entrar, “Você entrou como (nome)”. Vale como login completo (não pede o código 2FA). |
| Resultado esperado | Sessão igual à do login com senha (painel 8 h ou 3 dias com “Manter conectado”; paciente 8 h). |
| Limitações | A senha continua necessária para o primeiro acesso e como reserva. |
| Status | **Implementada e funcional** |

### B3 Tela de carregamento e “Tentar de novo”

| Item | Descrição |
|---|---|
| Objetivo | Dar clareza em falha de conexão. |
| Como funciona | Mostra um esqueleto do painel (desenho cinza com blocos piscando devagar, parado para quem pede “reduzir movimento”) enquanto carrega; em erro de rede mostra mensagem e Tentar de novo; 401 vai ao login; 500 mostra “erro N”. |
| Quem utiliza | Yasmim |
| Dependências | — |
| Regras de negócio | — |
| Resultado esperado | Usuário entende o que houve. |
| Limitações | — |
| Status | **Implementada e funcional** |

### B5 Janelas de confirmação, avisos rápidos e esqueletos de carregamento

| Item | Descrição |
|---|---|
| Objetivo | Evitar cliques sem querer em ações delicadas e deixar claro o que aconteceu depois de cada ação. |
| Como funciona | Janela de confirmação com resumo (paciente, valor, cobrança, forma) antes de: confirmar recebimento de Pix ou pagamento, voltar para pendente, marcar sessão como paga, publicar/ocultar avaliação, tirar da lista de espera, fechar horário com pedido, fechar a semana e baixar planilhas. Na Área do Paciente, antes de cancelar atendimento ou pacote. Avisos rápidos (verde/vermelho) no canto depois de cada ação. Esqueletos (desenho cinza) enquanto o painel, a Área do Paciente e o calendário do site carregam. |
| Quem utiliza | Yasmim e pacientes |
| Dependências | Arquivos js/ui-kit.js e css/ui-kit.css. |
| Regras de negócio | O foco começa em “Voltar” nas ações de dinheiro e nas que desfazem algo; Esc cancela; no celular a janela abre por baixo com botões grandes; no máximo 3 avisos ao mesmo tempo; erros ficam mais tempo na tela. Não há mais caixas do navegador (alert/confirm/prompt). |
| Resultado esperado | Nenhum pagamento confirmado por engano; a Yasmim e a paciente sempre veem o resultado da ação. |
| Limitações | — |
| Status | **Implementada e funcional** |

### B4 Tema escuro, Ver site, Sair

| Item | Descrição |
|---|---|
| Objetivo | Conforto e atalhos. |
| Como funciona | Botões no rodapé do menu. |
| Quem utiliza | Yasmim |
| Dependências | — |
| Regras de negócio | — |
| Resultado esperado | — |
| Limitações | — |
| Status | **Implementada e funcional** |

# C. Solicitações e agendamentos

### C1 Lista de Solicitações com filtros

| Item | Descrição |
|---|---|
| Objetivo | Gerir pedidos. |
| Como funciona | Abas por etapa: Precisam de resposta (Aguardando confirmação e Em contato), Confirmados, Encerrados (Concluído, Cancelado, Não compareceu) e Todos, com contagem. Busca por nome/WhatsApp e filtros de serviço e bairro. Cartão com etiqueta colorida da situação, horário, linha “Situação” com o próximo passo, um botão principal por etapa e o menu ⋯ para as ações menos usadas. |
| Quem utiliza | Yasmim |
| Dependências | D1. |
| Regras de negócio | Precisam de resposta: do mais antigo ao mais novo. Confirmados: pela data do atendimento. Encerrados e Todos: do mais recente ao mais antigo. A aba aberta continua a mesma depois de salvar. |
| Resultado esperado | Visão de todos os pedidos. |
| Limitações | Sem paginação avançada. |
| Status | **Implementada e funcional** |

### C2 Status e anotações

| Item | Descrição |
|---|---|
| Objetivo | Acompanhar cada pedido. |
| Como funciona | “Editar pedido”, no fim do cartão: Situação, Data e hora do atendimento, Deslocamento (R$) e Anotações, com o botão Salvar alterações. Atalhos no cartão e no menu ⋯: Concluir atendimento, Marcar como “Em contato”, Registrar que não compareceu, Cancelar. |
| Quem utiliza | Yasmim |
| Dependências | — |
| Regras de negócio | Só grava ao clicar em Salvar alterações (mudar a lista de situação não grava nada). Cancelar, Não compareceu e Concluir pedem confirmação, explicando o efeito em cobranças, agenda e avisos. Em pedido com horário da agenda, mudar a data remarca o horário (só para horário aberto e livre). |
| Resultado esperado | Status atualizado (e refletido na Área do Paciente). |
| Limitações | — |
| Status | **Implementada e funcional** |

### C3 Agendamento (status Agendado + data/hora)

| Item | Descrição |
|---|---|
| Objetivo | Registrar horário combinado. |
| Como funciona | Pelo botão Confirmar e enviar acesso (janela com data/hora, deslocamento e anotações) ou por Editar pedido; aparece em O que fazer hoje e Próximos atendimentos. |
| Quem utiliza | Yasmim |
| Dependências | — |
| Regras de negócio | Agendado significa confirmado por ela; Novo não. |
| Resultado esperado | Horário anotado. |
| Limitações | Pedidos que vieram só com turno não têm conferência de conflito; os que vieram com horário da agenda têm (ver C9 e C10). |
| Status | **Parcialmente implementada** |

### C4 WhatsApp com mensagem pronta

| Item | Descrição |
|---|---|
| Objetivo | Agilizar contato. |
| Como funciona | Abre conversa com texto preenchido. |
| Quem utiliza | Yasmim |
| Dependências | WhatsApp. |
| Regras de negócio | Quem envia é a Yasmim. |
| Resultado esperado | Conversa aberta. |
| Limitações | Não envia sozinho. |
| Status | **Implementada e funcional** |

### C5 Pedir avaliação

| Item | Descrição |
|---|---|
| Objetivo | Estimular avaliações. |
| Como funciona | Aparece só em Concluído; abre WhatsApp com convite. |
| Quem utiliza | Yasmim |
| Dependências | WhatsApp. |
| Regras de negócio | Leva ao link do Google, se salvo em Avaliações; senão à Área do Paciente ou ao formulário do site. |
| Resultado esperado | Paciente recebe o convite. |
| Limitações | O sistema não lê as avaliações feitas no Google. |
| Status | **Implementada e funcional** |

### C6 Cadastrar paciente a partir da solicitação

| Item | Descrição |
|---|---|
| Objetivo | Criar ficha rapidamente. |
| Como funciona | No menu ⋯ da solicitação (“Só cadastrar o paciente (sem confirmar)” nos pedidos em aberto; “Cadastrar paciente” nos encerrados), só quando o número ainda não tem ficha. Confirmar e enviar acesso também cria a ficha. |
| Quem utiliza | Yasmim |
| Dependências | — |
| Regras de negócio | Vínculo por WhatsApp, com ou sem o 55. A opção só aparece se o número ainda não tem ficha. Nunca cria ficha duplicada: se o número já existe, devolve a ficha existente. Ao cadastrar, liga os pedidos desse número e gera as cobranças dos já confirmados. |
| Resultado esperado | Ficha criada (ou a existente aberta). |
| Limitações | — |
| Status | **Implementada e funcional** |

### C7 Exportar CSV e Apagar

| Item | Descrição |
|---|---|
| Objetivo | Backup/planilha e limpeza. |
| Como funciona | “Exportar planilha (CSV)” no alto da tela (com confirmação de dados pessoais) e “Apagar pedido” no menu ⋯ (com confirmação). |
| Quem utiliza | Yasmim |
| Dependências | — |
| Regras de negócio | Apagar não tem desfazer. |
| Resultado esperado | Arquivo ou remoção. |
| Limitações | Não há lixeira. |
| Status | **Implementada e funcional** |

### C9 Meus horários (abrir e fechar a agenda)

| Item | Descrição |
|---|---|
| Objetivo | Permitir que a Yasmim defina os horários que o site oferece. |
| Como funciona | Menu “Meus horários”: grade semanal de horários de 30 em 30 min (07:00 a 20:00); toque abre ou fecha; “Repetir semana passada”; “Fechar a semana”; Ajustes da agenda. |
| Quem utiliza | Yasmim |
| Dependências | Banco D1 (tabela horarios); rota /api/admin/horarios. |
| Regras de negócio | Tudo começa fechado. Cada atendimento dura 60 min. Fechar horário reservado não cancela o atendimento (o painel avisa). Horários que já passaram ficam apagados e travados. No celular, um dia por vez, escolhido nos botões dos dias. “Últimas mudanças” usa os nomes do painel (Aguardando confirmação, Confirmado) e valores com vírgula. Fuso America/Recife. |
| Resultado esperado | O site mostra só o que foi aberto. |
| Limitações | Não há rascunho/publicação: o que se abre vale na hora. Não há bloqueio separado: fechar o horário já o retira do site. Testado em simulação. |
| Status | **Implementada e funcional** |

### C10 Agendamento por horário no site

| Item | Descrição |
|---|---|
| Objetivo | O paciente escolher dia e horário disponíveis. |
| Como funciona | No formulário “Solicite seu atendimento”: calendário do mês, em que só os dias com horário aberto são tocáveis, e horários por manhã, tarde e noite. O turno continua como alternativa. |
| Quem utiliza | Paciente |
| Dependências | Rota pública /api/agenda; Turnstile; /js/agenda.js; Área do Paciente (aba Agendar). |
| Regras de negócio | O servidor decide o que está livre (horário aberto, duração, intervalo, antecedência mínima, pedidos em espera e confirmados). Dois pedidos não ficam no mesmo horário (índice único e gravação condicional no D1). A reserva vale até o prazo definido e depois volta a ficar livre. |
| Resultado esperado | Pedido com horário reservado, sem ser confirmação. O horário fica ocupado para todos os demais, pelo site e pela Área do Paciente. |
| Limitações | No site ainda é o formulário único (o agendamento em 4 etapas virá com a nova identidade visual). Na Área do Paciente o horário é escolhido numa lista, não num calendário. |
| Status | **Implementada e funcional** |

### C11 Estados da solicitação e deslocamento

| Item | Descrição |
|---|---|
| Objetivo | Deixar claro o andamento do pedido. |
| Como funciona | Estados exibidos: Aguardando confirmação, Em contato, Confirmado, Concluído, Cancelado e Não compareceu. Campo Deslocamento (R$) na solicitação. |
| Quem utiliza | Yasmim; o paciente vê, na Área do Paciente, o horário, o prazo da reserva, a confirmação, o deslocamento e o registro de cada mudança (nunca os de outro paciente). A mensagem do botão WhatsApp já leva horário e deslocamento. |
| Dependências | Colunas novas em leads (hdia, hhora, deslocamento, reserva_expira) e tabela agenda_historico. |
| Regras de negócio | Ao confirmar, gera a cobrança do atendimento (se ainda não existir) e a do deslocamento (referência própria); o paciente só envia comprovante depois da confirmação; cancelar cancela as duas cobranças; nada vira pago sem a Yasmim. Os dados antigos não foram alterados: “Novo” é exibido como Aguardando confirmação e “Agendado” como Confirmado. Não compareceu libera o horário. Toda mudança de estado e de horário grava quem, o quê e quando. |
| Resultado esperado | Histórico preservado e relatórios iguais. |
| Limitações | A cobrança (atendimento + deslocamento) só é gerada quando o pedido está ligado a um paciente cadastrado com o mesmo WhatsApp. O pedido do site é ligado à ficha só por ação da Yasmim (confirmar, concluir ou cadastrar o paciente), nunca sozinho. Concluir direto (sem passar por Confirmado) também liga e registra o atendimento. |
| Status | **Implementada e funcional** |

### C12 Confirmar e enviar acesso

| Item | Descrição |
|---|---|
| Objetivo | Levar a solicitação até o paciente com acesso à Área do Paciente num clique. |
| Como funciona | Botão na solicitação: cria a ficha se faltar, confirma o pedido (gera as cobranças), gera o convite da Área do Paciente se ainda não há senha e abre o WhatsApp com a mensagem pronta (confirmação, data/hora, deslocamento, total e link). |
| Quem utiliza | Yasmim |
| Dependências | Itens C6, C11 e D6; WhatsApp. |
| Regras de negócio | Abre a janela “Confirmar pedido”, que mostra o que vai acontecer e pede data/hora (já preenchida com o horário escolhido), deslocamento e anotações. Exige data/hora quando o pedido veio só com turno. Erros aparecem na própria janela. Não duplica ficha (WhatsApp com ou sem 55). Convite de 48 h e uso único; se o paciente já tem senha, manda o endereço da área. Aparece em Aguardando confirmação e Em contato; em Confirmado, só enquanto o paciente não tem senha. Desde a V38.1 o pedido mostra se já é paciente e se tem acesso; com acesso, o botão é “Confirmar atendimento” e não gera convite. |
| Resultado esperado | Pedido confirmado, cobranças na área do paciente e mensagem pronta no WhatsApp. |
| Limitações | Não envia sozinho; quem envia é a Yasmim. O pedido do site continua sem entrar na Área do Paciente antes dessa confirmação. |
| Status | **Implementada e funcional** |

### C13 Agenda no celular (Yasmim)

| Item | Descrição |
|---|---|
| Objetivo | Os atendimentos confirmados aparecerem sozinhos na agenda do celular da Yasmim, com avisos. |
| Como funciona | Início → Próximos atendimentos → Pôr na agenda do celular → Criar meu link. Gera um link secreto de agenda (assinatura) para iPhone ou Google Agenda. Cada evento: nome, serviço, endereço, WhatsApp, deslocamento, anotações e avisos 1 dia e 2 horas antes. Trocar o link desativa o antigo; Desligar tira do ar. Para um só atendimento: ⋯ → Pôr na minha agenda (Google). |
| Quem utiliza | Yasmim |
| Dependências | Aplicativo de agenda do celular. |
| Regras de negócio | Só atendimentos confirmados, a partir de 30 dias atrás. Link errado ou trocado devolve “Link inválido ou desativado”. |
| Resultado esperado | Lembrete dos atendimentos sem precisar abrir o painel. |
| Limitações | O Google Agenda atualiza agendas assinadas a cada algumas horas. Alguns celulares ignoram os avisos de agendas assinadas. |
| Status | **Implementada e funcional** |

### C8 Notificação de nova solicitação

| Item | Descrição |
|---|---|
| Objetivo | Avisar a Yasmim no celular, na hora, sem ela precisar abrir o painel. |
| Como funciona | Desde a V61: Início → Avisos no celular → Ativar neste celular (desde a V64 também pelo destaque “Receba os pedidos no celular” no topo do Início, que some quando o aparelho já está ativado) (o celular pergunta se permite notificações). Avisa pedido novo (site e Área do Paciente), comprovante enviado, mensagem pelo site e entrada na lista de espera. Tocar no aviso abre o painel. Até 5 aparelhos; Desativar neste celular tira o aparelho. |
| Quem utiliza | Yasmim |
| Dependências | Chrome no Android; no iPhone (iOS 16.4 ou mais novo), o painel adicionado à Tela de Início. |
| Regras de negócio | O aviso mostra só o primeiro nome e o que chegou (atendimento, dia/turno, valor do comprovante); nunca telefone, sobrenome ou endereço. A notificação passa pelo Google/Apple vazia; o texto é buscado pelo celular com a sessão do painel. Sessão vencida: “Você tem novidades no painel.” Aparelho que deixou de existir é esquecido sozinho. Uma falha no aviso nunca atrapalha o pedido. |
| Resultado esperado | A Yasmim responde rápido a quem demonstrou interesse. |
| Limitações | Se ela sair do painel ou a sessão vencer, o aviso chega sem detalhes. Modo “não perturbe” e economia de bateria do celular podem atrasar ou silenciar avisos. |
| Status | **Implementada e funcional** |

# D. Pacientes e pacotes

### D1 Lista e ficha do paciente

| Item | Descrição |
|---|---|
| Objetivo | Centralizar dados do paciente. |
| Como funciona | Lista com busca e botão + Novo; ficha com indicadores e abas Resumo, Pacotes, Financeiro, Histórico e Contato e acesso. |
| Quem utiliza | Yasmim |
| Dependências | D1. |
| Regras de negócio | Selo Conferir quando há comprovante pendente. Saldo de pacotes do resumo usa a mesma regra do cartão: total − usadas − agendadas. |
| Resultado esperado | Visão completa do paciente. |
| Limitações | Não é prontuário clínico. |
| Status | **Implementada e funcional** |

### D2 Novo paciente / Editar dados

| Item | Descrição |
|---|---|
| Objetivo | Cadastro e correção. |
| Como funciona | Nome, WhatsApp, Endereço, Bairro, Observações administrativas. |
| Quem utiliza | Yasmim |
| Dependências | — |
| Regras de negócio | WhatsApp é o login do paciente. Não pode repetir o de outra ficha (com ou sem 55): o painel recusa e avisa. Trocar o WhatsApp liga os pedidos soltos do novo número. |
| Resultado esperado | Ficha criada/atualizada. |
| Limitações | — |
| Status | **Implementada e funcional** |

### D3 Pacotes de sessões

| Item | Descrição |
|---|---|
| Objetivo | Controlar sessões compradas. |
| Como funciona | Nome, serviço incluído, nº de sessões, valor total; barra de progresso; Editar; Desativar/Reativar; Arquivar ou Excluir. Pacotes pedidos pelo site (versão 30) têm situação própria (D9) e mostram usadas, agendadas, saldo e validade. |
| Quem utiliza | Yasmim |
| Dependências | Financeiro. |
| Regras de negócio | Pacote com sessões é arquivado (histórico preservado); sem sessões é excluído; cria lançamento A receber. |
| Resultado esperado | Saldo correto. |
| Limitações | — |
| Status | **Implementada e funcional** |

### D8 Catálogo de pacotes

| Item | Descrição |
|---|---|
| Objetivo | Permitir que a Yasmim mude preços, sessões e validade dos pacotes sem alteração técnica. |
| Como funciona | Aba Pacotes → Catálogo de pacotes: tabela com atendimento, pacote, preço, sessões, validade, economia calculada na hora e Ativo. Botão Salvar catálogo. |
| Quem utiliza | Yasmim |
| Dependências | Banco D1. |
| Regras de negócio | Valores válidos obrigatórios; pacote desativado some do site e da Área do paciente; pedidos já feitos mantêm a cópia do que foi escolhido. |
| Resultado esperado | Site, formulário e Área do paciente mostram os novos valores. |
| Limitações | O preço avulso continua no código. |
| Status | **Implementada e funcional** |

### D9 Situações e ações do pacote

| Item | Descrição |
|---|---|
| Objetivo | Controlar o pacote do pedido ao fim, sem erros de saldo. |
| Como funciona | Situações: Aguardando pagamento, Em conferência, Ativo, Concluído, Vencido, Cancelado, Encerrado com devolução. Ações no menu ⋯: Prorrogar +15 dias, Encerrar com devolução (mostra o cálculo antes), Cancelar pacote (antes do pagamento). Fluxo completo em docs/fluxo-pacotes.md. Desde a V45, quadros “Faltam X sessões” (de N, com as já agendadas) e “Vence em X dias” (com a data; amarelo a 7 dias ou menos, vermelho se venceu) na ficha, na aba Pacotes, no aviso do Início e na Área do Paciente (Visão geral e Meus pacotes). |
| Quem utiliza | Yasmim; paciente (cancelar antes do pagamento) |
| Dependências | Financeiro (E); solicitações (C). |
| Regras de negócio | Toda mudança é conferida no servidor (erro 409 se não permitida). Confirmar a solicitação cria pacote e cobranças uma só vez. Validade conta da confirmação do pagamento. Saldo = total − consumidas − reservadas. Prorrogar só uma vez. Devolução = pago − usadas × avulso, mínimo R$ 0. Vencido pode ser encerrado com devolução. Cancelamento pela Yasmim sempre devolve a sessão. Varredura automática marca Concluído/Vencido e avisa 7 dias antes de vencer. |
| Resultado esperado | Saldo e situação sempre corretos para os dois lados. |
| Limitações | O Pix da devolução é feito pela Yasmim fora do sistema. |
| Status | **Implementada e funcional** |

### D10 Aba Pacotes do painel

| Item | Descrição |
|---|---|
| Objetivo | Ver todos os pacotes num lugar. |
| Como funciona | Lista com filtro (em aberto, cada situação, antigos, todos) e busca; cada linha mostra barra de progresso, saldo, agendadas, situação e vencimento, e abre a ficha do paciente. |
| Quem utiliza | Yasmim |
| Dependências | D9. |
| Regras de negócio | — |
| Resultado esperado | Yasmim acha rápido quem precisa pagar, renovar ou está para vencer. |
| Limitações | — |
| Status | **Implementada e funcional** |

### D11 Planilha de pacientes

| Item | Descrição |
|---|---|
| Objetivo | Consultar todos os pacientes numa planilha. |
| Como funciona | Pacientes → Planilha. Arquivo CSV com contato, endereço, acesso, pacotes em andamento, sessões disponíveis, atendimentos, último atendimento, total pago e em aberto. |
| Quem utiliza | Yasmim |
| Dependências | D1, D3, E1. |
| Regras de negócio | Sessões disponíveis usam a mesma regra do saldo da ficha (total − usadas − agendadas). WhatsApp no formato (81) 9xxxx-xxxx. Avisa sobre dados pessoais antes de baixar. |
| Resultado esperado | pacientes-yasmim-AAAA-MM-DD.csv. |
| Limitações | Foto do momento; não se atualiza sozinha. |
| Status | **Implementada e funcional** |

### D12 Ficha de saúde (V38)

| Item | Descrição |
|---|---|
| Objetivo | Registrar as condições de saúde importantes para o atendimento. |
| Como funciona | Aba Ficha de saúde na ficha do paciente: condições, queixa, regiões, dor 0–10, remédios, alergias, cirurgias, outras, contato de emergência; Salvar e Apagar. |
| Quem utiliza | Yasmim (só ela preenche e vê) |
| Dependências | Cadastro do paciente. |
| Regras de negócio | Só salva com a marca de autorização do paciente (LGPD); o paciente não vê nem recebe aviso; entra na cópia de segurança. |
| Resultado esperado | Ficha disponível antes do atendimento; Início avisa quem tem atendimento em 3 dias sem ficha. |
| Limitações | Não é prontuário; sem anexos. |
| Status | **Implementada e funcional** |

### D4 Registrar atendimento realizado

| Item | Descrição |
|---|---|
| Objetivo | Registrar sessões que já aconteceram. |
| Como funciona | Serviço, data (até hoje; data futura é recusada com orientação para Agendar atendimento), pacote ou avulso, valor/pago, deslocamento. No pacote o botão se chama Registrar sessão realizada (V64). |
| Quem utiliza | Yasmim |
| Dependências | — |
| Regras de negócio | Sessão de pacote baixa saldo; avulsa cria lançamento. |
| Resultado esperado | Histórico e saldo atualizados. |
| Limitações | — |
| Status | **Implementada e funcional** |

### D4.1 Agendar atendimento (V64)

| Item | Descrição |
|---|---|
| Objetivo | Marcar pelo painel um atendimento futuro de um paciente cadastrado, sem confundir com atendimento realizado. |
| Como funciona | Ficha → Agendar atendimento (ou Agendar sessão no pacote): dia, horário, serviço, pacote, deslocamento, observação. Cria um pedido de origem “Painel” e confirma como Agendado. |
| Quem utiliza | Yasmim |
| Dependências | Fluxo de Solicitações (Agendado → Concluído), cobrança automática, lembrete, agenda do celular. |
| Regras de negócio | Data de hoje em diante; não exige horário aberto em Meus horários; recusa horário encostado em outro atendimento ativo (intervalo da agenda); pacote ativo com saldo, do mesmo serviço e dentro da validade. Sessão de pacote não gera cobrança de sessão (só de deslocamento). |
| Resultado esperado | Paciente vê como agendado; vira Realizado quando a Yasmim marca Concluído. |
| Limitações | O horário de término considera 60 minutos por atendimento. |
| Status | **Implementada e funcional** |

### D5 Histórico de atendimentos

| Item | Descrição |
|---|---|
| Objetivo | Consultar sessões. |
| Como funciona | Lista com ⋯ (marcar pago, excluir). |
| Quem utiliza | Yasmim |
| Dependências | — |
| Regras de negócio | — |
| Resultado esperado | — |
| Limitações | — |
| Status | **Implementada e funcional** |

### D6 Convite e redefinição de acesso

| Item | Descrição |
|---|---|
| Objetivo | Dar acesso à Área do Paciente. |
| Como funciona | Convidar (link 48 h, uso único); Redefinir e enviar novo convite (24 h). |
| Quem utiliza | Yasmim |
| Dependências | — |
| Regras de negócio | Redefinir invalida a senha antiga. |
| Resultado esperado | Paciente cria senha. |
| Limitações | Sem recuperação automática por e-mail. |
| Status | **Implementada e funcional** |

### D7 Lembrete de atendimento

| Item | Descrição |
|---|---|
| Objetivo | Lembrar o paciente do atendimento. |
| Como funciona | Automático (desde a 28.5): entre 24 e 26 horas antes de cada atendimento confirmado, o sistema escreve “Lembrete: seu atendimento de … é amanhã (dd/mm) às hh:mm” na Área do Paciente e manda a notificação no celular (se ativada). Manual: Lembrar pelo WhatsApp no Início e no ⋯ da solicitação confirmada, e Enviar pelo WhatsApp na ficha, com texto pronto. Na Área do Paciente, Salvar na agenda do celular (arquivo de agenda com avisos 1 dia e 2 horas antes) e link do Google Agenda. |
| Quem utiliza | Yasmim e paciente |
| Dependências | Ficha ligada ao pedido; I9 (agendador) ou uso do painel/portal; notificações ativadas pelo paciente (H7). |
| Regras de negócio | Um lembrete por atendimento. Confirmado para menos de 26 horas depois: a mensagem de confirmação vale como lembrete. Remarcar refaz o lembrete. O painel mostra a situação (enviado, 1 dia antes, sem Área do Paciente). |
| Resultado esperado | Menos faltas e esquecimentos. |
| Limitações | O envio automático pelo WhatsApp exigiria a API paga do WhatsApp Business: não existe. Pedido sem ficha não recebe lembrete automático. |
| Status | **Implementada e funcional** |

# E. Financeiro e Pix

### E1 Lista financeira e indicadores

| Item | Descrição |
|---|---|
| Objetivo | Controlar cobranças e recebimentos. |
| Como funciona | Indicadores A receber, Para conferir, Recebido no mês, Total recebido; filtros Todos, A receber, Conferir, Pagos, Cancelados, Pacotes e antigos; busca. |
| Quem utiliza | Yasmim |
| Dependências | D1. |
| Regras de negócio | Situações: pendente, comprovante enviado, pago, incluído no pacote, sem status, cancelado. |
| Resultado esperado | Visão financeira. |
| Limitações | Não é contabilidade fiscal. |
| Status | **Implementada e funcional** |

### E2 Chave Pix

| Item | Descrição |
|---|---|
| Objetivo | Cadastrar a chave para cobranças. |
| Como funciona | Tipo (Celular, CPF, CNPJ, E-mail, Chave aleatória), Chave, Nome do recebedor; valida formato. |
| Quem utiliza | Yasmim |
| Dependências | — |
| Regras de negócio | Chave exibida ao paciente na Área do Paciente. |
| Resultado esperado | Chave disponível. |
| Limitações | — |
| Status | **Implementada e funcional** |

### E3 Cobrança Pix copia e cola

| Item | Descrição |
|---|---|
| Objetivo | Gerar código de pagamento. |
| Como funciona | Gera código (padrão BR Code com verificação) para um valor; copiar ou enviar por WhatsApp. Desde a versão 33, a Área do paciente mostra em cada pagamento em aberto o código copia e cola com o valor e o QR code, com o identificador YA + número da cobrança. |
| Quem utiliza | Yasmim; paciente |
| Dependências | Chave Pix cadastrada. |
| Regras de negócio | Gerar não cria lançamento nem confirma pagamento. |
| Resultado esperado | Código pronto. |
| Limitações | Pagamento é feito fora do sistema. |
| Status | **Implementada e funcional** |

### E4 Confirmação de pagamento (Conferir / Receber)

| Item | Descrição |
|---|---|
| Objetivo | Dar baixa no recebimento. |
| Como funciona | Modal “Confirmar recebimento” pede forma de pagamento. Comprovante do paciente (V37): botões **Aprovar pagamento** e **Recusar comprovante** direto na janela do lançamento, a partir do Financeiro geral ou da ficha do paciente (Financeiro e Pacotes). |
| Quem utiliza | Yasmim |
| Dependências | — |
| Regras de negócio | **Sempre manual.** Comprovante não é prova de pagamento. Aprovar ou recusar vale para todas as cobranças pagas pelo mesmo comprovante; a recusa leva motivo, que o paciente vê. Aprovar o pacote o torna Ativo. |
| Resultado esperado | Lançamento Pago. |
| Limitações | Sem confirmação automática por Pix ou banco. |
| Status | **Implementada e funcional** |

### E5 Comprovantes

| Item | Descrição |
|---|---|
| Objetivo | Anexar e conferir arquivos. |
| Como funciona | Paciente ou Yasmim anexam foto, print (JPG/PNG/WebP) ou PDF; Abrir e Baixar. Fotos e prints grandes do celular são reduzidos no próprio aparelho (JPG, lado maior até 1800 px) antes do envio; o limite no servidor continua 900 KB. PDF acima de 900 KB é recusado com o pedido de um print. |
| Quem utiliza | Paciente / Yasmim |
| Dependências | D1. |
| Regras de negócio | Comprovantes anteriores à v26 podem exigir novo envio. |
| Resultado esperado | Arquivo disponível para conferência. |
| Limitações | Limite de tamanho. |
| Status | **Implementada e funcional** |

### E6 Novo lançamento e exclusão

| Item | Descrição |
|---|---|
| Objetivo | Lançar e corrigir. |
| Como funciona | Novo lançamento com “O que você está cobrando?”: os 3 serviços do site (descrição e valor preenchidos: R$ 50, R$ 75, R$ 100), Pacote de sessões (quantidade × preço do serviço, cria o pacote na ficha), Deslocamento (a combinar: valor vazio, digitado pela Yasmim) e Outro valor; descrição e valor editáveis. Desde a V62 as opções podem ser combinadas (um atendimento + Deslocamento + Outro valor): valor de cada parte, total somado e UM lançamento (o paciente paga uma vez); Pacote continua sozinho. Na Área do Paciente, atendimento + deslocamento do mesmo pedido aparecem num cartão só, com um Pix e um comprovante para os dois. Desde a V63: cobrança de sessão pode ser lançada também no histórico de atendimentos (ligadas: pago e exclusão espelhados); Registrar atendimento tem a caixinha Teve deslocamento (avulso: cobrança única; pacote: cobra só o deslocamento). Abre também pela ficha (Novo lançamento (cobrar)) e pelo ⋯ da solicitação (Nova cobrança para este paciente, já com o serviço do pedido). ⋯ do lançamento com detalhes, anexar, abrir ficha, marcar pendente, cancelar, apagar; nome do paciente no Financeiro abre a ficha; detalhes do lançamento com Abrir ficha e Ver pedido de origem. |
| Quem utiliza | Yasmim |
| Dependências | — |
| Regras de negócio | Não apaga lançamento automático “no pacote” nem de pacote ativo; confirmação extra para pago. |
| Resultado esperado | — |
| Limitações | — |
| Status | **Implementada e funcional** |

### E7 Gateway / cobrança automática / cartão

| Item | Descrição |
|---|---|
| Objetivo | Receber online automaticamente. |
| Como funciona | — |
| Quem utiliza | — |
| Dependências | — |
| Regras de negócio | — |
| Resultado esperado | — |
| Limitações | Não existe. |
| Status | **Não implementada** |

### E8 Um comprovante para várias cobranças

| Item | Descrição |
|---|---|
| Objetivo | Evitar que o paciente envie o mesmo Pix várias vezes. |
| Como funciona | Na cobrança do pacote, o comprovante enviado também quita o deslocamento da 1ª sessão (até 4 cobranças juntas). A Yasmim confere uma vez. |
| Quem utiliza | Paciente; Yasmim |
| Dependências | E5. |
| Regras de negócio | Só cobranças em aberto do próprio paciente. |
| Resultado esperado | Pacote e deslocamento ficam Em conferência juntos. |
| Limitações | — |
| Status | **Implementada e funcional** |

### E11 Planilha do Financeiro

| Item | Descrição |
|---|---|
| Objetivo | Levar os lançamentos para uma planilha (contabilidade e conferência). |
| Como funciona | Financeiro → Planilha → período (mês ou todos) → Baixar planilha. Arquivo CSV que abre no Excel e no Google Planilhas, com totais no fim. |
| Quem utiliza | Yasmim |
| Dependências | E1. |
| Regras de negócio | Mês pela data de criação do lançamento. Avisa sobre dados pessoais antes de baixar. Texto que começa como fórmula é neutralizado. |
| Resultado esperado | financeiro-yasmim-AAAA-MM.csv com Total pago, a receber e em conferência. |
| Limitações | Até os 5.000 lançamentos mais recentes que o painel carrega. |
| Status | **Implementada e funcional** |

### E9 Cópia de segurança

| Item | Descrição |
|---|---|
| Objetivo | Ter uma cópia dos dados fora do Cloudflare. |
| Como funciona | Financeiro → Cópia de segurança. Baixa os dados (todas as tabelas) e, separadamente, os comprovantes de um mês. Mostra a data da última cópia e avisa após 30 dias. |
| Quem utiliza | Yasmim |
| Dependências | Login do painel (B1). |
| Regras de negócio | Não inclui senhas, sessões, convites, tentativas de login, inscrições de aviso nem chaves internas. Só pelo painel logado, do próprio site; limite de pedidos por minuto. Restauração só num banco novo, pela ferramenta técnica. |
| Resultado esperado | Arquivos copia-yasmim-AAAA-MM-DD.json e comprovantes-yasmim-AAAA-MM.json. |
| Limitações | Não é automática: a Yasmim baixa uma vez por mês. Restaurar exige suporte técnico. |
| Status | **Implementada e funcional** |

### E10 Armazenamento dos comprovantes

| Item | Descrição |
|---|---|
| Objetivo | Tirar as imagens dos comprovantes do banco de dados, que tem limite de tamanho. |
| Como funciona | Com o armazenamento de arquivos do Cloudflare (R2) ligado, os comprovantes novos vão para lá e o banco guarda só a referência. Os antigos são levados pelo botão Mover, poucos por vez. Sem a ligação, tudo fica no banco como antes. |
| Quem utiliza | Sistema; Yasmim (botão Mover) |
| Dependências | E5, E8, E9. |
| Regras de negócio | Só apaga a imagem do banco depois de confirmar a gravação no armazenamento. Um comprovante que quita várias cobranças é um arquivo só. Ao excluir lançamento ou paciente, o arquivo sai do armazenamento quando ninguém mais o usa. |
| Resultado esperado | Banco de dados leve; comprovantes abrem igual para paciente e Yasmim. |
| Limitações | Depende de ligar o R2 na conta do Cloudflare. |
| Status | **Implementada; aguardando ligar o R2** |

# F. Relacionamento

### F1 Avaliações (moderação)

| Item | Descrição |
|---|---|
| Objetivo | Publicar depoimentos aprovados. |
| Como funciona | Aprovar e publicar, Ocultar do site; Apagar avaliação no menu ⋯, com confirmação. |
| Quem utiliza | Yasmim |
| Dependências | — |
| Regras de negócio | Só aprovadas aparecem no site. |
| Resultado esperado | Prova social controlada. |
| Limitações | — |
| Status | **Implementada e funcional** |

### F2 Mensagens

| Item | Descrição |
|---|---|
| Objetivo | Tratar contatos do site. |
| Como funciona | WhatsApp/e-mail, Marcar como lida; Apagar mensagem no menu ⋯, com confirmação. Telefone exibido no formato (81) 99999-9999. Mensagens novas aparecem no selo do menu e em O que fazer hoje. |
| Quem utiliza | Yasmim |
| Dependências | — |
| Regras de negócio | — |
| Resultado esperado | — |
| Limitações | — |
| Status | **Implementada e funcional** |

### F3 Indique e ganhe

| Item | Descrição |
|---|---|
| Objetivo | Divulgar benefício. |
| Como funciona | Texto + Mostrar no site + Salvar. |
| Quem utiliza | Yasmim |
| Dependências | — |
| Regras de negócio | Seção só aparece se ativada. |
| Resultado esperado | Seção no site. |
| Limitações | Benefício concedido manualmente. |
| Status | **Implementada e funcional** |

### F4 Códigos de indicação

| Item | Descrição |
|---|---|
| Objetivo | Rastrear indicações. |
| Como funciona | Gera código de 5 caracteres; lista indicados e concluídos; WhatsApp; Excluir. |
| Quem utiliza | Yasmim |
| Dependências | — |
| Regras de negócio | Código vale no formulário do site. |
| Resultado esperado | Indicação registrada na solicitação. |
| Limitações | Sem desconto automático. |
| Status | **Implementada e funcional** |

### F5 QR codes por origem

| Item | Descrição |
|---|---|
| Objetivo | Medir de onde vêm os pedidos. |
| Como funciona | Instagram (bio), Panfleto, Cartão de visita, Adesivo, WhatsApp, Google, Outro; Baixar PNG. |
| Quem utiliza | Yasmim |
| Dependências | — |
| Regras de negócio | Link /?o=origem. |
| Resultado esperado | QR para imprimir. |
| Limitações | Muda se o domínio mudar. |
| Status | **Implementada e funcional** |

### F6 Pedido de avaliação automático e link do Google (V38)

| Item | Descrição |
|---|---|
| Objetivo | Conseguir avaliações sem esforço. |
| Como funciona | Ao concluir, o paciente recebe aviso e vê o cartão Como foi seu atendimento? na Área do Paciente. Em Avaliações, a Yasmim cola o link do Google. |
| Quem utiliza | Pacientes; Yasmim |
| Dependências | Área do Paciente; link do Perfil da Empresa no Google (opcional). |
| Regras de negócio | Um pedido por atendimento concluído nos últimos 90 dias, no máximo 1 a cada 30 dias; 4 ou 5 estrelas mostram o botão do Google; só aceita links do Google. |
| Resultado esperado | Mais avaliações no site e no Google. |
| Limitações | O sistema não lê as avaliações do Google. |
| Status | **Implementada e funcional** |

# G. Início e estatísticas

### G1 Início (antes Dashboard)

| Item | Descrição |
|---|---|
| Objetivo | Visão geral. |
| Como funciona | Em três partes. Hoje: O que fazer hoje (solicitações novas e as sem resposta há mais de 24 h, comprovantes, mensagens novas, atendimentos de hoje e amanhã, a receber), Próximos atendimentos (com a situação do lembrete e os botões Lembrar pelo WhatsApp, Ver pedido, Ficha e Pôr na agenda do celular), Sem resposta há mais de 24 horas, Pacientes para retomar contato. Atendimentos e financeiro: indicadores, Receita por mês, Recebido por tipo, Receitas e pendências com a média Recebido por atendimento, Solicitações recentes. Seu site e divulgação: indicadores do site, Desempenho diário, funil, avaliações, mensagens, por serviço/turno/bairro/origem/dia, leitura rápida e origem. Período 7/30/90 dias. |
| Quem utiliza | Yasmim |
| Dependências | D1. |
| Regras de negócio | Visitas são anônimas. Valores sempre dos lançamentos reais (o “Financeiro estimado” por preços fixos saiu na 28.4). Recebido conta pela data em que o pagamento foi confirmado. Média = recebido no período ÷ atendimentos no período. |
| Resultado esperado | Decisões com base em dados. |
| Limitações | Poucos dados geram números instáveis. |
| Status | **Implementada e funcional** |

### G2 Pacientes sumidos e lista de espera no Início (V38)

| Item | Descrição |
|---|---|
| Objetivo | Trazer de volta quem parou. |
| Como funciona | Cartão Pacientes sumidos (mais de 60 dias / 30 a 60 dias) com WhatsApp; aviso e janela da lista de espera. |
| Quem utiliza | Yasmim |
| Dependências | Atendimentos concluídos e registrados. |
| Regras de negócio | Quem tem pedido em andamento não aparece. |
| Resultado esperado | Contato rápido com quem sumiu. |
| Limitações | Mensagem é enviada pela Yasmim no WhatsApp. |
| Status | **Implementada e funcional** |

### G3 Mesmas informações na ficha, no Financeiro e na Área do Paciente (V40)

| Item | Descrição |
|---|---|
| Objetivo | O que a Yasmim marca num lugar aparece igual nos outros. |
| Como funciona | Remarcar um atendimento confirmado troca a data também nas cobranças (atendimento e deslocamento). “Marcar como pago” no histórico da ficha também dá a cobrança do pedido como paga no Financeiro e na Área do Paciente, que recebe o aviso de pagamento confirmado. Aprovar comprovante de um atendimento registrado na ficha marca esse atendimento como pago. Excluir um atendimento de pacote já concluído devolve a sessão e reabre o pacote (ativo, ou vencido se a validade já passou). |
| Quem utiliza | Yasmim e paciente |
| Dependências | Pedidos, ficha do paciente, Financeiro, pacotes. |
| Regras de negócio | Contagem de “precisam de resposta” (menu, Início e Solicitações) inclui pedidos novos e “em contato”. Dias de “Pacientes sumidos” contados pela data do Recife. No Financeiro, o deslocamento aparece como “Deslocamento”. Na Área do Paciente, o quadro “Pedidos em andamento” soma pedidos aguardando confirmação e atendimentos confirmados. |
| Resultado esperado | Nenhuma diferença entre ficha, Financeiro e Área do Paciente. |
| Limitações | Pacotes livres antigos (sem catálogo) não têm situação “concluído”, então não precisam ser reabertos. |
| Status | **Implementada e funcional** |

# H. Área do Paciente

### H1 Login e ativação

| Item | Descrição |
|---|---|
| Objetivo | Acesso seguro do paciente. |
| Como funciona | WhatsApp cadastrado + senha; ativação por link (senha mín. 10 caracteres); cookie __Host-yp; senha protegida (PBKDF2). |
| Quem utiliza | Paciente |
| Dependências | Convite da Yasmim. |
| Regras de negócio | Limites de tentativas; link “Área do Paciente” no menu e no rodapé do site (desde a V29); não indexada. |
| Resultado esperado | Paciente entra. |
| Limitações | Sem “esqueci a senha” automático. |
| Status | **Implementada e funcional** |

### H2 Visão geral, Meus pacotes, Atendimentos

| Item | Descrição |
|---|---|
| Objetivo | Informar o paciente. |
| Como funciona | Indicadores, próximos atendimentos, pacotes e histórico. Meus pacotes mostra situação, usadas, agendadas, saldo, validade, total a pagar, motivo de recusa, Cancelar pacote no menu ⋯ (antes do pagamento, com confirmação), Agendar próxima sessão e Renovar pacote. Avisos de pagamento pendente e de vencimento próximo. |
| Quem utiliza | Paciente |
| Dependências | — |
| Regras de negócio | Mostra só os dados dele. |
| Resultado esperado | — |
| Limitações | — |
| Status | **Implementada e funcional** |

### H3 Agendar (Central de agendamento)

| Item | Descrição |
|---|---|
| Objetivo | Pedir atendimento. |
| Como funciona | Pergunta “Como você quer agendar?” (V37): Só esta sessão (sessão avulsa), Usar um pacote que já tenho (com quantas sessões restam) ou Comprar pacote novo (sessões e preço); depois o atendimento; os horários livres do calendário aparecem primeiro como botões por dia (Prefiro informar data e turno é a alternativa); observação; vê valor previsto; envia; pode Solicitar cancelamento (Novo/Agendado), com aviso quando faltam menos de 12h. |
| Quem utiliza | Paciente |
| Dependências | Yasmim confirma. |
| Regras de negócio | Data não pode ser no passado nem depois da validade; pacote precisa estar ativo, pago e com saldo; o saldo é reservado de forma atômica (duas abas não usam a mesma sessão); limite 5/hora. |
| Resultado esperado | Solicitação Novo com origem “Área do Paciente”. |
| Limitações | **Não é agendamento automático.** |
| Status | **Parcialmente implementada** |

### H4 Financeiro do paciente

| Item | Descrição |
|---|---|
| Objetivo | Pagar e comprovar. |
| Como funciona | Indicadores Em aberto, Em conferência e Já pago; Como pagar com Pix (copiar chave); Anexar comprovante; Abrir/Baixar; histórico. Pacote e deslocamento da 1ª sessão pendentes viram um cartão “Total a pagar” com um botão de comprovante para os dois; em conferência, o cartão não oferece novo envio. |
| Quem utiliza | Paciente |
| Dependências | Chave Pix cadastrada. |
| Regras de negócio | Comprovante gera “Em conferência”; não quita. Um comprovante pode pagar o pacote e o deslocamento (E8). Devolução aparece como “Devolvido”. |
| Resultado esperado | — |
| Limitações | — |
| Status | **Implementada e funcional** |

### H7 Etapas do agendamento, avisos e notificações no celular

| Item | Descrição |
|---|---|
| Objetivo | O paciente acompanhar tudo sem precisar perguntar e sem ficar abrindo o site. |
| Como funciona | Cada pedido mostra a etapa (solicitado, confirmado, pagamento, concluído). O sistema grava avisos nas mudanças feitas pela Yasmim e envia notificação ao celular de quem ativou (Web Push, sem conteúdo; o aparelho busca o texto com a sessão do paciente). |
| Quem utiliza | Paciente (vê e ativa); Yasmim (vê a etapa em Solicitações; os avisos saem sozinhos). |
| Dependências | Service worker /sw-paciente.js; manifesto /paciente.webmanifest; tabelas push_inscricoes e portal_avisos; chave VAPID gerada automaticamente e guardada no D1. |
| Regras de negócio | Avisos: confirmação (com valor a pagar), remarcação, cancelamento, não comparecimento, conclusão, pagamento confirmado e reserva expirada. Só serviços oficiais de notificação (Google, Mozilla, Apple, Microsoft) são aceitos. Até 5 aparelhos por paciente. Aparelho vencido é removido. |
| Resultado esperado | Notificação no celular e aviso na Visão geral. |
| Limitações | O paciente precisa ter cadastro e permitir notificações; no iPhone só funciona com o site adicionado à Tela de Início. A entrega real pelo Google/Apple só pode ser confirmada no Cloudflare real, num celular. |
| Status | **Implementada e funcional** |

### H8 Agendar de novo, avaliar e lista de espera (V38)

| Item | Descrição |
|---|---|
| Objetivo | Facilitar a volta do paciente. |
| Como funciona | Botão Agendar de novo com o último serviço; cartão de avaliação; entrar ou sair da lista de espera. |
| Quem utiliza | Pacientes |
| Dependências | Área do Paciente. |
| Regras de negócio | Agendar de novo só aparece sem atendimento marcado. |
| Resultado esperado | Novo pedido em poucos toques. |
| Limitações | — |
| Status | **Implementada e funcional** |

### H5 Meu perfil

| Item | Descrição |
|---|---|
| Objetivo | Atualizar dados. |
| Como funciona | Editar nome, endereço, bairro; Alterar senha. |
| Quem utiliza | Paciente |
| Dependências | — |
| Regras de negócio | Telefone só a Yasmim altera. |
| Resultado esperado | — |
| Limitações | — |
| Status | **Implementada e funcional** |

### H6 Link da Área do Paciente no site

| Item | Descrição |
|---|---|
| Objetivo | Facilitar acesso. |
| Como funciona | Link “Área do Paciente” no menu (computador e celular) e no rodapé do site, que leva a /paciente. |
| Quem utiliza | Pacientes |
| Dependências | Conta ativada pelo convite da Yasmim. |
| Regras de negócio | Só entra quem foi cadastrado; o primeiro acesso continua sendo pelo convite. |
| Resultado esperado | Paciente encontra a Área do Paciente pelo site. |
| Limitações | Quem não tem cadastro vê a tela de acesso e não consegue entrar. |
| Status | **Implementada e funcional** (desde a V29) |

# I. Integrações e infraestrutura

### I1 Hospedagem Cloudflare Pages + Worker + D1

| Item | Descrição |
|---|---|
| Objetivo | Rodar site, API e banco. |
| Como funciona | Código guardado no GitHub (repositório privado). A cada alteração salva, o GitHub roda os testes e, se passarem, publica no Cloudflare Pages (projeto yasmim-araujo). _worker.js atende /api/*; D1 guarda dados. |
| Quem utiliza | Técnico / Yasmim |
| Dependências | Conta Cloudflare. |
| Regras de negócio | Desde a V43, fotos, letras, scripts públicos (pasta js), estilos e ícones saem direto do Cloudflare, sem passar pelo _worker.js, conforme o arquivo _routes.json. Assim não contam na cota grátis de 100 mil acessos por dia: uma visita à página inicial gasta cerca de 7 acessos, e não mais 24 a 27. Nessas pastas só pode haver arquivo público, e o teste rotas.mjs barra a publicação se aparecer outro tipo de arquivo. Os cabeçalhos de segurança continuam vindo do arquivo _headers. Ambiente Preview não deve usar o banco de produção. Não publicar mais arrastando ZIP no painel do Cloudflare: a versão no ar deixaria de ser a do GitHub. A chave CLOUDFLARE_API_TOKEN (só “Cloudflare Pages: Editar”) vence em 17/12/2027. |
| Resultado esperado | Site no ar. |
| Limitações | Todos os testes foram simulados; validar em produção. |
| Status | **Implementada, depende de configuração** |

### I2 Integração opcional com planilha (SHEETS_URL)

| Item | Descrição |
|---|---|
| Objetivo | Copiar solicitações para uma planilha. |
| Como funciona | Ativa só se a variável existir. |
| Quem utiliza | Técnico |
| Dependências | SHEETS_URL. |
| Regras de negócio | — |
| Resultado esperado | — |
| Limitações | Não configurada por padrão. |
| Status | **Implementada, depende de configuração** |

### I5 Documentação permanente (pasta docs/)

| Item | Descrição |
|---|---|
| Objetivo | Manter manual, catálogo e histórico junto ao projeto. |
| Como funciona | Pasta docs/ no ZIP com Markdown (fonte), PDF, Word, capturas e gerador; atualizada a cada versão. |
| Quem utiliza | Yasmim (consulta) / responsável técnico (atualização) |
| Dependências | Regra: nenhuma funcionalidade é concluída sem atualizar Manual, Catálogo e Histórico. |
| Regras de negócio | Markdown é a fonte; PDF e Word são gerados dele. |
| Resultado esperado | Documentação coerente com o sistema. |
| Limitações | Capturas usam dados de exemplo. |
| Status | **Implementada e funcional** |

### I6 Bloqueio de /docs no site público

| Item | Descrição |
|---|---|
| Objetivo | Evitar que a documentação fique pública. |
| Como funciona | O Worker responde 404 para qualquer endereço iniciado em /docs (e, desde a V27, também para os demais arquivos internos; ver I8). |
| Quem utiliza | Sistema |
| Dependências | Worker (_worker.js). |
| Regras de negócio | Vale para todas as versões. |
| Resultado esperado | Documentação visível só no ZIP/pasta do projeto. |
| Limitações | Testado em simulação; validar no Cloudflare real. |
| Status | **Implementada e funcional** |

### I7 Proteção contra excesso de requisições

| Item | Descrição |
|---|---|
| Objetivo | Impedir que um robô esgote o limite gratuito do banco de dados ou derrube o site. |
| Como funciona | O servidor conta as requisições de cada visitante por minuto e responde “muitas requisições” (429) quando passam do limite, antes de acessar o banco. Limites mais rígidos para contagem de visitas e para login. |
| Quem utiliza | Sistema |
| Dependências | Worker (_worker.js). |
| Regras de negócio | Limite geral de 240 requisições por minuto por visitante; contagem de visitas 90; login 30. Comprovantes: 10 envios por hora e 5 por cobrança. Troca de senha do paciente: 6 tentativas por 15 min. |
| Resultado esperado | Uso normal sem qualquer bloqueio. |
| Limitações | A contagem é por instância do servidor; não substitui a regra de limite do Cloudflare (WAF), que deve ser criada manualmente. Testado em simulação. |
| Status | **Implementada e funcional** |

### I8 Arquivos internos não públicos

| Item | Descrição |
|---|---|
| Objetivo | Evitar que testes, notas internas, backups e documentação fiquem acessíveis pela internet. |
| Como funciona | O Worker responde 404 para as pastas docs, testes, _gerar, arquivos ocultos (iniciados por ponto), LEIA-ME/README e extensões como .mjs, .md, .zip, .sql, .env, .map, .pdf, .docx e .txt (exceto robots.txt). |
| Quem utiliza | Sistema |
| Dependências | Worker (_worker.js). |
| Regras de negócio | Arquivos do site (páginas, scripts, estilos, imagens, sitemap.xml e robots.txt) continuam públicos. |
| Resultado esperado | Somente o necessário ao site fica acessível. |
| Limitações | Se no futuro for preciso publicar um PDF ou JSON, a regra deve ser ajustada. Testado em simulação. |
| Status | **Implementada e funcional** |

### I9 Agendador de lembretes

| Item | Descrição |
|---|---|
| Objetivo | Disparar os lembretes automáticos (D7) mesmo sem ninguém usar o site. |
| Como funciona | Tarefa agendada no GitHub (“Lembretes de atendimento”) chama o site a cada 2 horas; o site também confere sempre que o painel ou a Área do Paciente é aberto. A resposta não traz dados pessoais. |
| Quem utiliza | Sistema |
| Dependências | GitHub Actions ativo no repositório. |
| Regras de negócio | Confere no máximo a cada 5 minutos; nunca repete um lembrete. |
| Resultado esperado | Lembretes no prazo. |
| Limitações | O GitHub pode atrasar tarefas agendadas em alguns minutos; repositório sem atividade por 60 dias pausa a tarefa (basta reativar em Actions). |
| Status | **Implementada, depende de configuração** |

### I10 Base de engenharia (código legível e testes automáticos)

| Item | Descrição |
|---|---|
| Objetivo | Manter o site fácil de manter por muitos anos, por qualquer programador. |
| Como funciona | O código do site segue um formato padrão (Prettier), conferido a cada envio. Um comando roda todos os testes (`node testes/rodar.mjs`). No GitHub, todo envio para uma branch roda todos os testes, inclusive os de navegador; a publicação só acontece se todos passarem. Para o Cloudflare só vão os arquivos do site (testes, documentação e ferramentas ficam de fora). Desde a V47, o servidor é escrito em partes na pasta src/ (base, banco, contexto e rotas públicas, da paciente e do painel) e montado num arquivo só (`_worker.js`) por `node ferramentas/montar-worker.mjs`; o teste “contrato” prova que as respostas e o banco ficam iguais. Desde a V48, as mudanças do banco ficam num registro numerado (tabela migracoes): cada uma roda uma vez só, só acrescenta e nunca apaga. Desde a V49, o painel e a Área do Paciente também são montados a partir de partes menores, por assunto (pasta src/telas), e conferidos por ESLint: nenhum nome usado sem existir. Desde a V50, o código do servidor também passa por uma conferência de tipos (TypeScript, sem mudar a linguagem do código), que acusa usos errados de dados antes da publicação. Desde a V51, quando o servidor tem um erro inesperado, ele fica anotado (tabela erros: onde, quando, quantas vezes; sem dados de pacientes) e aparece no Início do painel como "O site teve N erros recentemente", com o botão Ver e "Marcar como visto". Erros com mais de 60 dias são apagados sozinhos. Desde a V52, um teste automático de acessibilidade (axe-core, WCAG 2 A/AA: contraste, textos alternativos, rótulos e botões) roda nas páginas públicas e na Área do Paciente a cada envio. |
| Quem utiliza | Quem mantém o site |
| Dependências | GitHub Actions; ferramentas de desenvolvimento em package.json (não vão para o site). |
| Regras de negócio | Reformatar o código não pode mudar o programa: `ferramentas/mesmo-codigo.mjs` compara a estrutura do código antes e depois. |
| Resultado esperado | Nenhuma versão com erro chega ao ar. |
| Limitações | Etapa 1 concluída. Ainda há esperas fixas em alguns testes de navegador (trocar aos poucos por esperas de condição). |
| Status | **Implementada e funcional** |

### I3 Domínio próprio

| Item | Descrição |
|---|---|
| Objetivo | Endereço profissional. |
| Como funciona | — |
| Quem utiliza | — |
| Dependências | Compra do domínio. |
| Regras de negócio | — |
| Resultado esperado | — |
| Limitações | Ainda não contratado; exige atualização de links, SEO, Turnstile, QR e Google. |
| Status | **Não implementada** |

### I4 Cloudflare Access

| Item | Descrição |
|---|---|
| Objetivo | Camada extra de proteção. |
| Como funciona | — |
| Quem utiliza | — |
| Dependências | Plano pago. |
| Regras de negócio | — |
| Resultado esperado | — |
| Limitações | Planejado; não ativo. |
| Status | **Não implementada** |

# Resumo por status

| Status | Quantidade |
|---|---|
| Implementada e funcional | 61 |
| Implementada, depende de configuração | 7 |
| Parcialmente implementada | 3 |
| Apenas visual | 0 |
| Não implementada | 5 |
| **Total** | 76 |

**Itens que dependem de configuração ou validação:** login e 2FA (variáveis do Cloudflare), formulários públicos (Turnstile), SEO/Search Console, hospedagem e banco D1, integração opcional com planilha, agendador de lembretes (GitHub).

**Não implementados:** Termos de Uso, notificação automática de nova solicitação, gateway/confirmação automática de pagamento, domínio próprio e Cloudflare Access (planejados).

