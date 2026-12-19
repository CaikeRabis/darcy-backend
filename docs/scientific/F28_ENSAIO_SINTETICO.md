# F28 — Relatório do ensaio sintético

Data do ensaio: 19/12/2026.

## Escopo executado

Foi executado o analisador existente sobre
`tests/fixtures/d04PilotF19.synthetic-evaluations.json`, explicitamente marcado
como `synthetic_test_fixture`. Nenhum participante humano, projeto remoto,
provider externo ou dado real foi utilizado.

Comando:

```text
node scripts/analyze-d04-pilot-f19.mjs \
  tests/fixtures/d04PilotF19.synthetic-evaluations.json
```

## Resultado observado

- Avaliações estruturadas: **3**.
- Cenários cobertos: **3**.
- Identificadores sintéticos distintos: **2**.
- `humanValidationCompleted`: **false**.
- Acurácia: **não calculada**, pois não há referência humana independente.
- Há sinais que exigem revisão: **sim**, conforme divergências/flags da fixture.
- O analisador rejeitou campo pessoal não permitido em teste negativo controlado.

O resultado confirma validação estrutural, agregação de escalas e bloqueio de
campos pessoais. Não representa avaliação humana, não mede eficácia científica
e não permite concluir falsos positivos, falsos negativos ou desempenho do
provider fake.

## Jornada visual e isolamento

A regressão Playwright local reutilizada passou em **4/4** cenários (F20 desktop,
F20 mobile, F22 desktop e F26 desktop). Ela confirmou a navegação existente da
biblioteca, matriz e Insight com fixtures determinísticas; não foi uma sessão
humana nem uma chamada real de IA. Nenhuma alteração persistente foi criada e
nenhum cleanup remoto foi executado.

## Conclusão

O mecanismo está operacionalmente preparado para receber autorização humana,
mas os gates institucional, privacidade, operacional, participantes e avaliação
científica continuam pendentes. O ensaio não autoriza recrutamento ou coleta.
