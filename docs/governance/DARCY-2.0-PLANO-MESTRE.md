# DARCY 2.0 — Plano mestre e estado de prontidão

## Propósito

Este é o documento canônico de acompanhamento do produto DARCY 2.0. Ele
consolida os objetivos D01–D13, requisitos complementares da plataforma e o
roadmap sem substituir os registros históricos C01–C05 ou a referência técnica
de infraestrutura. O checklist verificável está em
[DARCY-2.0-CHECKLIST-REQUISITOS.md](DARCY-2.0-CHECKLIST-REQUISITOS.md).

Estados permitidos: `NÃO INICIADO`, `EM DESENVOLVIMENTO`, `IMPLEMENTADO, NÃO
HOMOLOGADO`, `HOMOLOGADO LOCALMENTE`, `DISPONIBILIZADO NO ALPHA`, `VALIDADO COM
USUÁRIOS`, `CONCLUÍDO CONFORME ESCOPO` e `NÃO VERIFICADO` quando a evidência
necessária não está disponível. CI verde não prova publicação ou homologação.

## Fonte das evidências

- Backend de maturação: branch `desenvolvimento/maturacao-darcy`, commit
  `81217037`; Backend CI aprovado.
- Frontend de maturação: branch `desenvolvimento/maturacao-darcy`, commit
  `3e39467`.
- Alpha local: backend `1443d3ce`, frontend `edec1c93`; bytes efetivamente
  publicados ainda não comprovados.
- Fases F01–F11 e ciclos C01–C05: documentação em `docs/governance/` e
  `docs/INFRAESTRUTURA-HOSPEDAGEM.md`.
- Evidências técnicas locais: backend 395/395 na F10, typecheck, build,
  Prisma validate, E2E PostgreSQL sintético A/B/C e testes de concorrência,
  restauração e versões registrados nos ciclos correspondentes.
- F13 local: revisão comentada vertical implementada com diagnóstico persistido,
  observação contextual, decisão autoral idempotente e evento de histórico;
  migration criada, mas não aplicada a nenhum banco persistente. A F14 validou
  a integração em sandbox PostgreSQL descartável e adicionou uma migration
  aditiva para completar o enum do evento de decisão.

## Estado dos objetivos D01–D13

| ID | Objetivo | Estado atual | Evidência principal | Lacuna/ próxima entrega |
|---|---|---|---|---|
| D01 | IA humanizada e escolhas ativas | HOMOLOGADO LOCALMENTE | AIService, chat conversacional, escolhas e testes de contrato | Homologação com pesquisadores e Alpha |
| D02 | Área CNPq e análise metodológica | HOMOLOGADO LOCALMENTE | Taxonomia CNPq, contexto persistido e contratos/testes científicos | Validar cobertura de áreas e uso real |
| D03 | Orientador, Lattes, ORCID e PDF | EM DESENVOLVIMENTO | Exportação PDF frontend existente | Integrações Lattes/ORCID, consentimento e proveniência |
| D04 | Coerência científica | IMPLEMENTADO, NÃO HOMOLOGADO | Diagnóstico científico persistente e contexto autenticado | Homologação metodológica e critérios de qualidade |
| D05 | Referências e normas contextuais | EM DESENVOLVIMENTO | Quick action de referências e instruções de formato | Fontes verificáveis, DOI e regras por gênero |
| D06 | Revisão comentada | IMPLEMENTADO, NÃO HOMOLOGADO | `ScientificReviewService`, rotas autenticadas, card do diagnóstico, testes F13, integração PostgreSQL sintética F14 e integração HTTP F15 | Homologação visual completa, acessibilidade e revisão com pesquisadores |
| D07 | DARCY Insight | HOMOLOGADO TECNICAMENTE LOCALMENTE, NÃO VALIDADO COM PESQUISADORES | `ResumoInsightPanel`, decisões de revisão, testes locais A–G e Playwright desktop/mobile | Validação com pesquisadores e eventual ativação Alpha |
| D08 | Artigos relacionados | IMPLEMENTADO, NÃO HOMOLOGADO | Adaptador Crossref, biblioteca persistida, rotas autenticadas e painel de consulta explícita | Homologação externa, amostragem de relevância e validação com pesquisadores |
| D09 | Registro autoral | HOMOLOGADO LOCALMENTE | Histórico, versões, restauração e concorrência PostgreSQL | Homologação visual completa e ativação Alpha |
| D10 | Memória científica contextual | IMPLEMENTADO, NÃO HOMOLOGADO | Snapshot autenticado, progresso persistente e revisão | Continuidade entre sessões e política de retenção |
| D11 | Fundamentação verificável | IMPLEMENTADO, NÃO HOMOLOGADO | Contratos de diagnóstico, níveis de verificação e fonte Crossref sem referência inventada | Vínculo ao contexto/evento científico e validação por usuários |
| D12 | Indicadores validados | NÃO INICIADO | Não há métricas de qualidade validadas | Definir métricas, baseline e limitações |
| D13 | Personagem DARCY | NÃO INICIADO | Marca e identidade visual existentes, sem personagem dedicado | Persona opcional, acessível e contextual |

