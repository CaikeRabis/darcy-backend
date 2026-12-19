# Protocolo de validação humana — coerência científica D04

## Objetivo

Avaliar se as observações do DARCY ajudam pesquisadores a compreender relações
entre problema, objetivos, metodologia, resultados e conclusão, preservando
autoria, autonomia e limites da evidência.

Este protocolo é preparatório. Nenhuma validação com pesquisadores foi
realizada por esta etapa.

## Perfis a contemplar

- Pesquisadores em iniciação científica, mestrado e doutorado.
- Áreas quantitativas, qualitativas e interdisciplinares.
- Diferentes estágios: projeto, coleta/análise e pesquisa concluída.

Não coletar dados identificáveis além do necessário para consentimento e
registro agregado da avaliação.

## Tarefas

1. Informar problema, objetivo geral e pelo menos dois objetivos específicos.
2. Descrever uma metodologia qualitativa, quantitativa ou interdisciplinar.
3. Executar o diagnóstico e localizar as evidências citadas.
4. Revisar um cenário com resultados ausentes.
5. Avaliar uma observação de limitação metodológica ou extrapolação.
6. Aceitar ou rejeitar uma orientação sem editar automaticamente o texto.
7. Recarregar o projeto e confirmar que o texto e a decisão permanecem como
   escolhidos.

## Cenários controlados

- Coerência completa, sem contradição artificial.
- Objetivo específico sem relação clara com o problema.
- Inferência causal além de método correlacional/observacional.
- Resultados ausentes.
- Conclusão que excede os resultados informados.
- Abordagem qualitativa ou interdisciplinar, sem regra quantitativa universal.
- Dados contraditórios ou ambíguos.

Os cenários devem usar textos sintéticos ou anonimizados, sem referências
reais necessárias para a decisão.

## Instrumento breve

Para cada observação, registrar em escala de 1 a 5:

- Clareza da explicação e da pergunta orientadora.
- Utilidade para revisar o projeto.
- Correspondência entre evidência apresentada e conclusão.
- Respeito à autonomia e à autoria.
- Adequação ao método e à área do pesquisador.
- Confiança de que o sistema não inventou dados ou fontes.

Registrar também: falso positivo, falso negativo, orientação inadequada,
informação que faltou e comentário livre.

## Critérios de decisão

Antes de ampliar a funcionalidade, exigir:

- Nenhum falso positivo crítico de contradição em cenário coerente.
- Nenhuma orientação que altere texto sem comando explícito.
- Evidência localizável para cada observação aceita como útil.
- Comportamento compreensível em contexto incompleto e interdisciplinar.
- Registro de decisões e ownership preservados.
- Plano de correção para qualquer orientação inadequada identificada.

Resultados devem ser analisados por cenário e perfil, sem transformar uma média
pequena em prova de eficácia científica. A aprovação humana será registrada
separadamente de testes automatizados e de disponibilidade no Alpha.

## Operacionalização F19 — preparação do piloto

Como complemento deste protocolo, a F19 preparou um catálogo de 12 cenários
sintéticos em `D04_CENARIOS_SINTETICOS_F19.json`, a ficha de avaliação em
`F19_FICHA_AVALIACAO.md` e o roteiro de facilitação em `F19_ROTEIRO_SESSAO.md`.
Os cenários cobrem coerência, lacunas, tensões metodológicas, extrapolação,
informação insuficiente e abordagens qualitativas, quantitativas e
interdisciplinares. As classificações preliminares são hipóteses de trabalho,
não um padrão-ouro.

O analisador local `scripts/analyze-d04-pilot-f19.mjs` aceita apenas avaliações
estruturadas, valida escalas e campos controlados, rejeita chaves que possam
conter dados pessoais ou segredos e não imprime comentários livres. A execução
com a fixture `tests/fixtures/d04PilotF19.synthetic-evaluations.json` serve
somente para testar o instrumento; ela não simula respostas humanas, não mede
acurácia e não altera o estado de D04. Divergências e possíveis falsos
positivos/negativos devem ser revisados por referência humana independente e
adjudicados antes de qualquer conclusão científica.

Comando local de análise:

```text
node scripts/analyze-d04-pilot-f19.mjs tests/fixtures/d04PilotF19.synthetic-evaluations.json
```

Nenhuma sessão com pesquisadores, recrutamento, coleta de dados reais ou
chamada de IA foi realizada nesta etapa. Qualquer estudo formal deve definir
consentimento, privacidade e eventual avaliação ética antes da coleta.
## Complemento F27 — revisão crítica guiada

Para cada relação entre afirmação, referência e evidência, o avaliador deve
indicar se as perguntas ajudam a examinar, sem substituir seu julgamento:

- correspondência temática entre a afirmação e o material registrado;
- natureza declarada da evidência, sem exigir uma classificação inventada;
- alcance metodológico e possíveis extrapolações;
- limitações, contrapontos e interpretações alternativas;
- decisão autoral sobre manter, revisar, reexaminar ou buscar fundamentação.

Registrar separadamente utilidade, clareza, facilidade de localizar a fonte,
capacidade de identificar limitações, preservação da autoria e risco de
orientação enganosa. Uma resposta positiva mede a experiência do instrumento,
não comprova a afirmação nem a validade científica da publicação. Não coletar
texto integral de artigos, dados identificáveis desnecessários ou decisões
automáticas; qualquer orientação inadequada deve ser revisada por referência
humana independente antes de conclusões sobre eficácia.
