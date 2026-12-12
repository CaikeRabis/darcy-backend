# DARCY — Infraestrutura e hospedagem

**Última verificação local:** 11/12/2026
**Escopo:** reconciliação F07/F08 e preparação local; nenhuma alteração remota foi executada.

## 1. Visão geral

```mermaid
flowchart LR
  U[Pesquisador] --> L[Landing<br/>darcy.app.br]
  U --> F[Frontend React<br/>app.darcy.app.br]
  F --> B[Backend/API<br/>api.darcy.app.br]
  B --> A[Supabase Auth]
  B --> P[Supabase PostgreSQL<br/>Prisma]
  B --> AI[Provedor científico/IA]
```

O DARCY é composto por uma landing institucional separada, um frontend React
estático, uma API Node/Express e o projeto Supabase que fornece autenticação e
PostgreSQL. O frontend da aplicação **não está hospedado no EasyPanel**; sua
publicação histórica é manual no HostGator/cPanel. A landing não deve ser
confundida com o frontend da aplicação.

Estados usados neste documento:

- **CONFIRMADA:** observada no código, no Git local ou em evidência
  administrativa fornecida.
- **HISTÓRICA:** registrada anteriormente, sem comprovação independente nesta
  execução.
- **PENDENTE:** requer confirmação administrativa, consulta protegida ou
  artefato reproduzível.

## 2. Inventário de serviços

| Componente | Finalidade | Hospedagem | Projeto/serviço | Domínio | Repositório/branch | Diretório/método | Estado |
|---|---|---|---|---|---|---|---|
| Backend/API | Authenticated API, progresso, histórico e IA | EasyPanel em VPS | Projeto `darcy`, serviço `backend` | `https://api.darcy.app.br` | `CaikeRabis/darcy-backend`, `deploy/alpha-1.0` | Build Node e processo persistente | CONFIRMADA para a identificação administrativa; bytes em execução PENDENTES |
| Frontend | SPA React/Vite | HostGator/cPanel | Aplicação estática | `https://app.darcy.app.br` | `CaikeRabis/darcy-frontend`, publicação Alpha histórica | `/home2/met26370/app.darcy.app.br`, ZIP manual | Diretório e pacote CONFIRMADOS administrativamente; commit ativo PENDENTE |
| Landing | Site institucional | HostGator/cPanel (histórico) | Landing separada | `https://darcy.app.br` | Repositório/pacote atual PENDENTE | `/home2/met26370/darcy.app.br` (histórico) | HISTÓRICA; confirmar antes de operar |
| Auth/DB | Autenticação e PostgreSQL | Supabase | `Plataforma Darcy`, project ref registrado como `knexetasdgspwikpvjkx` | URL privada do projeto | Configuração fora do Git | Dashboard Supabase e URLs protegidas | Identidade administrativa CONFIRMADA; conexão efetiva Alpha PENDENTE |
| E2E remoto | Integração isolada | Supabase | project ref `awsjpeglhdrrojifnftu` | Não público | Perfis E2E protegidos | Nunca usar para Alpha | CONFIRMADA como distinta; não acessada nesta tarefa |
| R1 local | E2E offline com fakes | Docker local | `darcy-e2e-c0361-r1` | Loopback | Infra versionada no backend | Containers/volume locais | CONFIRMADA em ciclos anteriores |

Nenhum serviço de outro projeto da VPS é associado ao DARCY por inferência.

## 3. Backend — EasyPanel

Identificação administrativa disponível:

1. Acessar o painel EasyPanel autorizado.
2. Abrir o projeto `darcy`.
3. Selecionar o serviço `backend`.
4. Consultar **Source** para conferir repositório e branch.
5. Consultar **Deployments** para conferir timestamps, mensagem e status.
6. Relacionar a mensagem do deployment ao commit Git correspondente.
7. Conferir health/readiness do serviço e o commit/imagem efetivamente
   executados, quando o painel oferecer essa evidência.

