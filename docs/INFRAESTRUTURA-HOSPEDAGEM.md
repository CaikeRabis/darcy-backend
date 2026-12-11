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

Essa consulta não foi executada nesta F07/F08. Não há autorização para acessar o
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
maturação está em `92b9924c` na branch `desenvolvimento/maturacao-darcy`.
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

## 8. Segurança e futura atualização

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

## 9. Procedimentos futuros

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

## 10. Manutenção

Sempre que hospedagem, domínio, branch de deploy, serviço, banco ou procedimento
de publicação mudar, atualizar este documento no mesmo ciclo autorizado. Registrar
a data e a origem das evidências, mantendo a distinção entre CONFIRMADA,
HISTÓRICA e PENDENTE. Não converter observações administrativas em fatos de
runtime sem comprovação independente.

## Referências

- [Contexto persistente e governança](governance/DARCY_CONTEXT.md)
- [Contrato do histórico](FASE_4B_1_B_CONTRATO_HISTORICO_RESUMO.md)
- [Estrutura de versões textuais](FASE_4B_1_D2_ESTRUTURA_VERSOES_TEXTUAIS.md)
- Documento relacionado no repositório irmão: `darcy-frontend/docs/DEPLOY_HOSTINGER_VPS.md`.
