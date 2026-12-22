# DARCY 2.0 — Checklist verificável de requisitos

Status permitidos: `NÃO INICIADO`, `EM DESENVOLVIMENTO`, `IMPLEMENTADO, NÃO
HOMOLOGADO`, `HOMOLOGADO LOCALMENTE`, `DISPONIBILIZADO NO ALPHA`, `VALIDADO COM
USUÁRIOS`, `CONCLUÍDO CONFORME ESCOPO` e `NÃO VERIFICADO`.

Cada linha exige evidência concreta. Um teste verde comprova apenas o
comportamento testado; não comprova publicação, uso real ou conclusão do
objetivo inteiro.

## Objetivos D01–D13

| ID | Requisito verificável / critério de aceite | Evidência necessária | Status |
|---|---|---|---|
| D01-R01 | Orientação usa contexto persistido e perguntas estratégicas sem substituir decisão humana. | Controller/AIService, teste de contrato e cenário integrado. | HOMOLOGADO LOCALMENTE |
| D01-R02 | Usuário pode escolher entre alternativas e a escolha é persistida com ownership. | Fluxo frontend, PUT/GET autenticado e teste de ownership. | HOMOLOGADO LOCALMENTE |
| D01-R03 | Falha, timeout e limite de IA retornam mensagem neutra sem vazar erro interno. | Testes de AIService, 429/504 e logs sanitizados. | IMPLEMENTADO, NÃO HOMOLOGADO |
| D02-R01 | Classificação CNPq é validada contra catálogo versionado e vinculada ao projeto. | Taxonomia, schema, testes CNPq e persistência. | HOMOLOGADO LOCALMENTE |
| D02-R02 | Contexto metodológico varia por área/estágio sem inventar objetivo ou método. | Snapshot científico e testes de cenários contrastantes. | HOMOLOGADO LOCALMENTE |
| D02-R03 | Modal/fluxo CNPq preserva autoria, revisão e recuperação em conflito. | Playwright visual e E2E de concorrência. | IMPLEMENTADO, NÃO HOMOLOGADO |
| D03-R01 | Integrações Lattes/ORCID exigem consentimento e não tratam metadado como autorização. | Contrato, threat model e teste de consentimento. | NÃO INICIADO |
| D03-R02 | Exportação PDF reproduz apenas dados autorizados e identifica versão do documento. | Teste de exportação e inspeção do artefato. | EM DESENVOLVIMENTO |
| D03-R03 | Proveniência de dados externos é preservada e revogável. | Modelo de origem, auditoria e teste de revogação. | NÃO VERIFICADO |
| D04-R01 | Sistema identifica incoerência entre problema, objetivo, método e resultado com justificativa contextual. | Diagnóstico persistente, schema e testes científicos A–G determinísticos; ainda sem validação humana. | IMPLEMENTADO, NÃO HOMOLOGADO |
| D04-R02 | Diagnóstico distingue confirmado, rascunho, ausente e inválido. | `ResumoScientificContextSnapshot` e testes unitários. | HOMOLOGADO LOCALMENTE |
| D04-R03 | Diagnóstico não altera texto/progresso sem comando autoral explícito. | Teste transacional e E2E de aprovação. | IMPLEMENTADO, NÃO HOMOLOGADO |
| D05-R01 | Sugestão de referência inclui contexto e não é apresentada como fonte verificada sem evidência. | Contrato de resposta e teste de proveniência. | EM DESENVOLVIMENTO |
| D05-R02 | Regras de gênero/instituição/periódico são configuráveis e versionadas. | Modelo de configuração e testes por gênero. | NÃO INICIADO |
| D05-R03 | DOI/link só é exibido após validação de fonte ou é claramente marcado como sugestão. | Integração de fonte e teste negativo. | NÃO INICIADO |
| D06-R01 | Usuário pode comentar trecho localizado sem alterar o texto automaticamente. | `ScientificReviewService`, card do diagnóstico, testes F13–F15 e Playwright F17 de orientação/rejeição; texto permaneceu inalterado. | HOMOLOGADO LOCALMENTE |
| D06-R02 | Aceite/rejeição registra autor, data, versão e decisão. | Modelo/migrations, evento `revisao_comentada_decidida`, PostgreSQL F14/F15 e Playwright F17 com rejeição, recarga e decisão persistida. | HOMOLOGADO LOCALMENTE |
| D06-R03 | Comentários respeitam ownership e não expõem texto de outro projeto. | Ownership no serviço/controlador, testes F13–F15, HTTP 404 A/B e Playwright F17 com isolamento visual. | HOMOLOGADO LOCALMENTE |
| D07-R01 | Painel apresenta lacunas e etapas derivadas de dados persistidos. | `ResumoInsightPanel`, `deriveResumoInsight`, testes A–G e Playwright desktop/mobile. | HOMOLOGADO TECNICAMENTE LOCALMENTE |
| D07-R02 | Cada indicador mostra critério, fonte e limitação. | Revisão, origem, evidência, limitação, foco/teclado e estados de erro/loading testados. | HOMOLOGADO TECNICAMENTE LOCALMENTE |
| D07-R03 | Painel não transforma métrica demonstrativa em resultado científico. | Sem pontuação artificial; ausência de diagnóstico e informação insuficiente explicitamente rotuladas. | HOMOLOGADO TECNICAMENTE LOCALMENTE |
| D08-R01 | Busca retorna literatura real com DOI/link verificável e origem registrada. | `CrossrefLiteratureService`, biblioteca persistida, rotas autenticadas, normalização/DOI e testes de contrato; fonte externa não homologada em Alpha. | IMPLEMENTADO, NÃO HOMOLOGADO |
| D08-R02 | Relevância é contextual e não inventa artigo, autor ou DOI. | Níveis `verified_identity`/`suggested_relevance`/`evidence_not_assessed`, DOI validado e testes negativos; relevância científica ainda requer amostragem humana. | IMPLEMENTADO, NÃO HOMOLOGADO |
| D08-R03 | Falha da fonte não bloqueia o projeto nem cria referência falsa. | Tratamento de timeout, 429, indisponibilidade, resposta inválida e estado vazio nos testes; sem fallback inventado. | IMPLEMENTADO, NÃO HOMOLOGADO |
| D09-R01 | Eventos, versões, revisão e restauração mantêm sequência/numeração independentes. | Prisma, serviços e E2E PostgreSQL. | HOMOLOGADO LOCALMENTE |
| D09-R02 | Conflito 409 não cria evento/versão e preserva o vencedor. | E2E de concorrência e histórico. | HOMOLOGADO LOCALMENTE |
| D09-R03 | Consulta e comparação são somente leitura e restauração exige confirmação. | Playwright visual e API ownership. | IMPLEMENTADO, NÃO HOMOLOGADO |
| D10-R01 | Sessão nova recupera apenas contexto confirmado do próprio projeto. | Snapshot autenticado e teste de logout/login. | IMPLEMENTADO, NÃO HOMOLOGADO |
| D10-R02 | Dados ausentes/inválidos não são inferidos como objetivos ou metodologia. | Testes de estados científicos. | HOMOLOGADO LOCALMENTE |
| D10-R03 | Retenção, exclusão e consentimento da memória são explícitos. | Política e testes de retenção. | NÃO INICIADO |
| D11-R01 | Orientação distingue evidência persistida de sugestão da IA. | Contratos e teste de resposta. | IMPLEMENTADO, NÃO HOMOLOGADO |
| D11-R02 | Fontes e justificativas são rastreáveis ao evento/contexto que as originou. | Fonte Crossref, projeto, pesquisador, data de consulta e nota autoral são persistidos; vínculo com evento/diagnóstico científico ainda não está integrado. | EM DESENVOLVIMENTO |
| D11-R03 | Nenhuma resposta apresenta referência inventada como fato. | Testes negativos e revisão humana. | IMPLEMENTADO, NÃO HOMOLOGADO |
| D12-R01 | Métrica de progresso possui fórmula, fonte e unidade documentadas. | Especificação e fixture. | NÃO INICIADO |
| D12-R02 | Métrica de qualidade tem validação amostral e intervalo de incerteza. | Protocolo com pesquisadores. | NÃO INICIADO |
| D12-R03 | Indicadores informam limitações e não servem como decisão automática. | UI, contrato e teste de rotulagem. | NÃO INICIADO |
| D13-R01 | Personagem é opcional, acessível e não interfere na tarefa científica. | Teste de teclado/leitor e flag. | NÃO INICIADO |
| D13-R02 | Mensagens do personagem dependem do contexto confirmado e não inventam fatos. | Contrato e testes de contexto. | NÃO INICIADO |
| D13-R03 | Layout é responsivo e pode ser desativado sem perda de conteúdo. | Playwright desktop/mobile. | NÃO INICIADO |