O inventário administrativo aponta `deploy/alpha-1.0`, commit de referência
`1443d3c` e último deployment bem-sucedido em 18/11/2026. A mensagem do
deployment é compatível com esse commit, mas isso **não comprova os bytes em
execução**. Para fechar a cadeia de proveniência ainda é necessário capturar,
de forma autorizada, o identificador da imagem/build ou o SHA exposto pelo
processo em execução.

Não registrar tokens, variáveis de ambiente ou dados de acesso do EasyPanel.

## 4. Frontend — HostGator/cPanel

O frontend da aplicação é servido estaticamente em `app.darcy.app.br`, no
diretório identificado `/home2/met26370/app.darcy.app.br`. A publicação
histórica é feita por upload manual de ZIP, com `index.html`, `.htaccess` e
`assets/` na raiz.

O pacote local encontrado foi `darcy-app-alpha-1.0-r4.zip`. Ele contém 46
entradas e possui na raiz `index.html`, `.htaccess`, imagens e `assets/`.
O `index.html` referencia `assets/index-TtTp9T4e.js` e
`assets/index-DFOfsbBZ.css`; ambos coincidem byte a byte com o `dist` existente
no worktree local Alpha em `edec1c93`.

Essa comparação comprova a correspondência com o artefato local, não com o
commit efetivamente publicado: o worktree Alpha contém alterações não
commitadas e não foi reconstruído limpo nesta tarefa. A origem exata do ZIP
permanece **PENDENTE**.

Como verificação complementar, um worktree limpo de `edec1c93` foi instalado
com `npm ci` usando cache temporário privado e compilado sem IA externa. O build
passou com Vite `6.4.5`; gerou `assets/index-DxN6-Gpw.js` e
`assets/index-DFOfsbBZ.css`. O CSS coincidiu com o ZIP R4, mas o `index.html` e
o JavaScript principal diferiram (`index` SHA-256
`63d00918f6df7079b2fcf11f6cda8e30f6c9a6e8596127d51b6149cb5dedb54a`; JS
`56436f9fbb99c75b31ce150c0a92acf4e290cb0e76c94d1869cc7b44d4867d14`). Isso
confirma a necessidade de registrar a versão efetiva das ferramentas e as
variáveis públicas do build antes de declarar uma publicação reproduzível.

O `.htaccess` observado força HTTPS, preserva `.well-known`, arquivos e
diretórios reais, e redireciona o restante para `index.html`.

Procedimento futuro sem sobrescrita:

1. Baixar/listar o pacote atualmente publicado sem substituir arquivos.
2. Registrar nomes, tamanhos e hashes de `index.html` e `assets/*`.
3. Reproduzir um build limpo do commit candidato em worktree isolado.
4. Comparar hashes e referências do `index.html`.
5. Fazer backup do diretório remoto antes de qualquer upload autorizado.
6. Publicar em diretório temporário, validar, e só então promover os arquivos.

A landing `darcy.app.br` permanece documentada separadamente e não deve ser
alterada durante uma atualização do frontend.

## 5. Supabase e isolamento

O projeto Alpha é identificado administrativamente como `Plataforma Darcy`,
com project ref `knexetasdgspwikpvjkx`. O project ref E2E remoto é
`awsjpeglhdrrojifnftu`; o R1 é local e usa apenas loopback. A maturação local
usa os perfis de desenvolvimento correspondentes. Nenhuma identidade deve ser
aceita apenas por nome: antes de conectar, derivar e conferir a referência a
partir de Auth, `DATABASE_URL` e `DIRECT_URL`, sem imprimir valores.

O procedimento protegido para inventário de migrations deve:

- exigir uma referência Alpha confirmada por fonte administrativa independente;
- rejeitar E2E remoto, R1 e qualquer referência não comprovada;
- usar somente consultas de metadados em `_prisma_migrations`;
- distinguir falha de conexão de migration pendente/divergente;
- não oferecer `migrate deploy`, `db push`, reset ou qualquer escrita.

