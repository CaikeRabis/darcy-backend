/**
 * Projeto: DARCY — Sistema Inteligente de Orientação Científica
 *
 * Autor: Caike Carvalho Rabis
 *
 * Titular dos direitos patrimoniais: Escrita com Ciência
 *
 * Copyright (c) 2026 Escrita com Ciência.
 *
 * Todos os direitos reservados.
 *
 * Consulte NOTICE.txt para informações de titularidade.
 */


import {
  ProjectType,
  ResumoAcademicoEventActor,
  ResumoAcademicoEventType,
  ResumoAcademicoSection,
  ResumoAcademicoTextOrigin,
  Prisma,
} from '@prisma/client'
import { isDeepStrictEqual } from 'node:util'
import { z } from 'zod'
import { prisma } from '../lib/prisma'
import {
  ClassificacaoCnpqSchema,
  DecisaoAutoralSchema,
  ResumoAcademicoStateSchema,
  type ResumoAcademicoState,
} from '../schemas/resumoAcademico.schema'
import { createResumoAcademicoTextVersionInTransaction } from './ResumoAcademicoTextVersionService'
import type { ScientificClassificationContext } from '../types/darcy.types'

function parsePersistedProgress(progress: Prisma.JsonValue): ResumoAcademicoState {
  const parseResult = ResumoAcademicoStateSchema.safeParse(progress)

  if (!parseResult.success) {
    throw new Error('O progresso persistido possui formato inválido.')
  }

  return parseResult.data
}

type ResumoDatabaseClient = Pick<
  Prisma.TransactionClient,
  'project' | 'resumoAcademicoProgress' | 'resumoAcademicoHistoryEvent' | 'resumoAcademicoTextVersion'
>

const RESUMO_SECTIONS = [
  'contexto',
  'objetivo',
  'metodologia',
  'fundamentacao_teorica',
  'resultados',
] as const satisfies readonly ResumoAcademicoSection[]

const SECTION_LABELS: Record<ResumoAcademicoSection, string> = {
  contexto: 'Contexto',
  objetivo: 'Objetivo',
  metodologia: 'Metodologia',
  fundamentacao_teorica: 'Fundamentação teórica',
  resultados: 'Resultados',
}

const HISTORY_EVENT_ORDER: Record<ResumoAcademicoEventType, number> = {
  rascunho_gerado: 1,
  rascunho_regenerado: 2,
  secao_aprovada: 3,
  decisao_autoral_alterada: 4,
  classificacao_cientifica_alterada: 5,
  resumo_consolidado: 6,
  restauracao: 7,
  revisao_comentada_decidida: 8,
}

const MAX_SERIALIZABLE_TRANSACTION_ATTEMPTS = 3

interface HistoryEventCandidate {
  type: ResumoAcademicoEventType
  actor: ResumoAcademicoEventActor
  section?: ResumoAcademicoSection
  summary: string
}

export interface ResumoAcademicoHistoryEvent {
  id: string
  projectId: string
  sequence: number
  type: ResumoAcademicoEventType
  actor: ResumoAcademicoEventActor
  section: ResumoAcademicoSection | null
  summary: string
  contentVersionRef: string | null
  createdAt: Date
}

export interface ResumoAcademicoHistoryPage {
  events: ResumoAcademicoHistoryEvent[]
  nextCursor: number | null
}

export interface ResumoAcademicoProgressSnapshot {
  progress: ResumoAcademicoState | null
  revision: number
}

/**
 * Limites defensivos do contrato interno de contexto científico. Eles evitam
 * que uma futura orientação receba um JSONB inteiro ou um campo anormalmente
 * grande sem transformar conteúdo truncado em evidência científica.
 */
export const RESUMO_SCIENTIFIC_CONTEXT_MAX_FIELD_LENGTH = 4_000
export const RESUMO_SCIENTIFIC_CONTEXT_MAX_METHODOLOGY_ITEMS = 30
export const RESUMO_SCIENTIFIC_CONTEXT_MAX_METHODOLOGY_LENGTH = 8_000

export const ResumoScientificContextDataStateSchema = z.enum([
  'confirmado',
  'rascunho_persistido',
  'ausente',
  'invalido',
])

export const ResumoScientificContextDataOriginSchema = z.enum([
  'decisao_autoral',
  'resposta_usuario_persistida',
  'classificacao_cnpq_persistida',
  'identificacao_persistida',
  'nenhuma',
  'progresso_invalido',
])

const ResumoScientificContextTextFieldSchema = z.object({
  state: ResumoScientificContextDataStateSchema,
  origin: ResumoScientificContextDataOriginSchema,
  value: z.string().max(RESUMO_SCIENTIFIC_CONTEXT_MAX_FIELD_LENGTH).nullable(),
}).strict()

const ResumoScientificContextSpecificObjectivesSchema = z.object({
  state: ResumoScientificContextDataStateSchema,
  origin: ResumoScientificContextDataOriginSchema,
  values: z.array(z.string().min(1).max(RESUMO_SCIENTIFIC_CONTEXT_MAX_FIELD_LENGTH))
    .max(RESUMO_SCIENTIFIC_CONTEXT_MAX_METHODOLOGY_ITEMS),
}).strict()

const ResumoScientificContextMethodologySchema = z.object({
  state: ResumoScientificContextDataStateSchema,
  origin: ResumoScientificContextDataOriginSchema,
  items: z.array(z.object({
    questionId: z.string().min(1).max(120),
    value: z.string().min(1).max(RESUMO_SCIENTIFIC_CONTEXT_MAX_FIELD_LENGTH),
  }).strict()).max(RESUMO_SCIENTIFIC_CONTEXT_MAX_METHODOLOGY_ITEMS),
}).strict()