## Requisitos complementares

| ID | Requisito verificável / critério de aceite | Evidência necessária | Status |
|---|---|---|---|
| PLAT-R01 | Auth, ownership e isolamento impedem leitura/escrita entre usuários e projetos. | Testes backend/E2E A/B. | HOMOLOGADO LOCALMENTE |
| PLAT-R02 | Backup e restauração de banco são testados em ambiente descartável antes do Alpha. | Backup, checksum e restore reproduzível. | NÃO VERIFICADO |
| PLAT-R03 | CI valida código sem deploy, migration ou credenciais reais. | Workflows e execução CI. | HOMOLOGADO LOCALMENTE |
| EXP-R01 | Resumo Acadêmico mantém autosave, revisão, conflito e restauração seguros. | 395/395, E2E PostgreSQL e Playwright. | HOMOLOGADO LOCALMENTE |
| EXP-R02 | Exportação e novos gêneros preservam autoria e formato exigido. | Testes por gênero e artefatos. | EM DESENVOLVIMENTO |
| EXP-R03 | Motor reutilizável separa estado de projeto, seção e contrato de gênero. | Arquitetura e testes de módulos. | NÃO INICIADO |
| IA-R01 | Providers têm timeout/cancelamento, limites e bloqueio de ambiente E2E. | Testes de provider/policy e observabilidade. | IMPLEMENTADO, NÃO HOMOLOGADO |
| IA-R02 | Custos por usuário/projeto são mensuráveis e possuem limites operacionais. | Métricas de tokens e alertas. | NÃO INICIADO |
| IA-R03 | Proveniência e qualidade de orientação são avaliadas sem fontes inventadas. | Suite de qualidade e revisão amostral. | NÃO INICIADO |
| USR-R01 | Pilotos com pesquisadores medem usabilidade, autoria e compreensão. | Protocolo, consentimento e relatório. | NÃO INICIADO |
| USR-R02 | Acessibilidade e responsividade são verificadas em fluxos críticos. | WCAG, teclado, leitor e mobile. | IMPLEMENTADO, NÃO HOMOLOGADO |
| USR-R03 | Feedback gera decisões rastreáveis e não altera dados sem autorização. | Instrumento de feedback e registro. | NÃO INICIADO |
| NEG-R01 | Planos, assinaturas e pagamentos possuem estados idempotentes e auditáveis. | Contrato financeiro e testes. | NÃO INICIADO |
| NEG-R02 | Administração separa métricas reais de demonstrativas e respeita ownership. | Testes de acesso e painel. | IMPLEMENTADO, NÃO HOMOLOGADO |
| NEG-R03 | Custos de IA e infraestrutura sustentam decisão de preço transparente. | Modelo financeiro e telemetria. | NÃO INICIADO |
| LAN-R01 | Alpha só é liberado após identidade, migrations, backup, CI e segurança aprovados. | Gate operacional assinado. | NÃO VERIFICADO |
| LAN-R02 | Publicação é reversível por artefato, flag e recuperação de banco. | Runbook e ensaio de rollback/restore. | NÃO VERIFICADO |
| LAN-R03 | Pós-publicação monitora saúde, Auth, ownership, 409/429/504 e custos. | Dashboards, alertas e smoke tests. | NÃO INICIADO |

