import {
  getOwnedResumoAcademicoBibliographicContext,
  type ResumoAcademicoBibliographicContext,
  type ResumoAcademicoBibliographicContextClaim,
  type ResumoAcademicoBibliographicContextEvidence,
} from './ResumoAcademicoBibliographicContextService'

export type CriticalReviewDimension =
  | 'correspondencia_tematica'
  | 'natureza_da_evidencia'
  | 'alcance_metodologico'
  | 'limitacoes_contrapontos'
  | 'decisao_autoral'

export type CriticalReviewPromptStatus = 'orientacao_contextual' | 'orientacao_geral' | 'pendencia_observavel'

export interface ResumoAcademicoCriticalReviewPrompt {
  id: string
  dimension: CriticalReviewDimension
  question: string
  rationale: string
  status: CriticalReviewPromptStatus
  sourceClaimId: string | null
  sourceEvidenceIds: string[]
}

export interface ResumoAcademicoCriticalReviewItem {
  claimId: string
  claim: string
  referenceId: string
  referenceTitle: string | null
  referenceDoi: string | null
  evidenceIds: string[]
  assessments: string[]
  stale: boolean
  prompts: ResumoAcademicoCriticalReviewPrompt[]
}

export interface ResumoAcademicoCriticalReview {
  projectId: string
  revision: number
  items: ResumoAcademicoCriticalReviewItem[]
  generalPrompts: ResumoAcademicoCriticalReviewPrompt[]
  summary: {
    claimsWithoutEvidenceCount: number
    evidenceInAnalysisCount: number
    inconclusiveEvidenceCount: number
    counterpointEvidenceCount: number
    staleRecordCount: number
    referencesWithoutClaimCount: number
  }
  limitations: string[]
}

function prompt(
  claim: ResumoAcademicoBibliographicContextClaim | null,
  evidences: ResumoAcademicoBibliographicContextEvidence[],
  dimension: CriticalReviewDimension,
  question: string,
  rationale: string,
  status: CriticalReviewPromptStatus,
): ResumoAcademicoCriticalReviewPrompt {
  return {
    id: `${claim?.id ?? 'project'}-${dimension}`,
    dimension,
    question,
    rationale,
    status,
    sourceClaimId: claim?.id ?? null,
    sourceEvidenceIds: evidences.map((evidence) => evidence.id),
  }
}

function promptsForClaim(
  claim: ResumoAcademicoBibliographicContextClaim,
  evidences: ResumoAcademicoBibliographicContextEvidence[],
): ResumoAcademicoCriticalReviewPrompt[] {
  const contextual = evidences.length > 0
  const status: CriticalReviewPromptStatus = contextual ? 'orientacao_contextual' : 'pendencia_observavel'
  const assessment = evidences[0]?.assessment
  const decisionQuestion = assessment === 'possivel_apoio'
    ? 'O que, exatamente, no registro e na fonte permite manter a hipótese de possível apoio, sem tratá-la como comprovação?'
    : assessment === 'possivel_contraponto'
      ? 'Quais condições ou interpretações alternativas você precisa examinar diante do possível contraponto registrado?'
      : assessment === 'inconclusiva'
        ? 'Que informação adicional seria necessária para sair da avaliação inconclusiva, ou é mais adequado preservar essa incerteza?'
        : 'Você deseja manter a interpretação, revisá-la, examinar novamente a fonte ou procurar fundamentação adicional?'

  const result = [
    prompt(claim, evidences, 'correspondencia_tematica',
      contextual
        ? 'Ao reler a publicação e a evidência registrada, qual fenômeno, população ou conceito é efetivamente compartilhado com a afirmação?'
        : 'Qual fenômeno, população ou conceito da afirmação você precisa localizar na publicação antes de registrar uma evidência?',
      contextual
        ? 'A pergunta parte da associação existente, mas a correspondência precisa ser examinada pelo pesquisador.'
        : 'Não há evidência registrada; a orientação é localizar o elemento pertinente sem inventá-lo.', status),
    prompt(claim, evidences, 'natureza_da_evidencia',
      contextual
        ? 'O elemento registrado corresponde a um resultado, argumento teórico, descrição metodológica, hipótese ou outra natureza que você deve nomear?'
        : 'Que natureza de elemento você procura na publicação: resultado, argumento teórico, procedimento, hipótese ou outra?',
      'O sistema não infere a natureza do elemento a partir da ausência de informação.', status),
    prompt(claim, evidences, 'alcance_metodologico',
      contextual
        ? 'Que procedimento, resultado ou limite metodológico da fonte delimita o alcance da afirmação que você pretende sustentar?'
        : 'Que procedimento ou resultado da fonte precisaria ser conferido antes de relacioná-lo ao alcance da afirmação?',
      'A pergunta convida à comparação entre afirmação, método e resultado; não produz julgamento automático.', status),
    prompt(claim, evidences, 'limitacoes_contrapontos',
      evidences.some((evidence) => Boolean(evidence.limitation))
        ? 'A limitação registrada é suficiente para orientar a leitura ou há condições, resultados divergentes e interpretações alternativas a examinar?'
        : 'Que limitação, condição, resultado divergente ou interpretação alternativa pode alterar a leitura desta relação?',
      'Limitações e contrapontos permanecem declarações do pesquisador até eventual validação independente.', status),
    prompt(claim, evidences, 'decisao_autoral', decisionQuestion,
      'A decisão sobre manter, revisar ou investigar a relação pertence ao pesquisador e não altera o texto automaticamente.', status),
  ]

  if (claim.stale || evidences.some((evidence) => evidence.stale)) {
    result.push(prompt(claim, evidences, 'decisao_autoral',
      'Este registro está associado a uma revisão textual anterior. Você deseja reexaminar a fonte antes de reutilizar essa interpretação na revisão atual?',
      'A associação histórica é preservada e não é transferida automaticamente para uma nova revisão.', 'pendencia_observavel'))
    result[result.length - 1] = { ...result[result.length - 1], id: `${claim.id}-revisao_textual` }
  }

  return result
}