const ResumoScientificClassificationItemSchema = z.object({
  codigo: z.string().min(1),
  nome: z.string().min(1),
  nivel: z.enum(['grande_area', 'area', 'subarea', 'especialidade']),
  caminhoCodigos: z.array(z.string().min(1)).min(1),
}).strict()

const ResumoScientificContextClassificationSchema = z.object({
  state: ResumoScientificContextDataStateSchema,
  origin: ResumoScientificContextDataOriginSchema,
  value: z.object({
    versaoCatalogo: z.string().min(1),
    primaria: ResumoScientificClassificationItemSchema,
    correlatas: z.array(ResumoScientificClassificationItemSchema),
    observacaoInterdisciplinar: z.string().min(1).max(1_000).optional(),
  }).strict().nullable(),
}).strict()

const ResumoScientificContextResearchStageSchema = z.object({
  state: ResumoScientificContextDataStateSchema,
  origin: ResumoScientificContextDataOriginSchema,
  value: z.enum([
    'nao_iniciado',
    'em_andamento',
    'resultados_parciais',
    'concluido',
  ]).nullable(),
}).strict()

export const ResumoScientificContextSnapshotSchema = z.object({
  projectId: z.string().min(1),
  revision: z.number().int().nonnegative(),
  progressState: ResumoScientificContextDataStateSchema,
  researchProblem: ResumoScientificContextTextFieldSchema,
  generalObjective: ResumoScientificContextTextFieldSchema,
  specificObjectives: ResumoScientificContextSpecificObjectivesSchema,
  methodology: ResumoScientificContextMethodologySchema,
  researchResults: ResumoScientificContextTextFieldSchema,
  conclusion: ResumoScientificContextTextFieldSchema,
  scientificClassification: ResumoScientificContextClassificationSchema,
  researchStage: ResumoScientificContextResearchStageSchema,
  authorialDecisions: z.array(DecisaoAutoralSchema).max(1),
}).strict()

export type ResumoScientificContextSnapshot = z.infer<typeof ResumoScientificContextSnapshotSchema>

/**
 * Não há rota pública nesta etapa. O resultado de conflito preserva a
 * semântica que uma rota futura deverá mapear para o mesmo HTTP 409 já usado
 * pelo progresso, sem tornar uma revisão divergente em leitura confirmada.
 */
export type ResumoScientificContextSnapshotLookup =
  | { status: 'found'; snapshot: ResumoScientificContextSnapshot }
  | { status: 'conflict'; revision: number }

export type ResumoAcademicoProgressSaveResult =
  | { status: 'saved'; progress: ResumoAcademicoState; revision: number }
  | { status: 'conflict' }
  | { status: 'invalid_milestone'; message: string }

export type ResumoAcademicoRestoreResult =
  | { status: 'saved'; progress: ResumoAcademicoState; revision: number; versionId: string; eventId: string }
  | { status: 'conflict' }
  | { status: 'version_not_found' }
  | { status: 'invalid_restore'; message: string }

export type ResumoAcademicoMilestone =
  | { type: 'section_approval'; section: ResumoAcademicoSection }
  | { type: 'summary_consolidation' }

async function findOwnedResumoAcademicoProject(
  database: ResumoDatabaseClient,
  projectId: string,
  profileId: string,
) {
  return database.project.findFirst({
    where: {
      id: projectId,
      profileId,
      type: ProjectType.resumo_academico,
    },
    select: { id: true },
  })
}

function sectionIndex(section: ResumoAcademicoSection | undefined): number {
  return section ? RESUMO_SECTIONS.indexOf(section) : RESUMO_SECTIONS.length
}

function authorialDecisionSignature(documento: ResumoAcademicoState | null): string | null {
  if (!documento) return null
  const decisao = documento.decisoes_autorais?.find((item) => item.id === 'contexto_problema_central')
  return decisao ? `${decisao.id}\u0000${decisao.escolha}\u0000${decisao.justificativa}` : null
}

function classificationSignature(documento: ResumoAcademicoState | null): string | null {
  if (!documento) return null
  const classificacao = documento.classificacao_cnpq
  if (!classificacao) return null

  const normalizeItem = (item: typeof classificacao.primaria) => ({
    codigo: item.codigo,
    nivel: item.nivel,
    nome: item.nome,
    caminhoCodigos: item.caminho_codigos,
  })

  return JSON.stringify({
    versao: classificacao.versao_catalogo,
    primaria: normalizeItem(classificacao.primaria),
    correlatas: [...(classificacao.correlatas ?? [])]
      .sort((left, right) => left.codigo.localeCompare(right.codigo))
      .map(normalizeItem),
    observacao: classificacao.observacao_interdisciplinar ?? null,
  })
}

/**
 * Deriva somente acontecimentos de domínio comprováveis pelo estado anterior
 * e pelo novo estado validado. O ator é o pesquisador autenticado que iniciou
 * o PUT; o produto ainda não orquestra a geração de rascunhos no backend e,
 * por isso, não atribui autoria literária ao DARCY nesta etapa.
 */