## Contagem e atualização

Total atual: **57 requisitos** (39 D01–D13 + 18 complementares). Para atualizar
os indicadores, conte as linhas por status; não converta testes aprovados em
percentual de produto. Toda alteração deve registrar data, evidência e motivo.

### Evidência F14 — 12/12/2026

O backend da revisão comentada foi exercitado contra PostgreSQL local
descartável com nove migrations, incluindo a correção aditiva do enum do evento.
Foram comprovados criação, deduplicação, decisões idempotentes, persistência
após nova leitura, ownership e conflitos sem evento/alteração parcial. O
Playwright visual desktop/mobile não foi executado por ausência de Auth e
transportes sintéticos locais isolados; testes de API, componente e contrato
permanecem evidência offline. D06-R01/R02/R03 continuam `IMPLEMENTADO, NÃO
HOMOLOGADO` até a validação visual e com pesquisadores.

### Evidência F15 — 12/12/2026

A stack local descartável da F15 utilizou PostgreSQL em loopback, Auth sintético
e provider científico fake. O runner protegido comprovou revisão inicial,
autosave, aprovação, diagnóstico, criação e deduplicação de revisão, aceite
idempotente, ownership A/B (404), conflito de revisão obsoleta (409), histórico
sem duplicação e cleanup autenticado (DELETE 204 seguido de GET 404). Os nove
históricos de migration foram aplicados somente no banco local descartável.

