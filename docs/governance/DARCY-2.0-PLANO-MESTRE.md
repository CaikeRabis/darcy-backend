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
| D06 | Revisão comentada | IMPLEMENTADO, NÃO HOMOLOGADO | `ScientificReviewService`, rotas autenticadas, card do diagnóstico, testes F13 e integração PostgreSQL sintética F14 | Homologação visual completa, acessibilidade e revisão com pesquisadores |
| D07 | DARCY Insight | NÃO INICIADO | Nenhum painel fundamentado localizado | Indicadores científicos com evidência rastreável |
| D08 | Artigos relacionados | NÃO INICIADO | Apenas sugestões textuais de referências | Busca real, DOI, links e relevância verificável |
| D09 | Registro autoral | HOMOLOGADO LOCALMENTE | Histórico, versões, restauração e concorrência PostgreSQL | Homologação visual completa e ativação Alpha |
| D10 | Memória científica contextual | IMPLEMENTADO, NÃO HOMOLOGADO | Snapshot autenticado, progresso persistente e revisão | Continuidade entre sessões e política de retenção |
| D11 | Fundamentação verificável | IMPLEMENTADO, NÃO HOMOLOGADO | Contratos de diagnóstico e referências sem fonte inventada | Proveniência externa e validação por usuários |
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
- Implementados sem homologação completa: **4** (D04, D06, D10, D11).
- Em desenvolvimento: **2** (D03, D05).
- Não iniciados: **4** (D07, D08, D12, D13).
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