Essa consulta não foi executada nesta F07/F08/F09. Não há autorização para acessar o
E2E remoto nem para aplicar migrations.

Inventário no código local:

- Alpha (`deploy/alpha-1.0`): `20260929120000_initial_domain` e
  `20261027150000_profile_personalization`.
- Maturação (`desenvolvimento/maturacao-darcy`): migration inicial, histórico,
  revisão otimista, versões textuais, restauração e diagnóstico científico.

O banco Alpha pode não possuir as migrations da maturação; a aplicação efetiva
no banco continua PENDENTE de consulta protegida. A divergência do relatório
anterior veio de uma listagem incompleta do índice Git, que não refletia o
diretório de migrations efetivo do worktree Alpha.

Checksums SHA-256 dos SQL relevantes no código local:

| Migration | Alpha | Maturação |
|---|---|---|
| `20260929120000_initial_domain` | `ecc16adebd8c48baccbff149c81a582d0d430cb5b9a88334907d6c3f87edb21f` | idêntico |
| `20261027150000_profile_personalization` | `47250d6bf3e870e4729f77d6c8dbddf3fd5cc1acc3d78bd7896b34f93d8ba16b` | ausente |
| `20261023140000_resumo_academico_history` | ausente | `521454a921f3d595bdfc4bb805bbb930b0880496d914b5d2606df7e7941a471a` |
| `20261023150000_resumo_academico_progress_revision` | ausente | `a339d95ca01231a083dc7635a689ef0b3b9b741bad483a75058dfcdbd3a50e66` |
| `20261024120000_resumo_academico_text_versions` | ausente | `39c2fb0b830b4bd3170ce8c38574e10fd12b9c8ac71ff4152fc7932bc7051b69` |
| `20261103120000_resumo_academico_restoration_event` | ausente | `e3c3806c20e9716b96c8fd0d3a17237f7e90e3e581ec45e84fcd02e128def09d` |
| `20261124190000_resumo_academico_scientific_diagnoses` | ausente | `7aecd5b707c2723dc3727a4856a28dde151cf1b3af01c2af7bf1e5930c00f183` |

As migrations de histórico, revisão, versões, restauração e diagnósticos são
aditivas e dependem das tabelas/enumerações criadas anteriormente. A migration
Alpha de personalização adiciona apenas `profiles.full_name` e `profiles.phone`.
O schema Alpha e `ProfileService` usam esses campos; o schema de maturação atual
não os declara e o serviço correspondente não está presente nessa linha. Essa
é uma incompatibilidade real de modelo, não uma divergência de checksum.

Não é seguro copiar a migration Alpha diretamente para uma base de maturação já
com migrations posteriores: a ordem histórica ficaria divergente. A estratégia
recomendada é uma migration futura, aditiva e idempotente, com `ADD COLUMN IF
NOT EXISTS`, acompanhada da inclusão dos campos no schema e de testes em bancos
descartáveis. Essa ponte não foi criada nem aplicada nesta tarefa.

## 6. Ambientes

| Ambiente | Finalidade | Identidade | Restrições |
|---|---|---|---|
| Alpha publicado | Serviço público de referência | Supabase Alpha + EasyPanel/HostGator | Não alterar sem autorização de publicação e migration |
| Maturação local | Desenvolvimento e regressão | Branch `desenvolvimento/maturacao-darcy` | Não presumir que representa o Alpha publicado |
| R1 local | E2E offline seguro | Docker `darcy-e2e-c0361-r1`, loopback, providers fake | Sem IA externa, sem banco remoto |
| E2E remoto | Testes PostgreSQL/Auth sintéticos | Supabase `awsjpeglhdrrojifnftu` | Isolado do Alpha; não acessado nesta tarefa |
| Produção separada | Não comprovada como ambiente distinto no inventário atual | PENDENTE | Não presumir nem acessar |

## 7. Reconciliação Alpha versus maturação