O Playwright visual não foi executado porque a infraestrutura existente do
frontend está vinculada à identidade R1 e não pode ser reutilizada com a stack
F15 sem alterar guardas/transportes. Assim, estados vazio/erro, teclado,
mobile e fluxo visual com pesquisadores continuam pendentes; os requisitos
D06 permanecem `IMPLEMENTADO, NÃO HOMOLOGADO`.

### Evidência F16 — 12/12/2026

O frontend real foi executado contra a stack F15 local parametrizada, com Auth
sintético, PostgreSQL descartável, provider fake e API em loopback. O launcher
validou a identidade local antes da autenticação. O spec de diagnóstico/revisão
executou **2/2 testes**: autenticação A e jornada visual com criação/aceite de
revisão, recarga, histórico persistido, loading/erro, desktop/mobile, foco de
teclado e ausência de overflow. A rejeição visual e o acesso visual da conta B
não foram executados; ownership B, conflito 409 e idempotência permanecem
comprovados pela integração HTTP F15. D06 não é marcado como concluído
integralmente.

### Evidência F17 — 12/12/2026

O provider fake determinístico cobriu cenários incoerente, coerente,
interdisciplinar e informação insuficiente em 12 testes unitários, sem rede ou
credenciais. O ajuste de snapshot preserva aprovações formais em revisões
posteriores somente quando o conteúdo permanece idêntico, com teste de
regressão e preservação da rejeição de autosave posterior.

O Playwright local executou **5/5 testes**: autenticação A, histórico F16,
rejeição visual com recarga e decisão persistida, isolamento visual da conta B
(HTTP 404) e estado vazio. Os projetos sintéticos foram limpos com DELETE 204
e GET 404. A evidência é exclusivamente local, em loopback e PostgreSQL
descartável; D04-R01 permanece um incremento parcial e D06-R01/R02/R03 ficam
homologados localmente, sem validação com pesquisadores ou autorização para
Alpha/produção.

### Evidência F18 — 13/12/2026

O contrato científico foi ampliado sem nova arquitetura: o diagnóstico fake
determinístico agora distingue alinhamento, lacuna, tensão, contradição,
extrapolação e informação insuficiente quando há evidência correspondente.
Foram cobertos objetivos específicos desalinhados, limitação correlacional,
resultados ausentes, extrapolação de conclusão, dados contraditórios e
contexto interdisciplinar. A persistência, revisão, ownership e decisão autoral
existentes permanecem inalterados; o texto não é substituído automaticamente.

Os testes backend totalizaram 420/420 e os testes frontend permaneceram 121/121,
incluindo os cenários direcionados de snapshot (15) e provider fake (19), com
typechecks, build e `git diff --check` aprovados. O protocolo de validação
humana foi preparado em `docs/scientific/PROTOCOLO_VALIDACAO_PESQUISADORES_D04.md`,
mas nenhuma avaliação com pesquisadores foi executada. D04-R01 permanece
`IMPLEMENTADO, NÃO HOMOLOGADO`; D06 segue homologado somente localmente.

### Evidência F19 — 13/12/2026

