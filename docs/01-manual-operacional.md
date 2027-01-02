---
titulo: Manual de Uso e Administração da Plataforma
subtitulo: Yasmim Araújo – Práticas Integrativas
versao: "72"
data: 23/12/2026
---

# Como usar este manual

Este manual foi escrito a partir da análise da plataforma real da Yasmim Araújo (site público, painel administrativo e Área do Paciente). Cada tela e cada botão citado existe na versão documentada. Quando algo **não existe** no sistema, o manual diz isso claramente, para que ninguém espere um recurso que não está disponível.

Os nomes de menus e botões aparecem **em negrito**, exatamente como estão na tela. As imagens usam **dados de exemplo** (pacientes fictícios como “Paciente Exemplo Um”); as telas são reais, mas nenhum dado de paciente verdadeiro aparece neste documento.

| Aviso | Significado |
|---|---|
| Cuidados importantes | Pontos em que um erro pode causar prejuízo, constrangimento ou perda de dados. |
| Pendência de validação | Algo que ainda precisa ser testado no ambiente real (Cloudflare) ou confirmado por você ou por um profissional. |
| Não existe no sistema | Recurso que o sistema não possui. Veja a lista completa no Catálogo de Funcionalidades. |

> [!NOTE]
> **Versão documentada e pendência de validação**
>
> Este manual descreve a **versão 26.6**: o código testado da 26.5 acrescido da pasta **docs/** (esta documentação) e do bloqueio de /docs no site público. Se você usa em produção outro pacote também chamado “V26.6”, envie-o para conferência.
>
> Todos os testes foram feitos em ambiente de simulação. A conferência final no endereço real (https://yasmimaraujointegrativa.com.br) ainda deve ser feita por você, com a lista do capítulo 14.

## Onde fica esta documentação

Esta documentação faz parte do projeto, na pasta **docs/**, dentro do ZIP de cada versão. Ela tem arquivos em Markdown (editáveis), PDF e Word. A pasta **não aparece no site**: o endereço /docs responde “não encontrado”. Ao enviar o ZIP de uma versão para uma nova conversa, a documentação segue junto e continua de onde parou.

> [!TIP]
> **Regra de ouro da documentação**
>
> Toda funcionalidade criada, alterada ou removida precisa atualizar este Manual, o Catálogo de Funcionalidades e o Histórico de Versões. Uma novidade só é considerada concluída quando a documentação correspondente estiver atualizada.

# 1. Conhecendo o sistema

## 1.1 O que é a plataforma

A plataforma é o site de **Yasmim Araújo – Práticas Integrativas**, um atendimento domiciliar (a Yasmim vai até a casa do paciente). Ela reúne três partes que trabalham juntas:

| Parte | Endereço | Quem usa | Para que serve |
|---|---|---|---|
| **Site público** | / (página inicial) | Qualquer pessoa | Apresentar os atendimentos, receber solicitações, mensagens e avaliações. |
| **Painel administrativo** | /admin | Somente a Yasmim | Gerir solicitações, pacientes, pacotes, financeiro, avaliações, mensagens, indicações e QR codes. |
| **Área do Paciente** | /paciente | Pacientes cadastrados por ela | O paciente vê pacotes, histórico e pagamentos, pede agendamentos e envia comprovantes. |

O endereço do site é **https://yasmimaraujointegrativa.com.br** (desde a versão 36). O endereço antigo, https://yasmim-araujo.pages.dev, e o endereço com www levam automaticamente ao novo.

## 1.2 O que a plataforma faz e o que NÃO faz

| A plataforma FAZ | A plataforma NÃO faz |
|---|---|
| Recebe solicitações de atendimento pelo site e guarda no painel. | Não tem agenda automática: ela não bloqueia horários nem avisa conflito de horários. |
| Permite marcar uma solicitação como “Agendado” com data e hora. | Não confirma nada sozinha para o paciente: a confirmação é feita pela Yasmim (normalmente por WhatsApp). |
| Controla pacotes de sessões e o saldo de cada paciente. | Não cobra do cartão e não tem gateway de pagamento. |
| Gera um código Pix “copia e cola” para um valor. | Não sabe se o Pix foi pago. O pagamento só é confirmado quando a Yasmim marca. |
| Guarda comprovantes enviados pelo paciente para conferência. | O comprovante não é prova de pagamento: ele só ajuda na conferência. |
| Mostra estatísticas anônimas de visitas ao site. | Não identifica quem visitou o site; visitas não são pacientes. |
| Exibe avaliações aprovadas por ela. | Não avisa por e-mail, Telegram ou push quando chega solicitação nova. Você precisa abrir o painel. |

## 1.3 Fluxo geral, do primeiro contato ao pós-atendimento

1. A pessoa acessa o site e envia o formulário **Solicite seu atendimento** (ou chama pelo WhatsApp).
2. A solicitação aparece em **Solicitações** com o status **Novo** (e um número vermelho no menu).
3. A Yasmim responde pelo botão **WhatsApp** e, com tudo combinado, clica em **Confirmar e enviar acesso**: o pedido fica **Confirmado**, a ficha do paciente é criada se faltar e o WhatsApp abre com a mensagem pronta.
4. A ficha do paciente guarda pacotes, atendimentos e pagamentos.
5. Após o atendimento, a Yasmim clica em **Concluir atendimento** na solicitação: ela passa para **Concluído** e o atendimento entra no histórico do paciente.
6. O pagamento é feito fora do sistema (Pix, dinheiro etc.). A Yasmim confere e marca como pago em **Financeiro**.
7. Com o status Concluído, o botão **Pedir avaliação** envia ao paciente uma mensagem convidando a avaliar.

![Site público: início](img/s01_home.png "maxW=620 maxH=330")

*Figura – Site público: início. Dados de exemplo (pessoas fictícias); a tela é real.*

# 2. Acessando o painel

### Entrar no painel

**O que é?** A porta de entrada da área administrativa. Só a Yasmim deve entrar.

**Onde encontrar?** Digite o endereço do site seguido de **/admin** (exemplo: https://yasmimaraujointegrativa.com.br/admin). O botão “Ver site” dentro do painel volta para o site.

**Como utilizar?**

1. Abra o endereço /admin no navegador.
2. Preencha **E-mail ou usuário** e **Senha**.
3. Se o 2FA estiver ligado, aparece o campo **Código do app autenticador (2FA)**: digite os 6 números que o aplicativo mostra naquele momento.
4. Marque **Manter conectado por até 3 dias** apenas em aparelho seu e de uso pessoal.
5. Clique em **Entrar**.

**O que acontece depois?** O painel abre no **Início**. Um desenho cinza do painel (com blocos piscando devagar) aparece enquanto os dados carregam e, se houver falha de conexão, surge o botão **Tentar de novo**.

**Cuidados importantes**

- Nunca marque “Manter conectado” em computador compartilhado ou de terceiros.
- Sem marcar, a sessão dura 8 horas. Após 30 minutos sem usar, o painel sai sozinho por segurança.
- Não envie a senha, o código do 2FA nem a chave do autenticador por WhatsApp ou em prints.

**Se apresentar problema:** veja o capítulo 13 (“Não consigo entrar”, “Erro ao verificar sessão”).

![Tela de login do painel](img/a01_login.png "maxW=620 maxH=560")

*Figura – Tela de login do painel. Dados de exemplo (pessoas fictícias); a tela é real.*

| Nº | O que é |
|---|---|
| 1 | Usuário (ou e-mail) do painel |
| 2 | Senha do painel |
| 3 | Botão Entrar |

### Entrar com digital ou rosto (passkey)

**O que é?** A passkey é uma “chave” guardada no seu celular ou computador. Em vez de digitar usuário e senha, você toca no botão e confirma com a **digital**, o **rosto** ou o **PIN** do aparelho. Ela é mais segura que a senha: não pode ser copiada nem usada em sites falsos. A senha continua funcionando.

**Onde encontrar?** Para criar: Início → quadro **Entre com a digital ou o rosto** → **Criar passkey** (o quadro aparece até você criar uma), ou Início → **Próximos atendimentos** → **Entrar com digital**. Para usar: na tela de entrada, botão **Entrar com passkey (digital ou rosto)**.

**Como utilizar?**

1. Entre no painel com a senha, no aparelho que você quer usar (por exemplo, seu celular).
2. Toque em **Criar passkey**, digite a **senha do painel** no campo “Para criar, confirme a senha do painel” e toque em **Criar passkey neste aparelho**. (Desde a versão 70 a senha é pedida de novo: assim, quem pegar o celular desbloqueado por um minuto não consegue criar uma passkey.)
3. Confirme com a digital, o rosto ou o PIN quando o aparelho pedir. Aparece “Pronto ✓”.
4. Da próxima vez, na tela de entrada, toque em **Entrar com passkey (digital ou rosto)** e confirme. O painel abre sem digitar nada.

**O que acontece depois?** A passkey aparece na lista com o nome do aparelho, a data em que foi criada e o último uso. Você pode criar uma em cada aparelho (até 10) e **Remover** a de um aparelho perdido ou vendido.

**Cuidados importantes**

- Se o celular guardar as passkeys na conta Google ou Apple, ela também funciona nos seus outros aparelhos dessa conta.
- Perdeu o celular? Entre com a senha em outro aparelho e remova a passkey dele na lista.
- Lembrete automático: se ele não chegar ao celular da paciente (ela não ativou as notificações), aparece em **Próximos atendimentos** “O lembrete automático não chegou ao celular: lembre pelo WhatsApp”, e você recebe um aviso no celular.
- Pedido confirmado com dia e hora digitados (fora dos horários abertos) também ocupa a agenda do site: ninguém consegue pedir o mesmo horário. Se você mudar o dia ou a hora, a paciente é avisada e o lembrete é refeito.
- Marcar como **Realizado** um pedido que ainda estava em “Novo” liga o pedido à ficha da paciente (mesmo WhatsApp) e gera a cobrança do atendimento.
- Se a senha do painel for trocada, todas as passkeys antigas deixam de funcionar: entre com a senha nova e crie outra. O mesmo vale para as pacientes: ao trocar a senha (ou quando você redefine a senha dela), as passkeys dela param de funcionar.
- Lista de espera: se alguém já está na lista, o formulário do site não altera mais os dados dessa pessoa (para ninguém mudar a inscrição de outra pessoa sabendo o WhatsApp dela). Para mudar, faça pelo painel.
- Marcar **Manter conectado por até 3 dias** também vale para a entrada com passkey.

![Entrar com passkey](img/doc-passkey-login-painel.png "maxW=380 maxH=700")

*Figura – Tela de entrada com o botão da passkey. Dados fictícios.*

![Passkey criada](img/doc-passkey-painel.png "maxW=420 maxH=600")

*Figura – Passkey criada e listada. Dados fictícios.*

### Esqueci a senha

**O que é?** O link “Esqueci a senha” explica como recuperar o acesso.

**Onde encontrar?** Na tela de login, ao lado de “Manter conectado”.

**O que acontece depois?** A senha do painel **não é trocada pelo próprio painel**. Ela é uma configuração do Cloudflare (variável ADMIN_KEY). Para trocá-la é preciso acessar o Cloudflare ou chamar o suporte técnico.

**Cuidados importantes**

- Não existe, hoje, e-mail automático de recuperação para a senha do painel.
- O mesmo vale para o autenticador (2FA): se o celular for perdido, é necessário suporte técnico para gerar um novo.

### Sair do painel e alternar tema

**O que é?** Botões na base do menu lateral.

**Onde encontrar?** Menu lateral esquerdo: **Ver site**, **Tema escuro** (alterna claro/escuro) e **Sair**.

**Como utilizar?**

1. Ao terminar, clique em **Sair**.

**Cuidados importantes**

- Sempre clique em Sair ao usar um computador que não é só seu.

> [!TIP]
> **Navegador e celular**
>
> O painel funciona em computador e celular. No celular o menu é recolhido e a ficha do paciente tem o botão **← Pacientes** para voltar à lista.

# 3. Conhecendo o painel

O menu lateral é dividido em grupos. Os números vermelhos indicam pendências: em **Solicitações** (pedidos novos), em **Financeiro** (comprovantes a conferir) e em **Mensagens** (mensagens novas). No celular, o menu vira uma faixa no topo que rola para o lado.

| Menu | Grupo | Para que serve | Capítulo |
|---|---|---|---|
| Início | — | O que fazer hoje, atendimentos, financeiro e estatísticas do site. | 3 e 11 |
| Solicitações | Atendimento | Pedidos feitos pelo site ou pela Área do Paciente. | 5 e 6 |
| Pacientes | Atendimento | Fichas, pacotes, histórico e acesso à Área do Paciente. | 4 |
| Financeiro | Gestão | Cobranças, Pix, comprovantes e recebimentos. | 7 |
| Pacotes | Gestão | Todos os pacotes (situação, saldo, validade) e o catálogo de preços dos pacotes. | 7.4 |
| Avaliações | Relacionamento | Aprovar, ocultar ou apagar avaliações. | 3.4 |
| Mensagens | Relacionamento | Mensagens enviadas pelo formulário de contato (o formulário saiu do site na V37; ficam as mensagens antigas). | 3.5 |
| Indicações e QR | Relacionamento | Benefício “Indique e ganhe”, códigos de indicação e QR codes. | 3.6 |
| Ver site / Tema escuro / Sair | Rodapé do menu | Atalhos de uso do painel. | 2 |

**Janelas de confirmação e avisos (desde a V44).** Ações delicadas pedem confirmação numa janela com o resumo do que vai acontecer (paciente, valor, cobrança). Isso vale para: confirmar o recebimento de um Pix ou de um pagamento, voltar um pagamento para pendente, marcar sessão como paga, publicar ou ocultar avaliação, tirar alguém da lista de espera, fechar horários que têm pedido e baixar planilhas com dados de pacientes.

- O botão **Voltar** já vem selecionado: apertar Enter sem querer não confirma nada.
- **Esc** ou um toque fora da janela também cancelam.
- Desde a versão 72, o site orienta as pacientes a contar condições de saúde **pelo WhatsApp**, antes da sessão, e não pelo formulário. Se alguém escrever algo de saúde nas observações do pedido, use só para o atendimento e, se for para guardar, passe para a ficha de saúde (com a autorização dela).
- Pedido de uma paciente para apagar ou receber os dados dela: a política diz que você **confirma pelo WhatsApp cadastrado** antes de apagar ou entregar qualquer informação. Remover o acesso à Área do Paciente não apaga o histórico; para apagar tudo, use **Excluir tudo** na ficha.
- Desde a versão 71, se você tocar em salvar de novo depois de um erro de internet, o sistema reconhece que é o mesmo registro e **não duplica** o atendimento nem o lançamento.
- Datas impossíveis (como 30/02 ou 45/13) são recusadas com o aviso de data inválida.
- Desde a versão 69, se der erro ao salvar (sem internet, WhatsApp de outro paciente, problema no servidor), a janela **continua aberta** com o que você digitou: corrija ou espere a internet voltar e toque em salvar de novo.
- Janela com borda vermelha = ação que desfaz algo (por exemplo, voltar para pendente).
- Depois de cada ação aparece um aviso pequeno no canto (verde = deu certo, vermelho = erro). Ele some sozinho em alguns segundos; o **×** fecha na hora.

## 3.1 Início

### Início

**O que é?** A tela inicial (antes chamada Dashboard). Mostra primeiro o que precisa ser feito hoje, depois os atendimentos e o dinheiro, e por último os números do site.

**Onde encontrar?** Menu **Início**.

**Como utilizar?**

1. Leia primeiro o cartão **O que fazer hoje**: solicitações novas (e quantas estão há mais de 24 horas sem resposta), comprovantes para conferir, mensagens novas, atendimentos de hoje e de amanhã e valores a receber. Cada linha tem um botão (Abrir, Conferir, WhatsApp, Ver) que leva direto à tela certa.
   Se aparecer em vermelho **O site teve N erros recentemente**, toque em **Ver**: a janela mostra onde e quando aconteceu. Depois de ver, toque em **Marcar como visto**. Se voltar a aparecer, mande um print dessa janela para quem cuida do site.
2. Logo abaixo ficam **Próximos atendimentos**, **Sem resposta há mais de 24 horas** e **Pacientes para retomar contato**. Em **Próximos atendimentos**, cada atendimento confirmado mostra quando é (“hoje”, “amanhã” ou a data), a situação do **lembrete automático** e três botões: **Lembrar pelo WhatsApp** (mensagem de lembrete pronta), **Ver pedido** (abre a solicitação na aba Confirmados) e **Ficha** (abre a ficha do paciente). O botão **Pôr na agenda do celular** liga a sua agenda (veja “Agenda no celular” no capítulo 5) e o botão **Avisos no celular** faz o celular avisar quando chega pedido, comprovante, mensagem ou alguém na lista de espera (veja “Avisos no celular” no capítulo 5).
3. Escolha o período em **7 dias**, **30 dias** ou **90 dias** (canto superior direito) para os números de baixo.
4. A parte **Atendimentos e financeiro** usa só os lançamentos reais do Financeiro: recebido, pendente, receita por mês, recebido por tipo e a média **Recebido por atendimento**.
5. A parte **Seu site e divulgação** traz visitas, funil, avaliações, mensagens e a origem dos pedidos. Passe o mouse (ou toque) nos gráficos para ver os valores.

**O que acontece depois?** Os números mudam conforme o período. O cartão **O que fazer hoje** sempre mostra a situação atual.

**Novidades da versão 38 no Início**

- **Precisa de atenção** avisa quando um paciente com atendimento agendado nos próximos 3 dias ainda não tem **Ficha de saúde** (botão para abrir a ficha) e quantas pessoas estão na **lista de espera** (botão **Ver lista**).
- **Ver lista** abre a lista de espera: nome, serviço, turno e bairro de cada pessoa, com **WhatsApp** (mensagem pronta avisando que abriram horários) e **Tirar da lista**.
- O cartão **Pacientes sumidos** separa quem não é atendido **há mais de 60 dias** e **entre 30 e 60 dias**, com botão de WhatsApp para retomar contato. Conta atendimentos concluídos e os registrados na ficha; quem já tem pedido em andamento não aparece.

![Lista de espera no Início](img/v38-painel-espera.png "maxW=620 maxH=420")

*Figura – Lista de espera aberta pelo Início. Dados de exemplo (pessoas fictícias); a tela é real.*

**Cuidados importantes**

- Visitantes são visitas anônimas ao site, **não são pacientes** nem pessoas identificadas.
- **Pendente no período** é o que foi lançado no período e ainda não marcado como pago.
- **Recebido por atendimento (média)** é o recebido no período dividido pelos atendimentos registrados no período. Pacotes pagos de uma vez podem deixar a média alta no começo.

**Se apresentar problema:** se os gráficos ficarem vazios, confira o período e veja o capítulo 13.

![Início](img/a02_dashboard.png "maxW=620 maxH=700")

*Figura – Início. Dados de exemplo (pessoas fictícias); a tela é real.*

![Próximos atendimentos com lembretes](img/doc-inicio-proximos.png "maxW=420 maxH=560")

*Figura – Próximos atendimentos, com a situação do lembrete e os atalhos. Dados de exemplo (pessoa fictícia); a tela é real.*

## 3.2 Solicitações

Detalhado nos capítulos 5 e 6.

## 3.3 Pacientes e Financeiro

Detalhados nos capítulos 4 e 7.

## 3.4 Avaliações

### Avaliações

**O que é?** Lista as avaliações enviadas pelo botão **Avaliar meu atendimento** do site. Toda avaliação nova chega como **Aguardando** e não aparece no site até ser aprovada.

**Onde encontrar?** Menu **Avaliações**.

**Como utilizar?**

1. Leia a nota (estrelas), o nome, o atendimento e o comentário.
2. Para publicar no site, clique em **Aprovar e publicar**.
3. Para retirar do site sem apagar, clique em **Ocultar do site**.
4. Para excluir de vez, abra o menu **⋯** e escolha **Apagar avaliação**. O painel pede confirmação.

**O que acontece depois?** Aprovadas aparecem na seção **Avaliações** do site (até as 20 mais recentes). O status passa para **Publicada**.

**Cuidados importantes**

- Antes de aprovar, confira se o comentário não revela dados de saúde ou identifica outra pessoa. A política de privacidade pede cuidado com isso.
- Apagar não tem desfazer.

**Avaliações no Google (versão 38).** No topo da tela fica a caixa **Avaliações no Google**. Clique em **Colar link do Google** e cole o link de avaliação do seu Perfil da Empresa no Google (no Google, Perfil da Empresa → **Pedir avaliações** → copiar link). Só links do Google são aceitos. Com o link salvo:

- quem der 4 ou 5 estrelas no site ou na Área do Paciente vê o botão **Avaliar também no Google**;
- o botão **Pedir avaliação** (Solicitações) manda o link do Google no WhatsApp.

Para desligar, abra **Trocar link do Google** e deixe o campo vazio. Enquanto o perfil do Google não estiver verificado, deixe sem link: tudo continua funcionando só com as avaliações do site.

![Avaliações](img/a10_avaliacoes.png "maxW=620 maxH=330")

*Figura – Avaliações. Dados de exemplo (pessoas fictícias); a tela é real.*

## 3.5 Mensagens

### Mensagens

**O que é?** Mensagens enviadas pelo formulário **Enviar mensagem** da seção Contato do site (nome, WhatsApp ou e-mail, mensagem). Desde a V37 esse formulário não aparece mais no site: as dúvidas chegam pelo WhatsApp. A tela continua mostrando as mensagens antigas.

**Onde encontrar?** Menu **Mensagens**.

**Como utilizar?**

1. Leia a mensagem. As novas têm a etiqueta **Nova**.
2. Responda pelo botão **WhatsApp** (se a pessoa deixou telefone) ou por e-mail (se deixou e-mail).
3. Clique em **Marcar como lida** quando terminar.
4. Para remover a mensagem, abra o menu **⋯** e escolha **Apagar mensagem** (o painel pede confirmação).

**Cuidados importantes**

- Responda apenas ao contato que a pessoa deixou. Não guarde mais dados do que o necessário.

![Mensagens](img/a11_mensagens.png "maxW=620 maxH=280")

*Figura – Mensagens. Dados de exemplo (pessoas fictícias); a tela é real.*

## 3.6 Indicações e QR

### Indique e ganhe, códigos de indicação e QR code

**O que é?** Três blocos: (1) texto do benefício “Indique e ganhe” que pode aparecer no site; (2) códigos de indicação de 5 caracteres para pacientes; (3) QR codes do site para saber de onde vêm os pedidos.

**Onde encontrar?** Menu **Indicações e QR**.

**Como utilizar?**

1. **Benefício:** escreva o texto, marque **Mostrar no site** e clique em **Salvar**. Enquanto estiver desmarcado, a seção não aparece no site.
2. **Código:** informe nome e WhatsApp do paciente e clique em **Gerar código**. O código novo aparece na lista “Códigos criados”, com a quantidade de indicados e de atendimentos concluídos. Use **WhatsApp** para enviar o código ou **Excluir** para remover.
3. **QR code:** escolha a origem (Instagram (bio), Panfleto, Cartão de visita, Adesivo, WhatsApp, Google ou Outro) e clique em **Baixar PNG**. O QR leva ao site com a marca daquela origem (ex.: /?o=instagram).

**O que acontece depois?** Quem preencher o código de indicação no formulário do site fica registrado na solicitação (“Indicação: nome (código)”). A origem do QR aparece nas estatísticas.

**Cuidados importantes**

- O sistema registra e conta as indicações; **a concessão do benefício é combinada por você com o paciente**: não há cálculo automático de desconto.
- Ao excluir um código, ele deixa de valer.

![Indicações e QR](img/a12_indicacoes.png "maxW=620 maxH=470")

*Figura – Indicações e QR. Dados de exemplo (pessoas fictícias); a tela é real.*

| Nº | O que é |
|---|---|
| 1 | Benefício "Indique e ganhe" (site) |
| 2 | Gerar código de indicação |
| 3 | QR code por origem |

# 4. Gerenciamento de pacientes

Paciente é quem tem ficha cadastrada. Quem apenas enviou uma solicitação ainda não é paciente até você usar **Confirmar e enviar acesso** (ou, no menu **⋯** da solicitação, **Só cadastrar o paciente**).

### Lista de pacientes e ficha

**O que é?** A lista à esquerda mostra todos os pacientes; ao clicar em um, a ficha abre à direita com indicadores (atendimentos, saldo de pacotes, valor em aberto, próximo atendimento) e abas.

**Onde encontrar?** Menu **Pacientes**.

**Como utilizar?**

1. Use **Buscar por nome ou WhatsApp**.
2. Clique no paciente. Um selo vermelho **Conferir** indica comprovante aguardando conferência.
3. Use as abas **Resumo**, **Pacotes**, **Financeiro**, **Histórico**, **Ficha de saúde** e **Contato e acesso**.
5. Desde a versão 38.1, tudo o que se faz em **Solicitações** também se faz na ficha, sem sair dela. Em “Precisa de atenção”, cada pedido aguardando tem **Confirmar** e **Recusar**. Em **Pedidos e atendimentos** aparece o cartão completo de cada pedido em andamento (e do último concluído), com os mesmos botões de Solicitações: confirmar, **Concluir atendimento**, **Pedir avaliação**, WhatsApp, o menu **⋯** (lembrar, não compareceu, cancelar, apagar) e **Editar pedido** (data, deslocamento, anotações).
4. Na aba **Resumo**, “Precisa de atenção” lista pendências (por exemplo, paciente sem acesso à Área do Paciente, com botão **Convidar**) e “Ações rápidas” oferece **Agendar atendimento**, **Registrar atendimento realizado**, **Novo pacote** e **Novo lançamento (cobrar)**. O bloco **Pedidos e atendimentos pelo site** mostra os pedidos em andamento desse paciente (aguardando ou confirmados, com a situação do lembrete) e o botão **Ver pedido** leva direto à solicitação. Pedido aguardando confirmação também aparece em “Precisa de atenção”.

**Cuidados importantes**

- Para corrigir nome, endereço ou bairro use **Editar dados** (Resumo, bloco “Dados”).
- O WhatsApp do paciente é o login dele na Área do Paciente. Alterar esse número afeta o acesso.

![Pacientes: lista e ficha](img/a04_pacientes.png "maxW=620 maxH=500")

*Figura – Pacientes: lista e ficha. Dados de exemplo (pessoas fictícias); a tela é real.*

| Nº | O que é |
|---|---|
| 1 | Busca por nome ou WhatsApp |
| 2 | Novo paciente |
| 3 | Lista de pacientes |
| 4 | Abas da ficha: Resumo, Pacotes, Financeiro, Histórico, Contato e acesso |
| 5 | Pendências do paciente |
| 6 | Agendar atendimento e Registrar atendimento realizado |

### Ficha de saúde

**O que é?** Uma ficha com as informações de saúde do paciente para o atendimento: condições (gestante, pressão alta ou baixa, diabetes, remédio de uso contínuo, anticoagulante, alergia de pele, ferida ou lesão na pele, cirurgia recente, febre ou infecção, outra), queixa principal, regiões, nível de dor de 0 a 10, remédios, alergias, cirurgias, outras observações e contato de emergência.

**Onde encontrar?** Menu **Pacientes** → clique no paciente → aba **Ficha de saúde**. Quando a ficha já existe, a aba mostra **✓**.

**Como utilizar?**

1. Pergunte ao paciente na conversa ou no primeiro atendimento e preencha os campos.
2. Marque **O paciente autorizou o registro destas informações de saúde, só para o atendimento (LGPD)**. Sem essa marca a ficha não é salva.
3. Clique em **Salvar ficha**. Para corrigir, mude e salve de novo.
4. Se o paciente pedir, clique em **Apagar ficha** e confirme.

**O que acontece depois?** A ficha fica salva só no painel. O paciente **não vê** a ficha na Área do Paciente e não recebe aviso sobre ela.

**Cuidados importantes**

- São dados de saúde (dados sensíveis da LGPD): preencha só com a autorização do paciente e só o que for útil para o atendimento.
- Se marcar gestante, anticoagulante, ferida na pele, febre ou cirurgia recente, confira antes de usar ventosa, agulha ou TENS.
- A ficha entra na **Cópia de segurança**. Guarde o arquivo baixado em lugar seguro.

![Ficha de saúde](img/v38-painel-ficha.png "maxW=620 maxH=420")

*Figura – Aba Ficha de saúde. Dados de exemplo (pessoa fictícia); a tela é real.*

### Planilha de pacientes

**O que é?** Uma planilha com todos os pacientes, que abre no Excel e no Google Planilhas.

**Onde encontrar?** Pacientes → botão **Planilha**, ao lado de **+ Novo**.

**Como utilizar?** Clique em **Planilha**, confirme o aviso de dados pessoais e o arquivo pacientes-yasmim-AAAA-MM-DD.csv é baixado. Cada linha traz WhatsApp, endereço, bairro, observações, se tem acesso à Área do paciente, pacotes em andamento, sessões disponíveis, atendimentos registrados, último atendimento, total pago e valor em aberto.

**Cuidados importantes**

- A planilha tem dados pessoais e de saúde: guarde num lugar seu, não envie por WhatsApp nem por e-mail e apague quando não precisar mais.
- É uma foto do momento: mudanças feitas depois no painel não aparecem nela.

### Novo paciente

**O que é?** Cadastro manual de um paciente.

**Onde encontrar?** Menu **Pacientes**, botão **+ Novo**; ou na solicitação, menu **⋯** → **Só cadastrar o paciente (sem confirmar)**. **Confirmar e enviar acesso** também cria a ficha quando ela falta.

**Como utilizar?**

1. Informe **Nome**, **WhatsApp**, **Endereço**, **Bairro** e, se quiser, **Observações administrativas**.
2. Salve.

**Cuidados importantes**

- Observações administrativas são só suas; evite registrar dados clínicos detalhados. O sistema não é um prontuário.
- O WhatsApp identifica o paciente. O sistema não cria uma segunda ficha para o mesmo número (com ou sem o 55): se ele já existir, abre a ficha que já existe. Também não deixa trocar o WhatsApp de uma ficha para o número de outro paciente (aparece o aviso “Esse WhatsApp já pertence a outro paciente”).
- Ao cadastrar, os pedidos já feitos com esse WhatsApp passam para a ficha; os que já estavam **Confirmados** geram a cobrança na hora.

### Pacotes de sessões

**O que é?** Um pacote reúne várias sessões pagas juntas (por exemplo, “Pacote 5 sessões”). O sistema controla quantas foram usadas e quantas restam.

**Onde encontrar?** Ficha do paciente → aba **Pacotes**.

**Como utilizar?**

1. Clique em **+ Novo pacote** e preencha **Nome do pacote**, **Serviço incluído** (opcional), **Nº de sessões incluídas** e **Valor total (R$)**.
2. Acompanhe a barra de progresso (“1 de 5 sessões usadas · 4 restantes”).
3. **Editar** altera os dados; o menu **⋯** oferece **Desativar pacote / Reativar pacote** e **Arquivar pacote** (se já tem sessões) ou **Excluir pacote** (se não tem nenhuma).

**O que acontece depois?** Criar um pacote gera automaticamente um lançamento financeiro do tipo pacote, com status “A receber”. As sessões do pacote ficam como “No pacote” e não geram cobrança extra.

**Cuidados importantes**

- Pacote com sessões registradas **não é apagado**: é arquivado e o histórico é preservado.
- O paciente só consegue usar o pacote na Área do Paciente se ele estiver ativo, pago e com sessões restantes.
- Pacotes pedidos pelo site (versão 30) são criados ao confirmar a solicitação e têm botões próprios (prorrogar, encerrar com devolução, cancelar). Veja 7.4.

![Ficha do paciente: Pacotes](img/a05_pacotes.png "maxW=620 maxH=480")

*Figura – Ficha do paciente: Pacotes. Dados de exemplo (pessoas fictícias); a tela é real.*

| Nº | O que é |
|---|---|
| 1 | Cartão do pacote com progresso de sessões |
| 2 | Editar pacote |
| 3 | Menu ⋯: Desativar, Arquivar, Excluir |

### Agendar atendimento

**O que é?** Marca um atendimento que **ainda vai acontecer**. O paciente vê como **Agendado** (não como realizado).

**Onde encontrar?** Ficha do paciente → **Agendar atendimento** (aba Resumo ou aba Histórico). Dentro do pacote: **Agendar sessão**.

**Como utilizar?**

1. Escolha o **Dia** e o **Horário**.
2. Confira o **Serviço** e, se for sessão de pacote, escolha o **Pacote**.
3. Se houver custo para ir até a casa do paciente, marque **Tem deslocamento** e digite o valor. Embaixo aparece quanto será cobrado (sessão + deslocamento num pagamento só).
4. Toque em **Agendar**.

**O que acontece depois?** O atendimento aparece em **Próximos atendimentos** no Início e em **Solicitações → Confirmados**; o paciente vê na Área do Paciente como agendado, recebe o lembrete 1 dia antes e paga pelo Pix (sessão + deslocamento juntos). O horário deixa de aparecer no site para outras pessoas. **Depois do atendimento**, marque **Concluído** em Solicitações → Confirmados: só então ele entra no Histórico como realizado. Se não acontecer, marque **Cancelado** ou **Não compareceu**.

**Atenção:** não precisa abrir o horário em Meus horários antes. Mas o sistema não deixa agendar em cima de outro atendimento (contando o intervalo entre atendimentos) nem em data que já passou.

![Agendar atendimento](img/doc-agendar-atendimento.png "maxW=420 maxH=700")

*Figura – Agendar atendimento com deslocamento. Dados fictícios.*

### Registrar atendimento realizado

**O que é?** Registra que uma sessão **já aconteceu**. É o que faz o saldo do pacote diminuir e o histórico crescer. Não aceita data no futuro: para isso use **Agendar atendimento**.

**Onde encontrar?** Ficha do paciente → **Registrar atendimento realizado** (aba Resumo ou aba Histórico). Dentro do pacote: **Registrar sessão realizada**.

**Como utilizar?**

1. Escolha o **Paciente** (já preenchido), **Serviço**, **Data do atendimento** e, se for sessão de pacote, o **Pacote**.
2. Se for avulso, confira o **Valor (R$)** e, se já foi pago, marque como pago.
3. Se você foi até a casa do paciente com custo de deslocamento, marque **Teve deslocamento** e digite o valor. O total aparece embaixo.
4. Salve.

**O que acontece depois?** A sessão aparece em **Histórico** (com “deslocamento R$ X”, se houver). Se for de pacote, o saldo diminui e, se houver deslocamento, nasce no **Financeiro** uma cobrança só do deslocamento. Se for avulsa, nasce **uma** cobrança no **Financeiro** com sessão + deslocamento (o paciente paga uma vez). Atendimento e cobrança ficam ligados: receber no Financeiro marca o atendimento como pago, e excluir o atendimento tira a cobrança.

![Registrar atendimento com deslocamento](img/doc-registro-deslocamento.png "maxW=420 maxH=700")

*Figura – Registrar atendimento com deslocamento. Dados fictícios.*

**Cuidados importantes**

- Registre apenas atendimentos que **realmente aconteceram**.
- Para corrigir um registro errado, use o menu **⋯** da linha no Histórico (marcar como pago ou excluir).

![Ficha do paciente: Histórico](img/a06_hist.png "maxW=620 maxH=420")

*Figura – Ficha do paciente: Histórico. Dados de exemplo (pessoas fictícias); a tela é real.*

### Contato e acesso (Área do Paciente)

**O que é?** Reúne o acesso do paciente à Área do Paciente e ferramentas de contato.

**Onde encontrar?** Ficha do paciente → aba **Contato e acesso**.

**Como utilizar?**

1. **Convidar para a Área do Paciente:** gera um link de ativação. O link vale **48 horas** e só pode ser usado **uma vez**. Envie ao paciente por WhatsApp.
2. **Redefinir e enviar novo convite:** se o paciente esqueceu a senha, a senha antiga deixa de funcionar e um novo link é gerado (válido por 24 horas).
3. **Lembrete de atendimento:** escolha data e hora e clique em **Enviar pelo WhatsApp**: abre o WhatsApp com a mensagem pronta.
4. **Cobrança via Pix:** informe o valor e gere o código “copia e cola” (capítulo 7).

**Cuidados importantes**

- O link de convite é como uma chave: envie só ao próprio paciente, no número dele.
- O envio por WhatsApp é feito por você; o sistema apenas prepara a mensagem.

![Ficha do paciente: Contato e acesso](img/a07_acesso.png "maxW=620 maxH=480")

*Figura – Ficha do paciente: Contato e acesso. Dados de exemplo (pessoas fictícias); a tela é real.*

# 5. Agendamentos e atendimentos

> [!WARNING]
> **Atenção: a agenda só funciona com os horários que você abrir**
>
> Tudo começa **fechado**. O site só mostra os horários que você abriu em **Meus horários**, e o sistema impede dois pedidos no mesmo horário. Pedidos feitos só com o turno (sem escolher horário) continuam existindo, e nesses casos “agendar” é mudar o estado para **Confirmado** e preencher data e hora, conferindo conflitos você mesma.
>
> Uma solicitação **Nova** é só um pedido. **Somente “Agendado”** significa que você confirmou data e horário.

| Status | O que significa | Quem muda |
|---|---|---|
| Aguardando confirmação | Pedido recebido; ninguém respondeu ainda. Se a pessoa escolheu um horário, ele fica reservado até o prazo (padrão 12 h). Aparece como “Novo” no banco de dados e nos números do painel. | Automático (site ou Área do Paciente). |
| Em contato | Você já conversou ou está conversando com a pessoa. O horário continua reservado até o prazo. | Yasmim |
| Confirmado | Data e horário combinados (e deslocamento informado). A reserva deixa de expirar. Aparece como “Agendado” nos relatórios e no banco de dados. | Yasmim |
| Concluído | Atendimento realizado. | Yasmim |
| Cancelado | Pedido cancelado (pela pessoa, por você, ou porque a reserva ficou sem resposta além do prazo). | Yasmim, o paciente (enquanto estiver Aguardando ou Confirmado) ou o sistema |
| Não compareceu | A pessoa faltou. O horário é liberado; nenhuma cobrança é cancelada automaticamente. | Yasmim |

> [!NOTE]
> **Cancelamentos e cobranças (versão 67).** O paciente só cancela pela Área do Paciente **antes** do horário do atendimento; depois que o horário começou, o botão some e ele precisa falar com você. Quando o paciente cancela, você recebe o aviso no celular (se ativou os avisos) e a cobrança **pendente** é cancelada; se ele já tinha mandado comprovante, a cobrança fica em **Conferir comprovante** para você aprovar ou devolver. Quando a reserva expira, a cobrança é cancelada junto. Se você cancelar e depois confirmar de novo o mesmo pedido, a cobrança volta a valer (e o painel recusa se outro atendimento já ocupou aquele horário). Apagar um pedido que criou um pacote ainda não pago cancela o pacote. Pacote com sessão já realizada não pode ser cancelado pelo paciente.
>
> **Excluir atendimento pago.** Na ficha, em Histórico, **Excluir registro** de um atendimento cuja cobrança já foi paga (ou tem comprovante) faz uma segunda pergunta: excluir apaga também o pagamento e o comprovante, e o total recebido diminui.
>
> **Excluir paciente.** “Excluir tudo” apaga também a ficha de saúde, a lista de espera, o histórico de acesso à Área do Paciente, a avaliação e o histórico da agenda dessa pessoa.

### Agendar um atendimento

**O que é?** Confirmar data e hora combinadas para uma solicitação.

**Onde encontrar?** Menu **Solicitações**, aba **Precisam de resposta**.

**Como utilizar?**

1. Na solicitação, clique em **WhatsApp** para combinar (a mensagem já vem preenchida).
2. Clique em **Confirmar e enviar acesso**. Abre uma janela com a **data e hora** (já preenchida quando o paciente escolheu um horário), o **Deslocamento (R$)** e as **Anotações** (ex.: “portão azul”). O deslocamento é **a combinar**: o campo vem vazio (marcado “A combinar”) e você digita o valor que combinou com o paciente. Em branco = sem deslocamento. Pode mudar depois em **Editar pedido**; a cobrança pendente do deslocamento muda junto.
3. Confira o quadro **O que vai acontecer** e clique em **Confirmar e abrir o WhatsApp**.

**O que acontece depois?** O painel muda sozinho para a aba **Confirmados** e destaca o pedido. O atendimento aparece no **Início**, em **O que fazer hoje** quando for hoje ou amanhã, e em **Próximos atendimentos**. Para o paciente cadastrado, aparece na Área do Paciente.

**Cuidados importantes**

- Pedido que veio com horário da agenda: mudar a data **remarca** o horário, e o sistema só aceita um horário **aberto** em Meus horários e livre.
- Pedido que veio só com turno: o sistema não confere conflito; olhe sua agenda antes.
- Para mudar só a situação, a data ou as anotações, use **Editar pedido** no fim do cartão e clique em **Salvar alterações**. Nada muda antes disso.

### Concluir e pedir avaliação

**O que é?** Depois do atendimento, clique em **Concluir atendimento**; só então aparece o botão **Pedir avaliação**.

**Onde encontrar?** Menu **Solicitações**, aba **Confirmados**.

**Como utilizar?**

1. Clique em **Concluir atendimento** e confirme na janela. A solicitação passa para a aba **Encerrados** e, se a pessoa tem ficha, o atendimento entra no histórico dela.
2. Clique em **Pedir avaliação**: abre o WhatsApp com mensagem convidando o paciente a avaliar.

**O que acontece depois?** Desde a versão 38, ao concluir, o paciente com Área do Paciente recebe o aviso “Atendimento concluído. Obrigada pela confiança!” e passa a ver o cartão **Como foi seu atendimento?** na Visão geral (estrelas e comentário). Não é preciso mandar nada. O pedido aparece uma vez por atendimento concluído nos últimos 90 dias e no máximo uma vez a cada 30 dias.

**Cuidados importantes**

- A mensagem do botão **Pedir avaliação** leva ao link do Google, se você salvou um em **Avaliações**; senão, à Área do Paciente (quem tem acesso) ou ao formulário do site.
- A avaliação chega em **Avaliações** como **Aguardando**, como as do site.
- Se a pessoa faltou, use o menu **⋯** → **Registrar que não compareceu**.

### Lembretes do atendimento

**O que é?** O paciente recebe um lembrete automático cerca de **1 dia antes** de cada atendimento confirmado. Você também tem lembretes: na agenda do celular e no Início.

**Onde encontrar?** Início → **Próximos atendimentos**; na solicitação confirmada (linha do lembrete e menu **⋯**); na Área do Paciente.

**Como funciona?**

1. **Para o paciente (automático):** entre 24 e 26 horas antes do horário, o sistema escreve na Área do Paciente: “Lembrete: seu atendimento de … é amanhã (dd/mm) às hh:mm…”. Se o paciente ativou as notificações, o lembrete também chega no celular dele. Cada atendimento recebe **um** lembrete. Se você confirmar um atendimento para menos de 26 horas depois, a própria mensagem de confirmação já vale como lembrete.
2. **Remarcou?** O lembrete é refeito para o novo horário.
3. **Na agenda do paciente:** na Área do Paciente, o atendimento confirmado tem o botão **Salvar na agenda do celular** (e o link **Google Agenda**). A agenda do celular dele avisa 1 dia antes e 2 horas antes.
4. **Pelo WhatsApp (você envia):** o lembrete automático não sai pelo WhatsApp. Para mandar por lá, use **Lembrar pelo WhatsApp** no Início ou no menu **⋯** da solicitação: a mensagem já vem pronta, é só enviar.
5. **Para você:** veja “Agenda no celular”, abaixo, e o Início, que mostra os atendimentos de hoje e de amanhã em **O que fazer hoje**.

**Situação mostrada no painel**

| Texto | Significado |
|---|---|
| Lembrete automático enviado ✓ | O aviso já foi escrito na Área do Paciente. |
| Lembrete automático: 1 dia antes. | Ainda vai sair, perto de 1 dia antes. |
| Lembrete automático sai em instantes. | Já está no prazo; sai na próxima rodada (até 2 horas). |
| Sem Área do Paciente: lembre pelo WhatsApp. | A pessoa não tem ficha ligada ao pedido; não há como avisar automaticamente. |

**Cuidados importantes**

- O envio automático pelo **WhatsApp** exigiria a API paga do WhatsApp Business (Meta), que o sistema **não possui**. Por isso o lembrete automático vai pela Área do Paciente e pela notificação do celular.
- O sistema confere os lembretes **a cada 2 horas** (agendador do GitHub) e também sempre que você abre o painel ou o paciente abre a Área do Paciente.
- Só recebe lembrete automático quem tem ficha ligada ao pedido. Para os demais, use **Lembrar pelo WhatsApp**.

![Botão de agenda na Área do Paciente](img/doc-paciente-agenda.png "maxW=420 maxH=260")

*Figura – Área do Paciente: salvar o atendimento na agenda do celular. Tela real.*

### Agenda no celular (Yasmim)

**O que é?** Um link secreto que faz seus atendimentos confirmados aparecerem sozinhos na agenda do seu celular, com aviso **1 dia antes** e **2 horas antes**. Cada evento traz nome, serviço, endereço, WhatsApp do paciente, deslocamento e anotações.

**Onde encontrar?** Início → **Próximos atendimentos** → **Pôr na agenda do celular** (depois de ligado, o botão vira **Agenda no celular ✓**).

**Como utilizar?**

1. Clique em **Pôr na agenda do celular** → **Criar meu link**.
2. **iPhone:** abra o painel pelo iPhone, toque em **Adicionar no iPhone** e confirme **Assinar**.
3. **Android / Google Agenda:** toque em **Adicionar no Google Agenda**, entre na sua conta Google e confirme **Adicionar**.
4. Pronto. Quando você confirma, remarca ou cancela no painel, a agenda acompanha.
5. Para um atendimento só, sem assinar a agenda: no menu **⋯** da solicitação confirmada, use **Pôr na minha agenda (Google)**.

**Cuidados importantes**

- O link é **secreto**: quem tiver o link vê os atendimentos. Não compartilhe. Se ele vazar, use **Trocar o link** (o antigo para de funcionar) e adicione o novo no celular. **Desligar** tira a agenda do ar.
- O Google Agenda atualiza agendas assinadas a cada algumas horas; o iPhone costuma ser mais rápido. O registro principal continua sendo o painel.
- Alguns celulares ignoram os avisos de agendas assinadas. Nesse caso, ative as notificações padrão da agenda “Atendimentos (Yasmim)” nas configurações do aplicativo de agenda.

![Agenda no celular](img/doc-agenda-celular.png "maxW=420 maxH=600")

*Figura – Janela Atendimentos na agenda do celular. Tela real (link de exemplo).*

### Avisos no celular

**O que é?** O seu celular mostra uma notificação na hora em que chega um **pedido novo** (pelo site ou pela Área do Paciente), um **comprovante de pagamento**, uma **mensagem pelo site** ou alguém entra na **lista de espera**. Tocando no aviso, o painel abre. Você não precisa ficar abrindo o painel para conferir.

**Onde encontrar?** Enquanto este celular não estiver ativado, aparece no topo do Início o quadro **Receba os pedidos no celular** com o botão **Ativar avisos** (**Agora não** esconde por 7 dias). Também fica sempre em Início → **Próximos atendimentos** → **Avisos no celular**.

![Destaque para ativar os avisos](img/doc-destaque-avisos.png "maxW=420 maxH=300")

*Figura – Destaque no topo do Início. Dados fictícios.*

**Como utilizar?**

1. **Android:** abra o painel no Chrome do celular e entre com sua senha.
2. **iPhone:** abra o painel no Safari, toque em **Compartilhar** → **Adicionar à Tela de Início**. Depois abra o painel **pelo ícone criado** e entre com sua senha. (Sem isso, o iPhone não permite avisos.)
3. Toque em **Avisos no celular** → **Ativar neste celular** e, quando o celular perguntar, toque em **Permitir**.
4. Aparece “Ativado neste aparelho ✓” e chega um primeiro aviso: “Notificações ativadas…”.
5. Para parar: **Avisos no celular** → **Desativar neste celular**.

**Cuidados importantes**

- O aviso mostra só um resumo, por exemplo: “Novo pedido: Maria · Relaxamento Terapêutico · Tarde”. Telefone, endereço e o resto ficam no painel, protegidos pela sua senha.
- Se você clicar em **Sair** no painel (ou a entrada vencer), o aviso continua chegando, mas só com “Você tem novidades no painel.” Entre de novo para ver os detalhes.
- Modo “não perturbe” ou economia de bateria podem atrasar ou silenciar avisos. Se trocar de celular, ative de novo no aparelho novo.

![Avisos no celular](img/doc-avisos-celular.png "maxW=420 maxH=600")

*Figura – Janela Avisos no celular, já ativada. Tela de teste com dados fictícios.*

Na **Área do Paciente**, o paciente pode pedir novos horários (capítulo 8). Esses pedidos chegam em **Solicitações** como **Novo**, com origem “Área do Paciente”, e dependem da sua confirmação.

# 6. Solicitações

### Tela Solicitações

**O que é?** Lista os pedidos que chegam pelo formulário do site e pela Área do Paciente, separados por etapa.

**Onde encontrar?** Menu **Solicitações** (o número vermelho mostra quantas são novas).

**Como utilizar?**

1. Escolha a aba:
   - **Precisam de resposta**: pedidos aguardando confirmação ou em contato, do mais antigo para o mais novo. É a aba que abre primeiro.
   - **Confirmados**: atendimentos confirmados, do mais próximo para o mais distante.
   - **Encerrados**: concluídos, cancelados e faltas.
   - **Todos**: tudo, do mais recente para o mais antigo.
2. Se precisar, use a busca (nome ou WhatsApp) e os filtros de serviço e bairro.
3. Cada cartão mostra nome e situação (etiqueta colorida), WhatsApp, serviço, turno, endereço, origem, observação, o **Horário** e a linha **Situação**, que diz o próximo passo.
4. Use o botão principal do cartão:
   - pedido novo ou em contato: **Confirmar e enviar acesso**;
   - confirmado: **Enviar acesso** (se o paciente ainda não tem senha) e **Concluir atendimento**;
   - concluído: **Pedir avaliação**.
5. **WhatsApp** abre a conversa com mensagem pronta. **Ficha do paciente** (quando a pessoa tem ficha) abre pacotes, cobranças, comprovantes e histórico dela.
6. O menu **⋯** guarda as ações menos usadas: **Marcar como “Em contato”**, **Só cadastrar o paciente**, **Lembrar pelo WhatsApp** e **Pôr na minha agenda (Google)** (confirmados), **Nova cobrança para este paciente** (já vem com o serviço do pedido), **Registrar que não compareceu**, **Cancelar** e **Apagar pedido**.
7. Nos confirmados, a linha do **lembrete** mostra se o lembrete automático já foi enviado (veja “Lembretes do atendimento”, capítulo 5).
8. **Editar pedido** (no fim do cartão) abre situação, data e hora, deslocamento e anotações. Nada é gravado até você clicar em **Salvar alterações**.
9. **Exportar planilha (CSV)**, no alto da tela, baixa os dados de todos os pedidos.

**O que acontece depois?** A mudança vale para o painel e, se o paciente estiver cadastrado, aparece na Área do Paciente.

**Cuidados importantes**

- **Cancelar**, **Registrar que não compareceu** e **Concluir** sempre pedem confirmação, explicando o que acontece com cobranças, agenda e avisos ao paciente.
- **Apagar** não tem desfazer. Prefira **Cancelar** para manter o histórico.
- A planilha exportada tem dados pessoais: o sistema pede confirmação. Guarde em local seguro e apague quando não precisar mais.
- Pedidos repetidos do mesmo número em menos de 10 minutos são bloqueados pelo site, para evitar duplicidade.

**Se apresentar problema:** se uma solicitação não aparece, confira se está em outra aba e veja o capítulo 13.

![Solicitações](img/a03_solicitacoes.png "maxW=620 maxH=560")

*Figura – Solicitações, aba Precisam de resposta. Dados de exemplo (pessoas fictícias); a tela é real.*

**Campos do formulário público “Solicite seu atendimento”:** Nome completo, WhatsApp, Endereço de atendimento, Bairro, Serviço que procura (Massagem relaxante + Ventosaterapia; Liberação miofascial + Ventosaterapia; Ventosa + Liberação + Dry needling; Quero mais informações), Turno preferido (Manhã, Tarde, Noite), Como conheceu a Yasmim? (opcional), Código de indicação (opcional), Observações (opcional), aceite da política de privacidade e verificação anti-robô. O botão é **Enviar solicitação**.

![Site público: solicitar atendimento](img/s02_form.png "maxW=620 maxH=430")

*Figura – Site público: solicitar atendimento. Dados de exemplo (pessoas fictícias); a tela é real.*

> [!NOTE]
> **Cuidados importantes**
>
> O aceite da política de privacidade é obrigatório e fica registrado com data e hora.
>
> O formulário orienta a **não detalhar problemas de saúde**: isso deve ser conversado pelo WhatsApp.
>
> O site possui verificação anti-robô (Cloudflare Turnstile). Se ela falhar, o envio é recusado por segurança.

### Sessão para 2 pessoas na mesma casa

**O que é?** Desde a versão 38, no site e na Área do Paciente, a pessoa pode marcar **Somos 2 pessoas na mesma casa** e informar o nome da 2ª pessoa.

**Como funciona?**

- Cada pessoa paga o valor normal da sessão (por exemplo, 2 × R$ 75 = R$ 150) e o **deslocamento é um só**, combinado com você.
- O horário ocupa cerca de **2 horas** na agenda: o site só mostra horários com 2 horas livres.
- Pacote é individual: com 2 pessoas, a opção de pacote fica desligada.
- No cartão da solicitação aparece “2 pessoas: nome e nome · valor + 1 deslocamento · cerca de 2 horas”. A cobrança gerada já sai com o valor das duas sessões.

![Sessão para 2 pessoas no site](img/v38-site-2pessoas.png "maxW=250 maxH=520")

*Figura – Pedido para 2 pessoas no site. Dados de exemplo; a tela é real.*

### Lista de espera

**O que é?** Quando nenhum horário serve, a pessoa toca em **Nenhum horário serve? Entrar na lista de espera** (site) ou **Entrar na lista de espera** (Área do Paciente, abaixo do formulário de Agendar).

**Como funciona?**

- A lista aparece no **Início** (“N pessoas na lista de espera” → **Ver lista**).
- Ao abrir horários em **Meus horários**, quem está na lista e tem Área do Paciente recebe o aviso “Abriram novos horários na agenda da Yasmim” (no máximo um aviso a cada 12 horas). O painel mostra quantas pessoas foram avisadas.
- Quem veio pelo site sem Área do Paciente: use o botão **WhatsApp** da lista, que já traz a mensagem pronta.
- Quando a pessoa agenda, ela sai da lista sozinha. Você também pode usar **Tirar da lista**.

### Meus horários (abrir e fechar a agenda)

**O que é?** A tela onde você decide **quais horários podem ser pedidos pelo site**. Tudo começa fechado: só aparece para o paciente o que você abrir.

**Onde encontrar?** Menu **Meus horários** (entre Solicitações e Pacientes).

**Como utilizar?**

1. Use **‹** e **›** para escolher a semana.
2. Toque num horário para **abri-lo** (fica escuro). Toque de novo para **fechá-lo** (fica claro). O que você abre aparece no site na hora.
3. **Repetir semana passada** copia os horários da semana anterior para a semana que está na tela.
4. **Fechar a semana** fecha todos os horários abertos dela.
5. Em **Ajustes da agenda**, defina o **intervalo entre atendimentos** (padrão 30 min), a **antecedência mínima** para reservar (padrão 12 h) e o **prazo da reserva sem resposta** (padrão 12 h). Cada atendimento dura 60 minutos.
6. Horários em **vinho** têm pedido ou atendimento. **Fechar um horário já reservado não cancela o atendimento**: o painel avisa, e você remarca (em **Editar pedido**) ou cancela em **Solicitações**.
7. Horários que **já passaram** ficam apagados e não podem ser tocados.
8. No **celular**, escolha o dia nos botões (seg, ter, qua…) e veja um dia por vez. O número ao lado de cada dia é a quantidade de horários abertos.
9. Em **Últimas mudanças** aparece quem mudou o quê e quando (paciente, Yasmim ou sistema), com os mesmos nomes do painel (Aguardando confirmação, Confirmado).

![Meus horários](img/doc-painel-horarios.png "maxW=620 maxH=420")

*Figura – Meus horários. Dados de exemplo (pessoa fictícia); a tela é real.*

| Nº | O que é |
|---|---|
| 1 | Semana exibida e botões ‹ › |
| 2 | Horário aberto (escuro) |
| 3 | Horário com pedido ou atendimento (vinho) |
| 4 | Horário fechado (claro) |

**Como o paciente escolhe?** No formulário “Solicite seu atendimento” aparece o calendário do mês, em que só os dias com horário aberto podem ser tocados, com os horários de manhã, tarde e noite. Quem não achar horário bom ainda pode informar o **turno**. No topo do site aparece **Próximo horário livre**, com o primeiro horário aberto dos próximos 3 meses; ao tocar nele, o pedido abre com esse horário já escolhido. Se não houver horário aberto, essa linha não aparece. Os botões **Agendar horário** (topo) e **Agendar horário** (barra de baixo, no celular) abrem o mesmo formulário numa janela. O pedido com horário diz ao paciente que o horário fica **reservado, mas ainda não é uma confirmação**. Se alguém reservar o mesmo horário antes, o site avisa e pede para escolher outro.

![Calendário no site](img/doc-site-calendario.png "maxW=420 maxH=420")

*Figura – Calendário do site. A tela é real.*

**Confirmar um pedido com horário:** em **Solicitações**, o cartão mostra o **Horário** escolhido. Clique em **Confirmar e enviar acesso**: a janela já vem com a data e a hora; preencha o **Deslocamento (R$)** (valor a combinar) e confirme. O pagamento por Pix só vem depois, e é sempre conferido por você.

![Solicitação com horário](img/doc-painel-solicitacao.png "maxW=620 maxH=330")

*Figura – Solicitação com horário escolhido, aguardando confirmação. Dados de exemplo (pessoa fictícia); a tela é real.*

### Confirmar e enviar acesso

> [!NOTE]
> **Desde a versão 38.1** cada pedido mostra se a pessoa já é paciente: **✓ Já é paciente e tem acesso à Área do Paciente**, **Já é paciente · ainda sem acesso à Área do Paciente** ou **Paciente novo · ainda não cadastrado**. O sistema reconhece o cadastro pelo WhatsApp, mesmo se o número veio com ou sem o 55 ou o 9. Para quem já tem acesso, o botão se chama **Confirmar atendimento**: confirma o pedido e abre o WhatsApp com o endereço da Área do Paciente, sem gerar convite novo.

**O que é?** Um botão na solicitação que transforma o pedido em atendimento confirmado e dá ao paciente o acesso à Área do Paciente, num clique só.

**Onde encontrar?** Em cada solicitação **Aguardando confirmação** ou **Em contato** (aba **Precisam de resposta**). Quando o pedido já está **Confirmado** e o paciente ainda não criou a senha, o botão aparece como **Enviar acesso** (aba **Confirmados**). Ele some quando o pedido está confirmado e o paciente já tem senha.

![Confirmar e enviar acesso](img/doc-painel-acesso.png "maxW=420 maxH=560")

*Figura – Janela Confirmar pedido, aberta pelo botão Confirmar e enviar acesso. Dados de exemplo (pessoa fictícia); a tela é real.*

**Como utilizar?**

1. Clique em **Confirmar e enviar acesso**. Abre a janela **Confirmar pedido**.
2. Confira a **data e hora**: vem preenchida quando o paciente escolheu um horário; se o pedido veio só com turno, preencha.
3. Digite o **Deslocamento (R$)** combinado com o paciente (o campo vem vazio, marcado “A combinar”; em branco = sem deslocamento) e as **Anotações**.
4. Leia o quadro **O que vai acontecer** e clique em **Confirmar e abrir o WhatsApp**.
5. O WhatsApp abre com a mensagem pronta. Confira e envie.

**O que acontece?**

- Se a pessoa ainda não é paciente, a **ficha é criada** com nome, WhatsApp, endereço e bairro do pedido. Se já é paciente (mesmo com o número com ou sem 55), usa a ficha que existe.
- O pedido fica **Confirmado** e as **cobranças** (atendimento e deslocamento) aparecem no Financeiro do paciente.
- Se o paciente ainda não tem senha, é gerado o **convite** (vale 48 horas e só pode ser usado uma vez), e o link vai na mensagem. Se já tem senha, a mensagem leva o endereço da Área do Paciente.
- A mensagem traz serviço, data e hora, deslocamento e o valor total a pagar por Pix.

**Cuidados importantes**

- O botão só **abre** o WhatsApp: quem envia a mensagem é você.
- Se o horário já tiver sido ocupado por outro pedido (ou não estiver aberto em Meus horários), o aviso aparece na própria janela e nada é enviado.
- Sem data e hora, a janela avisa e nada muda.
- Se o navegador bloquear a janela do WhatsApp, aparece a mensagem para você copiar e enviar.

**O que o paciente recebe.** Quando o paciente tem cadastro (Área do Paciente), tudo sobre o agendamento dele aparece em **Minhas solicitações**: o horário reservado e até quando ele fica guardado, a confirmação com data, hora e deslocamento, e um registro de cada mudança (reserva, confirmação, remarcação, expiração, cancelamento). Um paciente nunca vê o agendamento de outro. Quem pede pelo site sem cadastro recebe a resposta pelo WhatsApp: ao clicar em **WhatsApp** na solicitação, a mensagem já vai pronta com o horário e, depois de confirmado, com o deslocamento.

**Agendar pela Área do Paciente.** Na aba **Agendar**, os horários abertos aparecem primeiro, agrupados por dia, como botões (**Ver mais dias** mostra o restante). Ao tocar num horário, ele fica reservado e vale a mesma regra do site: ninguém mais consegue pedir aquele horário. Quem prefere tocar em **Prefiro informar data e turno** vê os campos de data e turno. Para sessão de pacote, só aparecem horários dentro da validade.

![Paciente vê a confirmação](img/doc-paciente-solicitacao.png "maxW=620 maxH=300")

*Figura – Área do Paciente: solicitação confirmada, com deslocamento e registro das mudanças. Dados de exemplo (pessoa fictícia); a tela é real.*

**Pagamento depois da confirmação.** Ao salvar um pedido como **Confirmado**, o sistema gera, na área do paciente, a cobrança do atendimento e, se houver, uma cobrança separada do **deslocamento**. Antes da confirmação, o paciente vê o valor como “Aguardando confirmação” e **não consegue** enviar comprovante. Depois, ele paga pelo Pix (chave copia e cola), anexa o comprovante em **Financeiro** e o pedido mostra, no seu painel, “Pagamento: … (comprovante enviado, conferir)” com o botão **Conferir comprovante**. Nada fica como pago sem você conferir.

> [!WARNING]
> **Pedido feito pelo site, sem cadastro**
>
> A cobrança só aparece para o paciente se ele tiver cadastro com o **mesmo WhatsApp** do pedido (com ou sem o 55). Se não tiver, o pedido mostra um aviso: clique em **Enviar acesso**. A ficha e a cobrança são criadas na hora, e o convite da Área do Paciente vai na mensagem.
>
> Por segurança, um pedido feito pelo site **não entra sozinho** na Área do Paciente, mesmo que o número já seja de um paciente: qualquer pessoa pode digitar um número no site. Ele passa para a ficha quando você **confirma** ou **conclui** o pedido (ou quando cadastra o paciente).

| Regra | O que acontece |
|---|---|
| Dois pacientes no mesmo horário | O sistema não permite, mesmo com pedidos ao mesmo tempo. |
| Reserva sem resposta | Passado o prazo, o pedido vira Cancelado e o horário volta a ficar livre no site. |
| Horário no passado ou perto demais | Não aparece e não pode ser reservado. |

# 7. Pagamentos e Pix

> [!WARNING]
> **Leia antes de usar o Financeiro**
>
> **O sistema não recebe nem confirma pagamento sozinho.** O paciente paga pelo aplicativo do banco dele. A confirmação é **sempre manual**: só você, depois de ver o dinheiro na sua conta, marca como pago.
>
> **O comprovante enviado pelo paciente NÃO é prova de pagamento.** É apenas um arquivo para ajudar na conferência. Comprovantes podem ser errados, antigos ou falsos. Sempre confira no extrato do seu banco.
>
> Este manual **não reproduz** chaves Pix, senhas ou códigos reais.

## 7.1 Conceitos do Financeiro

| Situação (como aparece) | Significado | O que fazer |
|---|---|---|
| A receber (pendente) | Cobrança lançada, ainda sem pagamento confirmado. | Cobrar e, ao receber, usar **Receber**. |
| Conferir (comprovante enviado) | O paciente anexou um comprovante. | Abrir o comprovante, comparar com seu extrato e usar **Conferir** → confirmar. |
| Pago | Você confirmou o recebimento. | Nada. (Pode reverter em ⋯ → marcar pendente, se errou.) |
| No pacote (incluído no pacote) | Sessão coberta por pacote já lançado. | Nada: a cobrança está no lançamento do pacote. |
| Sem registro | Registro antigo, sem situação de pagamento. | Revisar se necessário. |
| Cancelado | Cobrança cancelada. | Nada. |

## 7.2 Cadastrar a chave Pix

### Chave Pix para cobranças

**O que é?** Sua chave Pix cadastrada no sistema. Ela é usada para gerar o código “copia e cola” e é mostrada ao paciente na Área do Paciente.

**Onde encontrar?** Menu **Financeiro**, botão **Cadastrar chave Pix** (depois de cadastrada, mostra **Chave Pix ✓**).

**Como utilizar?**

1. Escolha o **Tipo da chave** (Celular, CPF, CNPJ, E-mail ou Chave aleatória).
2. Digite a **Chave** e o **Nome do recebedor**.
3. Clique em **Salvar chave**.

**O que acontece depois?** O paciente cadastrado passa a ver a chave em “Como pagar com Pix”, na Área do Paciente.

**Cuidados importantes**

- Confira a chave duas vezes: uma chave errada leva o dinheiro para outra pessoa.
- A chave fica visível para pacientes que têm acesso à Área do Paciente. Use uma chave que você aceita compartilhar.

## 7.3 Cobrar, conferir e receber

### Novo lançamento

**O que é?** Cria uma cobrança para o paciente. Você escolhe **o que está cobrando** e a descrição e o valor já vêm preenchidos com os preços do site; dá para mudar.

**Onde encontrar?** Financeiro → **+ Novo lançamento**; ficha do paciente → **Novo lançamento (cobrar)**; ou, na solicitação, menu **⋯** → **Nova cobrança para este paciente** (já vem com o serviço do pedido).

**Como utilizar?**

1. Escolha o **Paciente**.
2. Em **O que você está cobrando?**, toque numa opção:
   - **Relaxamento Terapêutico (R$ 50)**, **Alívio e Recuperação (R$ 75)** ou **Recuperação Integrada (R$ 100)**: uma sessão; descrição e valor do site já preenchidos.
   - **Pacote de sessões**: informe a **Quantidade de sessões** e o **Serviço do pacote**. O valor é calculado (ex.: 4 × R$ 75 = R$ 300). Se der desconto, é só mudar o valor. Para pacotes pedidos pelo site, a cobrança já é criada ao confirmar a solicitação (7.4).
   - **Deslocamento**: é a combinar, então o valor vem vazio; digite o que combinou com o paciente.
   - **Outro valor**: cobrança avulsa; escreva a descrição e o valor.
   - **Lançar também no histórico de atendimentos** (aparece quando há uma sessão marcada): já vem marcado, com a data de hoje. O atendimento entra na ficha do paciente (aba Histórico e contagem de atendimentos), ligado a esta cobrança: receber num lugar marca pago no outro. Desmarque se o atendimento ainda vai ser registrado de outro jeito (por exemplo, pedido do site que você vai concluir).
   - **Combinar (uma cobrança só):** toque em mais de um quadrinho, por exemplo **Relaxamento Terapêutico** + **Deslocamento**. Aparece **Valor de cada parte**: confira o da sessão e digite o do deslocamento. O **Total** é somado sozinho e a descrição mostra cada parte. O paciente paga tudo num Pix só. Tocar de novo num quadrinho desmarca (para cobrar só o deslocamento, desmarque a sessão). **Pacote de sessões** é sempre cobrado sozinho.
3. Confira a **Descrição** (é o que o paciente vê) e o **Valor**. Pode mudar os dois.
4. Se já recebeu, marque **Já foi pago** e a forma de pagamento.
5. Clique em **Salvar lançamento**.

**O que acontece depois?** A cobrança aparece no Financeiro como “A receber” e na Área do Paciente, com o Pix para pagar e o envio do comprovante. Em **Pacote de sessões**, o pacote também é criado na ficha (aba Pacotes) e as sessões ficam disponíveis depois que você confirmar o pagamento.

**Cuidados importantes**

- Ao confirmar um pedido do site, a cobrança do atendimento (e do deslocamento) é criada **sozinha**. Não lance de novo: use o Novo lançamento para cobranças extras. Na Área do Paciente essas duas aparecem juntas, com **um total e um Pix só**.
- Trocar de opção atualiza a descrição e o valor sugeridos.

![Novo lançamento](img/doc-novo-lancamento.png "maxW=420 maxH=700")

*Figura – Novo lançamento com a opção Pacote de sessões. Dados de exemplo (pessoa fictícia); a tela é real.*

![Novo lançamento combinado](img/doc-novo-lancamento-combinado.png "maxW=420 maxH=700")

*Figura – Sessão + deslocamento numa cobrança só (total somado). Dados fictícios.*

### Planilha do Financeiro

**O que é?** Uma planilha com os lançamentos de um mês (ou todos), com os totais no fim. Serve para a contabilidade e para conferir o mês.

**Onde encontrar?** Financeiro → botão **Planilha** (no topo).

**Como utilizar?**

1. Escolha o **Período** (o mês atual já vem marcado) e clique em **Baixar planilha**.
2. Confirme o aviso de dados pessoais. O arquivo se chama financeiro-yasmim-AAAA-MM.csv.
3. Cada linha traz data, paciente, descrição, atendimento, sessões, valor, situação, forma de pagamento, data da última atualização e motivo (quando há recusa). No fim aparecem **Total pago**, **Total a receber** e **Total em conferência**.

**Cuidados importantes**

- O mês é o da criação do lançamento.
- Se o mês não tiver lançamentos, o painel avisa e não baixa arquivo vazio.

### Gerar cobrança Pix (copia e cola)

**O que é?** Gera um código Pix “copia e cola” com o valor informado, usando sua chave.

**Onde encontrar?** Ficha do paciente → **Contato e acesso** → **Cobrança via Pix**.

**Como utilizar?**

1. Confirme o **Valor da cobrança (R$)** (o sistema sugere o valor em aberto).
2. Gere o código.
3. Use **Copiar** ou envie pelo **WhatsApp**.

**O que acontece depois?** O paciente paga no aplicativo do banco. **Nada muda no sistema** até você ou o paciente registrar o pagamento/comprovante e você confirmar.

**Cuidados importantes**

- Confira o valor antes de enviar.
- Gerar o código **não** cria lançamento nem marca pagamento.

**Na Área do paciente (versão 33):** o paciente não precisa mais deste código enviado por você. Em **Financeiro**, cada pagamento em aberto já mostra **Copiar código Pix** (com o valor certo) e o **QR code**. No cartão do pacote, o código leva o total do pacote + deslocamento. Cada código leva o identificador **YA + número da cobrança**, que alguns bancos mostram no extrato e ajuda a achar o pagamento. O paciente continua anexando o comprovante e você confere como sempre.

### Conferir comprovante e confirmar recebimento

**O que é?** O momento em que você decide se o pagamento foi realmente recebido.

**Onde encontrar?** Financeiro, linhas com situação **Conferir** (botão **Conferir**); na ficha do paciente, aba **Financeiro** (mesmo botão) ou aba **Pacotes** (botão **Conferir comprovante**); ou lançamentos **A receber** (botão **Receber**).

**Como utilizar?**

1. Clique em **Conferir**. Abra o comprovante com **Abrir** (ou **Baixar**).
2. Compare **valor, data e nome** com o extrato do seu banco. Se o comprovante pagar mais de uma cobrança (por exemplo, pacote + deslocamento), a janela mostra a lista e o total.
3. Comprovante enviado pelo paciente: se estiver certo, clique em **Aprovar pagamento** (fica aprovado na hora). Se não estiver, clique em **Recusar comprovante** e escreva o motivo, que o paciente vê (fica recusado e volta a receber). Desde a V37 os dois botões ficam direto na janela do lançamento.
4. Comprovante anexado por você ou pagamento sem comprovante: informe a **Forma de pagamento** e clique em **Confirmar pagamento**.
5. Se não receber, não confirme: entre em contato com o paciente.

**O que acontece depois?** O lançamento fica **Pago**, o Início atualiza “Recebido” e, se for pacote, o pacote passa a poder ser usado pelo paciente. Tudo se atualiza junto: Financeiro geral, ficha do paciente (Financeiro e Pacotes) e a Área do paciente.

**Cuidados importantes**

- Nunca confirme só pelo comprovante.
- Se confirmou por engano, use o menu **⋯** → marcar como pendente.

![Financeiro](img/a08_financeiro.png "maxW=620 maxH=400")

*Figura – Financeiro. Dados de exemplo (pessoas fictícias); a tela é real.*

| Nº | O que é |
|---|---|
| 1 | Cadastrar/ver a chave Pix |
| 2 | Novo lançamento manual |
| 3 | Indicadores: A receber, Para conferir, Recebido no mês, Total recebido |
| 4 | Filtros por situação |
| 5 | Busca |
| 6 | Ação principal da linha (Conferir / Receber / Detalhes) |
| 7 | Menu ⋯: detalhes, anexar comprovante, cancelar, apagar |

![Conferir comprovante](img/a09_conferir.png "maxW=620 maxH=400")

*Figura – Conferir comprovante. Dados de exemplo (pessoas fictícias); a tela é real.*

### Anexar comprovante e apagar lançamentos

**O que é?** Você pode anexar um comprovante em nome do paciente e excluir lançamentos incorretos.

**Onde encontrar?** Financeiro → menu **⋯** da linha (**detalhes**, **anexar comprovante**, **abrir ficha**, **marcar pendente**, **cancelar**, **apagar**).

**Como utilizar?**

1. Para anexar: ⋯ → anexar comprovante e escolha foto, print (JPG, PNG ou WebP) ou PDF. Fotos e prints grandes do celular são reduzidos sozinhos antes do envio; só PDF acima de 900 KB é recusado (nesse caso, use um print).
2. Para apagar: ⋯ → apagar e confirme.

**Cuidados importantes**

- Lançamento “No pacote” criado automaticamente **não pode ser apagado** isoladamente; e lançamento de pacote **ativo** também não. O sistema avisa.
- Apagar um lançamento **pago** exige confirmação extra.
- Comprovantes enviados antes da versão 26 podem não abrir; o sistema pede para anexar novamente.

**Se apresentar problema:** se o comprovante abrir em branco ou der erro, peça ao paciente para reenviar (capítulo 13).

## 7.4 Pacotes de sessões

Desde a versão 30, o paciente pode pedir um pacote direto pelo site ou pela Área do paciente. O pacote só nasce quando você confirma a solicitação, e só passa a valer quando você confirma o pagamento. O atendimento avulso continua igual.

| Atendimento | Avulso | Essencial (4 sessões, 45 dias) | Equilíbrio (8 sessões, 90 dias) | Completo (12 sessões, 120 dias) |
|---|---|---|---|---|
| Relaxamento Terapêutico | R$ 50 | R$ 160 | R$ 320 | R$ 480 |
| Alívio e Recuperação | R$ 75 | R$ 260 | R$ 520 | R$ 780 |
| Recuperação Integrada | R$ 100 | R$ 320 | R$ 640 | R$ 960 |

Desde a versão 59 (pedido da Yasmim), a sessão avulsa custa R$ 50 (Relaxamento), R$ 75 (Alívio) e R$ 100 (Integrada). Nos pacotes, cada sessão sai R$ 10 mais barata no Relaxamento (R$ 40) e no Alívio (R$ 65) e R$ 20 mais barata na Integrada (R$ 80). Pedidos e pacotes feitos antes guardam o preço da época.

> [!WARNING]
> Se algum preço de pacote já tiver sido mudado no painel (Catálogo de pacotes), o valor do painel continua valendo. Confira o catálogo no painel e, se preciso, digite os valores desta tabela.

Regras mostradas ao paciente: deslocamento à parte; pagamento integral por Pix antes da 1ª sessão; cancelamento com menos de 12h conta como sessão usada; o pacote é pessoal e de um só atendimento; na desistência, devolve-se o valor pago menos as sessões usadas pelo preço avulso.

![Seção Pacotes do site](img/v30-site-pacotes.png "maxW=520 maxH=420")
*Figura: seção Pacotes do site, com abas por atendimento e o Equilíbrio em destaque.*

### Confirmar uma solicitação de pacote

**O que é?** A solicitação mostra “Pacote solicitado: Equilíbrio · 8 sessões · R$ 520”. Ao confirmar, o sistema cria o pacote, a cobrança do pacote, a cobrança do deslocamento da 1ª sessão e reserva essa sessão.

**Como utilizar?**

1. Abra a solicitação em **Solicitações**.
2. Informe o **deslocamento** e clique em **Confirmar**. Clicar duas vezes não duplica nada.
3. Use o botão **WhatsApp** da solicitação: a mensagem já traz o pacote, a data, o deslocamento, o total a pagar, a chave Pix e, se o paciente não tiver conta, o convite para a Área do paciente.
4. Quando o comprovante chegar, aprove ou recuse em **Financeiro** (um único comprovante pode pagar o pacote e o deslocamento). Ao aprovar, o pacote fica **Ativo** e a validade começa a contar.

> [!WARNING]
> **Pagamento pendente na véspera**
>
> Se faltar 24h para a 1ª sessão e o pagamento não estiver confirmado, aparece o alerta “Pagamento pendente para a sessão de amanhã” em **Início**. O sistema não cancela sozinho: você decide manter ou cancelar.

### Acompanhar e agir sobre um pacote

**Onde encontrar?** Na aba **Pacotes** do menu (todos os pacotes, com filtro e busca) e na ficha do paciente, aba **Pacotes**.

![Aba Pacotes do painel](img/v30-painel-pacotes.png "maxW=480 maxH=360")
*Figura: aba Pacotes do painel, com a lista e o catálogo de preços.*

![Pacote na ficha do paciente](img/v30-ficha-pacote.png "maxW=480 maxH=300")
*Figura: pacote ativo na ficha do paciente, com saldo e validade.*

Cada pacote mostra a situação, a barra de sessões usadas, o saldo e a validade. Desde a V45, dois quadros grandes dizem **quantas sessões faltam** (contando as já agendadas) e **em quantos dias o pacote vence** (amarelo quando faltam 7 dias ou menos, vermelho quando venceu). A aba **Pacotes** mostra o mesmo em cada linha, e o **Início** avisa os pacotes que vencem em até 7 dias. No menu **⋯** do pacote:

- **Prorrogar +15 dias**: só uma vez por pacote, ativo ou vencido. Fica no histórico.
- **Encerrar com devolução**: mostra o cálculo antes de confirmar (valor pago − sessões usadas × preço avulso, nunca menos que R$ 0), registra a devolução e libera os horários reservados. O Pix da devolução é feito por você, fora do sistema.
- **Cancelar**: só antes do pagamento. Cancela o pacote e as cobranças e libera o horário.

O saldo é o mesmo no cartão do pacote, no resumo da ficha (“Saldo de pacotes”) e na Área do paciente: sessões do pacote − usadas − agendadas. O resumo soma os pacotes em andamento e avisa quantas sessões ainda aguardam pagamento. Os atendimentos aparecem pelo nome comercial (Relaxamento Terapêutico, Alívio e Recuperação, Recuperação Integrada), com as técnicas numa linha menor abaixo; os dados gravados não mudaram. O saldo é calculado sozinho: sessão concluída, falta ou cancelamento do paciente com menos de 12h usam uma sessão; cancelamento com 12h ou mais, recusa sua ou pedido expirado devolvem a sessão. Com saldo zero o pacote fica **Concluído**; quando a validade passa, fica **Vencido** e não aceita novos pedidos (as sessões já confirmadas continuam). O paciente recebe um aviso 7 dias antes de vencer e outro para renovar quando usa a penúltima sessão.

### Mudar preços, sessões ou validade dos pacotes

Na aba **Pacotes**, em **Catálogo de pacotes**, altere preço, número de sessões, validade ou desative um pacote, e clique em **Salvar catálogo**. A economia é recalculada na hora. A mudança vale para os próximos pedidos; quem já pediu mantém o que escolheu (o pedido guarda uma cópia do pacote).

### Fluxo completo

O passo a passo P1 a P11 e as situações do pacote, da solicitação, da cobrança e da sessão estão em **docs/fluxo-pacotes.md**.

![Fluxo do pacote](img/fluxo-p1-p11.png "maxW=460 maxH=640")
*Figura: fluxo do pacote, do pedido ao fim.*

![Situações do pacote](img/fluxo-pacote.png "maxW=480 maxH=380")
*Figura: situações do pacote.*

### O que o paciente vê

Na Área do paciente, em **Meus pacotes**, o paciente vê a situação, as sessões usadas e agendadas, o saldo e a validade. Enquanto o pacote espera pagamento, aparece “Total a pagar agora” e o botão **Pagar com Pix e enviar comprovante**. No Financeiro, o pacote e o deslocamento da 1ª sessão formam um cartão só, “Total a pagar: R$ X (pacote + deslocamento)”, com um único botão de comprovante; enquanto a Yasmim confere, o cartão não oferece um segundo envio. **Cancelar pacote** fica no menu **⋯** do cartão (só antes do pagamento, com confirmação). Com o pacote ativo, ele usa **Agendar próxima sessão**; perto do fim, **Renovar pacote** já abre o pedido do mesmo pacote. Desde a V45, a paciente vê no começo da Área do Paciente (quadro **Meu pacote**) e em **Meus pacotes**: “Faltam X sessões” e “Vence em X dias”, com a data, e um botão para agendar a próxima sessão.

![Meus pacotes na Área do paciente](img/v30-paciente-pacotes.png "maxW=220 maxH=560")
*Figura: Meus pacotes no celular, com pacote aguardando pagamento.*

## 7.5 Cópia de segurança e comprovantes

### Cópia de segurança

**O que é?** Um arquivo com todos os dados do sistema, que fica com você, fora do Cloudflare. Se algo der muito errado (exclusão por engano, problema na conta), os dados podem ser recolocados a partir dele.

**Onde encontrar?** Financeiro → botão **Cópia de segurança** (no topo). Quando a última cópia tem mais de 30 dias, ou nunca foi feita, o botão mostra **⚠**.

**Como utilizar?**

1. Clique em **Baixar cópia dos dados**. O arquivo se chama copia-yasmim-AAAA-MM-DD.json.
2. Em **Comprovantes**, escolha o mês e clique em **Baixar comprovantes do mês** (um arquivo por mês, com as imagens e PDFs).
3. Guarde os arquivos num lugar seu e seguro: pendrive ou nuvem pessoal com senha.

**Cuidados importantes**

- Faça uma vez por mês. Os comprovantes de cada mês só precisam ser baixados uma vez, depois que o mês acaba.
- Os arquivos têm dados pessoais e de saúde dos pacientes: **não envie por WhatsApp nem por e-mail** e não deixe em computador compartilhado.
- A cópia não leva senhas, acessos dos pacientes nem chaves internas. Depois de uma restauração, envie um novo convite de acesso para cada paciente.
- Restaurar é um trabalho técnico (num banco novo, com a ferramenta do projeto). Não tente fazer sozinha: chame o suporte técnico.
- Desde a versão 68, a restauração funciona também em computador Windows, aceita comprovantes grandes guardados no banco (são gravados em pedaços) e foi ensaiada num banco de teste. As passkeys **não** vão na cópia: depois de uma restauração, cada pessoa cria a passkey de novo (a senha continua valendo após o novo convite).

**Se apresentar problema:** se aparecer “muitas requisições”, aguarde 1 minuto. Se o comprovante vier marcado como ilegível, ele já estava com defeito; peça ao paciente para reenviar.

### Onde ficam os comprovantes

**O que é?** As imagens e PDFs dos comprovantes ocupam espaço. O banco de dados do site tem limite de tamanho, então o sistema pode guardá-los no armazenamento de arquivos do Cloudflare.

**Onde encontrar?** Financeiro → **Cópia de segurança** → **Onde ficam os comprovantes**. Ali aparecem o tamanho do banco e quantos comprovantes estão em cada lugar.

**Como utilizar?**

1. Enquanto o armazenamento de arquivos não estiver ligado, nada muda: os comprovantes continuam dentro do banco.
2. Depois de ligado, os comprovantes novos vão para lá sozinhos.
3. Para levar os antigos, clique em **Mover comprovantes antigos para o armazenamento**. Pode fechar no meio e continuar depois.

**Cuidados importantes**

- Mover não apaga nada que não tenha sido gravado e conferido no armazenamento.
- Para o paciente e para você, nada muda: o comprovante abre do mesmo jeito.

**Se apresentar problema:** se aparecer “O armazenamento de arquivos ainda não foi ligado”, a ligação no Cloudflare ainda não foi feita; chame o suporte técnico.

# 8. Área do paciente

A Área do Paciente é um espaço reservado para quem a Yasmim cadastrou. Desde a versão 29, o site público tem o link **Área do Paciente** no menu e no rodapé. Mesmo assim, só entra quem você cadastrou: o primeiro acesso é pelo convite que você envia (capítulo 4); depois, o paciente entra por esse link ou pelo endereço **/paciente**.

### Como o paciente ativa e entra

**O que é?** Primeiro acesso por convite e depois login com WhatsApp e senha.

**Onde encontrar?** Endereço /paciente.

**Como utilizar?**

1. Você envia o link de convite (ficha → Contato e acesso → Convidar).
2. O paciente abre o link, cria uma **senha com no mínimo 10 caracteres**, confirma e clica em **Ativar meu acesso**.
3. Nas próximas vezes: informa **WhatsApp cadastrado** e **Senha** e clica em **Entrar na minha área**.
4. **Sem senha (passkey):** depois de entrar uma vez, o paciente pode ir em **Perfil → Entrar com digital ou rosto → Criar passkey neste aparelho**. Daí em diante, na tela de entrada, toca em **Entrar com digital ou rosto (passkey)** e confirma com a digital, o rosto ou o PIN do celular. A senha continua valendo. Quando você usa **Redefinir senha** na ficha, ou troca o **WhatsApp** da ficha, as passkeys desse paciente são apagadas também (útil se ele perdeu o celular ou o número passou a ser de outra pessoa).

**Segurança contra conta trocada:** cada passkey abre só a conta de quem a criou. O servidor confere a assinatura do aparelho com a chave daquela pessoa e também a identidade gravada no aparelho na hora em que a passkey foi criada; se qualquer uma não bater, a entrada é recusada. Se duas pessoas usam o mesmo celular, a lista do celular mostra cada uma de um jeito (ex.: “Ana E. · final 6666” e “Ana T. · final 4444”). Depois de entrar, a Área do Paciente mostra **“Você entrou como (nome)”**.

![Passkey na Área do Paciente](img/doc-passkey-paciente.png "maxW=420 maxH=500")

*Figura – Passkey no Perfil da Área do Paciente. Dados fictícios.*

**Cuidados importantes**

- O link vale 48 horas e só funciona uma vez.
- O paciente precisa usar exatamente o WhatsApp que está no cadastro.

![Área do Paciente: acesso](img/p01_login.png "maxW=280 maxH=560")

*Figura – Área do Paciente: acesso. Dados de exemplo (pessoas fictícias); a tela é real.*

**O que o paciente encontra** (menu superior da área): **Visão geral**, **Agendar**, **Meus pacotes**, **Atendimentos**, **Financeiro**, **Meu perfil** e **Sair**.

| Página | O que mostra / permite |
|---|---|
| Visão geral | Sessões disponíveis, pacotes ativos, solicitações pendentes, atendimentos registrados, próximos atendimentos e avisos. |
| Agendar (“Central de agendamento”) | Pedir atendimento: escolher forma de uso (avulso ou pacote), tipo de atendimento, data preferida, turno e observações. Mostra o **valor previsto**. Lista “Minhas solicitações” com status e botão **Solicitar cancelamento** enquanto estiver Novo ou Agendado. |
| Meus pacotes | Pacotes, sessões usadas e restantes. |
| Atendimentos | Histórico de atendimentos realizados. |
| Financeiro | Indicadores **Em aberto**, **Em conferência** e **Já pago**; “Como pagar com Pix” (copiar chave); botões **Anexar comprovante**, Abrir e Baixar. Pacote e deslocamento da 1ª sessão pendentes aparecem num cartão só, “Total a pagar”, com um botão de comprovante que paga os dois. |
| Meu perfil | Editar nome, endereço e bairro; **Alterar senha**. O telefone só é alterado pela Yasmim. |

**Novidades da versão 38 na Área do Paciente**

- **Agendar de novo:** na Visão geral, sem atendimento marcado, aparece o botão **Agendar de novo** seguido do nome do atendimento, que abre o Agendar com o último serviço (ou o pacote em uso) já escolhido.
- **Avaliar:** depois de um atendimento concluído aparece **Como foi seu atendimento?**, com estrelas, comentário e aceite. Com 4 ou 5 estrelas e o link do Google salvo, aparece **Avaliar no Google**.
- **2 pessoas:** no Agendar, **Somos 2 pessoas na mesma casa** (só em sessão avulsa).
- **Lista de espera:** abaixo do Agendar, entrar ou sair da lista.
- A **Ficha de saúde não aparece** para o paciente.

![Área do Paciente: avaliar](img/v38-paciente-avaliar.png "maxW=250 maxH=520")

*Figura – Área do Paciente: cartão de avaliação. Dados de exemplo; a tela é real.*

![Área do Paciente: Visão geral](img/p02_home.png "maxW=250 maxH=420")

*Figura – Área do Paciente: Visão geral. Dados de exemplo (pessoas fictícias); a tela é real.*

![Área do Paciente: Agendar](img/p03_agendar.png "maxW=250 maxH=520")

*Figura – Área do Paciente: Agendar. Dados de exemplo (pessoas fictícias); a tela é real.*

![Área do Paciente: Financeiro](img/p06_fin.png "maxW=250 maxH=520")

*Figura – Área do Paciente: Financeiro. Dados de exemplo (pessoas fictícias); a tela é real.*

> [!NOTE]
> **Cuidados importantes**
>
> Um pedido feito na Área do Paciente **não é um agendamento confirmado**: ele chega em Solicitações como **Novo** e só vale quando você confirma (capítulo 5).
>
> O paciente pode pedir até 5 solicitações por hora.
>
> Usar pacote exige que ele esteja ativo, pago, com sessões restantes e que cubra o serviço.
>
> Comprovante enviado pelo paciente vira **Conferir** no seu Financeiro: ele ainda não é pagamento (capítulo 7).

## 8.1 Orientações de suporte ao paciente

| Situação | O que orientar |
|---|---|
| Esqueci a senha | Não existe “esqueci a senha” automático. A Yasmim faz **Redefinir e enviar novo convite** na ficha e envia o novo link (válido por 24 h). |
| Link de convite não funciona | Pode ter expirado (48 h) ou já ter sido usado. Gerar novo convite. |
| Não consigo entrar | Conferir se o WhatsApp digitado é o cadastrado e a senha (mín. 10 caracteres). Após várias tentativas erradas o acesso é bloqueado por um tempo. |
| Meu pacote não aparece | Conferir na ficha se o pacote está ativo e vinculado ao paciente correto. |
| Enviei o comprovante e continua “Em conferência” | Normal: aguarda a confirmação manual da Yasmim. |
| Quer mudar o telefone | Só a Yasmim altera, na ficha (Editar dados). |

### Etapas, avisos e notificações no celular

**O que é?** Cada pedido mostra ao paciente em que etapa está: **Agendamento solicitado · aguardando confirmação** → **Agendamento confirmado · aguardando pagamento** → **Pagamento enviado · em conferência** → **Pagamento confirmado · aguardando o atendimento** → **Atendimento concluído**. No seu painel, cada solicitação mostra a mesma etapa (“Etapa: …”).

**Avisos.** O sistema escreve um aviso para o paciente cerca de 1 dia antes de cada atendimento confirmado (lembrete), quando você confirma (com o valor a pagar), remarca, cancela, marca “Não compareceu”, conclui, confirma um pagamento, ou quando a reserva expira. Os avisos aparecem em **Visão geral → Últimos avisos**.

**Notificações no celular.** Em **Visão geral**, o paciente pode tocar em **Ativar notificações**. A partir daí, cada aviso também chega no celular dele, mesmo com o site fechado, e tocar abre a Área do Paciente. No iPhone, ele precisa antes adicionar o site à Tela de Início (Compartilhar → Adicionar à Tela de Início) e abrir por lá. Você não precisa fazer nada: as notificações saem sozinhas quando você salva a mudança.

![Avisos na Área do Paciente](img/doc-paciente-avisos.png "maxW=620 maxH=480")

*Figura – Visão geral do paciente com etapas, últimos avisos e notificações. Dados de exemplo (pessoa fictícia); a tela é real.*

> [!NOTE]
> **Privacidade**
>
> A notificação é enviada **vazia** pelos serviços do Google/Apple; o texto só é buscado pelo próprio aparelho do paciente, com a sessão dele. Nenhum dado de saúde é enviado. Se ele sair da conta, o aparelho mostra apenas “Você tem uma novidade na Área do Paciente”.

# 9. Serviços, tratamentos e preços

Os serviços e preços são exibidos no site e usados no formulário e na Área do Paciente.

| Serviço (como aparece no site) | Duração | Preço |
|---|---|---|
| Relaxamento Terapêutico (Massagem relaxante + Ventosaterapia) | 60 min | R$ 50 |
| Alívio e Recuperação (Liberação miofascial + Ventosaterapia) | 60 min | R$ 75 |
| Recuperação Integrada (Ventosa + Liberação + Dry needling; inclui avaliação individual) | 60 min | R$ 100 |

> [!WARNING]
> **Como alterar serviços e preços**
>
> Os **pacotes** (preço, sessões, validade) são editados no painel, em **Pacotes → Catálogo de pacotes** (7.4). Já os **serviços e o preço avulso** não têm tela no painel. Eles estão no código do site (e a tabela de valores da Área do Paciente também). **Qualquer mudança exige intervenção técnica** com novo envio do site ao Cloudflare.
>
> Ao mudar um preço, é preciso alterar o site, o formulário, a Área do Paciente e esta documentação (Manual, Catálogo e Histórico de Versões).

> [!TIP]
> **Pendência de validação profissional**
>
> Um dos serviços cita **Dry needling**. Essa técnica tem regras profissionais específicas no Brasil. Antes de manter, divulgar ou vender, confirme com o conselho profissional e com a situação de registro da Yasmim. O texto do perfil no Google foi, de propósito, escrito sem citar essa técnica.
>
> O site apresenta “Práticas Integrativas”. Quando houver registro profissional (CREFITO), nome, categoria e textos poderão ser atualizados.

## 9.1 Como o site público está organizado

Desde a versão 30, a página inicial segue esta ordem (no formulário, o paciente escolhe **Sessão avulsa** ou **Pacote de sessões**; os campos indicação, origem e observações ficam em **Mais informações (opcional)**):

| Parte | O que mostra |
|---|---|
| Topo | Título “Terapia manual na sua casa, no Recife.”, a linha “Ventosaterapia e liberação miofascial com hora marcada. Sessões de 60 minutos.”, os botões **Agendar horário** e **Conversar no WhatsApp**, a linha de confiança (Atende em todo o Recife · Materiais descartáveis · Horário marcado pelo site) e o **Próximo horário livre** (capítulo 6). |
| Atendimentos | Os 3 serviços com foto, preço, duração, o texto explicativo (no celular, dentro de **Ver detalhes**, desde a V37) e o botão **Agendar este atendimento**, que abre o formulário com o serviço já escolhido. Abaixo, **Descubra qual combina com você**. |
| Pacotes | Abas por atendimento (Relaxamento, Alívio, Integrada) com 3 pacotes cada; o Equilíbrio aparece como “Mais escolhido”. Cada cartão mostra o preço avulso riscado, o preço por sessão, quanto se economiza, a validade e o botão **Agendar este pacote**, que abre o formulário com o pacote escolhido. No celular (V37), os 3 cartões ficam lado a lado para deslizar com o dedo, começando no Equilíbrio, com pontos que mostram qual está na tela. Abaixo, as regras em texto curto (7.4). |
| O atendimento vai até você | Os 3 passos do pedido, as recomendações (roupas leves, região livre) e a base em Macaxeira, Recife - PE. |
| Sobre (V34) | “Quem vai até você”: apresentação da Yasmim, com texto provisório e as iniciais YA no lugar da foto até chegar uma foto real. |
| Solicite seu atendimento | O formulário com o calendário (capítulo 6). |
| Perguntas frequentes (V34) | 10 perguntas abertas por toque (dor, marcas, quantas sessões, quem não pode fazer, deslocamento, horário, pagamento, remarcar, pacotes, preparo). Desde a V37, **Quem não pode fazer?** traz a lista completa de condições que o paciente deve avisar no agendamento (antes ficava em “Informações importantes”, que saiu). |
| Avaliações | Desde a V41, aparece a partir de **1 avaliação aprovada**: um resumo (nota média, quantidade e até 3 comentários recentes) logo abaixo do topo e a seção completa perto do rodapé, com o botão **Avaliar meu atendimento**. Sem avaliação aprovada, nada aparece. Para aparecer, aprove as avaliações no painel em **Avaliações**. Desde a V42, os comentários do resumo do começo não se repetem na seção do fim. |
| Ficou com dúvida? | Desde a V37, o botão **Conversar no WhatsApp** e o e-mail da Yasmim. O formulário de mensagem saiu da página. |
| Rodapé | Contatos, **Área do paciente**, Pacotes, Solicitar atendimento, **Avaliar meu atendimento** e Política de privacidade. |

Desde a V34, no **celular**, a página ficou mais curta: as regras dos pacotes começam recolhidas (um toque abre), os passos ficam mais compactos e a foto decorativa de “O atendimento vai até você” não aparece. Na V37 ela encurtou mais (de cerca de 14 para 11,5 telas): texto dos atendimentos em **Ver detalhes**, pacotes lado a lado, condições dentro das Perguntas frequentes e “Ficou com dúvida?” direto no WhatsApp. No computador os textos continuam abertos.

Também há 3 páginas próprias para o Google, ligadas pelo link “Conheça as técnicas” e pelo rodapé: **/ventosaterapia-recife**, **/liberacao-miofascial-recife** e **/dry-needling-recife**. Cada uma explica a técnica, como é a sessão em casa, em quais atendimentos ela está (com preço) e tem perguntas frequentes e o botão **Agendar horário**, que abre o pedido na página inicial já com o atendimento certo. Mudar o texto dessas páginas exige alteração técnica.

No celular, uma barra fixa embaixo mostra **Agendar horário** e o botão do WhatsApp (ela some enquanto os botões do topo estão na tela). O site fica claro ou escuro conforme a configuração do aparelho de quem visita.

> [!NOTE]
> **Fotos do site**
>
> As fotos são provisórias, de bancos de imagem com licença gratuita para uso comercial (Unsplash e Pexels). A lista está em **docs/CREDITOS-FOTOS.txt**. O ideal é trocá-las por fotos reais da Yasmim atendendo; a troca exige alteração técnica e nova publicação.

# 10. WhatsApp

O WhatsApp é o principal canal de atendimento. O sistema **não envia** mensagens de WhatsApp sozinho (o lembrete automático vai pela Área do Paciente e pela notificação do celular, capítulo 5): ele abre o WhatsApp (Web ou aplicativo) com o texto pronto e **você decide se envia**.

| Onde | O que faz |
|---|---|
| Site: “Prefiro conversar pelo WhatsApp” (topo), “Quero um pacote”, links de WhatsApp do formulário, da mensagem e do rodapé, ícone flutuante (computador) e botão redondo da barra de baixo (celular) | A pessoa abre conversa com o número da Yasmim (“Quero um pacote” já leva a mensagem pronta). Cada clique é contado em “Cliques no WhatsApp”. |
| Solicitações → **WhatsApp** | Abre conversa com o paciente, com mensagem inicial pronta. |
| Solicitações → **Pedir avaliação** | Mensagem convidando a avaliar (só quando Concluído). |
| Ficha → Contato e acesso → **Enviar pelo WhatsApp** | Lembrete de atendimento. |
| Início → Próximos atendimentos → **Lembrar pelo WhatsApp** (ou ⋯ da solicitação confirmada) | Lembrete do atendimento com dia, hora e serviço. |
| Ficha → **Convidar** / **Redefinir** | Envia o link de acesso à Área do Paciente. |
| Financeiro/Pix → **WhatsApp** | Envia o código Pix copia e cola. |
| Indicações → **WhatsApp** | Envia o código de indicação ao paciente. |
| Mensagens → **WhatsApp** | Responde a quem escreveu pelo site. |

> [!NOTE]
> **Cuidados importantes**
>
> Confira o texto e o destinatário antes de enviar.
>
> O WhatsApp precisa estar disponível no aparelho ou no navegador onde você está.
>
> Não envie dados de saúde detalhados por mensagens em grupo ou para número errado.

# 11. Estatísticas

As estatísticas ficam no **Início**, nas partes **Atendimentos e financeiro** e **Seu site e divulgação**. Escolha 7, 30 ou 90 dias. Elas ajudam a entender de onde vêm os pedidos e como está o financeiro.

| Indicador | O que significa | Cuidado na leitura |
|---|---|---|
| Visitantes | Visitas anônimas únicas ao site no período. | Não é número de pessoas nem de pacientes; a mesma pessoa pode voltar. |
| Solicitações | Formulários enviados no período. | Inclui pedidos da Área do Paciente. |
| Cliques no WhatsApp | Quantas vezes botões de WhatsApp foram tocados no site. | Clique não é conversa nem pedido. |
| Conversão visita → solicitação | Percentual de visitas que viraram solicitação. | Com poucos dados, varia muito. |
| Avaliação média | Média das avaliações aprovadas. | Poucas avaliações distorcem a média. |
| Pacientes cadastrados / Pacotes ativos | Totais atuais. | Não dependem do período. |
| Atendimentos no período | Atendimentos registrados na ficha. | Só conta o que foi registrado. |
| Recebido no período / Pendente no período | Valores pagos (pela data em que o pagamento foi confirmado) e ainda não pagos (pela data do lançamento). | Só vale o que foi confirmado manualmente. |
| Recebido por atendimento (média) | Recebido no período ÷ atendimentos no período. | Pacotes pagos de uma vez deixam a média alta no começo. |
| Receita por mês | Últimos 12 meses (recebido e a receber). | Passe o mouse para ver os valores. |
| Recebido por tipo | Pacotes, sessões avulsas e outros. | — |
| Por serviço, turno, bairro, origem e dia da semana | Onde estão os pedidos. | Ajuda a escolher onde divulgar. |
| Origem das visitas e dos pedidos | Instagram, Google, QR code, indicação etc. | Depende de links/QR com marcação. |
| Pacientes para retomar contato | Pacientes sem atendimento há 30 dias ou mais. | Sugestão, não obrigação. |
| Sem resposta há mais de 24 horas | Solicitações novas há mais de 24 horas. | Priorize. |

O Início também traz **Funil**, **Leitura rápida**, **Solicitações recentes**, **Receitas e pendências**, **Avaliações**, **Mensagens** e **Próximos atendimentos**. O antigo **Financeiro estimado** (preços fixos do site) saiu: os valores agora vêm sempre dos lançamentos reais.

> [!NOTE]
> **Cuidados importantes**
>
> Visitas são contagens anônimas: o sistema não mostra quem visitou.
>
> Quando o painel não identifica a origem, aparece “direto/outros”.

# 12. Privacidade e segurança no dia a dia

## 12.1 O que a plataforma protege

- O painel exige usuário, senha e, se ativado, código 2FA.
- Sessão com saída automática após 30 minutos sem uso.
- Verificação anti-robô nos formulários públicos.
- Limite de tentativas de login, de envios e de requisições em rajada (excesso recebe “muitas requisições”; basta aguardar cerca de 1 minuto).
- Arquivos internos do projeto (testes, notas, documentação, backups) não são acessíveis pela internet.
- Cópia de segurança dos dados e dos comprovantes pelo painel (7.5), sem senhas nem chaves internas.
- Senhas de pacientes são guardadas de forma protegida (não legível).
- A Área do Paciente não aparece nos buscadores.

## 12.2 Boas práticas

- Não compartilhe senha do painel, código 2FA ou chave do autenticador, nem em print.
- Use o painel em aparelhos de confiança e clique em **Sair** ao terminar.
- Convites e comprovantes são dados pessoais: não repasse.
- Apague o **CSV** exportado quando não precisar mais.
- Só cadastre o necessário e evite dados clínicos detalhados.
- Atenda pedidos de pacientes sobre seus dados (acesso, correção, exclusão) conforme a política de privacidade.

## 12.3 Política de Privacidade e Termos de Uso

A **Política de Privacidade** (endereço /privacidade, última atualização em 19/12/2026, com a ficha de saúde, a lista de espera e a sessão para 2 pessoas) explica quais dados o site coleta, para que, por quanto tempo e como o paciente exerce seus direitos. O formulário só é enviado com o aceite dela, e a data do aceite fica registrada.

> [!WARNING]
> **Termos de Uso: não existe no sistema**
>
> O site não possui página de **Termos de Uso**. Se desejar, ela pode ser criada. Também é recomendável que um profissional jurídico revise a Política de Privacidade, pois ela não substitui orientação jurídica.

# 13. Problemas comuns e soluções

| Problema | Possível motivo | O que verificar / tentar | Quando chamar o suporte |
|---|---|---|---|
| Não consigo entrar no painel | Usuário/senha incorretos; 2FA com código errado; bloqueio temporário por muitas tentativas. | Digitar novamente; conferir horário do celular (2FA); aguardar alguns minutos. | Se perdeu a senha ou o celular do 2FA. |
| “Não foi possível verificar sua sessão” | Falha de internet ou de conexão com o servidor. | Clicar em **Tentar de novo**; testar outra rede. | Se persistir por horas. |
| O painel pediu login de novo | Sessão expirou (8 h ou 30 min sem uso). | Entrar novamente. | Não precisa. |
| Solicitação não aparece | Formulário não foi enviado; bloqueio anti-robô; duplicidade (10 min). | Pedir ao paciente tentar de novo ou chamar no WhatsApp; atualizar o painel. | Se vários pedidos sumirem. |
| Comprovante abre em branco ou erro | Arquivo antigo (antes da v26) ou muito grande. | Pedir novo envio: foto ou print servem (são reduzidos sozinhos); PDF até 900 KB. | Se acontecer com arquivos novos. |
| Paciente diz que o comprovante não vai | PDF grande demais ou internet instável. | Pedir um print (captura de tela) do comprovante e tentar de novo. | Se acontecer com print. |
| Paciente não consegue ativar o acesso | Link expirado ou já usado; senha curta. | Gerar novo convite; senha com 10+ caracteres. | Se o link novo também falhar. |
| Paciente esqueceu a senha | Não há recuperação automática. | Ficha → **Redefinir e enviar novo convite**. | Não precisa. |
| Não consigo apagar pacote ou lançamento | Há sessões registradas ou o lançamento é automático/ativo. | Arquivar o pacote; ler a mensagem do sistema. | Se a mensagem for “erro”. |
| Pix não foi reconhecido | O sistema nunca reconhece Pix sozinho. | Conferir extrato e usar **Receber**/**Conferir**. | Não é falha. |
| Ícone do site não aparece no Google ou no navegador | Cache do navegador/Google. | Testar em aba anônima; aguardar dias. | Se continuar após uma semana. |
| Mensagem “muitas requisições” | Muitas ações em poucos segundos (ou robô). | Aguardar cerca de 1 minuto e repetir. | Se ocorrer com uso normal e calmo. |
| Paciente não consegue enviar outro comprovante | Limite de 10 envios por hora ou de 5 comprovantes na mesma cobrança. | Aguardar ou conferir os comprovantes já enviados. | Se ocorrer no primeiro envio. |
| Site fora do ar ou erro 500 | Problema no Cloudflare ou no banco de dados. | Atualizar; testar mais tarde. | Imediatamente se persistir. |
| Avaliação não aparece no site | Não foi aprovada. | Avaliações → **Aprovar e publicar**. | Não precisa. |
| Paciente não recebeu o lembrete | Pedido sem ficha ligada; notificações desligadas no celular dele; atendimento confirmado a menos de 26 horas (a confirmação já vale como lembrete). | Ver a linha do lembrete no Início; usar **Lembrar pelo WhatsApp**; pedir que ele ative as notificações na Área do Paciente. | Se “Lembrete automático: 1 dia antes.” continuar a menos de 20 horas do atendimento. |
| Atendimentos não aparecem na agenda do celular | Agenda ainda não atualizou; link trocado ou desligado. | Aguardar algumas horas (Google); conferir **Agenda no celular ✓** no Início; se trocou o link, adicionar o novo. | Se não aparecer em 1 dia. |

# 14. Rotina administrativa

Rotina sugerida, usando apenas recursos que existem hoje.

## 14.1 Diária

- Entrar no painel e ler **O que fazer hoje** e **Próximos atendimentos** (confira os lembretes de amanhã).
- Responder **Solicitações** da aba **Precisam de resposta** (WhatsApp) e confirmar.
- Conferir comprovantes em **Financeiro** (selo vermelho).
- Registrar os atendimentos realizados no dia.
- Clicar em **Sair** ao terminar.

## 14.2 Semanal

- Revisar solicitações paradas em **Novo** ou **Em contato** há mais de 24 h.
- Aprovar ou ocultar **Avaliações** e ler **Mensagens**.
- Conferir pagamentos **A receber**.
- Olhar “Pacientes para retomar contato”.
- Pedir avaliação aos concluídos.

## 14.3 Mensal

- Ver **Receita por mês** e “Recebido por tipo”.
- Revisar pacotes ativos e saldos.
- Apagar CSVs exportados antigos.
- Conferir se o endereço do site e as informações de contato estão corretos.
- Atualizar a documentação se algo mudou.

## 14.4 Teste de validação no ambiente real (pendência)

Como os testes foram feitos em simulação, faça uma vez, com dados de teste, e depois apague:

1. Enviar uma solicitação pelo site e ver se chega em **Solicitações**.
2. Cadastrar paciente, criar pacote, registrar atendimento.
3. Convidar o paciente, ativar a senha e entrar em **/paciente**.
4. Anexar um comprovante pela Área do Paciente e **Conferir** no painel.
5. Marcar como pago e ver o Início atualizar.
6. Aprovar uma avaliação e conferir no site.
7. Testar o login do painel com 2FA (se ligado) e o **Sair**.

# 15. Glossário

| Termo | Significado |
|---|---|
| Painel | Área administrativa em /admin, só para a Yasmim. |
| Área do Paciente | Espaço reservado em /paciente para pacientes cadastrados. |
| Solicitação | Pedido de atendimento feito pelo site ou pela Área do Paciente. |
| Confirmado | Estado que indica data e horário combinados (aparece como “Agendado” nos números e no banco de dados). |
| Meus horários | Tela em que a Yasmim abre os horários que o site pode oferecer. |
| Pacote | Conjunto de sessões compradas juntas. |
| Lançamento | Registro financeiro (cobrança) no sistema. |
| Pix copia e cola | Código de texto que o paciente cola no app do banco para pagar. |
| Comprovante | Arquivo enviado pelo paciente; não prova pagamento. |
| Conferir | Verificar o comprovante contra o seu extrato. |
| 2FA | Segundo código, de aplicativo autenticador, exigido no login. |
| Cloudflare | Serviço onde o site fica hospedado. |
| D1 | Banco de dados do Cloudflare onde ficam os dados do sistema. |
| Turnstile | Verificação anti-robô dos formulários. |
| CSV | Planilha simples exportada das solicitações; contém dados pessoais. |
| QR code | Quadradinho que leva ao site com a marcação da origem. |
| Origem | De onde veio o pedido (Instagram, Google, indicação etc.). |
| LGPD | Lei Geral de Proteção de Dados. |
| Domínio | Endereço próprio do site (ainda não contratado). |
| Sitemap / SEO | Arquivos e ajustes que ajudam o Google a encontrar o site. |

## Resumo das pendências de validação

- Se existir outro pacote chamado “V26.6” em uso, enviá-lo para conferência.
- Testar fluxos completos no ambiente real (Cloudflare/D1).
- Validar regras profissionais sobre **Dry needling** e uso de “Práticas Integrativas” até o registro (CREFITO).
- Revisão jurídica da Política de Privacidade; decidir sobre Termos de Uso.
- Trocar endereços ao comprar o domínio (e atualizar esta documentação).
- Confirmar o status do sitemap no Google Search Console.
- Conferir o novo visual do site (versão 29) no celular e no computador, nos modos claro e escuro.
- Trocar as fotos provisórias por fotos reais da Yasmim e definir os pacotes (quantidade de sessões e desconto) antes de mostrar valores de pacote no site.