function generalPrompt(
  id: string,
  question: string,
  rationale: string,
): ResumoAcademicoCriticalReviewPrompt {
  return { id, dimension: 'correspondencia_tematica', question, rationale, status: 'orientacao_geral', sourceClaimId: null, sourceEvidenceIds: [] }
}

export function buildResumoAcademicoCriticalReview(context: ResumoAcademicoBibliographicContext): ResumoAcademicoCriticalReview {
  const evidencesByClaim = new Map<string, ResumoAcademicoBibliographicContextEvidence[]>()
  for (const evidence of context.evidences) {
    const current = evidencesByClaim.get(evidence.claimId) ?? []
    current.push(evidence)
    evidencesByClaim.set(evidence.claimId, current)
  }

  const items = context.claims.map((claim) => {
    const evidences = evidencesByClaim.get(claim.id) ?? []
    return {
      claimId: claim.id,
      claim: claim.claim,
      referenceId: claim.referenceId,
      referenceTitle: claim.referenceTitle,
      referenceDoi: claim.referenceDoi,
      evidenceIds: evidences.map((evidence) => evidence.id),
      assessments: [...new Set(evidences.map((evidence) => evidence.assessment))],
      stale: claim.stale || evidences.some((evidence) => evidence.stale),
      prompts: promptsForClaim(claim, evidences),
    }
  })

  const generalPrompts: ResumoAcademicoCriticalReviewPrompt[] = []
  if (context.references.length === 0) {
    generalPrompts.push(generalPrompt('project-no-library', 'Ainda não há referências na biblioteca deste projeto. Que publicação você precisa localizar para examinar uma afirmação específica?', 'Estado inicial observado; a ausência de referências não classifica a pesquisa como inadequada.'))
  } else if (context.claims.length === 0) {
    generalPrompts.push(generalPrompt('project-no-claims', 'Há referências selecionadas, mas nenhuma afirmação foi vinculada. Qual afirmação da sua pesquisa você deseja examinar antes de registrar evidências?', 'A orientação ajuda a iniciar a associação sem atribuir conteúdo à publicação.'))
  }

  return {
    projectId: context.projectId,
    revision: context.revision,
    items,
    generalPrompts,
    summary: {
      claimsWithoutEvidenceCount: items.filter((item) => item.evidenceIds.length === 0).length,
      evidenceInAnalysisCount: context.summary.evidenceInAnalysisCount,
      inconclusiveEvidenceCount: context.summary.inconclusiveCount,
      counterpointEvidenceCount: context.summary.possibleCounterpointCount,
      staleRecordCount: context.summary.staleClaimCount + context.summary.staleEvidenceCount,
      referencesWithoutClaimCount: context.summary.unlinkedReferenceCount,
    },
    limitations: [
      'As perguntas orientam a leitura crítica e não constituem validação científica independente.',
      'O sistema não lê nem verifica automaticamente o texto integral de publicações.',
      'Nenhuma pergunta altera texto, diagnóstico, classificação ou vínculo sem ação explícita do pesquisador.',
    ],
  }
}

export async function getOwnedResumoAcademicoCriticalReview(projectId: string, profileId: string): Promise<ResumoAcademicoCriticalReview | undefined> {
  const context = await getOwnedResumoAcademicoBibliographicContext(projectId, profileId)
  return context ? buildResumoAcademicoCriticalReview(context) : undefined
}