Foi preparado, sem coleta humana, um catálogo de 12 cenários sintéticos para
D04, cobrindo coerência, objetivos desalinhados, incompatibilidade
metodológica, resultados ausentes, extrapolação de conclusões, contexto
insuficiente e abordagens qualitativas, quantitativas e interdisciplinares.
Também foram preparados a ficha anônima, o roteiro de sessão e o analisador
local determinístico, com uma fixture explicitamente marcada como
`synthetic_test_fixture`. O analisador foi exercitado somente com dados
fictícios; não houve recrutamento, respostas humanas, IA real ou acesso remoto.

D04-R01 permanece `IMPLEMENTADO, NÃO HOMOLOGADO`; USR-R01 permanece
`NÃO INICIADO`. Nenhuma acurácia ou eficácia científica é declarada. Uma futura
coleta exige consentimento, eventual avaliação ética, referência humana
independente e adjudicação de divergências antes de atualizar estes estados.

### Evidência F22 — 18/12/2026

Foi implementado localmente um adaptador somente leitura para a REST API oficial
do Crossref, com allowlist de host, timeout, limite de concorrência, rejeição de
redirecionamentos, validação de DOI e tratamento de 429/indisponibilidade. As
rotas exigem autenticação, perfil e ownership de projeto `resumo-academico`; o
frontend só consulta após ação explícita e não envia texto privado do projeto.
Os testes cobrem respostas completas/incompletas, deduplicação, DOI inválido,
timeout, redirecionamento, 429, indisponibilidade e estados vazio/erro da UI.
Não houve acesso a Alpha/E2E, IA ou dados reais de pesquisadores. A relevância é
uma indicação contextual, não uma certificação científica; D08 e D11 continuam
sem homologação externa e sem validação humana.

### Evidência F23 — 18/12/2026

Foi criada uma biblioteca bibliográfica persistente para o Resumo Acadêmico,
com migration aditiva, ownership por `projectId`/perfil autenticado,
deduplicação por DOI dentro do projeto, idempotência, edição de nota autoral e
remoção explícita. O backend reconsulta o DOI no Crossref e não aceita título,
autores, URL ou níveis de evidência declarados pelo frontend como prova de
proveniência. A interface carrega somente a biblioteca local ao abrir a aba,
exige ação explícita para consultas externas e não altera o texto do resumo.

Testes unitários e de rotas cobrem inclusão, duplicação, edição, remoção,
ownership, falha externa e nota acima do limite; um PostgreSQL descartável
aplicou as dez migrations e validou CRUD, deduplicação, isolamento e cascade.
Playwright local cobre busca, seleção, nota e remoção com respostas fake
determinísticas. A migration não foi aplicada a nenhum banco remoto, não houve
IA real ou dados de pesquisadores.
D08 permanece `IMPLEMENTADO, NÃO HOMOLOGADO`; D11 permanece sem conclusão
porque a referência ainda não é evidência de conteúdo e o vínculo ao
diagnóstico/contexto científico requer etapa posterior.

### Evidência F24 — 18/12/2026

Foi acrescentado o vínculo explícito, autenticado e por projeto entre uma
referência bibliográfica selecionada e uma afirmação/pergunta registrada pelo
pesquisador. A relação preserva nota opcional, seção, estado conservador da
avaliação (`fonte_localizada`, `pertinencia_em_avaliacao`,
`analise_declarada` ou `sustentacao_nao_confirmada`), revisão do progresso e
eventual versão textual, sem declarar autoria exclusiva, relevância científica
ou sustentação como fatos comprovados. `operationId` fornece idempotência;
revisão obsoleta retorna 409; ownership e isolamento A/B são verificados antes
da leitura/escrita. Referências com relações não podem ser removidas
silenciosamente.

A interface só cria a relação por ação explícita, permite editar o estado,
exibe carregamento/erro/vazio e não altera o texto do projeto. A migration é
aditiva e foi validada apenas em PostgreSQL descartável; não foi aplicada a
ambiente remoto. Vitest backend/frontend, typecheck, builds, lint e Playwright
local com fixtures determinísticas passaram. D08 permanece `IMPLEMENTADO, NÃO
HOMOLOGADO`; D10 permanece sem política de retenção; D11 segue `IMPLEMENTADO,
NÃO HOMOLOGADO`, pois a relação autoral ainda não é prova de conteúdo nem
substitui validação humana ou integração automática com diagnóstico/eventos.