### Backend

O Alpha de referência está em `1443d3ce` na branch `deploy/alpha-1.0`; a
maturação está em `81217037` na branch `desenvolvimento/maturacao-darcy`.
Entre elas há alterações de configuração, segurança, guards E2E, rate limiting,
diagnóstico científico, histórico, revisão e versionamento. A Alpha contém o
domínio inicial e a personalização de perfil; a maturação contém mudanças
aditivas posteriores.

A candidata F05 Alpha está no worktree isolado
`.worktrees/backend-alpha-f05-sec`, derivado de `1443d3c`, e permanece sem
commit. Ela atualiza `morgan` para `1.12.1`, fixa `proxy-addr 2.0.8`,
`body-parser 1.20.9` e `qs 6.16.1`, além de registrar `engines` no lockfile.
O commit de maturação `d3b99bd` contém os mesmos patches funcionais de
dependências, mas não é a candidata Alpha: suas árvores e lockfiles devem ser
tratados separadamente.

Auditoria local da candidata Alpha F05: `npm audit --omit=dev` ainda reporta
5 vulnerabilidades **high** em `@prisma/config`, `deepmerge-ts`, `effect`,
`prisma` e `zod`. As correções automáticas propostas exigem Prisma 7.10.1 e
Zod 4.6.7 (majors), portanto não foram aplicadas. A auditoria completa também
reporta 2 critical e 7 high em dependências de desenvolvimento, sobretudo
Vitest/Vite e transitivas; isso não autoriza atualização indiscriminada.
Essa correção não foi publicada na branch Alpha.

O rate limiting da maturação (`92b9924c`) limita uso e concorrência por usuário,
mas sua capacidade é por processo; uma futura publicação deve avaliar o
comportamento com múltiplas réplicas. Providers podem permanecer pendentes sem
timeout operacional; smoke tests futuros devem cobrir timeout, cancelamento e
limites.

Sequência de schema observada no código de maturação (provisória para qualquer
futura atualização Alpha): `20260929120000_initial_domain` →
`20261023140000_resumo_academico_history` →
`20261023150000_resumo_academico_progress_revision` →
`20261024120000_resumo_academico_text_versions` →
`20261103120000_resumo_academico_restoration_event` →
`20261124190000_resumo_academico_scientific_diagnoses`. A Alpha local contém a
migration inicial e a migration de personalização; a sequência não deve ser aplicada remotamente sem
inventário protegido, backup verificável e autorização específica.

### Frontend

O Alpha local está em `edec1c93` na branch `deploy/alpha-1.0`; a maturação está
em `3e39467`. A maturação contém histórico, diagnóstico científico, concorrência
e restauração que não devem ser ativados no Alpha sem homologação e autorização.
`VITE_RESUMO_HISTORY_ENABLED` e outras flags experimentais devem permanecer
desativadas nos builds Alpha.

O frontend recebe `VITE_API_BASE_URL`, `VITE_SUPABASE_URL` e
`VITE_SUPABASE_PUBLISHABLE_KEY` no build. Chaves privadas, service role,
DATABASE_URL e credenciais de IA nunca podem ser incorporadas ao bundle.

## 8. Validação F09

Validações offline no commit documental e no código de maturação:

- Vitest backend: **390/390**.
- TypeScript e test-typecheck: aprovados.
- Build backend: aprovado.
- Prisma validate em worktree limpo da maturação: aprovado.
- Prisma validate em worktree limpo do Alpha: aprovado.
- `git diff --check`: aprovado.
- Worktrees temporários e caches privados removidos após os builds.

Os cenários PostgreSQL sintéticos A (instalação nova), B (evolução do Alpha) e
C (evolução da maturação) **não foram executados**: o daemon Docker e um
servidor PostgreSQL local estavam indisponíveis. Não foram usados R1, E2E
remoto, Alpha ou qualquer volume persistente como substituto. A ausência desses
testes mantém a reconciliação de histórico em estado **PENDENTE** para a próxima
autorização.