export function deriveResumoAcademicoHistoryEvents(
  previous: ResumoAcademicoState | null,
  next: ResumoAcademicoState,
): HistoryEventCandidate[] {
  const events: HistoryEventCandidate[] = []

  for (const section of RESUMO_SECTIONS) {
    const previousSection = previous?.[section]
    const previousText = previousSection?.texto_sugerido.trim() ?? ''
    const nextText = next[section].texto_sugerido.trim()

    if (!previousText && nextText) {
      events.push({
        type: ResumoAcademicoEventType.rascunho_gerado,
        actor: ResumoAcademicoEventActor.pesquisador,
        section,
        summary: `Rascunho de ${SECTION_LABELS[section]} registrado para revisão.`,
      })
    } else if (previousText && nextText && previousText !== nextText) {
      events.push({
        type: ResumoAcademicoEventType.rascunho_regenerado,
        actor: ResumoAcademicoEventActor.pesquisador,
        section,
        summary: `Nova versão do rascunho de ${SECTION_LABELS[section]} registrada para revisão.`,
      })
    }

    if (previousSection?.status !== 'aprovado' && next[section].status === 'aprovado') {
      events.push({
        type: ResumoAcademicoEventType.secao_aprovada,
        actor: ResumoAcademicoEventActor.pesquisador,
        section,
        summary: `Seção ${SECTION_LABELS[section]} aprovada pelo pesquisador.`,
      })
    }
  }

  if (authorialDecisionSignature(previous) !== authorialDecisionSignature(next)) {
    events.push({
      type: ResumoAcademicoEventType.decisao_autoral_alterada,
      actor: ResumoAcademicoEventActor.pesquisador,
      summary: 'Decisão autoral contextual atualizada pelo pesquisador.',
    })
  }

  if (classificationSignature(previous) !== classificationSignature(next)) {
    events.push({
      type: ResumoAcademicoEventType.classificacao_cientifica_alterada,
      actor: ResumoAcademicoEventActor.pesquisador,
      summary: 'Classificação científica do projeto atualizada.',
    })
  }

  const previousSummary = previous?.resumo_completo.trim() ?? ''
  const nextSummary = next.resumo_completo.trim()
  if (!previousSummary && nextSummary) {
    events.push({
      type: ResumoAcademicoEventType.resumo_consolidado,
      actor: ResumoAcademicoEventActor.pesquisador,
      summary: 'Resumo acadêmico consolidado registrado.',
    })
  }

  return events.sort((left, right) => (
    HISTORY_EVENT_ORDER[left.type] - HISTORY_EVENT_ORDER[right.type] ||
    sectionIndex(left.section) - sectionIndex(right.section)
  ))
}

function milestoneText(
  progress: ResumoAcademicoState,
  milestone: ResumoAcademicoMilestone,
): string | null {
  if (milestone.type === 'section_approval') {
    const section = progress[milestone.section]
    return section.status === 'aprovado' && section.texto_sugerido.trim()
      ? section.texto_sugerido
      : null
  }

  return progress.resumo_completo.trim() ? progress.resumo_completo : null
}

function persistedMilestoneText(
  progress: ResumoAcademicoState,
  milestone: ResumoAcademicoMilestone,
): string | null {
  if (milestone.type === 'section_approval') {
    const text = progress[milestone.section].texto_sugerido.trim()
    return text ? progress[milestone.section].texto_sugerido : null
  }

  return progress.resumo_completo.trim() ? progress.resumo_completo : null
}

function milestoneCandidate(milestone: ResumoAcademicoMilestone): HistoryEventCandidate {
  if (milestone.type === 'section_approval') {
    return {
      type: ResumoAcademicoEventType.secao_aprovada,
      actor: ResumoAcademicoEventActor.pesquisador,
      section: milestone.section,
      summary: `Seção ${SECTION_LABELS[milestone.section]} aprovada pelo pesquisador.`,
    }
  }

  return {
    type: ResumoAcademicoEventType.resumo_consolidado,
    actor: ResumoAcademicoEventActor.pesquisador,
    summary: 'Resumo acadêmico consolidado registrado.',
  }
}

function isSameMilestoneEvent(
  event: HistoryEventCandidate,
  milestone: ResumoAcademicoMilestone,
): boolean {
  return milestone.type === 'section_approval'
    ? event.type === ResumoAcademicoEventType.secao_aprovada && event.section === milestone.section
    : event.type === ResumoAcademicoEventType.resumo_consolidado
}

function shouldVersionEvent(
  event: HistoryEventCandidate,
  milestone: ResumoAcademicoMilestone | undefined,
): boolean {
  return Boolean(milestone) && isSameMilestoneEvent(event, milestone!)
}

function versionScope(milestone: ResumoAcademicoMilestone): {
  scopeKey: string
  section: ResumoAcademicoSection | null
} {
  return milestone.type === 'section_approval'
    ? { scopeKey: `secao.${milestone.section}`, section: milestone.section }
    : { scopeKey: 'resumo_completo', section: null }
}

async function persistHistoryEvents(
  transaction: ResumoDatabaseClient,
  projectId: string,
  profileId: string,
  progress: ResumoAcademicoState,
  revision: number,
  eventCandidates: HistoryEventCandidate[],
  milestone?: ResumoAcademicoMilestone,
): Promise<void> {
  const lastEvent = eventCandidates.length > 0
    ? await transaction.resumoAcademicoHistoryEvent.findFirst({
      where: { projectId },
      orderBy: { sequence: 'desc' },
      select: { sequence: true },
    })
    : null

  for (const [index, event] of eventCandidates.entries()) {
    const persistedEvent = await transaction.resumoAcademicoHistoryEvent.create({
      data: {
        projectId,
        sequence: (lastEvent?.sequence ?? 0) + index + 1,
        type: event.type,
        actor: event.actor,
        ...(event.section ? { section: event.section } : {}),
        summary: event.summary,
      },
      select: { id: true },
    })

    if (!milestone || !shouldVersionEvent(event, milestone)) continue

    const content = milestoneText(progress, milestone)
    if (!content) throw new Error('O marco acadêmico não possui texto persistido válido.')

    const scope = versionScope(milestone)
    const version = await createResumoAcademicoTextVersionInTransaction(transaction, {
      projectId,
      profileId,
      scopeKey: scope.scopeKey,
      section: scope.section,
      progressRevision: revision,
      content,
      operation: 'researcher_confirmation',
      sourceEventId: persistedEvent.id,
    })

    if (!version) throw new Error('Não foi possível associar a versão ao projeto autenticado.')

    await transaction.resumoAcademicoHistoryEvent.update({
      where: { id: persistedEvent.id },
      data: { contentVersionRef: version.id },
    })
  }
}