### Evidência F25 — 18/12/2026

Foi criado um contrato autenticado de memória bibliográfica contextual, sem
duplicar os registros F23/F24. A consulta reúne referências selecionadas,
relações declaradas, notas autorais, estados de avaliação, fonte dos
metadados, DOI, revisão/versão associada, datas e limitações explícitas.
Ownership é verificado antes das consultas, a quantidade é limitada e relações
anteriores à revisão atual são marcadas como potencialmente obsoletas sem
serem transferidas ou apagadas.

O DARCY Insight passou a exibir somente contagens observáveis, pendências de
avaliação, relações sem sustentação confirmada e relações de revisão anterior.
Não há pontuação, percentual de qualidade, inferência de deficiência ou envio
automático do contexto a provedores de IA. Testes unitários, rotas, PostgreSQL
descartável, regressões frontend, typechecks, builds, lint e Playwright
desktop/mobile foram aprovados. D07 recebe integração técnica local; D08 e
D11 continuam `IMPLEMENTADO, NÃO HOMOLOGADO`; D10 permanece sem política de
retenção e consentimento integral.

### Evidência F26 — 19/12/2026

Foi criada a Matriz de Evidências Científicas como extensão aditiva da
biblioteca e das relações bibliográficas existentes. Cada registro exige uma
associação autenticada entre projeto, referência e afirmação, preserva seção,
localização, paráfrase autoral, trecho curto opcional, interpretação,
limitação, avaliação declarada, revisão/versão e datas. `operationId` garante
idempotência; limites de tamanho reduzem o risco de armazenar passagens
protegidas extensas; conteúdo é tratado como texto, nunca como instrução.

Ownership, tipo de projeto, referência cruzada e revisão obsoleta são
verificados no backend. A avaliação (`em_analise`, `possivel_apoio`,
`possivel_contraponto`, `inconclusiva`) descreve somente a leitura do
pesquisador e não comprova a publicação ou a fundamentação científica.
Evidências de revisões anteriores permanecem preservadas e sinalizadas.

O Insight exibe apenas contagens reais de evidências por avaliação e revisão,
sem nota de qualidade ou inferência de deficiência. O contexto F25 foi
ampliado em modo somente leitura; não há envio automático a providers, novos
diagnósticos ou alteração automática do texto. Vitest, rotas, Prisma,
PostgreSQL descartável, typechecks, build, lint e testes frontend foram
validados. D07 recebe apenas os indicadores observáveis; D08 e D11 continuam
`IMPLEMENTADO, NÃO HOMOLOGADO`; D10 permanece sem política de retenção,
exclusão e consentimento aprovada.
D04, D06, D07, D08 e D11 recebem apenas integração técnica local. D10 continua
pendente quanto a retenção, exclusão, exportação, transferência e consentimento;
a revisão crítica não está autorizada no Alpha ou em produção sem homologação
humana e decisão de governança.

### Evidência F27 — 19/12/2026

Foi integrada uma revisão crítica guiada, somente leitura, sobre as relações
entre afirmação, referência e evidência já registradas. O serviço contextualiza
perguntas em cinco dimensões — correspondência temática, natureza da evidência,
alcance metodológico, limitações/contrapontos e decisão autoral — sem inferir
validade científica, autoria exclusiva ou leitura integral de publicações.

Ownership, autenticação, tipo de projeto e revisão persistida continuam sendo
resolvidos pelos serviços existentes. A rota não cria entidades, versões,
eventos ou alterações de progresso; não chama provedores externos e não altera
diagnósticos D04, decisões D06, evidências D11 ou textos do pesquisador. Estados
como ausência de evidência, análise pendente, inconclusão, contraponto e
registro obsoleto são apresentados como pendências observáveis, nunca como
pontuação ou erro científico.

O Workspace e o Insight exibem as perguntas e contagens separadamente, com
limitações explícitas. Vitest backend/frontend, typechecks, build, lint e
Playwright local com fixtures determinísticas devem ser registrados junto ao
commit F27; nenhuma migration, IA real, banco remoto ou validação humana foi
executada. O protocolo F19 foi ampliado para avaliar utilidade, distinção entre
evidência e interpretação, limitações, autoria e risco de orientação enganosa.
### Evidência F28 — piloto científico controlado — 19/12/2026

