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