function isSerializableTransactionError(error: unknown): boolean {
  return typeof error === 'object' && error !== null &&
    'code' in error && (error.code === 'P2034' || error.code === 'P2002')
}

function toScientificClassificationContext(
  classificacao: NonNullable<ResumoAcademicoState['classificacao_cnpq']>,
): ScientificClassificationContext {
  const toItem = (item: typeof classificacao.primaria) => ({
    codigo: item.codigo,
    nome: item.nome,
    nivel: item.nivel,
    caminhoCodigos: item.caminho_codigos,
  })

  return {
    versaoCatalogo: classificacao.versao_catalogo,
    primaria: toItem(classificacao.primaria),
    correlatas: classificacao.correlatas?.map(toItem) ?? [],
    ...(classificacao.observacao_interdisciplinar
      ? { observacaoInterdisciplinar: classificacao.observacao_interdisciplinar }
      : {}),
  }
}

function scientificTextField(
  rawValue: string | undefined,
  isConfirmed: boolean,
): ResumoScientificContextSnapshot['researchProblem'] {
  const value = rawValue?.trim() ?? ''
  if (!value) {
    return { state: 'ausente', origin: 'nenhuma', value: null }
  }
  if (value.length > RESUMO_SCIENTIFIC_CONTEXT_MAX_FIELD_LENGTH) {
    return { state: 'invalido', origin: 'resposta_usuario_persistida', value: null }
  }
  return {
    state: isConfirmed ? 'confirmado' : 'rascunho_persistido',
    origin: 'resposta_usuario_persistida',
    value,
  }
}

function specificObjectivesField(
  rawValue: string | undefined,
  isConfirmed: boolean,
): ResumoScientificContextSnapshot['specificObjectives'] {
  const raw = rawValue?.trim() ?? ''
  if (!raw) {
    return { state: 'ausente', origin: 'nenhuma', values: [] }
  }
  if (raw.length > RESUMO_SCIENTIFIC_CONTEXT_MAX_METHODOLOGY_LENGTH) {
    return { state: 'invalido', origin: 'resposta_usuario_persistida', values: [] }
  }

  const values = raw.split(/[;\n]+/).map((value) => value.trim()).filter(Boolean)
  if (
    values.length === 0 ||
    values.length > RESUMO_SCIENTIFIC_CONTEXT_MAX_METHODOLOGY_ITEMS ||
    values.some((value) => value.length > RESUMO_SCIENTIFIC_CONTEXT_MAX_FIELD_LENGTH)
  ) {
    return { state: 'invalido', origin: 'resposta_usuario_persistida', values: [] }
  }

  return {
    state: isConfirmed ? 'confirmado' : 'rascunho_persistido',
    origin: 'resposta_usuario_persistida',
    values,
  }
}

function methodologyField(
  answers: Record<string, string>,
  isConfirmed: boolean,
): ResumoScientificContextSnapshot['methodology'] {
  const items = Object.entries(answers)
    .map(([questionId, value]) => ({ questionId: questionId.trim(), value: value.trim() }))
    .filter((item) => item.questionId && item.value)
    .sort((left, right) => left.questionId.localeCompare(right.questionId))

  if (items.length === 0) {
    return { state: 'ausente', origin: 'nenhuma', items: [] }
  }
  if (
    items.length > RESUMO_SCIENTIFIC_CONTEXT_MAX_METHODOLOGY_ITEMS ||
    items.some((item) => item.questionId.length > 120 || item.value.length > RESUMO_SCIENTIFIC_CONTEXT_MAX_FIELD_LENGTH) ||
    items.reduce((total, item) => total + item.value.length, 0) > RESUMO_SCIENTIFIC_CONTEXT_MAX_METHODOLOGY_LENGTH
  ) {
    return { state: 'invalido', origin: 'resposta_usuario_persistida', items: [] }
  }

  return {
    state: isConfirmed ? 'confirmado' : 'rascunho_persistido',
    origin: 'resposta_usuario_persistida',
    items,
  }
}

function contextualSectionTextField(
  section: ResumoAcademicoState['resultados'],
  answerPattern: RegExp,
  isConfirmed: boolean,
): ResumoScientificContextSnapshot['researchResults'] {
  const answerText = Object.entries(section.respostas_usuario)
    .filter(([questionId]) => answerPattern.test(questionId))
    .map(([, value]) => value.trim())
    .filter(Boolean)
    .join('\n')
  return scientificTextField(section.texto_sugerido.trim() || answerText, isConfirmed)
}