Foi preparado um plano operacional reutilizando os 12 cenários F19, a ficha,
o roteiro e o analisador existentes. A jornada separa usabilidade, pertinência
científica e autoria/confiança; a classificação independente ocorre antes da
orientação quando aplicável. O ensaio local utiliza somente a fixture sintética
F19, não simula pesquisadores e não calcula acurácia, falso positivo ou falso
negativo sem referência humana independente adjudicada.

O schema rejeita campos pessoais desnecessários, tokens e senhas; relatórios de
participantes permanecerão fora do Git e não haverá armazenamento remoto nesta
etapa. Foram definidos os gates institucional, privacidade, operacional,
participantes e avaliação científica. USR-R01 recebe preparação operacional,
mas continua sem homologação humana; D04, D08 e D11 permanecem sem validação
independente. D10 continua pendente quanto a finalidade, retenção, exclusão,
consentimento e responsabilidades.

### Evidência F29 — privacidade funcional — 20/12/2026

| Requisito | Estado | Evidência | Limite atual |
| --- | --- | --- | --- |
| Exportação autenticada do projeto | IMPLEMENTADO LOCALMENTE | `PrivacyDataService.exportOwnedProjectData`, rotas e testes de serviço | Sem importação; schema v1 pode evoluir |
| Ownership e isolamento da exportação | IMPLEMENTADO LOCALMENTE | filtros por projeto, perfil e tipo; testes de rotas | Não homologado em banco remoto |
| Transparência ao pesquisador | IMPLEMENTADO LOCALMENTE | `PrivacySettings` em `/configuracoes` | Texto não é política jurídica definitiva |
| Solicitação de exclusão | IMPLEMENTADO LOCALMENTE | `PrivacyDeletionRequest`, confirmação e idempotência | Nenhuma exclusão destrutiva sem política aprovada |
| Retenção e expurgo | PENDENTE | Matriz atualizada com categorias e decisões | Prazos, responsáveis e base legal não definidos |
| Compartilhamento externo | NÃO ATIVADO | UI e documentação informam a limitação | Contrato e preferências ainda pendentes |
| Piloto F28 | PREPARADO, NÃO INICIADO | Fixture sintética e sem coleta humana | Gates institucionais e avaliação independente pendentes |

Os 57 requisitos continuam sendo a referência única. A evidência F29 não
declara D10 concluído nem libera Alpha/produção.

### Evidência F30 — homologação funcional local — 20/12/2026

| Controle | Evidência nova | Estado |
| --- | --- | --- |
| Migration F29 | Banco novo com 13 migrations; banco evolutivo com 12 + F29; segunda execução sem reaplicação | HOMOLOGADO LOCALMENTE |
| Persistência da solicitação | Unicidade `(projectId, profileId)`, confirmação, recuperação após reload e ownership cobertos | HOMOLOGADO LOCALMENTE |
| Exportação | JSON `darcy-project-export-v1`, allowlist estrutural, headers privado/no-store e download local | HOMOLOGADO LOCALMENTE |
| Interface | Playwright específico desktop/mobile/erro: 3/3 | HOMOLOGADO LOCALMENTE |
| Retenção e exclusão definitiva | Nenhuma exclusão executada; política não aprovada | PENDENTE |
| Transferência externa e base legal | Nenhum provider acionado; decisões institucionais pendentes | PENDENTE |

D10 permanece parcial e não está liberado para Alpha/produção.

### Evidência F31 — bancada comparativa offline — 21/12/2026