Nenhum objetivo está comprovado como `DISPONIBILIZADO NO ALPHA`, `VALIDADO COM
USUÁRIOS` ou `CONCLUÍDO CONFORME ESCOPO` nesta atualização.

## Requisitos complementares do produto

### A. Plataforma e infraestrutura

Autenticação e ownership, projetos/perfis, persistência/recuperação,
segurança/privacidade, CI, backup, observabilidade e separação Alpha/E2E são
fundamentos transversais. Parte está implementada e testada localmente; backup
remoto, identidade efetiva do Alpha e observabilidade de produção permanecem
`NÃO VERIFICADOS`.

### B. Experiência científica

O Resumo Acadêmico é o módulo mais maduro. Exportação PDF existe no frontend,
mas gêneros adicionais e um motor reutilizável ainda não foram homologados.
Experiência de escrita, revisão e conflitos possui cobertura local; a validação
com pesquisadores ainda não ocorreu.

### C. Inteligência artificial

Providers, respostas estruturadas, fake provider, limites e bloqueios E2E têm
evidência local. Custos, proveniência de fontes, qualidade longitudinal e
ausência de referências inventadas exigem validação operacional e humana.

### D. Validação com pesquisadores

Pilotos, feedback, usabilidade, acessibilidade e qualidade percebida ainda não
possuem evidência suficiente para marcar qualquer requisito como concluído.
A autoria preservada é uma decisão arquitetural e precisa de validação de uso.

### E. Negócio

Planos, assinaturas, pagamentos, indicadores operacionais e sustentabilidade
financeira não fazem parte da maturação homologada e permanecem pendentes.

### F. Lançamento

O Alpha segue bloqueado por identidade efetiva, inventário protegido de
migrations, vulnerabilidades e backup. Publicação controlada, monitoramento e
recuperação dependem desses gates.

## Indicadores atuais

Os indicadores abaixo contam objetivos, não esforço e não confundem testes com
produto:

- Objetivos totais: **13**.
- Homologados localmente: **3** (D01, D02, D09).
- Implementados sem homologação completa: **6** (D04, D06, D07, D08, D10, D11).
- Em desenvolvimento: **2** (D03, D05).
- Não iniciados: **2** (D12, D13).
- Disponibilizados no Alpha: **0 comprovados**.
- Validados com usuários: **0 comprovados**.
- Requisitos verificáveis: consultar o checklist; o total só deve ser recalculado
  quando linhas forem adicionadas/removidas com justificativa.
- Bloqueadores atuais: identidade/publicação Alpha, histórico real de
  migrations, decisão sobre vulnerabilidades, backup/restauração e validação
  com pesquisadores.

O número histórico aproximado de 38% é apenas estimativa preliminar e não é
baseline. O progresso do produto e a prontidão Alpha são indicadores separados.

## Registro F13 — revisão científica comentada

O primeiro incremento vertical reutiliza `ResumoAcademicoScientificDiagnosis`,
`ScientificDiagnosisPersistenceService`, revisão persistida e eventos de
histórico. `ScientificReviewService` cria uma observação derivada de um achado
validado; o pesquisador decide `aceito` ou `rejeitado` em comando autenticado.
Nenhuma decisão altera `ResumoAcademicoProgress` ou aplica texto
automaticamente. A decisão exige a revisão atual, é idempotente por operação e
gera `revisao_comentada_decidida` no histórico. Ownership é verificado pelo
projeto, perfil e diagnóstico.