Os workflows CI não contêm etapas de deploy, SSH, cPanel, EasyPanel ou
migration. O Backend CI do commit documental permaneceu apto a executar apenas
instalação, typecheck, build, testes e `prisma validate` sintético.

## 9. Segurança e futura atualização

Antes de qualquer atualização Alpha:

1. Confirmar o SHA/imagem realmente em execução no EasyPanel.
2. Revalidar a identidade Supabase Alpha por fonte administrativa independente.
3. Preparar backup verificável e plano de recuperação do banco.
4. Avaliar a candidata F05 na árvore Alpha, sem major upgrades automáticos.
5. Validar CORS, Auth, rate limiting por processo e timeouts de providers.
6. Executar `npm ci`, typecheck, testes, build, Prisma validate e auditoria de
   segredos em worktrees limpos.
7. Publicar backend no EasyPanel e frontend no cPanel em etapas reversíveis.
8. Executar smoke tests sintéticos sem IA paga e monitorar erros, latência,
   409/429, readiness e consumo de IA.

Rollback de código é distinto de recuperação de banco: reverter o processo ou
artefato não desfaz migrations. Qualquer migration exige backup, janela,
compatibilidade retroativa e plano de restauração aprovados separadamente.

## 10. Procedimentos futuros

### Localizar serviços

- EasyPanel: projeto `darcy` → serviço `backend` → Source/Deployments.
- HostGator: cPanel → domínio `app.darcy.app.br` → diretório identificado;
  landing e aplicação devem ser tratados como sites distintos.
- Supabase: dashboard administrativo → conferir nome, project ref e ambiente;
  nunca copiar credenciais para documentação.

### Identificar versão publicada

Confrontar branch, SHA, mensagem de deployment, imagem/build e health check.
Para o frontend, comparar hashes dos artefatos publicados com um build limpo do
commit candidato; não assumir que o último ZIP é o ativo.

### Conferir migrations

Após confirmar identidade e autorização, usar somente o launcher protegido de
leitura para listar `_prisma_migrations`. Registrar aplicadas, pendentes,
divergentes e falhas sem conteúdo sensível.

### Preparar publicação e recuperação

Congelar o conjunto de commits, aguardar CI verde, fazer backup verificável,
publicar em ordem compatível, validar health/readiness e smoke tests, e manter o
artefato anterior disponível. Para falha de banco, usar o plano de backup e
recuperação aprovado; não tratar rollback de código como rollback de schema.

## 11. Manutenção

Sempre que hospedagem, domínio, branch de deploy, serviço, banco ou procedimento
de publicação mudar, atualizar este documento no mesmo ciclo autorizado. Registrar
a data e a origem das evidências, mantendo a distinção entre CONFIRMADA,
HISTÓRICA e PENDENTE. Não converter observações administrativas em fatos de
runtime sem comprovação independente.

## 12. F10 — compatibilidade de perfil e histórico Prisma

### Implementação local candidata

A árvore de maturação recebeu localmente, sem publicação, os campos opcionais
`Profile.fullName` (mapeado para `profiles.full_name`) e `Profile.phone`, além
da cópia exata da migration histórica Alpha
`20261027150000_profile_personalization`. O SHA-256 do SQL permanece
`47250d6bf3e870e4729f77d6c8dbddf3fd5cc1acc3d78bd7896b34f93d8ba16b`.

O `ProfileService` agora mantém a identidade pelo UUID autenticado, preenche
metadados somente quando o campo ainda está nulo, normaliza telefone brasileiro
e expõe leitura/atualização autenticadas no contrato `/api/auth/me`. Nenhum
campo recebido pelo cliente é usado para autorização. A alteração é compatível
com perfis legados nulos e não altera projetos, histórico, revisão, versões ou
diagnósticos.

### Validação dinâmica e publicação controlada