function emptyScientificContextSnapshot(
  projectId: string,
  revision: number,
  progressState: 'ausente' | 'invalido',
): ResumoScientificContextSnapshot {
  const isInvalid = progressState === 'invalido'
  const origin = isInvalid ? 'progresso_invalido' : 'nenhuma'
  const state = isInvalid ? 'invalido' : 'ausente'

  return ResumoScientificContextSnapshotSchema.parse({
    projectId,
    revision,
    progressState,
    researchProblem: { state, origin, value: null },
    generalObjective: { state, origin, value: null },
    specificObjectives: { state, origin, values: [] },
    methodology: { state, origin, items: [] },
    researchResults: { state, origin, value: null },
    conclusion: { state, origin, value: null },
    scientificClassification: { state, origin, value: null },
    researchStage: { state, origin, value: null },
    authorialDecisions: [],
  })
}

async function findVerifiedSectionConfirmations(
  projectId: string,
  revision: number,
  progress: ResumoAcademicoState,
): Promise<ReadonlySet<ResumoAcademicoSection>> {
  const candidates = RESUMO_SECTIONS.filter((section) => (
    progress[section].status === 'aprovado' && progress[section].texto_sugerido.trim()
  ))

  const verified = await Promise.all(candidates.map(async (section) => {
    const version = await prisma.resumoAcademicoTextVersion.findFirst({
      where: {
        projectId,
        // Uma aprovação permanece válida enquanto o conteúdo aprovado não
        // mudou. Revisões posteriores podem refletir autosaves de outras
        // seções; exigir igualdade aqui faria essas confirmações desaparecerem
        // artificialmente do contexto científico.
        progressRevision: { lte: revision },
        scopeKey: `secao.${section}`,
        section,
        origin: ResumoAcademicoTextOrigin.pesquisador,
        content: progress[section].texto_sugerido.trim(),
        sourceEventId: { not: null },
        sourceEvent: {
          is: {
            type: ResumoAcademicoEventType.secao_aprovada,
            section,
            contentVersionRef: { not: null },
          },
        },
      },
      select: { id: true },
    })
    return version ? section : null
  }))

  return new Set(verified.filter((section): section is ResumoAcademicoSection => section !== null))
}

async function createResumoScientificContextSnapshot(
  projectId: string,
  revision: number,
  persistedProgress: Prisma.JsonValue | null,
): Promise<ResumoScientificContextSnapshot> {
  if (persistedProgress === null) {
    return emptyScientificContextSnapshot(projectId, revision, 'ausente')
  }

  const parsed = ResumoAcademicoStateSchema.safeParse(persistedProgress)
  if (!parsed.success) {
    return emptyScientificContextSnapshot(projectId, revision, 'invalido')
  }

  const progress = parsed.data
  const verifiedSectionConfirmations = await findVerifiedSectionConfirmations(projectId, revision, progress)
  const decision = progress.decisoes_autorais?.find((item) => item.id === 'contexto_problema_central')
  const decisionProblem = decision?.escolha.trim()
  const researchProblem = decisionProblem
    ? {
        state: 'confirmado' as const,
        origin: 'decisao_autoral' as const,
        value: decisionProblem,
      }
    : scientificTextField(
        progress.contexto.respostas_usuario.problema_central,
        verifiedSectionConfirmations.has('contexto'),
      )
  const classification = progress.classificacao_cnpq

  return ResumoScientificContextSnapshotSchema.parse({
    projectId,
    revision,
    // Um JSONB válido somente comprova persistência; a confirmação humana é
    // deliberadamente calculada campo a campo abaixo.
    progressState: 'rascunho_persistido',
    researchProblem,
    generalObjective: scientificTextField(
      progress.objetivo.respostas_usuario.objetivo_geral,
      verifiedSectionConfirmations.has('objetivo'),
    ),
    specificObjectives: specificObjectivesField(
      progress.objetivo.respostas_usuario.objetivos_especificos,
      verifiedSectionConfirmations.has('objetivo'),
    ),
    methodology: methodologyField(
      progress.metodologia.respostas_usuario,
      verifiedSectionConfirmations.has('metodologia'),
    ),
    researchResults: contextualSectionTextField(
      progress.resultados,
      /resultado|achado|evid[eê]ncia/i,
      verifiedSectionConfirmations.has('resultados'),
    ),
    conclusion: scientificTextField(
      progress.resultados.respostas_usuario.conclusao,
      verifiedSectionConfirmations.has('resultados'),
    ),
    scientificClassification: classification
      ? {
          state: 'confirmado',
          origin: 'classificacao_cnpq_persistida',
          value: toScientificClassificationContext(classification),
        }
      : { state: 'ausente', origin: 'nenhuma', value: null },
    researchStage: {
      state: progress.identificacao_inicial_concluida ? 'confirmado' : 'rascunho_persistido',
      origin: 'identificacao_persistida',
      value: progress.estagio_pesquisa,
    },
    authorialDecisions: progress.decisoes_autorais ?? [],
  })
}

function getPersistedClassificationContext(progress: Prisma.JsonValue): ScientificClassificationContext | null {
  if (typeof progress !== 'object' || progress === null || Array.isArray(progress)) return null

  const parsed = ClassificacaoCnpqSchema.safeParse(progress.classificacao_cnpq)
  return parsed.success ? toScientificClassificationContext(parsed.data) : null
}

function getPersistedAutoralDecisionContext(progress: Prisma.JsonValue): string | null {
  const parsed = z.object({
    decisoes_autorais: z.array(DecisaoAutoralSchema).max(1).optional(),
  }).passthrough().safeParse(progress)
  const decisao = parsed.success
    ? parsed.data.decisoes_autorais?.find((item) => item.id === 'contexto_problema_central')
    : undefined

  return decisao
    ? `Problema central escolhido pelo pesquisador: ${decisao.escolha}\nJustificativa informada pelo pesquisador: ${decisao.justificativa}`
    : null
}