Arquivos principais: `prisma/schema.prisma`, a migration
`20261212120000_resumo_academico_scientific_reviews`,
`src/services/ScientificReviewService.ts`,
`src/controllers/ResumoAcademicoController.ts`,
`src/routes/resumoAcademico.routes.ts` e o cliente/card correspondentes no
frontend. Evidências locais: 8 testes de serviço + 2 de rota backend, 405
testes backend completos, 121 testes frontend completos, typechecks, Prisma
validate e build.
Ainda não houve migration aplicada, E2E remoto ou validação com pesquisadores.

## Registro F14 — homologação integrada da revisão comentada

Foi criado um sandbox PostgreSQL local e descartável, identificado por
`darcy.scope=f14-scientific-review`, com publicação somente em loopback. O
histórico completo foi aplicado, incluindo a migration F13 e a migration
aditiva `20261212130000_resumo_academico_scientific_review_event_type`, que
completa no PostgreSQL o valor `revisao_comentada_decidida` já presente no
enum Prisma. A primeira execução demonstrou a inconsistência da migration F13
ao tentar registrar o evento; nenhuma alteração foi feita em banco persistente.

Após a correção, nove migrations foram aplicadas, `migrate status` informou
schema atualizado e uma segunda execução de `migrate deploy` não encontrou
migrations pendentes. A integração sintética comprovou criação, deduplicação,
aceite, rejeição, idempotência, recarga, ownership, conflito de revisão sem
efeitos parciais, preservação do progresso/autosave e limpeza dos dados.

Os testes de interface existentes e os contratos de API foram executados como
evidência offline; o Playwright visual completo não foi executado porque o
ambiente local disponível não fornece Auth/transportes sintéticos isolados
para o frontend. Portanto D06 permanece implementado, mas não homologado
integralmente. Não houve IA real, acesso remoto ou alteração em Alpha/E2E.

## Registro F15 — integração HTTP e infraestrutura sintética reutilizável

Foi preparada uma infraestrutura local descartável para a F15, com PostgreSQL
em loopback, Auth sintético e provider científico fake. O runner
`scripts/run-scientific-review-f15-e2e.cjs` exige os guards da stack local,
confirma a identidade sintética e nunca aceita URLs remotas. A execução
comprovou autosave, aprovação de seção, diagnóstico fake, criação e
deduplicação de revisão comentada, aceite idempotente, ownership A/B, conflito
409 por revisão obsoleta, histórico e limpeza autenticada 204/404.

O Playwright visual desktop/mobile não foi executado: os helpers atuais do
frontend aceitam apenas a identidade fixa da stack R1 e não há transporte/Auth
sintéticos compatíveis com a stack F15. A evidência HTTP é local e não equivale
à homologação visual; D06 permanece `IMPLEMENTADO, NÃO HOMOLOGADO`. Não houve
IA real, acesso remoto, migration remota ou alteração em Alpha/E2E.

## Registro F16 — homologação visual D06 em stack local reproduzível

A infraestrutura F15 foi parametrizada para o frontend sem remover os guards:
R1 permanece explicitamente allowlisted e a F15 exige identidade local,
loopback, backend local e Auth sintético. O launcher passou a aceitar um perfil
temporário fora do repositório, sem alterar `.env.e2e.local`.

O Playwright executou a autenticação A e a jornada de diagnóstico/revisão com
2/2 testes aprovados. Foram comprovados criação de observação, aceite HTTP 200,
persistência após recarga, histórico visual, estados de carregamento/erro,
viewport desktop/mobile, foco por teclado e ausência de overflow. O teste
também confirmou que o texto permaneceu inalterado. A criação/aceite de
decisões foi exercitada pela API real da stack local; ownership B e conflito
409 permanecem evidência HTTP da F15, não uma asserção visual desta rodada.

Foi corrigido um defeito de compatibilidade no parser frontend: o tipo
`revisao_comentada_decidida` já existia no contrato TypeScript, mas era rejeitado
na validação runtime do histórico. Não houve IA real, acesso remoto ou alteração
em Alpha/R1 persistente. D06 continua `IMPLEMENTADO, NÃO HOMOLOGADO` até a
validação completa com conta B visual, rejeição visual e pesquisadores.

## Registro F17 — fechamento pontual de D06 e incremento determinístico de D04

O provider científico fake recebeu regras determinísticas para um primeiro
incremento de coerência metodológica: identifica a incompatibilidade entre uma
pergunta explicativa e uma metodologia exploratória sem procedimento causal,
reconhece o cenário coerente com regressão/análise causal e não generaliza um
método em contexto interdisciplinar sem evidência suficiente. Contextos
incompletos continuam produzindo `informacao_insuficiente`; não há IA real,
inferência de resultados ou alteração automática do texto.