As validações offline locais passaram: Prisma generate/validate, TypeScript,
test-typecheck, build, `git diff --check`, varredura de segredos e testes
direcionados de perfil/autenticação (5 testes).

Os três cenários PostgreSQL foram executados em containers descartáveis
`postgres:17-alpine`, rede exclusiva e portas loopback, sem volume persistente:

- **A — instalação nova:** sete migrations aplicadas desde o banco vazio;
  status final sem pendências.
- **B — evolução Alpha:** `initial_domain` + `profile_personalization`, perfil
  sintético inserido, demais migrations aplicadas; `full_name` e `phone`
  preservados.
- **C — evolução maturação:** seis migrations originais e dados sintéticos de
  projeto, progresso, histórico, versão e diagnóstico; a migration histórica
  de personalização foi aplicada posteriormente sem divergência.

Nos três bancos o schema de tabelas, colunas e enums foi idêntico; cada
migration apareceu uma única vez, a segunda execução de `migrate deploy` foi
idempotente e `migrate status` retornou schema atualizado. O smoke funcional
confirmou atualização parcial, preservação de valores existentes, rejeição de
`null` e isolamento entre perfis sintéticos. Os containers, a rede e os
arquivos temporários foram removidos ao final; R1, E2E remoto, Alpha e produção
não foram acessados.

A F10 foi tecnicamente validada e consolidada no commit `81217037`, publicado
na branch `desenvolvimento/maturacao-darcy`; o Backend CI correspondente foi
aprovado. Nenhuma alteração F10 foi publicada no Alpha.

### Reprodução futura dos cenários PostgreSQL

Com um PostgreSQL descartável disponível, os cenários devem ser executados em
três bancos/containers identificados exclusivamente para a execução: A inicia
vazio e aplica a sequência completa; B aplica primeiro `initial_domain` e
`profile_personalization`, insere um perfil sintético e então aplica apenas as
migrations restantes da linha consolidada; C aplica as seis migrations da maturação, insere projeto/progresso,
histórico, versão e diagnóstico sintéticos e então aplica a linha consolidada.
Cada cenário usa `DATABASE_URL` e `DIRECT_URL` temporários apontando para o
mesmo banco local, executa `npx prisma migrate deploy --schema=prisma/schema.prisma`
e consulta apenas `_prisma_migrations`, `profiles` e as tabelas sintéticas para
comprovar ausência de divergência, duplicação e perda de dados. A execução deve
terminar com `prisma migrate status` sem pendências e destruir somente os
recursos temporários identificados. Esses comandos permanecem um plano
reprodutível; foi executado na F10 com containers descartáveis e cleanup
verificado.

## Referências

- [Contexto persistente e governança](governance/DARCY_CONTEXT.md)
- [Contrato do histórico](FASE_4B_1_B_CONTRATO_HISTORICO_RESUMO.md)
- [Estrutura de versões textuais](FASE_4B_1_D2_ESTRUTURA_VERSOES_TEXTUAIS.md)
- Documento relacionado no repositório irmão: `darcy-frontend/docs/DEPLOY_HOSTINGER_VPS.md`.

## 13. F11 — inventário protegido do Alpha e prontidão operacional

### Identidade e proveniência

Confirmado localmente:

- Backend Alpha: worktree `deploy/alpha-1.0`, commit `1443d3ce`.
- Frontend Alpha: worktree `deploy/alpha-1.0`, commit `edec1c93`.
- Backend maturação: commit `81217037`.
- Frontend maturação: commit `3e39467`.
- Projeto administrativo Alpha conhecido: `Plataforma Darcy`, ref
  `knexetasdgspwikpvjkx`.
- E2E remoto distinto: `awsjpeglhdrrojifnftu`.

Pendente: não há sessão administrativa protegida disponível nesta execução
para comprovar o SHA/imagem efetivamente ativo no EasyPanel, os arquivos
publicados no HostGator ou a correspondência efetiva entre o backend implantado
e o projeto Supabase Alpha. Os commits locais não são tratados como prova dos
bytes em execução.