export interface OwnedResumoScientificContext {
  decisaoAutoralContextual: string | null
  classificacaoCnpqContextual: ScientificClassificationContext | null
}

/**
 * Recupera somente dados científicos persistidos no projeto autenticado.
 * Uma classificação ausente, legada ou inválida resulta em contexto não confirmado,
 * sem inferência substituta a partir de dados enviados pelo cliente.
 */
export async function getOwnedResumoScientificContext(
  projectId: string,
  profileId: string,
): Promise<OwnedResumoScientificContext | undefined> {
  const project = await findOwnedResumoAcademicoProject(prisma, projectId, profileId)
  if (!project) return undefined

  const persisted = await prisma.resumoAcademicoProgress.findUnique({
    where: { projectId: project.id },
    select: { progress: true },
  })
  if (!persisted) {
    return { decisaoAutoralContextual: null, classificacaoCnpqContextual: null }
  }

  return {
    decisaoAutoralContextual: getPersistedAutoralDecisionContext(persisted.progress),
    classificacaoCnpqContextual: getPersistedClassificationContext(persisted.progress),
  }
}

/**
 * Recupera um recorte normalizado do progresso pertencente ao pesquisador.
 * Esta leitura não grava eventos, versões ou progresso e não presume que um
 * rascunho persistido corresponda a uma decisão confirmada.
 */
export async function getOwnedResumoScientificContextSnapshot(
  projectId: string,
  profileId: string,
  expectedRevision?: number,
): Promise<ResumoScientificContextSnapshotLookup | undefined> {
  const normalizedExpectedRevision = expectedRevision === undefined
    ? undefined
    : z.number().int().nonnegative().parse(expectedRevision)
  const project = await findOwnedResumoAcademicoProject(prisma, projectId, profileId)
  if (!project) return undefined

  const persisted = await prisma.resumoAcademicoProgress.findUnique({
    where: { projectId: project.id },
    select: { progress: true, revision: true },
  })
  const revision = persisted?.revision ?? 0

  if (normalizedExpectedRevision !== undefined && normalizedExpectedRevision !== revision) {
    return { status: 'conflict', revision }
  }

  return {
    status: 'found',
    snapshot: await createResumoScientificContextSnapshot(project.id, revision, persisted?.progress ?? null),
  }
}

export async function getResumoAcademicoProgress(
  projectId: string,
  profileId: string,
): Promise<ResumoAcademicoProgressSnapshot | undefined> {
  const project = await findOwnedResumoAcademicoProject(prisma, projectId, profileId)

  if (!project) return undefined

  const progress = await prisma.resumoAcademicoProgress.findUnique({
    where: { projectId: project.id },
    select: { progress: true, revision: true },
  })

  return progress
    ? { progress: parsePersistedProgress(progress.progress), revision: progress.revision }
    : { progress: null, revision: 0 }
}

/**
 * Recupera somente a decisão contextual que pertence ao Project do usuário autenticado.
 * `undefined` indica Project inexistente, não pertencente ao usuário ou de outro módulo.
 */
export async function getOwnedResumoAutoralDecisionContext(
  projectId: string,
  profileId: string,
): Promise<string | null | undefined> {
  const progress = await getResumoAcademicoProgress(projectId, profileId)

  if (progress === undefined || progress.progress === null) {
    return progress === undefined ? undefined : null
  }

  const decisao = progress.progress.decisoes_autorais?.find(
    (item) => item.id === 'contexto_problema_central',
  )

  if (!decisao) return null

  return `Problema central escolhido pelo pesquisador: ${decisao.escolha}\nJustificativa informada pelo pesquisador: ${decisao.justificativa}`
}

function milestoneValidationError(
  progress: ResumoAcademicoState,
  milestone: ResumoAcademicoMilestone | undefined,
): string | null {
  if (!milestone) return null

  if (!milestoneText(progress, milestone)) {
    if (milestone.type === 'section_approval') {
      return 'A seção aprovada precisa possuir texto persistido e status aprovado.'
    }
    return 'A consolidação precisa possuir resumo acadêmico persistido.'
  }

  return null
}

function milestoneTransitionError(
  previous: ResumoAcademicoState,
  progress: ResumoAcademicoState,
  milestone: ResumoAcademicoMilestone,
): string | null {
  if (milestone.type === 'section_approval') {
    const expected = {
      ...previous,
      [milestone.section]: {
        ...previous[milestone.section],
        status: progress[milestone.section].status,
      },
    }
    return isDeepStrictEqual(expected, progress)
      ? null
      : 'A aprovação deve confirmar o estado persistido da seção sem alterar outros campos.'
  }

  const expected = previous
  return isDeepStrictEqual(expected, progress)
    ? null
    : 'A consolidação deve confirmar o resumo já persistido, sem alterar outros campos.'
}

function eventsForPersistence(
  previous: ResumoAcademicoState | null,
  progress: ResumoAcademicoState,
  milestone?: ResumoAcademicoMilestone,
): HistoryEventCandidate[] {
  const events = deriveResumoAcademicoHistoryEvents(previous, progress)
  if (milestone && !events.some((event) => isSameMilestoneEvent(event, milestone))) {
    events.push(milestoneCandidate(milestone))
  }

  return events.sort((left, right) => (
    HISTORY_EVENT_ORDER[left.type] - HISTORY_EVENT_ORDER[right.type] ||
    sectionIndex(left.section) - sectionIndex(right.section)
  ))
}