Foi ajustada a leitura do snapshot para manter uma aprovação formal válida em
revisões posteriores quando o texto aprovado permanece idêntico. A consulta
continua exigindo ownership, evento de aprovação e versão textual vinculada;
uma edição posterior do conteúdo não é promovida a confirmação.

Na stack local F15 parametrizada, o Playwright executou **5/5 testes** (setup de
autenticação A, jornada F16 de histórico, rejeição com recarga e consulta da
decisão persistida, isolamento visual A/B com HTTP 404 e estado vazio). Cada
projeto sintético foi excluído com DELETE 204 e verificado por GET 404. O
backend usou PostgreSQL descartável em loopback, Auth fake e provider fake; não
houve acesso remoto, migration remota ou chamada real de IA. D06 passa a
`HOMOLOGADO LOCALMENTE` para os cenários técnicos cobertos, permanecendo sem
validação com pesquisadores e sem autorização de ativação em Alpha. D04 é um
incremento vertical, não conclusão do requisito completo.

## Registro F18 — ampliação determinística da coerência científica — 13/12/2026

F18 ampliou o mesmo contrato de diagnóstico, sem criar uma arquitetura paralela.
O snapshot agora pode transportar objetivos específicos, resultados e conclusão
quando esses dados estão explicitamente persistidos. O provider fake cobre,
com heurísticas determinísticas e rastreáveis, alinhamento, lacuna, tensão,
contradição, extrapolação e informação insuficiente. Os cenários incluem
objetivos específicos desalinhados, limitação correlacional, resultados
ausentes, conclusão além das evidências, dados contraditórios e abordagens
qualitativas/interdisciplinares sem regra universal.

O texto nunca é alterado automaticamente; revisão, ownership, decisão autoral,
histórico e controle de revisão continuam sendo os mecanismos existentes. Os
testes backend passaram em 420/420 e o frontend em 121/121, incluindo 15 testes
de snapshot e 19 do provider fake. O protocolo para
avaliação humana foi preparado, mas não houve recrutamento nem validação com
pesquisadores. D04 permanece implementado e não homologado; D06 permanece
homologado apenas localmente.

## Registro F19 — preparação operacional do piloto D04 — 13/12/2026

F19 operacionalizou o protocolo sem iniciar coleta: foram preparados 12 casos
sintéticos, ficha anônima, roteiro de sessão e analisador local determinístico.
Uma fixture explicitamente sintética foi processada para verificar o cálculo de
distribuições, médias/medianas, divergências e sinais qualitativos. Nenhuma
resposta humana foi simulada, nenhum recrutamento foi iniciado e nenhuma
acurácia foi declarada. A coleta futura depende de consentimento, eventual
avaliação ética, referência independente e adjudicação; D04 permanece
`IMPLEMENTADO, NÃO HOMOLOGADO` e não autorizado para Alpha/produção.

## Registro F20 — primeiro incremento do DARCY Insight — 13/12/2026

Foi implementado no frontend um painel de leitura contextual para projetos de
Resumo Acadêmico. Ele deriva etapas, aprovações formais, diagnósticos
persistidos, observações e decisões autorais dos contratos existentes, sempre
identificando revisão e fonte. Diagnósticos de revisão anterior são marcados
como desatualizados; informação insuficiente não é convertida em nota de
qualidade; falhas de API preservam o workspace e oferecem nova tentativa.

O incremento não cria endpoint, migration, pontuação científica, ranking ou
chamada de IA. Os testes locais cobrem projeto novo, andamento, decisões,
diagnóstico desatualizado, ausência de informação, isolamento por projeto e
falha de API. Typecheck e test-typecheck passaram. D07 passa a
`IMPLEMENTADO, NÃO HOMOLOGADO`; a homologação visual completa, acessibilidade
em navegador e validação com pesquisadores permanecem pendentes. D04 e USR-R01
mantêm seus estados anteriores.

## Registro F21 — consolidação e homologação técnica local do DARCY Insight — 13/12/2026

As revisões persistidas passaram a alimentar o bloco de decisões do painel,
distinguindo orientação aceita, rejeitada e sem decisão sem alterar o texto.
Diagnósticos de revisão anterior continuam marcados como obsoletos e o fluxo
existente de análise permanece acessível, sem disparo automático.

