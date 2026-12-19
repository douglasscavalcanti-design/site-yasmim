# Fluxo dos pacotes de sessões (versão 30)

Este documento mostra, passo a passo, o caminho de um pacote: do pedido no site até o fim do saldo, a perda de validade ou a devolução. As imagens dos diagramas ficam em `docs/img/fluxo-*.png` e são geradas a partir dos blocos Mermaid abaixo.

Regras que valem para todos os passos:

- Toda mudança de situação é conferida no servidor. Se a mudança não é permitida, a ação é recusada (erro 409) e nada muda.
- Datas e horários seguem o fuso de Recife (America/Recife).
- A validade começa a contar quando a Yasmim confirma o pagamento.
- O pacote é de uma pessoa e de um só atendimento. O deslocamento é cobrado à parte, a cada visita.
- O atendimento avulso continua como antes: R$ 60, R$ 80 ou R$ 120 por sessão (a Recuperação Integrada passou de R$ 100 para R$ 120 na V35).

## 1. Fluxo P1 a P11

```mermaid
flowchart TD
  P1["P1 · Paciente escolhe Avulso ou um pacote<br/>e o horário da 1ª sessão"] --> D{"Yasmim analisa<br/>a solicitação"}
  D -- recusa --> P2b["P2b · Solicitação cancelada<br/>horário liberado, nada cobrado"]
  D -- confirma com deslocamento --> P2["P2 · Pacote Aguardando pagamento<br/>cobrança do pacote + deslocamento<br/>1ª sessão reservada"]
  P2 --> P3["P3 · Paciente envia um comprovante<br/>Em conferência"]
  P2 -- cancelamento antes do pagamento --> P11["P11 · Pacote e cobranças cancelados<br/>horário liberado"]
  P3 --> E{"Yasmim confere"}
  E -- recusa com motivo --> P4b["P4b · Volta a Aguardando pagamento<br/>paciente vê o motivo e reenvia"]
  P4b --> P3
  E -- aprova --> P4a["P4a · Pagamentos confirmados<br/>pacote Ativo, validade começa"]
  P2 -. 24h antes da 1ª sessão sem pagamento .-> P4c["P4c · Alerta em Início<br/>Yasmim decide manter ou cancelar"]
  P4a --> P5["P5 · Paciente pede as próximas sessões<br/>só com saldo e dentro da validade"]
  P5 --> P6["P6 · Sessão concluída, falta<br/>ou cancelamento com menos de 12h<br/>consome 1 sessão"]
  P6 --> P7["P7 · Penúltima sessão usada<br/>aviso para renovar"]
  P7 --> P5
  P6 --> P8{"P8 · Saldo zero ou<br/>validade vencida?"}
  P8 -- saldo zero --> C["Pacote Concluído"]
  P8 -- validade passou --> V["Pacote Vencido"]
  V --> P9["P9 · Prorrogar +15 dias<br/>uma única vez, ativo ou vencido"]
  P9 --> P5
  V --> P10["P10 · Encerrar com devolução<br/>pago − usadas × avulso"]
  P4a -. Yasmim decide .-> P10
  P4a -. Yasmim decide .-> P9
```

![Fluxo P1 a P11](img/fluxo-p1-p11.png "maxW=620 maxH=820")
*Figura: caminho completo de um pacote, do pedido ao fim.*

| Passo | Ação | O que o sistema faz | O painel mostra | O paciente vê | Aviso |
|---|---|---|---|---|---|
| P1 | Paciente escolhe Avulso ou um pacote e o horário da 1ª sessão (site ou Área do paciente). | Cria a solicitação com uma cópia do pacote escolhido e reserva o horário. Não cria pacote nem cobrança. | “Pacote solicitado: Equilíbrio · 8 sessões · R$ 570” em Início e Solicitações. | “Agendamento solicitado · aguardando confirmação”. | Para a Yasmim, como hoje. |
| P2 | Yasmim informa o deslocamento e clica Confirmar. Dois cliques não duplicam nada. | Liga ao paciente pelo WhatsApp (ou cria o cadastro), cria o pacote “Aguardando pagamento”, a cobrança do pacote, a cobrança do deslocamento da 1ª sessão e reserva 1 sessão. | Pacote na ficha, cobranças no Financeiro, botão WhatsApp com mensagem pronta (pacote, data, deslocamento, total, Pix e convite). | “Total a pagar agora” e o botão “Pagar com Pix e enviar comprovante”. | Aviso e notificação. |
| P2b | Yasmim recusa a solicitação. | Solicitação cancelada e horário liberado. Nada é cobrado. | Solicitação em Cancelados. | Aviso com o motivo, se houver. | Aviso e notificação. |
| P3 | Paciente envia o comprovante pelo cartão único “Total a pagar: R$ X (pacote + deslocamento)”. | Um comprovante paga as duas cobranças; enquanto está em conferência, o cartão não aceita um segundo envio. Pacote e cobranças vão para “Em conferência”. | Alerta “Comprovante para conferir”. | “Pagamento enviado · em conferência”. | Para a Yasmim. |
| P4a | Yasmim aprova. | Cobranças pagas, pacote Ativo e validade contada a partir de hoje. | Pacote Ativo com data de vencimento. | “Válido até …” e o botão “Agendar próxima sessão”. | Aviso e notificação. |
| P4b | Yasmim recusa o comprovante, com motivo. | Volta para “Aguardando pagamento”. | Cobrança pendente de novo. | O motivo, e pode reenviar. | Aviso e notificação. |
| P4c | Faltam 24h para a 1ª sessão e o pagamento não foi confirmado. | Nada é cancelado sozinho. | Alerta “Pagamento pendente para a sessão de amanhã”. | — | Para a Yasmim. |
| P5 | Paciente pede a próxima sessão, escolhendo um dos horários livres do calendário (ou “Prefiro informar data e turno”). | Só aceita com pacote Ativo, saldo e data dentro da validade. Dois pedidos ao mesmo tempo não usam o mesmo saldo. Reserva 1 sessão. | “Sessão do pacote (3/8)”. | Saldo atualizado na hora. | Regras atuais. |
| P6 | Yasmim marca Concluído ou Não compareceu, ou o paciente cancela. | Concluído, falta ou cancelamento com menos de 12h consomem a sessão. Cancelamento com 12h ou mais devolve o saldo. | Barra de progresso do pacote. | Aviso antes de cancelar com menos de 12h. | Regras atuais. |
| P7 | A penúltima sessão é usada. | Envia o convite para renovar. | — | “Renove agora e mantenha o mesmo valor”, com botão Renovar pacote. | Aviso e notificação. |
| P8 | Saldo chega a zero ou a validade passa. | Saldo zero: Concluído. Validade passou: Vencido. Sessões já confirmadas continuam; novas são bloqueadas. | Situação do pacote. | “Pacote concluído” ou “Pacote vencido”. | Aviso 7 dias antes de vencer. |
| P9 | Yasmim clica “Prorrogar +15 dias” (pacote ativo ou vencido). | Soma 15 dias à validade, uma única vez, e grava no histórico. | Nova data de vencimento. | Nova data. | Aviso e notificação. |
| P10 | Yasmim clica “Encerrar com devolução”. | Calcula pago − usadas × preço avulso (mínimo R$ 0), mostra o cálculo antes de confirmar, registra a devolução e libera os horários reservados. O Pix da devolução é feito pela Yasmim. | Cálculo e lançamento de devolução. | “Encerrado com devolução” e o valor devolvido. | Aviso e notificação. |
| P11 | Cancelamento antes do pagamento, pela Yasmim ou pelo paciente (menu ⋯ do cartão do pacote, com confirmação). | Pacote e cobranças cancelados, horário liberado. | Pacote Cancelado. | Pacote Cancelado. | Aviso e notificação. |

