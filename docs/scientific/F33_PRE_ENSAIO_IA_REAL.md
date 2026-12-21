# F33 — Pré-ensaio de IA real

**Data da verificação:** 21/12/2026

Este documento prepara a decisão humana sobre um primeiro ensaio real. Nenhuma
chamada externa foi executada durante a F33.

## Modelo candidato

O candidato é `gpt-6-luna`, no provider OpenAI, usando a Responses API já
utilizada pelo backend. A documentação oficial confirma Responses, structured
outputs, `reasoning.effort` e limite máximo de saída de 128K tokens:

- [Modelo GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna)
- [Preços da API](https://developers.openai.com/api/docs/pricing)

O SDK instalado (`openai` 7.25.0) aceita o identificador como string, envia
`text.format.type = json_schema`, `max_output_tokens`, `store: false` e propaga
`AbortSignal`. O provider também solicita `maxRetries: 0` para o ensaio.

O identificador legado `gpt-5.6-luna` permanece no default da aplicação e não é
promovido nem alterado por esta tarefa. A disponibilidade do modelo na conta e
os limites da organização continuam pendentes de confirmação autenticada, que
não será feita nesta etapa.

## Preço de referência

Para processamento **Standard**, contexto curto (até 272K tokens), verificado
em 21/12/2026:

| Item | Preço oficial |
|---|---:|
| Entrada | US$ 0,10 / 1M tokens |
| Entrada em cache | US$ 0,01 / 1M tokens |
| Escrita de cache 30m | US$ 0,125 / 1M tokens |
| Saída | US$ 0,50 / 1M tokens |

Não serão usados tools, imagens, áudio, vídeo, background, Batch, Flex, Fast,
processamento regional ou residência especial. Qualquer modalidade diferente
do Standard invalida esta ficha e exige nova precificação. O valor final pode
variar conforme o uso efetivamente medido, cache e regras do provedor.

## Orçamento conservador proposto

Limites por cenário:

- 1 chamada;
- entrada máxima: 4.096 tokens;
- saída máxima: 2.048 tokens;
- concorrência: 1;
- retries: 0;
- fallback: não permitido;
- timeout local: 30 segundos;
- persistência: desativada (`store: false` e nenhum salvamento DARCY).

No preço Standard, o teto nominal para três cenários é aproximadamente
US$ 0,00431 antes de eventuais tarifas adicionais. Para não tratar essa conta
como garantia de cobrança, a ficha reserva **US$ 0,02** como limite operacional
fail-closed. Se a telemetria, a modalidade ou o preço não puderem ser
confirmados, a requisição é bloqueada.

## Cenários selecionados

Os três casos são sintéticos e permanecem no catálogo F19. Hashes SHA-256 do
objeto JSON individual:

| ID | Caso | Hash |
|---|---|---|
| `D04-F19-01` | Alinhamento quantitativo | `1c4d4d2c778aa4ce763760d62c9e7b3813512747e2506c3f9c84435a1d904925` |
| `D04-F19-02` | Objetivo específico desalinhado | `12e449b59e30af06bf3a208daed030c7f4377d1e13766341ffb8547c08fcf99e` |
| `D04-F19-03` | Pergunta explicativa e método qualitativo exploratório | `f41babda57fb302276731ef893307f123701c75d7a3f7fd439e8b1851e939e08` |

Hash do catálogo completo `D04_CENARIOS_SINTETICOS_F19.json`:
`8cb422e97dd020a7eae5c541949f8f2194255bb970d0ac8404e807d11c8bbaf9`.

Não serão enviados dados pessoais, projetos reais, referências privadas ou
conteúdo fora desses três casos.

## Gates

| Gate | Estado |
|---|---|
| Provider OpenAI e modelo exato | PREPARADO — disponibilidade da conta pendente |
| Compatibilidade Responses/structured output | APROVADA por inspeção offline |
| `AbortSignal` e retries zero | APROVADA em código e testes unitários |
| Limites de tokens e orçamento | APROVADA na ficha; bloqueio fail-closed implementado |
| Cenários sintéticos e hashes | APROVADO |
| Persistência e ferramentas externas | BLOQUEADAS por configuração |
| Aprovação humana específica | PENDENTE |
| Chamada real | NÃO EXECUTADA |

## Ficha de autorização humana

Antes de qualquer execução, o responsável deverá confirmar separadamente:

- provider: OpenAI;
- modelo: `gpt-6-luna`;
- conta/projeto de API: identificados administrativamente, sem revelar segredo;
- exatamente os três IDs acima;
- entrada máxima de 4.096 tokens por cenário;
- saída máxima de 2.048 tokens por cenário;
- máximo de 3 chamadas, uma por cenário;
- concorrência 1, retries 0, sem fallback;
- timeout de 30 segundos;
- teto operacional de US$ 0,02;
- `store: false`, sem persistência DARCY e sem ferramentas;
- condições de interrupção por modelo divergente, retry, contrato inválido,
  telemetria ausente, custo incompatível, vazamento ou falha de isolamento.

Esta ficha **não é autorização de execução**. O ensaio somente poderá ocorrer
após manifestação explícita posterior contendo esses limites.

## Parecer F33

**GO para solicitar autorização do primeiro ensaio**, mas **NO-GO para executar
qualquer chamada nesta tarefa**. A infraestrutura local, o contrato, os gates,
os cenários e o orçamento estão preparados; a disponibilidade efetiva na conta
e a autorização humana permanecem pendentes.