async function upsertResumoAcademicoProgressInternal(
  projectId: string,
  profileId: string,
  progress: ResumoAcademicoState,
  expectedRevision: number,
  milestone?: ResumoAcademicoMilestone,
): Promise<ResumoAcademicoProgressSaveResult | undefined> {
  for (let attempt = 0; attempt < MAX_SERIALIZABLE_TRANSACTION_ATTEMPTS; attempt += 1) {
    try {
      return await prisma.$transaction(async (transaction) => {
        const project = await findOwnedResumoAcademicoProject(transaction, projectId, profileId)
        if (!project) return undefined

        const invalidMilestone = milestoneValidationError(progress, milestone)
        if (invalidMilestone) return { status: 'invalid_milestone', message: invalidMilestone }

        const existing = await transaction.resumoAcademicoProgress.findUnique({
          where: { projectId: project.id },
          select: { progress: true, revision: true },
        })

        if (!existing) {
          if (milestone) {
            return {
              status: 'invalid_milestone',
              message: 'O marco acadêmico requer texto previamente persistido por autosave.',
            }
          }

          if (expectedRevision !== 0) return { status: 'conflict' as const }

          const persistedProgress = await transaction.resumoAcademicoProgress.create({
            data: { projectId: project.id, progress, revision: 1 },
            select: { progress: true, revision: true },
          })
          const eventCandidates = eventsForPersistence(null, progress, milestone)
          await persistHistoryEvents(
            transaction,
            project.id,
            profileId,
            progress,
            persistedProgress.revision,
            eventCandidates,
            milestone,
          )

          return {
            status: 'saved' as const,
            progress: parsePersistedProgress(persistedProgress.progress),
            revision: persistedProgress.revision,
          }
        }

        if (existing.revision !== expectedRevision) return { status: 'conflict' as const }

        const previous = parsePersistedProgress(existing.progress)
        if (milestone) {
          if (!persistedMilestoneText(previous, milestone)) {
            return {
              status: 'invalid_milestone',
              message: 'O marco acadêmico requer texto previamente persistido por autosave.',
            }
          }

          const invalidTransition = milestoneTransitionError(previous, progress, milestone)
          if (invalidTransition) return { status: 'invalid_milestone', message: invalidTransition }
        }
        const hasEffectiveChange = !isDeepStrictEqual(previous, progress)
        if (!hasEffectiveChange && !milestone) {
          return { status: 'saved' as const, progress: previous, revision: existing.revision }
        }

        const updated = await transaction.resumoAcademicoProgress.updateMany({
          where: { projectId: project.id, revision: expectedRevision },
          data: { progress, revision: { increment: 1 } },
        })
        if (updated.count !== 1) return { status: 'conflict' as const }

        const nextRevision = expectedRevision + 1
        const eventCandidates = eventsForPersistence(previous, progress, milestone)
        await persistHistoryEvents(
          transaction,
          project.id,
          profileId,
          progress,
          nextRevision,
          eventCandidates,
          milestone,
        )

        return { status: 'saved' as const, progress, revision: nextRevision }
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
    } catch (error) {
      if (!isSerializableTransactionError(error) || attempt === MAX_SERIALIZABLE_TRANSACTION_ATTEMPTS - 1) {
        throw error
      }
    }
  }

  throw new Error('A persistência do progresso excedeu as tentativas de serialização.')
}

export async function upsertResumoAcademicoProgress(
  projectId: string,
  profileId: string,
  progress: ResumoAcademicoState,
  expectedRevision: number,
): Promise<ResumoAcademicoProgressSaveResult | undefined> {
  return upsertResumoAcademicoProgressInternal(projectId, profileId, progress, expectedRevision)
}

export async function approveResumoAcademicoSection(
  projectId: string,
  profileId: string,
  progress: ResumoAcademicoState,
  expectedRevision: number,
  section: ResumoAcademicoSection,
): Promise<ResumoAcademicoProgressSaveResult | undefined> {
  return upsertResumoAcademicoProgressInternal(
    projectId,
    profileId,
    progress,
    expectedRevision,
    { type: 'section_approval', section },
  )
}

export async function consolidateResumoAcademico(
  projectId: string,
  profileId: string,
  progress: ResumoAcademicoState,
  expectedRevision: number,
): Promise<ResumoAcademicoProgressSaveResult | undefined> {
  return upsertResumoAcademicoProgressInternal(
    projectId,
    profileId,
    progress,
    expectedRevision,
    { type: 'summary_consolidation' },
  )
}

/**
 * Restaura somente o escopo textual da versão indicada. A operação usa o
 * operationId como identidade estável do evento e da versão, permitindo
 * reenvio idempotente sem aceitar uma revisão obsoleta para uma nova operação.
 */
export async function restoreResumoAcademicoTextVersion(
  projectId: string,
  profileId: string,
  versionId: string,
  expectedRevision: number,
  operationId: string,
): Promise<ResumoAcademicoRestoreResult | undefined> {
  const eventId = `restoration-${operationId}`

  for (let attempt = 0; attempt < MAX_SERIALIZABLE_TRANSACTION_ATTEMPTS; attempt += 1) {
    try {
      return await prisma.$transaction(async (transaction) => {
        const project = await findOwnedResumoAcademicoProject(transaction, projectId, profileId)
        if (!project) return undefined

        const existingVersion = await transaction.resumoAcademicoTextVersion.findUnique({
          where: { sourceEventId: eventId },
          select: { id: true, projectId: true, scopeKey: true, previousVersionId: true },
        })
        if (existingVersion) {
          if (existingVersion.projectId !== project.id || existingVersion.previousVersionId !== versionId) {
            return { status: 'invalid_restore', message: 'A operação de restauração não pertence ao projeto informado.' }
          }
          const current = await transaction.resumoAcademicoProgress.findUnique({
            where: { projectId: project.id },
            select: { progress: true, revision: true },
          })
          if (!current) return { status: 'invalid_restore', message: 'O projeto ainda não possui progresso persistido.' }
          return {
            status: 'saved' as const,
            progress: parsePersistedProgress(current.progress),
            revision: current.revision,
            versionId: existingVersion.id,
            eventId,
          }
        }

        const sourceVersion = await transaction.resumoAcademicoTextVersion.findFirst({
          where: { id: versionId, projectId: project.id },
          select: { id: true, scopeKey: true, section: true, content: true },
        })
        if (!sourceVersion) return { status: 'version_not_found' as const }

        const existing = await transaction.resumoAcademicoProgress.findUnique({
          where: { projectId: project.id },
          select: { progress: true, revision: true },
        })
        if (!existing) return { status: 'invalid_restore', message: 'O projeto ainda não possui progresso persistido.' }
        if (existing.revision !== expectedRevision) return { status: 'conflict' as const }

        const previous = parsePersistedProgress(existing.progress)
        const next = structuredClone(previous)
        if (sourceVersion.section) {
          if (sourceVersion.section === ResumoAcademicoSection.resultados) {
            next.resultados = {
              ...next.resultados,
              texto_sugerido: sourceVersion.content,
              status: 'em_revisao',
            }
          } else {
            next[sourceVersion.section] = {
              ...next[sourceVersion.section],
              texto_sugerido: sourceVersion.content,
              status: 'em_revisao',
            }
          }
        } else if (sourceVersion.scopeKey === 'resumo_completo') {
          next.resumo_completo = sourceVersion.content
          next.numero_palavras = sourceVersion.content.trim() ? sourceVersion.content.trim().split(/\s+/).length : 0
        } else {
          return { status: 'invalid_restore', message: 'A versão não possui um escopo restaurável.' }
        }

        const updated = await transaction.resumoAcademicoProgress.updateMany({
          where: { projectId: project.id, revision: expectedRevision },
          data: { progress: next, revision: { increment: 1 } },
        })
        if (updated.count !== 1) return { status: 'conflict' as const }

        const lastEvent = await transaction.resumoAcademicoHistoryEvent.findFirst({
          where: { projectId: project.id },
          orderBy: { sequence: 'desc' },
          select: { sequence: true },
        })
        const event = await transaction.resumoAcademicoHistoryEvent.create({
          data: {
            id: eventId,
            projectId: project.id,
            sequence: (lastEvent?.sequence ?? 0) + 1,
            type: ResumoAcademicoEventType.restauracao,
            actor: ResumoAcademicoEventActor.pesquisador,
            ...(sourceVersion.section ? { section: sourceVersion.section } : {}),
            summary: sourceVersion.section
              ? `Versão anterior da seção ${SECTION_LABELS[sourceVersion.section]} restaurada pelo pesquisador.`
              : 'Versão anterior do resumo acadêmico restaurada pelo pesquisador.',
          },
          select: { id: true },
        })

        const version = await createResumoAcademicoTextVersionInTransaction(transaction, {
          projectId: project.id,
          profileId,
          scopeKey: sourceVersion.scopeKey,
          section: sourceVersion.section,
          progressRevision: expectedRevision + 1,
          content: sourceVersion.content,
          operation: 'restoration',
          previousVersionId: sourceVersion.id,
          sourceEventId: event.id,
        })
        if (!version) throw new Error('Não foi possível associar a versão de restauração ao projeto autenticado.')

        await transaction.resumoAcademicoHistoryEvent.update({
          where: { id: event.id },
          data: { contentVersionRef: version.id },
        })

        return {
          status: 'saved' as const,
          progress: next,
          revision: expectedRevision + 1,
          versionId: version.id,
          eventId: event.id,
        }
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
    } catch (error) {
      if (!isSerializableTransactionError(error) || attempt === MAX_SERIALIZABLE_TRANSACTION_ATTEMPTS - 1) {
        throw error
      }
    }
  }

  throw new Error('A restauração do texto excedeu as tentativas de serialização.')
}

/**
 * A paginação usa a sequência exclusiva por projeto como cursor estável.
 * Eventos são expostos somente após a verificação de ownership do projeto.
 */
export async function listOwnedResumoAcademicoHistory(
  projectId: string,
  profileId: string,
  limit: number,
  beforeSequence?: number,
): Promise<ResumoAcademicoHistoryPage | undefined> {
  const project = await findOwnedResumoAcademicoProject(prisma, projectId, profileId)
  if (!project) return undefined

  const events = await prisma.resumoAcademicoHistoryEvent.findMany({
    where: {
      projectId: project.id,
      ...(beforeSequence === undefined ? {} : { sequence: { lt: beforeSequence } }),
    },
    orderBy: { sequence: 'desc' },
    take: limit + 1,
    select: {
      id: true,
      projectId: true,
      sequence: true,
      type: true,
      actor: true,
      section: true,
      summary: true,
      contentVersionRef: true,
      createdAt: true,
    },
  })

  const page = events.slice(0, limit)
  return {
    events: page,
    nextCursor: events.length > limit ? page.at(-1)?.sequence ?? null : null,
  }
}
