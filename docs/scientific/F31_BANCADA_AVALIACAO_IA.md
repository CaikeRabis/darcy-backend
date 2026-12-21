# F31 — Bancada comparativa de IA (offline)

## Finalidade

Esta bancada prepara uma avaliação futura, controlada e comparativa dos
providers científicos. O comando local `npx ts-node
scripts/run-scientific-ai-evaluation-bench.ts` carrega os 12 casos sintéticos
F19 e usa exclusivamente o provider
`e2e-fake`. Ele não persiste diagnósticos, não altera decisões autorais e não
transmite prompts, evidências ou metadados para a rede.

## Arquitetura reutilizada

`ScientificAIEvaluationBench` usa `AIProvider`, `AIGenerationRequest`, o
`ScientificDiagnosisFakeGenerator` e
`ScientificDiagnosisProviderResponseSchema`. Não há segundo cliente de OpenAI
ou Gemini. Respostas malformadas são classificadas como inválidas; não são
convertidas em diagnósticos.

## Controles

- Provider externo é bloqueado por padrão e não há fallback automático.
- A amostra roda sequencialmente (`maxConcurrency: 1`) e possui limite de
  requisições, tokens de saída e timeout por caso.
- O contrato atual não informa tokens usados; por isso custo e teto financeiro
  não são garantidos. O futuro ensaio deve receber preços validados e
  conservadores fora do código.
- O timeout interrompe a espera da bancada, mas o contrato `AIProvider` ainda
  não oferece cancelamento cooperativo; isso deve ser resolvido antes de uma
  avaliação real.
- O relatório contém apenas IDs, status, latência e digest de resposta; a
  avaliação científica humana fica separada e não há pontuação única.
- A autorização futura deve ser temporária, expirar, declarar provider/modelo,
  limitar a amostra e ser aprovada fora do CI. Ela não é ativada nesta F31.

## Casos e lacunas

Os 12 casos F19 cobrem alinhamento, objetivos desalinhados, métodos
qualitativos e quantitativos, resultados ausentes, extrapolação, contradição,
interdisciplinaridade e ambiguidade. Os testes da bancada acrescentam um caso
adversarial com instrução maliciosa embutida em conteúdo bibliográfico, sem
enviá-lo a um provider externo.

Dimensões a observar na futura avaliação: coerência, informação insuficiente,
adequação metodológica, fundamentação, autoria, não invenção, clareza e
segurança. Fake determinístico é somente um teste de integração/contrato; não é
padrão-ouro científico.

## Ensaio real proposto (não autorizado nesta F31)

Após os gates científicos, jurídicos, de privacidade e orçamento, recomenda-se
uma amostra inicial de no máximo três cenários sintéticos por provider/modelo,
uma requisição por vez, sem dados de pesquisadores. O limite deve ser aplicado
por requisições e tokens, com timeout de 30 segundos, sem fallback, sem CI e com
interrupção manual ao primeiro erro de segurança. Se o provider não fornecer
uso de tokens e a fonte de preços não estiver validada, o ensaio não deve ser
considerado financeiramente limitado; deve permanecer bloqueado ou operar com
um limite de chamadas ainda menor mediante autorização explícita.