Foram aprovados 132 testes frontend, typechecks, build, `git diff --check` e
Playwright local protegido em desktop/mobile, incluindo foco, Enter, estados de
erro/loading, ausência de overflow e bloqueio de tráfego externo não previsto.
D07 está homologado tecnicamente apenas no ambiente local; validação com
pesquisadores, acessibilidade por leitores de tela e ativação em Alpha continuam
pendentes. D04 e USR-R01 mantêm os estados anteriores.

Os commits F19/F20/F21 foram publicados linearmente na branch de maturação:
backend `e680e7f`, `e794356`, `47269a6`; frontend `acc8bff`, `33b0671` e
`ab65b41`. O Backend CI do commit `47269a6` foi concluído com sucesso. O estado
do Frontend CI não pôde ser verificado pelo acesso disponível ao GitHub e não é
considerado aprovado neste registro.

## Registro F22 — literatura científica real e fundamentação verificável — 18/12/2026

Foi implementado localmente um adaptador somente leitura para a REST API oficial
do Crossref. O backend valida a consulta e o DOI, limita origem, tempo e
concorrência, rejeita redirecionamentos e trata respostas incompletas, 429,
timeout e indisponibilidade sem inventar referências. As rotas exigem sessão,
perfil e ownership de projeto `resumo-academico`. O frontend oferece busca e
consulta DOI somente após ação explícita, exibe a origem Crossref e separa
identidade bibliográfica verificada de relevância sugerida e evidência não
avaliada; nenhum texto privado do projeto é enviado automaticamente.

Testes locais cobrem normalização, DOI inválido, deduplicação, campos ausentes,
limites, falhas da fonte e estados vazio/erro da interface. Não foram acessados
Alpha/E2E, não houve chamada de IA nem homologação com pesquisadores. D08 passa
a `IMPLEMENTADO, NÃO HOMOLOGADO`; D11 permanece nessa condição, pois o vínculo
da fonte a evento/contexto científico e a validação humana ainda são pendentes.

## Registro F23 — biblioteca científica contextual — 18/12/2026

O Resumo Acadêmico passou a oferecer biblioteca de referências selecionadas pelo
pesquisador. A migration aditiva cria registros com projeto, perfil autenticado,
DOI normalizado, metadados retornados pelo Crossref, data da consulta, níveis de
verificação e nota contextual humana. Inclusão, listagem, edição de nota e
remoção validam ownership; DOI repetido no mesmo projeto é idempotente. O
backend reconsulta a fonte pelo DOI e não confia em metadados enviados pelo
frontend.

O painel mantém a distinção entre metadado recuperado, relevância sugerida,
avaliação humana e sustentação de afirmação. Não há citação automática,
alteração do texto ou revisão de literatura por IA. Typechecks, regressões,
builds, testes de rotas/serviço, PostgreSQL descartável e Playwright local com
fixtures determinísticas foram executados; a migration continua sem aplicação
remota. D08 segue
`IMPLEMENTADO, NÃO HOMOLOGADO`; D11 não é concluído porque o vínculo a
diagnósticos/contexto científico e a validação humana permanecem pendentes.

## Registro F24 — vínculo autoral de fundamentação — 18/12/2026

O Resumo Acadêmico passou a oferecer uma relação explícita entre referência
selecionada e afirmação/pergunta registrada pelo pesquisador. O backend valida
sessão, perfil, ownership, tipo de projeto e `expectedRevision`; persiste a
relação com estado conservador, seção, revisão do progresso, eventual versão
textual e `operationId` idempotente. A relação pode ser consultada, atualizada
ou removida autenticadamente. Uma referência relacionada não é apagada de
forma silenciosa, e uma revisão obsoleta produz 409 sem criar vínculo.

O frontend carrega essas relações separadamente, apresenta estados de
carregamento, vazio e erro, permite vinculação e edição de avaliação e deixa
claro que a operação não altera o texto do resumo. Nenhuma busca automática,
revisão de literatura, citação ou chamada de IA foi ativada. A migration é
aditiva e foi exercitada somente em PostgreSQL descartável; Alpha, E2E remoto e
produção permaneceram intocados. D08 e D11 continuam sem homologação humana;
D10 não é concluído, pois retenção e consentimento da memória seguem pendentes.

## Registro F25 — memória bibliográfica contextual — 18/12/2026

