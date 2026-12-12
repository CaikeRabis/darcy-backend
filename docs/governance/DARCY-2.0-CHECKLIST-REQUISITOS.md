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
| D04-R01 | Sistema identifica incoerência entre problema, objetivo, método e resultado com justificativa contextual. | Diagnóstico persistente, schema e testes científicos. | IMPLEMENTADO, NÃO HOMOLOGADO |
| D04-R02 | Diagnóstico distingue confirmado, rascunho, ausente e inválido. | `ResumoScientificContextSnapshot` e testes unitários. | HOMOLOGADO LOCALMENTE |
| D04-R03 | Diagnóstico não altera texto/progresso sem comando autoral explícito. | Teste transacional e E2E de aprovação. | IMPLEMENTADO, NÃO HOMOLOGADO |
| D05-R01 | Sugestão de referência inclui contexto e não é apresentada como fonte verificada sem evidência. | Contrato de resposta e teste de proveniência. | EM DESENVOLVIMENTO |
| D05-R02 | Regras de gênero/instituição/periódico são configuráveis e versionadas. | Modelo de configuração e testes por gênero. | NÃO INICIADO |
| D05-R03 | DOI/link só é exibido após validação de fonte ou é claramente marcado como sugestão. | Integração de fonte e teste negativo. | NÃO INICIADO |
| D06-R01 | Usuário pode comentar trecho localizado sem alterar o texto automaticamente. | `ScientificReviewService`, card do diagnóstico, testes F13 e criação/consulta sintética F14; âncora só é usada quando há evidência textual. | IMPLEMENTADO, NÃO HOMOLOGADO |
| D06-R02 | Aceite/rejeição registra autor, data, versão e decisão. | Modelo/migrations de revisão, evento `revisao_comentada_decidida`, testes F13 e aceite/rejeição PostgreSQL F14; interface visual ainda pendente. | IMPLEMENTADO, NÃO HOMOLOGADO |
| D06-R03 | Comentários respeitam ownership e não expõem texto de outro projeto. | Ownership no serviço/controlador, testes F13 e verificação A/B no sandbox F14. | IMPLEMENTADO, NÃO HOMOLOGADO |
| D07-R01 | Painel apresenta lacunas e etapas derivadas de dados persistidos. | Modelo de indicadores e teste de cálculo. | NÃO INICIADO |
| D07-R02 | Cada indicador mostra critério, fonte e limitação. | Contrato de métricas e inspeção visual. | NÃO INICIADO |
| D07-R03 | Painel não transforma métrica demonstrativa em resultado científico. | Teste de rotulagem e revisão humana. | NÃO INICIADO |
| D08-R01 | Busca retorna literatura real com DOI/link verificável e origem registrada. | Connector autorizado, fixture e teste de fonte. | NÃO INICIADO |
| D08-R02 | Relevância é contextual e não inventa artigo, autor ou DOI. | Testes de citações inválidas e revisão amostral. | NÃO INICIADO |
| D08-R03 | Falha da fonte não bloqueia o projeto nem cria referência falsa. | Teste de indisponibilidade e fallback. | NÃO INICIADO |
| D09-R01 | Eventos, versões, revisão e restauração mantêm sequência/numeração independentes. | Prisma, serviços e E2E PostgreSQL. | HOMOLOGADO LOCALMENTE |
| D09-R02 | Conflito 409 não cria evento/versão e preserva o vencedor. | E2E de concorrência e histórico. | HOMOLOGADO LOCALMENTE |
| D09-R03 | Consulta e comparação são somente leitura e restauração exige confirmação. | Playwright visual e API ownership. | IMPLEMENTADO, NÃO HOMOLOGADO |
| D10-R01 | Sessão nova recupera apenas contexto confirmado do próprio projeto. | Snapshot autenticado e teste de logout/login. | IMPLEMENTADO, NÃO HOMOLOGADO |
| D10-R02 | Dados ausentes/inválidos não são inferidos como objetivos ou metodologia. | Testes de estados científicos. | HOMOLOGADO LOCALMENTE |
| D10-R03 | Retenção, exclusão e consentimento da memória são explícitos. | Política e testes de retenção. | NÃO INICIADO |
| D11-R01 | Orientação distingue evidência persistida de sugestão da IA. | Contratos e teste de resposta. | IMPLEMENTADO, NÃO HOMOLOGADO |
| D11-R02 | Fontes e justificativas são rastreáveis ao evento/contexto que as originou. | IDs de origem e auditoria. | NÃO INICIADO |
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