### Migrations Alpha

O inventário local contém somente:

1. `20260929120000_initial_domain` —
   `ecc16adebd8c48baccbff149c81a582d0d430cb5b9a88334907d6c3f87edb21f`;
2. `20261027150000_profile_personalization` —
   `47250d6bf3e870e4729f77d6c8dbddf3fd5cc1acc3d78bd7896b34f93d8ba16b`.

O histórico **real** do banco Alpha permanece não verificado. Não foi feita
conexão porque o único identificador conhecido não comprova, por si só, o alvo
efetivamente usado pelo serviço e não há credencial/consulta administrativa
restrita a metadados disponível. Nenhuma migration, backup ou consulta remota
foi executada.

### Segurança F05

A auditoria local `npm audit --omit=dev` da candidata isolada reporta cinco
achados **high**: `@prisma/config`, `deepmerge-ts`, `effect`, `prisma` e `zod`.
As correções oferecidas exigem Prisma 7.10.1 e Zod 4.6.7, ambos major, e não
foram aplicadas.

`@prisma/config`, `deepmerge-ts`, `effect` e `prisma` pertencem ao caminho do
CLI/geração/migration e não são carregados pelo `npm start` como dependências da
API HTTP; permanecem, contudo, risco de supply chain e de manutenção/CI. `zod`
é runtime e valida corpos de chat, quick actions e progresso. O Express limita
o corpo a 1 MB, mas alguns arrays/records permanecem sem limites explícitos;
uma atualização futura deve impor limites de cardinalidade e tamanho antes de
aceitar o risco. A candidata F05 (morgan 1.12.1, proxy-addr 2.0.8,
body-parser 1.20.9 e qs 6.16.1) continua sem commit/publicação, portanto não é
mitigação do Alpha ativo.

Não há aceite automático desses riscos. A decisão humana deve escolher entre
atualização major testada, mitigação de entrada/observabilidade ou bloqueio da
publicação.

### IA e consumo

Os limites da maturação são 10 chat/minuto, 6 quick-action/minuto, 3
diagnósticos/minuto, concorrência 2 por usuário e 10 por processo, com janela
de 45 segundos. A política permanece desativada por padrão e não foi habilitada.

O armazenamento é local ao processo; o número de réplicas Alpha não foi
confirmado. Em múltiplas réplicas os limites não são globais. Os providers
também podem continuar executando após o 504 do deadline. Antes de habilitar a
política, exigir número de réplicas conhecido, store compartilhado (ou afinidade
explicitamente justificada), timeout/cancelamento do SDK, orçamento por usuário,
telemetria de 429/504/latência/tokens e alertas de custo. Nenhuma chamada real
de IA foi feita nesta F11.

### Plano operacional futuro

1. Confirmar administrativamente EasyPanel, HostGator, SHA/imagem ativa e ref
   Supabase Alpha.
2. Obter acesso de leitura mínimo e consultar apenas `_prisma_migrations`,
   conferindo nomes, estados e checksums.
3. Gerar backup consistente aprovado, verificar restauração em ambiente
   descartável e manter o artefato anterior disponível.
4. Aprovar a candidata de dependências ou mitigação, executar CI limpo e
   publicar backend compatível com o schema; só depois publicar o artefato
   estático do frontend.
5. Manter flags experimentais desativadas, validar health/readiness e executar
   smoke tests sintéticos de autenticação, ownership, autosave, revisão,
   histórico e restauração.
6. Monitorar erros, 409/429/504, latência e custos. Rollback de código ou flag
   não desfaz migration; recuperação de banco deve usar o backup verificado.

### Parecer F11

**GO CONDICIONAL para preparação operacional.** A análise local, os artefatos
de referência e o plano estão prontos. A atualização Alpha permanece bloqueada
até a confirmação independente da identidade ativa, o inventário protegido do
banco, a decisão sobre os cinco achados high e a aprovação explícita de backup,
migration e publicação.