Foi disponibilizada uma consulta autenticada e somente leitura sobre a
biblioteca e os vínculos de fundamentação do próprio projeto. O contrato
retorna metadados bibliográficos, relações declaradas, notas autorais, estados
conservadores, DOI, seção/versão, revisão de progresso, datas e limitações.
Ownership, tipo de projeto e limites de quantidade são verificados no backend;
conteúdo externo permanece texto não confiável e é apenas renderizado como
texto, sem execução de HTML ou instruções.

O Insight exibe contagens de referências e relações, avaliações pendentes,
sustentação não confirmada, relações de revisão anterior e referências sem
vínculo. A ausência de relação não é tratada como erro científico. O contexto
não é inserido em prompts nem compartilhado com providers. A integração foi
validada em PostgreSQL descartável com isolamento A/B e limpeza sintética,
além de Vitest, typechecks, build, lint e Playwright local. D07 recebeu uma
seção técnica de fundamentação; D08/D11 seguem sem homologação humana e D10
continua pendente quanto a retenção, consentimento e política de transferência.

## Registro F26 — matriz de evidências científicas — 19/12/2026

A biblioteca bibliográfica passou a aceitar registros de evidências vinculados
a uma relação e referência do próprio projeto. A persistência é aditiva e
preserva proveniência, localização, paráfrase, trecho curto opcional,
interpretação, limitação, avaliação autoral, revisão/versão e datas. O backend
impõe ownership, integridade entre projeto/referência/afirmação, limites de
conteúdo, idempotência por `operationId` e bloqueio de revisão obsoleta. A
remoção é explícita; não há descarte silencioso de registros.

A interface mantém a autoria do pesquisador, renderiza conteúdo externo como
texto e permite registrar, editar e remover evidências. O Insight apresenta
contagens observáveis de estados autorais e de revisões anteriores, sem
pontuação ou certificação científica. O contrato contextual F25 reconhece as
evidências somente em leitura, sem prompts, providers, diagnósticos novos ou
citações automáticas. A migration foi testada apenas em PostgreSQL descartável
com isolamento e cleanup sintético.

D07 recebeu a integração técnica dos indicadores; D08 permanece implementado
sem homologação externa; D11 permanece sem validação científica independente;
D10 continua pendente de retenção, exclusão, transferência e consentimento.
Não há autorização para ativar a Matriz no Alpha ou em produção.

## Roadmap sem autorização automática

1. **Etapa 1 — Base técnica e científica:** F01–F11, persistência,
   concorrência, histórico, diagnóstico, segurança e documentação. Estado:
   implementado/homologado localmente conforme a tabela, sem Alpha comprovado.
2. **Etapa 2 — Atualização Alpha:** confirmar identidade, inventariar
   migrations, decidir vulnerabilidades, backup verificável, publicar em etapas
   reversíveis e executar smoke tests.
3. **Etapa 3 — Inteligência avançada:** coerência metodológica, revisão
   comentada, memória contextual e orientação humanizada.
4. **Etapa 4 — Fontes e indicadores:** literatura verificável, DOI, DARCY
   Insight e métricas transparentes.
5. **Etapa 5 — Expansão:** novos gêneros, perfis acadêmicos, orientadores e
   personagem opcional.
6. **Etapa 6 — Pilotos e comercialização:** pesquisadores, acessibilidade,
   operação, escalabilidade, monetização e lançamento progressivo.

As etapas são organização de dependências, não autorização para iniciar trabalho.

## Regra permanente de atualização

Ao concluir cada macrociclo, revisar o checklist mestre. Para cada requisito
impactado: atualizar o estado, apontar evidência de código/teste/relatório,
registrar o que não foi comprovado, atualizar bloqueadores e recalcular os
indicadores. O ChatGPT mantém a avaliação estratégica; o usuário decide
autorizações de publicação, banco, Alpha e produção.

## Próxima decisão humana

Escolher entre: (a) preparar os gates operacionais do Alpha com acesso
administrativo protegido; (b) priorizar mitigação/atualização das dependências;
ou (c) continuar desenvolvimento científico sem publicação. Nenhuma opção é
executada automaticamente por este documento.
## Registro F27 — revisão crítica guiada por evidências — 19/12/2026

A Matriz de Evidências passou a oferecer uma consulta autenticada e somente
leitura que organiza perguntas de reflexão para cada relação entre afirmação,
referência e evidência. A orientação cobre correspondência temática, natureza
do registro, alcance metodológico, limitações/contrapontos e decisão autoral.
Quando os dados são insuficientes, a pergunta é geral e identificada como tal;
nenhuma situação é convertida em validação, pontuação ou diagnóstico científico.

