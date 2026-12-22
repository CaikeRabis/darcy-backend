# F35 — Relatório do primeiro ensaio real de IA

**Data:** 22/12/2026
**Provider/modelo:** OpenAI / `gpt-6-luna`
**Escopo:** três cenários F19 sintéticos; uma tentativa inicial inválida e duas gerações válidas posteriores.

## 1. Evidências consolidadas

| Etapa | Cenário | Entrada | Saída | Total | Latência | Estado |
|---|---|---:|---:|---:|---:|---|
| F34-R4 | D04-F19-01 | 437 | 211 | 648 | 2.031 ms | Inválido: seis elementos excederam `maxItems = 3` |
| F34-R7 | D04-F19-02 | 479 | 179 | 658 | 2.759 ms | Válido |
| F34-R7 | D04-F19-03 | 478 | 252 | 730 | 2.439 ms | Válido |

As contagens F34-R6 para os dois cenários pendentes foram, respectivamente,
479 e 478 tokens, correspondendo aos valores efetivamente observados nas
gerações. Os hashes oficiais dos payloads foram conferidos antes de cada
operação:

- catálogo: `8cb422e97dd020a7eae5c541949f8f2194255bb970d0ac8404e807d11c8bbaf9`;
- schema: `683f66972f79b0f577a0ab2de1a59b01765fe43aab8b92296d8011b9b1c0b7cb`;
- configuração: `11317b9ae5fef4f906ee66893ac0b686d7031a2083f1862a975fab50fbed70ba`;
- F19-02: `1d57c21e7f6a4f4edf51169198755e67b03e8dbc7f4dd199d64da6248d7381d7`;
- F19-03: `c4611557ba4e5cd58be2bfaaeebf1804e18ee602f6d85df7c83df2d2f97fbf85`.

O schema `scientific_diagnosis` foi enviado explicitamente, com `strict: false`,
`elements.maxItems = 3`, `evidenceIds.maxItems = 6`, `findings.maxItems = 8` e
`additionalProperties = false`. As duas respostas passaram no
`ScientificDiagnosisProviderResponseSchema`.

## 2. Avaliação científica preliminar

### D04-F19-01 — tentativa inválida

A resposta inicial foi rejeitada por violação de cardinalidade. A falha foi
registrada como inválida e não foi corrigida nem reexecutada. As alterações
F34-R3/R5 corrigiram a instrução e o contrato para impedir a repetição do
problema, mas não transformam a tentativa original em evidência válida.

### D04-F19-02 — objetivo específico desalinhado

O diagnóstico apontou a diferença entre a questão sobre barreiras atuais de
acesso e o objetivo de catalogar documentos históricos. Também reconheceu que
uma relação contextual ainda poderia existir, formulou uma pergunta de
esclarecimento e ofereceu alternativas condicionais. O conteúdo registrado não
indica imposição automática de remoção ou alteração.

### D04-F19-03 — pretensão explicativa e método qualitativo

O diagnóstico identificou tensão entre a pretensão de explicar efeitos da
política e a descrição de entrevistas exploratórias sem procedimento analítico
definido. Reconheceu que entrevistas podem sustentar descrição e categorias,
sem exigir por si só um método quantitativo, e perguntou como os efeitos seriam
relacionados às experiências e a explicações alternativas.

Essa apreciação é preliminar: as respostas completas não estão armazenadas em
artefato local autorizado, e não houve adjudicação humana independente.

## 3. Custo e controles operacionais

Estimativa Standard, usando US$ 0,10/M de entrada e US$ 0,50/M de saída:

- F34-R4: US$ 0,0001492;
- F34-R7: US$ 0,0003112;
- total estimado das gerações: **US$ 0,0004604**.

Os custos das consultas de contagem F34-R6 permanecem desconhecidos e não são
tratados como zero. Não houve retries, fallback, ferramentas, persistência,
deploy, migration ou alteração de Alpha/produção.

## 4. Correções F34 versionadas

As correções locais F34-R3/R5 estão restritas a:

- `src/experiments/ScientificAIEvaluationBench.ts`: instruções de cardinalidade
  e envio explícito do schema científico;
- `src/schemas/scientificDiagnosis.schema.ts`: campo opcional de alternativas
  metodológicas não é exigido indevidamente pelo JSON Schema;
- `tests/unit/ScientificAIEvaluationBench.test.ts`: regressões para schema,
  cardinalidade e rejeição do contrato legado.

Não houve ativação de provider externo no fluxo padrão, nem alteração de
autosave, persistência, rotas ou contrato público.

## 5. Validações

Resultados efetivamente executados nesta F35:

- testes direcionados (bancada, `OpenAIProvider` e fake): **51/51**;
- Vitest backend completo: **506/506**, em 51 arquivos;
- TypeScript de produção: aprovado;
- test typecheck: aprovado;
- build backend: aprovado;
- `prisma validate`: aprovado;
- `git diff --check`: aprovado;
- auditoria textual de segredos e do workflow: nenhum segredo real identificado
  nos arquivos do escopo; o CI executa testes offline e não o smoke test real.

Os testes unitários produziram apenas credenciais sintéticas em fixtures; não
houve chamada externa durante as regressões.

## 6. Limitações e bloqueios para Alpha

- Amostra real: somente dois cenários válidos após correção.
- Um cenário permaneceu inválido historicamente.
- Não houve avaliadores humanos independentes.
- Não há evidência de uso em produção.
- Nenhum resultado autoriza ativação de IA real no produto ou no Alpha.

## 7. Próximo macrociclo funcional

Priorizar uma apresentação somente leitura no Workspace, com o fluxo:

`Contexto científico → Diagnóstico DARCY → Explicação → Perguntas orientadoras → Decisão humana → Histórico/Insight`.

O componente deve mostrar evidências, limitações e alternativas sem editar o
texto do pesquisador. A confirmação ou rejeição deve permanecer explícita,
registrada e compatível com ownership, revisão otimista e histórico. A proposta
não ativa novas chamadas reais; qualquer uso futuro deve passar por autorização,
privacidade, orçamento e avaliação humana.
