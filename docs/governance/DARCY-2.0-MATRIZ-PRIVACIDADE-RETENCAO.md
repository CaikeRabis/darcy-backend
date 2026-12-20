# DARCY 2.0 — Matriz de privacidade e retenção da memória científica

Status: inventário técnico da F26; não constitui política integral de D10.

| Dado | Finalidade | Relação/ownership | Retenção e exclusão | Consentimento/pontos pendentes |
| --- | --- | --- | --- | --- |
| DOI e metadados da referência | Identificar a publicação selecionada | Projeto e perfil autenticados | Segue a biblioteca do projeto; exclusão depende das relações | Definir informação ao pesquisador e política de fonte externa |
| Afirmação vinculada | Registrar a associação declarada pelo pesquisador | Projeto, perfil e referência | Remoção explícita; não apagar silenciosamente relações dependentes | Explicar que a associação não é validação científica |
| Paráfrase e localização | Registrar o elemento consultado sem importar artigo integral | Evidência e referência do projeto | Retenção ainda não definida; exclusão deve ser explícita | Confirmar limites de conteúdo e orientação autoral |
| Trecho curto opcional | Apoiar a memória do pesquisador em limite reduzido | Evidência do projeto | Retenção ainda não definida; nunca é enviado automaticamente a providers | Informar responsabilidade do pesquisador e direitos autorais |
| Interpretação e limitação | Preservar a leitura crítica do pesquisador | Evidência, perfil e revisão/versão | Retenção ainda não definida; deve acompanhar exclusão da evidência | Definir consentimento e exportação |
| Avaliação autoral | Classificar `em_analise`, apoio, contraponto ou inconclusiva | Evidência do projeto | Retenção ainda não definida | Não apresentar como comprovação independente |

## Controles da F26

- O backend exige autenticação, ownership e projeto `resumo_academico` antes de
  consultar ou alterar evidências.
- Conteúdo externo e texto autoral são tratados como dados; não há execução de
  HTML, script ou instruções contidas nos campos.
- A Matriz não é enviada automaticamente a provedores de IA, não cria
  diagnósticos e não altera textos, decisões ou históricos.
- A remoção de uma evidência é explícita e respeita a revisão esperada.
- O limite do trecho opcional é 1.000 caracteres; os demais campos têm limites
  documentados no serviço.

## Pendências D10

Ainda é necessário aprovar política de retenção, exclusão de projeto, exportação,
transferência para terceiros, consentimento informado e eventual avaliação ética.
Até essa aprovação, a funcionalidade permanece restrita à maturação local e não
está autorizada para Alpha ou produção.
## Controles adicionais da F27

- A revisão crítica lê somente os metadados, relações e avaliações já
  persistidos no projeto autenticado; não armazena novas respostas ou
  classificações.
- Perguntas e contagens são derivadas localmente, sem leitura integral de
  publicações e sem envio do contexto a providers externos.
- A ausência de evidência, a inconclusão e o contraponto permanecem estados
  declarados pelo pesquisador, não conclusões do sistema.
- A interface não altera texto, progresso, histórico, versões ou decisões sem
  ação explícita pelos mecanismos já existentes.
## F28 — dados do piloto ainda não iniciado

O piloto foi apenas preparado. O desenho prevê códigos não identificáveis
diretamente, respostas estruturadas, comentários opcionais revisados e nenhum
nome, contato, IP, localização, token ou texto de pesquisa real. As respostas
de eventual participante ficarão fora do Git e sem armazenamento remoto até que
finalidade, hipótese legal, retenção, exclusão, responsabilidades e eventual
avaliação ética sejam aprovadas. Pseudonimização não é tratada como anonimização
automática.

## F29 — inventário operacional do projeto e controles disponíveis

| Categoria | Origem/armazenamento | Finalidade | Exportação | Exclusão/desvinculação | Risco e decisão pendente |
| --- | --- | --- | --- | --- | --- |
| Perfil operacional | Perfil autenticado; não incluído no export do projeto | Identidade e ownership | Fora do escopo F29 | Regras de perfil existentes; não alteradas | Definir retenção e atendimento de solicitações |
| Projeto e progresso | `Project` e progresso JSONB | Continuidade do Resumo Acadêmico | Export JSON v1 do projeto próprio | Solicitação registrada; nenhuma exclusão automática | Preservar revisão, ownership e integridade |
| Histórico e versões textuais | Eventos, snapshots e referências | Auditoria científica e restauração | Exportados com metadados e conteúdo | Depende de retenção e preservação | Não apagar marcos autorais silenciosamente |
| Diagnósticos e revisões | Entidades científicas persistidas | Contexto e revisão comentada | Exportados sem credenciais | Exclusão futura deve preservar vínculos | Não confundir diagnóstico com verdade científica |
| Referências, afirmações e evidências | Biblioteca e relações do projeto | Fundamentação rastreável | Exportadas com relações e limitações | Remoção explícita conforme regras | Direitos autorais e retenção pendentes |
| Piloto F28 | Fixture sintética; participantes reais não coletados | Preparar avaliação humana | Não há dados humanos nesta etapa | Sem expurgo automático | Separar SaaS de pesquisa com participantes |
| Logs técnicos | Runtime/observabilidade | Segurança e diagnóstico | Fora do export de projeto | Política operacional pendente | Não registrar conteúdo exportado ou segredos |
| Integrações externas | Nenhuma transmissão nova ativada | Futuro suporte científico | Não aplicável | Preferências ainda não implementadas | Não enviar textos privados a IA real |

### Controles implementados na F29

- `GET /api/projects/:projectId/privacy/export` exige autenticação, ownership e
  projeto `resumo_academico`; retorna JSON versionado sem perfil, credenciais,
  tokens ou URL pública de download.
- `POST /api/projects/:projectId/privacy/deletion-request` exige
  `{ confirmation: true }`, grava uma solicitação pendente e usa chave única
  por projeto/perfil para evitar duplicação técnica.
- `PrivacySettings` exibe categorias, limitações, loading/erro/sucesso e baixa
  o arquivo localmente. Nenhum conteúdo é enviado para logs ou providers.

### Decisões humanas ainda necessárias

1. Aprovar categorias e prazos de retenção para SaaS, histórico e logs.
2. Definir responsáveis, base legal e fluxo de revisão/conclusão de exclusões.
3. Aprovar o contrato de informação/autorização para processamento por provider.
4. Definir separação institucional, governança e eventual avaliação ética do
   piloto F28 antes de qualquer coleta humana.

## Evidências F30 — homologação técnica local

- A migration de solicitações foi aplicada somente em dois bancos PostgreSQL
  temporários de loopback. O banco novo e o banco evolutivo terminaram com 13
  migrations aplicadas e schema Prisma atualizado; nenhum banco persistente foi
  acessado.
- A exportação usa estrutura explícita, headers `private, no-store`, download
  local e não cria URL pública. O arquivo pode conter dados pessoais ou
  científicos que o próprio projeto armazenar; o limite de sanitização por nome
  de campo está documentado e não promete detectar segredos literais em textos.
- A solicitação de exclusão segue não destrutiva, confirmada e idempotente. Não
  há expurgo, painel administrativo ou prazo de retenção implementado.