O serviço reutiliza o contexto bibliográfico e os controles de ownership
existentes. A rota não persiste alterações, não cria eventos ou versões, não
envia dados a providers e não altera D04, D06, D11 ou o texto do pesquisador.
O Insight apresenta apenas contagens separadas e observáveis de pendências, e o
Workspace mantém a navegação para a referência e a avaliação autoral existente.

Os cenários F19 A–J são referência para a próxima avaliação humana; não houve
recrutamento, coleta real ou simulação de aprovação humana nesta etapa. O
protocolo foi complementado com utilidade das perguntas, clareza da distinção
entre evidência e interpretação, identificação de limitações, preservação de
autoria e risco de orientação enganosa. A implementação foi validada apenas
localmente com fixtures determinísticas; Alpha, E2E remoto, migrations e IA
real permanecem intocados. D10 continua pendente de retenção, exclusão,
exportação, transferência e consentimento.
## Registro F28 — piloto científico controlado — 19/12/2026

Foi preparado um fluxo reproduzível para futura avaliação humana com os 12
cenários sintéticos F19, sem criar módulo paralelo. O plano separa modalidades
de usabilidade, pertinência científica e autoria/confiança; permite classificação
independente antes da orientação; reutiliza a ficha, o roteiro e o analisador
F19; rejeita campos pessoais desnecessários; e mantém respostas fora do Git.

O ensaio local previsto usa exclusivamente a fixture sintética, produz relatório
agregado temporário e confirma que a análise não representa participação humana.
Não houve recrutamento, convite, sessão real, IA generativa, armazenamento
remoto, Alpha, produção ou E2E remoto. Os gates institucional, privacidade,
operacional, participantes e avaliação científica foram formalizados como
pendentes. USR-R01 recebe preparação técnica, mas não homologação; D04/D08/D11
continuam sem validação independente e D10 permanece pendente de retenção,
exclusão, consentimento e responsabilidades.

## Registro F29 — governança operacional de dados e controles de privacidade — 20/12/2026

Foi implementado o primeiro conjunto funcional de D10, sem ativar expurgo ou
transmissão externa. O backend oferece exportação autenticada e estruturada do
projeto `resumo_academico`, com versão de schema, progresso, histórico, versões
textuais, diagnósticos, revisões, referências, afirmações e evidências. A
consulta filtra ownership no servidor e remove campos JSON com aparência de
segredo; não inclui perfil, tokens, senhas ou conteúdo administrativo.

As configurações do frontend apresentam as categorias armazenadas, finalidades
e limitações, permitem baixar o JSON localmente e registram uma solicitação de
exclusão somente após confirmação explícita. A solicitação é idempotente,
registrada para revisão e não apaga dados. A migration aditiva
`20261220120000_privacy_deletion_requests` foi criada, validada localmente e
não foi aplicada em banco remoto.

Retenção, base legal, responsabilidades, importação, execução destrutiva e
transferência para provedores externos continuam dependentes de aprovação
humana/jurídica. Os dados de eventual piloto F28 permanecem separados do SaaS
e não houve coleta humana. D10 está em desenvolvimento controlado; não há
autorização para ativação em Alpha ou produção.

## Registro F30 — homologação local de privacidade funcional — 20/12/2026

Os controles F29 foram homologados em infraestrutura local isolada. Um banco
novo recebeu as 13 migrations e uma segunda execução de `prisma migrate deploy`
retornou ausência de migrations pendentes. Um segundo banco foi evoluído com as
12 migrations anteriores, recebeu perfil e projeto sintéticos, preservou os
registros e aplicou a migration F29 como a 13ª migration; o estado Prisma ficou
atualizado.

Foram confirmados headers `Cache-Control: private, no-store` e `Pragma:
no-cache` na exportação, download JSON local com schema v1, ownership, erro
controlado e solicitação de exclusão não destrutiva. O Playwright específico da
configuração passou em desktop, mobile/persistência e erro controlado (3/3),
sem transmissão externa. D10 está tecnicamente homologado apenas localmente;
retenção, base legal, responsáveis, exclusão definitiva e transferência externa
continuam decisões humanas pendentes.

## Registro F31 — bancada comparativa de IA offline — 21/12/2026

