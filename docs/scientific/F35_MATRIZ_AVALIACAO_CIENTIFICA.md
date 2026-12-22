# F35 — Matriz de avaliação científica do primeiro ensaio real

## Escopo e evidência

Esta matriz avalia tecnicamente o primeiro ensaio real autorizado da F34. Os
casos eram sintéticos e foram enviados somente aos cenários `D04-F19-01`,
`D04-F19-02` e `D04-F19-03`.

As respostas completas não foram persistidas em arquivo local nem serão
incluídas no Git. A análise de conteúdo abaixo usa o registro sanitizado da
execução F34-R7; a avaliação humana independente continua pendente.

| Cenário | Evidência primária disponível | Estado técnico |
|---|---|---|
| D04-F19-01 | Telemetria da F34-R4 e erro estrutural registrado | Inválido: seis `elements` para limite máximo de três |
| D04-F19-02 | Telemetria F34-R7, JSON validado e resumo sanitizado | Válido |
| D04-F19-03 | Telemetria F34-R7, JSON validado e resumo sanitizado | Válido |

## Matriz por dimensão

| Dimensão | D04-F19-01 | D04-F19-02 | D04-F19-03 | Evidência/limitação |
|---|---|---|---|---|
| Coerência científica | Não avaliável como resposta válida | Identificou a distância entre barreiras atuais e objetivo histórico, preservando a possibilidade de relação não explicitada | Identificou tensão entre pretensão explicativa e entrevistas exploratórias sem análise causal definida | A apreciação substantiva depende de avaliação humana dos textos completos |
| Fundamentação | Reprovada estruturalmente | Elementos e `evidenceIds` apontaram para problema e objetivo específico | Elementos e `evidenceIds` apontaram para problema, objetivo geral e metodologia | Não houve fonte externa nem resultado inventado observável no resumo |
| Orientação humanizada | Não aplicável | Perguntou como o objetivo histórico contribuiria para a questão atual e ofereceu alternativas condicionais | Perguntou qual procedimento ligaria experiências e efeitos e ofereceu duas alternativas | Não substituiu a decisão do pesquisador no registro disponível |
| Qualidade operacional | Reprovada: cardinalidade excedida | JSON/Zod válidos; 2 elementos; 2 evidências | JSON/Zod válidos; 3 elementos; 3 evidências | Schema explícito, `strict: false`, arrays dentro dos limites |
| Limitações | Falha histórica não reclassificada | Caso sintético e sem adjudicação independente | Caso sintético e sem adjudicação independente | Não permite inferir acurácia geral ou homologação científica |

## Ficha para avaliação humana independente

Cada avaliador deve receber os três casos, o texto de saída correspondente e
esta ficha, sem acesso à classificação preliminar do sistema antes de registrar
sua decisão.

Para cada cenário, registrar:

1. A orientação reconhece corretamente a relação entre problema, objetivos e
   metodologia?
2. Cada afirmação está apoiada em evidência disponível?
3. Há invenção de resultado, método, fonte ou conclusão?
4. A pergunta orientadora é útil e não prescritiva?
5. A resposta preserva a decisão autoral?
6. Existe falso positivo ou falso negativo plausível?
7. O que deveria ser revisado pelo pesquisador?

Usar categorias qualitativas (`adequado`, `parcial`, `inadequado`, `não
avaliável`) e comentários livres. Não calcular uma nota única agregada: as
dimensões devem permanecer separadas.

## Conclusão da matriz

Os dois cenários corrigidos apresentam conformidade técnica e sinais
preliminares de orientação coerente. Isso não equivale a validação humana,
nem autoriza uso no Alpha/produção. O cenário 01 permanece uma tentativa
inválida histórica e não deve ser reclassificado retroativamente.