## 2. Situações da solicitação

Para solicitações de pacote, o servidor só aceita as mudanças abaixo. Solicitações avulsas continuam livres como antes.

```mermaid
stateDiagram-v2
  [*] --> Novo
  Novo --> EmContato
  EmContato --> Novo
  Novo --> Agendado
  EmContato --> Agendado
  Novo --> Cancelado
  EmContato --> Cancelado
  Agendado --> Concluido
  Agendado --> NaoCompareceu
  Agendado --> Cancelado
  Concluido --> [*]
  NaoCompareceu --> [*]
  Cancelado --> [*]
  EmContato: Em contato
  Concluido: Concluído
  NaoCompareceu: Não compareceu
```

![Situações da solicitação](img/fluxo-lead.png "maxW=560 maxH=520")
*Figura: situações permitidas para uma solicitação de pacote.*

## 3. Situações do pacote

```mermaid
stateDiagram-v2
  [*] --> Aguardando
  Aguardando --> Conferencia: comprovante enviado
  Conferencia --> Aguardando: comprovante recusado
  Aguardando --> Ativo: pagamento confirmado
  Conferencia --> Ativo: pagamento confirmado
  Aguardando --> Cancelado
  Conferencia --> Cancelado
  Ativo --> Concluido: saldo zero
  Ativo --> Vencido: validade passou
  Ativo --> Devolucao: encerrar com devolução
  Vencido --> Ativo: prorrogar +15 dias
  Ativo --> Ativo: prorrogar +15 dias
  Vencido --> Concluido: saldo zero
  Vencido --> Devolucao: encerrar com devolução
  Concluido --> [*]
  Cancelado --> [*]
  Devolucao --> [*]
  Aguardando: Aguardando pagamento
  Conferencia: Em conferência
  Concluido: Concluído
  Devolucao: Encerrado com devolução
```

![Situações do pacote](img/fluxo-pacote.png "maxW=600 maxH=620")
*Figura: situações do pacote e o que leva de uma a outra.*

## 4. Situações da cobrança (lançamento)

```mermaid
stateDiagram-v2
  [*] --> Pendente
  Pendente --> Enviado: comprovante enviado
  Pendente --> Pago
  Pendente --> Cancelado
  Enviado --> Pago: aprovado
  Enviado --> Pendente: recusado com motivo
  Enviado --> Cancelado
  Pago --> Devolvido: devolução
  Pago --> Pendente: desfazer, só sem sessão usada
  Cancelado --> [*]
  Devolvido --> [*]
  Enviado: Comprovante enviado
  Devolvido: Devolvido (estornado)
```

![Situações da cobrança](img/fluxo-lancamento.png "maxW=560 maxH=560")
*Figura: situações de uma cobrança no Financeiro.*

## 5. Situações de uma sessão do pacote

```mermaid
stateDiagram-v2
  [*] --> Reservada: pedido aberto ou confirmado
  Reservada --> Consumida: concluída ou falta
  Reservada --> Consumida: paciente cancela com menos de 12h
  Reservada --> Liberada: paciente cancela com 12h ou mais
  Reservada --> Liberada: Yasmim recusa ou cancela
  Reservada --> Liberada: pedido expira sem resposta
  Consumida --> [*]
  Liberada --> [*]
```

![Situações da sessão](img/fluxo-sessao.png "maxW=560 maxH=480")
*Figura: o que acontece com uma sessão do saldo.*

Saldo = sessões do pacote − consumidas − reservadas. Uma sessão liberada volta para o saldo.