Foi preparada uma bancada local reutilizável para a futura avaliação
comparativa de providers científicos. O módulo reutiliza `AIProvider`,
`AIGenerationRequest`, o fake determinístico e o schema estrito de diagnóstico;
carrega os 12 cenários sintéticos F19, registra status/latência/digest e separa
resultados automáticos de uma ficha cega de avaliação humana. Respostas
malformadas são rejeitadas e não há persistência de diagnósticos ou decisões
autorais.

O modo padrão é offline e `e2e-fake`. OpenAI/Gemini permanecem bloqueados sem
fallback e a autorização futura não é ativada no código de execução da F31.
Foram definidos limites conservadores de amostra, tokens, concorrência e
timeout; como o contrato de provider não informa tokens nem preços, nenhum teto
financeiro é garantido. O contrato ainda não oferece cancelamento cooperativo,
pendência obrigatória antes de um ensaio real.

As capacidades de contrato, integração e segurança foram verificadas apenas
localmente. Não houve chamada externa, consumo pago, envio de conteúdo privado,
avaliação humana, homologação científica de IA real ou ativação em Alpha/
produção. D01, D04, D06, D10, D11 e D12 recebem preparação técnica, não
homologação; a próxima decisão exige autorização específica, dados sintéticos,
provider/modelo declarados, orçamento validado e gates científico, jurídico e
de privacidade.

## Registro F32 — telemetria, cancelamento e orçamento — 21/12/2026

O contrato experimental foi ampliado com telemetria opcional e retrocompatível:
tokens de entrada/saída/total, raciocínio, cache, modelo efetivo, request id,
fonte da métrica e suporte efetivo a cancelamento. Ausência de métricas é
`unknown`, não zero. O OpenAI Responses API do SDK instalado aceita
`AbortSignal` e `maxRetries: 0`; o SDK Gemini instalado retorna
`usageMetadata`, mas não oferece sinal de cancelamento no método utilizado.

A bancada passou a criar `AbortController`, propagar o sinal onde suportado,
desabilitar retries no request experimental e registrar timeout/cancelamento sem
retry ou fallback. O cancelamento local não é tratado como garantia de
interrupção remota ou ausência de cobrança.

Foi criado um gate fail-closed que exige autorização transitória, provider e
modelo exatos, cenários sintéticos, concorrência 1, retries 0, limite de saída,
limite financeiro e tabela de preços oficial validada. Nenhum preço foi
inventado e nenhum modelo está elegível até essa validação. F32 não executou
IA real, não enviou conteúdo, não persistiu respostas e não homologou D01,
D04, D06, D10, D11 ou D12 com modelos reais.
## F33 — Pré-ensaio de IA real

Foi preparada a ficha técnica para um ensaio futuro com `gpt-6-luna`, três
cenários sintéticos, limites de tokens, orçamento fail-closed, retries zero,
cancelamento e ausência de persistência. A documentação oficial e a
compatibilidade offline foram verificadas em 21/12/2026. Nenhuma chamada real
foi executada; disponibilidade da conta e aprovação humana específica continuam
pendentes.

## Registro F35 — primeiro ensaio real e avaliação científica — 22/12/2026

O primeiro ensaio real foi consolidado sem novas chamadas após a execução. A
tentativa F34-R4 de `D04-F19-01` permaneceu inválida por violação de
cardinalidade (seis elementos em array limitado a três). Após as correções
F34-R3/R5, `D04-F19-02` e `D04-F19-03` foram executados uma vez cada com
`gpt-6-luna`, Responses API, schema `scientific_diagnosis`, `store: false`,
retries zero e sem fallback. Ambas as respostas foram JSON válidos e passaram
no schema Zod. O custo estimado das três gerações é US$ 0,0004604; os custos
das consultas de contagem permanecem desconhecidos.

As evidências estão em `docs/scientific/F35_RELATORIO_PRIMEIRO_ENSAIO_IA_REAL.md`
e na matriz `F35_MATRIZ_AVALIACAO_CIENTIFICA.md`. O resultado é evidência
técnica e avaliação científica preliminar, não homologação humana nem liberação
para Alpha/produção. D04, D06, D10, D11 e D12 não devem ser marcados como
cientificamente homologados por este ensaio. A próxima prioridade é uma
interface somente leitura de contexto → diagnóstico → explicação → perguntas
→ decisão humana → histórico/Insight, com nova avaliação humana antes de
qualquer ativação real no produto.
