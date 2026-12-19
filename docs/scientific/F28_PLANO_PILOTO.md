# F28 — Plano operacional do piloto científico controlado

Status: preparação local; nenhuma sessão com pesquisador foi iniciada.

## Finalidade e limites

O piloto avaliará experiência de uso, pertinência percebida das perguntas e
preservação da autoria. Não mede acurácia de IA, não certifica publicação,
método ou conclusão e não substitui avaliação institucional, jurídica ou ética.

Serão reutilizados exclusivamente os 12 casos de
`D04_CENARIOS_SINTETICOS_F19.json`. O catálogo não é padrão-ouro: suas
classificações são hipóteses de desenho. O analisador F19 valida apenas a
estrutura e produz agregados; respostas e relatórios de participantes ficam
fora do Git.

## Jornada reproduzível

1. Confirmar ambiente de demonstração isolado, sem Alpha, produção, E2E remoto
   ou provider externo.
2. Selecionar um `scenarioId` F19 e criar somente dados sintéticos descartáveis.
3. Ler o contexto, problema, objetivos, método, resultados e conclusão antes
   de consultar a interpretação preliminar.
4. Consultar biblioteca, afirmação, evidência e as cinco dimensões da revisão.
5. Registrar a percepção na ficha F19/F28 sem nome, contato, IP, localização,
   pesquisa real ou credenciais.
6. Quando aplicável, registrar primeiro a classificação independente e depois
   consultar a orientação do DARCY.
7. Confirmar que nenhuma orientação alterou texto, diagnóstico, avaliação,
   histórico ou versão; a decisão autoral permanece explícita.
8. Executar cleanup somente dos identificadores criados e verificar a ausência.

## Modalidades

- **Usabilidade:** navegação, clareza, acessibilidade, localização da fonte,
  estados de carregamento/erro/vazio e facilidade da jornada; não é validação
  científica.
- **Pertinência científica:** perguntas sobre afirmação, evidência, método,
  limitações e contrapontos, distinguindo informação bibliográfica, registro de
  evidência, interpretação autoral e validação independente.
- **Autoria e confiança:** compreensão de que o DARCY orienta, não substitui a
  interpretação, não confirma publicação e não edita texto sem decisão explícita.

## Classificação independente

Registrar `scenarioId`, área, problema, classificação (`coerente`, `lacuna`,
`tensao`, `contradicao`, `extrapolacao`, `informacao_insuficiente` ou `outro`),
justificativa, orientação observada, concordância/divergência e adjudicação.
Falso positivo, falso negativo e acurácia só podem ser calculados após
referência humana independente definida e adjudicada.

## Dados e análise

O schema aceito pelo analisador F19 é o único formato de coleta. `evaluatorId`
é um código não identificável diretamente. Campos pessoais, tokens, senhas e
contatos são rejeitados. Respostas ausentes são marcadas como `incerto` ou
omitidas conforme a ficha, nunca convertidas em nota neutra.

O relatório agregado contém quantidade de avaliações, cenários cobertos,
distribuição de classificações, medianas/médias, sinais qualitativos,
divergências e casos que exigem revisão. Comentários livres não são publicados
sem revisão de privacidade.

## Ensaio sintético

Usar somente `tests/fixtures/d04PilotF19.synthetic-evaluations.json`, marcado
como `synthetic_test_fixture`:

```text
node scripts/analyze-d04-pilot-f19.mjs \
  tests/fixtures/d04PilotF19.synthetic-evaluations.json \
  /tmp/darcy-f28-synthetic-report.json
```

O resultado esperado é: três avaliações estruturadas, três cenários, nenhum
avaliador real, `humanValidationCompleted: false`, acurácia não calculada e
revisão requerida para sinais incertos. O relatório em `/tmp` é temporário e
deve ser removido após a conferência.

## Gates para sessões humanas

- [ ] **A — Institucional:** necessidade de CEP, autorização ou dispensa
  definida pela instituição competente.
- [ ] **B — Privacidade:** finalidade, base legal, retenção, exclusão,
  responsabilidades e informação aprovadas.
- [ ] **C — Operacional:** ambiente isolado, roteiro e cleanup homologados.
- [ ] **D — Participantes:** critérios, convite, esclarecimento e voluntariedade
  autorizados pela coordenação.
- [ ] **E — Avaliação científica:** classificação independente, referência e
  adjudicação definidas antes da coleta.

Nenhum gate é ultrapassado automaticamente. A Resolução CNS nº 510/2016 e as
orientações de proteção de dados devem ser analisadas pela instituição; este
documento não presume dispensa nem substitui parecer jurídico ou ético.

Antes de qualquer sessão real, a coordenação deve registrar os cinco gates, o
responsável pelo cleanup, o local protegido, o prazo de retenção e a regra de
exclusão. A próxima etapa autorizável é uma sessão humana controlada por vez,
sem dados reais e sem IA real.