| Capacidade | Estado | Limite e evidência |
| --- | --- | --- |
| Reutilização da arquitetura de providers | IMPLEMENTADO LOCALMENTE | `ScientificAIEvaluationBench` usa os contratos AIProvider e o fake; não cria cliente paralelo |
| 12 cenários sintéticos F19 | PREPARADO | Catálogo carregado e validado com 12 IDs; sem dados privados |
| Contrato estruturado e respostas malformadas | IMPLEMENTADO LOCALMENTE | Schema estrito; resposta inválida é rejeitada |
| Bloqueio de OpenAI/Gemini | IMPLEMENTADO LOCALMENTE | Provider externo bloqueado por padrão, sem fallback e sem chaves em testes |
| Limites de execução | IMPLEMENTADO LOCALMENTE | Requisições, tokens declarados, concorrência 1 e timeout; cancelamento cooperativo ainda pendente |
| Tokens e custo | NÃO DISPONÍVEL | AIProvider não informa uso; não há teto financeiro garantido |
| Avaliação comparativa real | NÃO EXECUTADA | Exige autorização temporária, orçamento/preços validados e gates institucionais |
| Avaliação humana cega | PREPARADA | Ficha sem pontuação única; nenhum participante foi recrutado |
| D01/D04/D06/D10/D11/D12 | INTEGRAÇÃO TÉCNICA LOCAL | Não homologados e não ativados em Alpha/produção |

### Evidência F32 — telemetria e gate financeiro — 21/12/2026

| Capacidade | Estado | Limite e evidência |
| --- | --- | --- |
| Usage OpenAI | IMPLEMENTADO LOCALMENTE | `usage` do Responses API normalizado; modelo efetivo e request id opcionais |
| Usage Gemini | IMPLEMENTADO LOCALMENTE | `usageMetadata` normalizado; raciocínio ausente permanece `null` |
| Uso ausente | IMPLEMENTADO LOCALMENTE | Fonte `unknown`; nunca tratado como zero |
| Cancelamento OpenAI | PREPARADO | `AbortSignal` propagado e `maxRetries: 0`; cobrança remota não pode ser garantida |
| Cancelamento Gemini | BLOQUEADO | SDK `@google/generative-ai` 0.21.0 não expõe sinal no transporte utilizado |
| Gate de provider/modelo/orçamento | IMPLEMENTADO LOCALMENTE | Falha fechada sem autorização, preço oficial, modelo exato e limites |
| Preços e modelo candidato | PREPARADO | F33 documenta `gpt-6-luna` e preços Standard oficiais; disponibilidade da conta permanece pendente |
| Ensaio real | NÃO EXECUTADO | Requer autorização humana específica e conclusão dos gates |
### F33 — Pré-ensaio de IA real

| Requisito | Estado | Evidência |
|---|---|---|
| Modelo/preço oficial documentados | APROVADO | `docs/scientific/F33_PRE_ENSAIO_IA_REAL.md` |
| Três cenários sintéticos hashados | APROVADO | Catálogo F19 e ficha F33 |
| Limites de tokens, timeout e retries | APROVADO | Gate da bancada e ficha F33 |
| Disponibilidade da conta OpenAI | PENDENTE | Exige consulta autenticada autorizada |
| Aprovação humana do ensaio | PENDENTE | Não concedida nesta tarefa |
| Chamada real | NÃO EXECUTADA | Restrição explícita da F33 |

### Evidência F35 — primeiro ensaio real — 22/12/2026

| Requisito | Estado | Evidência e limite |
|---|---|---|
| Cenário F19-01 | INVÁLIDO HISTÓRICO | F34-R4 excedeu `elements.maxItems = 3`; não reclassificado nem repetido |
| Cenários F19-02 e F19-03 | VALIDADO TECNICAMENTE | Uma geração por cenário, JSON/Zod válidos, telemetria disponível |
| Schema científico explícito | APROVADO | `scientific_diagnosis`, `strict: false`, cardinalidades e propriedades fechadas |
| Custos de geração | ESTIMADOS | US$ 0,0004604 acumulados; cobrança efetiva não substituída pela estimativa |
| Custos de contagem | DESCONHECIDOS | F34-R6 não forneceu extrato financeiro |
| Avaliação científica | PRELIMINAR | Matriz F35 criada; não houve adjudicação humana independente |
| Respostas completas em artefato local | NÃO DISPONÍVEIS | Não reconstruir nem versionar respostas brutas |
| Ativação em Alpha/produção | BLOQUEADA | Nenhuma autorização permanente ou liberação produtiva |
| Próximo avanço | PROPOSTO | Interface somente leitura e fluxo explícito de decisão humana |
