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


import type { Request, Response } from 'express'
import { z } from 'zod'
import {
  ResumoAcademicoMilestoneRequestSchema,
  ResumoAcademicoProgressRequestSchema,
  ResumoAcademicoRestoreRequestSchema,
} from '../schemas/resumoAcademico.schema'
import {
  approveResumoAcademicoSection,
  consolidateResumoAcademico,
  getResumoAcademicoProgress,
  listOwnedResumoAcademicoHistory,
  restoreResumoAcademicoTextVersion,
  upsertResumoAcademicoProgress,
} from '../services/ResumoAcademicoService'
import {
  getOwnedResumoAcademicoTextVersion,
  listOwnedResumoAcademicoTextVersionMetadata,
} from '../services/ResumoAcademicoTextVersionService'
import { isScientificDiagnosisEnabled } from '../config/scientificDiagnosis'
import { ScientificDiagnosisService } from '../services/ScientificDiagnosisService'
import { runLimitedAiOperation } from '../middlewares/aiUsageLimit'
import { getOwnedScientificDiagnosis, listOwnedScientificDiagnoses, persistScientificDiagnosis } from '../services/ScientificDiagnosisPersistenceService'
import { ResumoAcademicoSection } from '@prisma/client'
import {
  createScientificReview,
  decideScientificReview,
  listOwnedScientificReviews,
  ScientificReviewDecisionConflictError,
  ScientificReviewRevisionConflictError,
} from '../services/ScientificReviewService'
import { findProjectByIdAndOwner } from '../services/ProjectService'
import { CrossrefLiteratureError, crossrefLiteratureService } from '../services/CrossrefLiteratureService'
import {
  addOwnedBibliographicReference,
  BibliographicLibraryError,
  listOwnedBibliographicReferences,
  removeOwnedBibliographicReference,
  updateOwnedBibliographicReferenceNote,
} from '../services/ResumoAcademicoBibliographicLibraryService'
import {
  BibliographicClaimError,
  createOwnedBibliographicClaim,
  listOwnedBibliographicClaims,
  removeOwnedBibliographicClaim,
  updateOwnedBibliographicClaim,
} from '../services/ResumoAcademicoBibliographicClaimService'
import {
  BibliographicEvidenceError,
  createOwnedBibliographicEvidence,
  listOwnedBibliographicEvidences,
  removeOwnedBibliographicEvidence,
  updateOwnedBibliographicEvidence,
  type BibliographicEvidenceAssessment,
} from '../services/ResumoAcademicoBibliographicEvidenceService'
import { getOwnedResumoAcademicoBibliographicContext } from '../services/ResumoAcademicoBibliographicContextService'
import { getOwnedResumoAcademicoCriticalReview } from '../services/ResumoAcademicoCriticalReviewService'

const ProjectParamsSchema = z.object({
  projectId: z.string().min(1).max(100),
}).strict()

const SectionApprovalParamsSchema = ProjectParamsSchema.extend({
  section: z.nativeEnum(ResumoAcademicoSection),
}).strict()

const VersionRestoreParamsSchema = ProjectParamsSchema.extend({
  versionId: z.string().min(1).max(120),
}).strict()

const HistoryQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  beforeSequence: z.coerce.number().int().min(1).optional(),
}).strict()

const VersionsQuerySchema = z.object({
  scopeKey: z.string().trim().min(1).max(120),
  section: z.nativeEnum(ResumoAcademicoSection).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  beforeVersionNumber: z.coerce.number().int().min(1).optional(),
}).strict()

const ScientificDiagnosisRequestSchema = z.object({
  expectedRevision: z.number().int().nonnegative(),
  scope: z.literal('resumo'),
}).strict()

const ScientificDiagnosesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(25),
  beforeCreatedAt: z.string().datetime({ offset: true }).optional(),
}).strict()

const ScientificReviewCreateSchema = z.object({
  findingIndex: z.number().int().min(0).max(7),
  operationId: z.string().trim().min(1).max(120),
}).strict()

const ScientificReviewListQuerySchema = z.object({
  diagnosisId: z.string().trim().min(1).max(120).optional(),
}).strict()

const ScientificReviewDecisionSchema = z.object({
  decision: z.enum(['aceito', 'rejeitado']),
  expectedRevision: z.number().int().nonnegative(),
  operationId: z.string().trim().min(1).max(120),
  decisionNote: z.string().trim().max(1_000).optional(),
}).strict()

const LiteratureSearchQuerySchema = z.object({
  query: z.string().trim().min(2).max(200),
  limit: z.coerce.number().int().min(1).max(20).default(10),
  cursor: z.string().trim().min(1).max(512).optional(),
}).strict()

const LiteratureDoiQuerySchema = z.object({
  doi: z.string().trim().min(2).max(300),
}).strict()

const BibliographicReferenceParamsSchema = ProjectParamsSchema.extend({
  referenceId: z.string().trim().min(1).max(120),
}).strict()

const BibliographicLibraryQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  cursor: z.string().trim().min(1).max(120).optional(),
}).strict()

const BibliographicReferenceCreateSchema = z.object({
  doi: z.string().trim().min(2).max(300),
  note: z.string().trim().max(2_000).optional(),
}).strict()

const BibliographicReferenceNoteSchema = z.object({
  note: z.string().trim().max(2_000),
}).strict()

const BibliographicClaimParamsSchema = ProjectParamsSchema.extend({
  claimId: z.string().trim().min(1).max(120),
}).strict()

const BibliographicClaimCreateSchema = z.object({
  referenceId: z.string().trim().min(1).max(120),
  claim: z.string().trim().min(1).max(4_000),
  note: z.string().trim().max(2_000).optional(),
  assessmentState: z.enum(['fonte_localizada', 'pertinencia_em_avaliacao', 'analise_declarada', 'sustentacao_nao_confirmada']).optional(),
  section: z.nativeEnum(ResumoAcademicoSection).optional(),
  textVersionId: z.string().trim().min(1).max(120).optional(),
  expectedRevision: z.number().int().nonnegative(),
  operationId: z.string().trim().min(1).max(120),
}).strict()

const BibliographicClaimUpdateSchema = z.object({
  note: z.string().trim().max(2_000).optional(),
  assessmentState: z.enum(['fonte_localizada', 'pertinencia_em_avaliacao', 'analise_declarada', 'sustentacao_nao_confirmada']).optional(),
}).strict()

const BibliographicEvidenceParamsSchema = ProjectParamsSchema.extend({
  evidenceId: z.string().trim().min(1).max(120),
}).strict()

const BibliographicEvidenceQuerySchema = z.object({
  claimId: z.string().trim().min(1).max(120).optional(),
}).strict()

const BibliographicEvidenceCreateSchema = z.object({
  referenceId: z.string().trim().min(1).max(120),
  publicationSection: z.string().trim().max(160).optional(),
  location: z.string().trim().max(160).optional(),
  paraphrase: z.string().trim().min(1).max(4_000),
  excerpt: z.string().trim().max(1_000).optional(),
  interpretation: z.string().trim().min(1).max(4_000),
  limitation: z.string().trim().max(2_000).optional(),
  assessment: z.enum(['em_analise', 'possivel_apoio', 'possivel_contraponto', 'inconclusiva']).optional(),
  textVersionId: z.string().trim().min(1).max(120).optional(),
  expectedRevision: z.number().int().nonnegative(),
  operationId: z.string().trim().min(1).max(120),
}).strict()

const BibliographicEvidenceUpdateSchema = z.object({
  publicationSection: z.string().trim().max(160).optional(),
  location: z.string().trim().max(160).optional(),
  paraphrase: z.string().trim().min(1).max(4_000).optional(),
  excerpt: z.string().trim().max(1_000).optional(),
  interpretation: z.string().trim().min(1).max(4_000).optional(),
  limitation: z.string().trim().max(2_000).optional(),
  assessment: z.enum(['em_analise', 'possivel_apoio', 'possivel_contraponto', 'inconclusiva']).optional(),
  expectedRevision: z.number().int().nonnegative(),
}).strict()

function getAuthenticatedProfileId(request: Request): string | null {
  return request.authUser?.id ?? null
}

function sendUnauthorized(response: Response): void {
  response.status(401).json({
    ok: false,
    error: {
      code: 'UNAUTHORIZED',
      message: 'Não autorizado.',
    },
  })
}

function sendValidationError(response: Response): void {
  response.status(400).json({
    ok: false,
    error: {
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos na requisição.',
    },
  })
}

function sendProjectNotFound(response: Response): void {
  response.status(404).json({
    ok: false,
    error: {
      code: 'PROJECT_NOT_FOUND',
      message: 'Projeto não encontrado.',
    },
  })
}

function sendProgressOperationError(response: Response): void {
  response.status(500).json({
    ok: false,
    error: {
      code: 'RESUMO_PROGRESS_OPERATION_FAILED',
      message: 'Não foi possível concluir a operação do progresso.',
    },
  })
}

function sendVersionNotFound(response: Response): void {
  response.status(404).json({
    ok: false,
    error: {
      code: 'TEXT_VERSION_NOT_FOUND',
      message: 'Versão textual não encontrada.',
    },
  })
}

function sendRevisionConflict(response: Response): void {
  response.status(409).json({
    ok: false,
    error: {
      code: 'RESUMO_PROGRESS_REVISION_CONFLICT',
      message: 'O progresso foi alterado em outra sessão. Recarregue a versão mais recente antes de salvar novamente.',
    },
  })
}

function sendInvalidMilestone(response: Response, message: string): void {
  response.status(422).json({
    ok: false,
    error: {
      code: 'RESUMO_ACADEMICO_MILESTONE_INVALID',
      message,
    },
  })
}

function sendScientificReviewConflict(response: Response, message = 'A observação científica está desatualizada ou já possui outra decisão.'): void {
  response.status(409).json({ ok: false, error: { code: 'SCIENTIFIC_REVIEW_CONFLICT', message } })
}

export class ResumoAcademicoController {
  private static async requireOwnedResumoProject(request: Request, response: Response): Promise<{ id: string } | null> {
    const profileId = getAuthenticatedProfileId(request)
    const paramsResult = ProjectParamsSchema.safeParse({ projectId: request.params.projectId })
    if (!profileId || !paramsResult.success) {
      if (!profileId) sendUnauthorized(response)
      else sendValidationError(response)
      return null
    }
    const project = await findProjectByIdAndOwner(paramsResult.data.projectId, profileId)
    if (!project || project.type !== 'resumo-academico') {
      sendProjectNotFound(response)
      return null
    }
    return { id: project.id }
  }

  static async searchLiterature(request: Request, response: Response): Promise<void> {
    const project = await ResumoAcademicoController.requireOwnedResumoProject(request, response)
    if (!project) return
    const queryResult = LiteratureSearchQuerySchema.safeParse(request.query)
    if (!queryResult.success) return sendValidationError(response)
    try {
      const result = await crossrefLiteratureService.search(queryResult.data.query, queryResult.data.limit, queryResult.data.cursor)
      response.status(200).json({ ok: true, literature: result })
    } catch (error) {
      if (error instanceof CrossrefLiteratureError) {
        response.status(error.statusCode).json({ ok: false, error: { code: `LITERATURE_${error.code}`, message: error.message } })
        return
      }
      response.status(502).json({ ok: false, error: { code: 'LITERATURE_UNAVAILABLE', message: 'Não foi possível consultar a literatura científica.' } })
    }
  }

  static async getLiteratureByDoi(request: Request, response: Response): Promise<void> {
    const project = await ResumoAcademicoController.requireOwnedResumoProject(request, response)
    if (!project) return
    const queryResult = LiteratureDoiQuerySchema.safeParse(request.query)
    if (!queryResult.success) return sendValidationError(response)
    try {
      const reference = await crossrefLiteratureService.byDoi(queryResult.data.doi)
      response.status(200).json({ ok: true, reference })
    } catch (error) {
      if (error instanceof CrossrefLiteratureError) {
        response.status(error.statusCode).json({ ok: false, error: { code: `LITERATURE_${error.code}`, message: error.message } })
        return
      }
      response.status(502).json({ ok: false, error: { code: 'LITERATURE_UNAVAILABLE', message: 'Não foi possível consultar a literatura científica.' } })
    }
  }

  static async listBibliographicReferences(request: Request, response: Response): Promise<void> {
    const project = await ResumoAcademicoController.requireOwnedResumoProject(request, response)
    if (!project) return
    const profileId = getAuthenticatedProfileId(request)
    const queryResult = BibliographicLibraryQuerySchema.safeParse(request.query)
    if (!profileId || !queryResult.success) return sendValidationError(response)
    try {
      const page = await listOwnedBibliographicReferences(project.id, profileId, queryResult.data.limit, queryResult.data.cursor)
      if (!page) return sendProjectNotFound(response)
      response.status(200).json({ ok: true, library: page })
    } catch (error) {
      if (error instanceof BibliographicLibraryError) {
        response.status(error.statusCode).json({ ok: false, error: { code: `BIBLIOGRAPHIC_${error.code}`, message: error.message } })
        return
      }
      response.status(500).json({ ok: false, error: { code: 'BIBLIOGRAPHIC_LIBRARY_FAILED', message: 'Não foi possível carregar a biblioteca bibliográfica.' } })
    }
  }

  static async addBibliographicReference(request: Request, response: Response): Promise<void> {
    const project = await ResumoAcademicoController.requireOwnedResumoProject(request, response)
    if (!project) return
    const profileId = getAuthenticatedProfileId(request)
    const bodyResult = BibliographicReferenceCreateSchema.safeParse(request.body)
    if (!profileId || !bodyResult.success) return sendValidationError(response)
    try {
      const reference = await addOwnedBibliographicReference(project.id, profileId, bodyResult.data.doi, bodyResult.data.note)
      if (!reference) return sendProjectNotFound(response)
      response.status(201).json({ ok: true, reference })
    } catch (error) {
      if (error instanceof CrossrefLiteratureError) {
        response.status(error.statusCode).json({ ok: false, error: { code: `LITERATURE_${error.code}`, message: error.message } })
        return
      }
      if (error instanceof BibliographicLibraryError) {
        response.status(error.statusCode).json({ ok: false, error: { code: `BIBLIOGRAPHIC_${error.code}`, message: error.message } })
        return
      }
      response.status(500).json({ ok: false, error: { code: 'BIBLIOGRAPHIC_LIBRARY_FAILED', message: 'Não foi possível adicionar a referência.' } })
    }
  }

  static async updateBibliographicReferenceNote(request: Request, response: Response): Promise<void> {
    const profileId = getAuthenticatedProfileId(request)
    const paramsResult = BibliographicReferenceParamsSchema.safeParse(request.params)
    const bodyResult = BibliographicReferenceNoteSchema.safeParse(request.body)
    if (!profileId) return sendUnauthorized(response)
    if (!paramsResult.success || !bodyResult.success) return sendValidationError(response)
    try {
      const reference = await updateOwnedBibliographicReferenceNote(paramsResult.data.projectId, profileId, paramsResult.data.referenceId, bodyResult.data.note)
      if (!reference) return sendProjectNotFound(response)
      response.status(200).json({ ok: true, reference })
    } catch (error) {
      if (error instanceof BibliographicLibraryError) {
        response.status(error.statusCode).json({ ok: false, error: { code: `BIBLIOGRAPHIC_${error.code}`, message: error.message } })
        return
      }
      response.status(500).json({ ok: false, error: { code: 'BIBLIOGRAPHIC_LIBRARY_FAILED', message: 'Não foi possível atualizar a nota da referência.' } })
    }
  }

  static async removeBibliographicReference(request: Request, response: Response): Promise<void> {
    const profileId = getAuthenticatedProfileId(request)
    const paramsResult = BibliographicReferenceParamsSchema.safeParse(request.params)
    if (!profileId) return sendUnauthorized(response)
    if (!paramsResult.success) return sendValidationError(response)
    try {
      const removed = await removeOwnedBibliographicReference(paramsResult.data.projectId, profileId, paramsResult.data.referenceId)
      if (!removed) return sendProjectNotFound(response)
      response.status(204).send()
    } catch (error) {
      if (error instanceof BibliographicLibraryError) {
        response.status(error.statusCode).json({ ok: false, error: { code: `BIBLIOGRAPHIC_${error.code}`, message: error.message } })
        return
      }
      response.status(500).json({ ok: false, error: { code: 'BIBLIOGRAPHIC_LIBRARY_FAILED', message: 'Não foi possível remover a referência.' } })
    }
  }

  static async listBibliographicClaims(request: Request, response: Response): Promise<void> {
    const project = await ResumoAcademicoController.requireOwnedResumoProject(request, response)
    if (!project) return
    const profileId = getAuthenticatedProfileId(request)
    if (!profileId) return sendUnauthorized(response)
    try {
      const claims = await listOwnedBibliographicClaims(project.id, profileId)
      if (!claims) return sendProjectNotFound(response)
      response.status(200).json({ ok: true, claims })
    } catch {
      response.status(500).json({ ok: false, error: { code: 'BIBLIOGRAPHIC_CLAIMS_FAILED', message: 'Não foi possível carregar as relações de fundamentação.' } })
    }
  }

  static async getBibliographicContext(request: Request, response: Response): Promise<void> {
    const project = await ResumoAcademicoController.requireOwnedResumoProject(request, response)
    if (!project) return
    const profileId = getAuthenticatedProfileId(request)
    if (!profileId) return sendUnauthorized(response)
    try {
      const context = await getOwnedResumoAcademicoBibliographicContext(project.id, profileId)
      if (!context) return sendProjectNotFound(response)
      response.status(200).json({ ok: true, context })
    } catch {
      response.status(500).json({ ok: false, error: { code: 'BIBLIOGRAPHIC_CONTEXT_FAILED', message: 'Não foi possível carregar a memória bibliográfica contextual.' } })
    }
  }

  static async getBibliographicCriticalReview(request: Request, response: Response): Promise<void> {
    const project = await ResumoAcademicoController.requireOwnedResumoProject(request, response)
    if (!project) return
    const profileId = getAuthenticatedProfileId(request)
    if (!profileId) return sendUnauthorized(response)
    try {
      const review = await getOwnedResumoAcademicoCriticalReview(project.id, profileId)
      if (!review) return sendProjectNotFound(response)
      response.status(200).json({ ok: true, review })
    } catch {
      response.status(500).json({ ok: false, error: { code: 'BIBLIOGRAPHIC_CRITICAL_REVIEW_FAILED', message: 'Não foi possível carregar a revisão crítica guiada.' } })
    }
  }

  static async createBibliographicClaim(request: Request, response: Response): Promise<void> {
    const project = await ResumoAcademicoController.requireOwnedResumoProject(request, response)
    if (!project) return
    const profileId = getAuthenticatedProfileId(request)
    const bodyResult = BibliographicClaimCreateSchema.safeParse(request.body)
    if (!profileId) return sendUnauthorized(response)
    if (!bodyResult.success) return sendValidationError(response)
    try {
      const claim = await createOwnedBibliographicClaim({ projectId: project.id, profileId, ...bodyResult.data })
      if (!claim) return sendProjectNotFound(response)
      response.status(201).json({ ok: true, claim })
    } catch (error) {
      if (error instanceof BibliographicClaimError) {
        response.status(error.statusCode).json({ ok: false, error: { code: `BIBLIOGRAPHIC_CLAIM_${error.code}`, message: error.message } })
        return
      }
      response.status(500).json({ ok: false, error: { code: 'BIBLIOGRAPHIC_CLAIMS_FAILED', message: 'Não foi possível registrar a relação de fundamentação.' } })
    }
  }

  static async updateBibliographicClaim(request: Request, response: Response): Promise<void> {
    const profileId = getAuthenticatedProfileId(request)
    const paramsResult = BibliographicClaimParamsSchema.safeParse(request.params)
    const bodyResult = BibliographicClaimUpdateSchema.safeParse(request.body)
    if (!profileId) return sendUnauthorized(response)
    if (!paramsResult.success || !bodyResult.success) return sendValidationError(response)
    try {
      const claim = await updateOwnedBibliographicClaim(paramsResult.data.projectId, profileId, paramsResult.data.claimId, bodyResult.data)
      if (!claim) return sendProjectNotFound(response)
      response.status(200).json({ ok: true, claim })
    } catch (error) {
      if (error instanceof BibliographicClaimError) {
        response.status(error.statusCode).json({ ok: false, error: { code: `BIBLIOGRAPHIC_CLAIM_${error.code}`, message: error.message } })
        return
      }
      response.status(500).json({ ok: false, error: { code: 'BIBLIOGRAPHIC_CLAIMS_FAILED', message: 'Não foi possível atualizar a relação de fundamentação.' } })
    }
  }

  static async removeBibliographicClaim(request: Request, response: Response): Promise<void> {
    const profileId = getAuthenticatedProfileId(request)
    const paramsResult = BibliographicClaimParamsSchema.safeParse(request.params)
    if (!profileId) return sendUnauthorized(response)
    if (!paramsResult.success) return sendValidationError(response)
    try {
      const removed = await removeOwnedBibliographicClaim(paramsResult.data.projectId, profileId, paramsResult.data.claimId)
      if (!removed) return sendProjectNotFound(response)
      response.status(204).send()
    } catch {
      response.status(500).json({ ok: false, error: { code: 'BIBLIOGRAPHIC_CLAIMS_FAILED', message: 'Não foi possível remover a relação de fundamentação.' } })
    }
  }

  static async listBibliographicEvidences(request: Request, response: Response): Promise<void> {
    const project = await ResumoAcademicoController.requireOwnedResumoProject(request, response)
    if (!project) return
    const profileId = getAuthenticatedProfileId(request)
    const queryResult = BibliographicEvidenceQuerySchema.safeParse(request.query)
    if (!profileId || !queryResult.success) return sendValidationError(response)
    try {
      const evidences = await listOwnedBibliographicEvidences(project.id, profileId, queryResult.data.claimId)
      if (!evidences) return sendProjectNotFound(response)
      response.status(200).json({ ok: true, evidences })
    } catch {
      response.status(500).json({ ok: false, error: { code: 'BIBLIOGRAPHIC_EVIDENCES_FAILED', message: 'Não foi possível carregar as evidências bibliográficas.' } })
    }
  }

  static async createBibliographicEvidence(request: Request, response: Response): Promise<void> {
    const project = await ResumoAcademicoController.requireOwnedResumoProject(request, response)
    if (!project) return
    const profileId = getAuthenticatedProfileId(request)
    const paramsResult = BibliographicClaimParamsSchema.safeParse(request.params)
    const bodyResult = BibliographicEvidenceCreateSchema.safeParse(request.body)
    if (!profileId) return sendUnauthorized(response)
    if (!paramsResult.success || !bodyResult.success) return sendValidationError(response)
    try {
      const evidence = await createOwnedBibliographicEvidence({ projectId: project.id, profileId, claimId: paramsResult.data.claimId, ...bodyResult.data })
      if (!evidence) return sendProjectNotFound(response)
      response.status(201).json({ ok: true, evidence })
    } catch (error) {
      if (error instanceof BibliographicEvidenceError) {
        response.status(error.statusCode).json({ ok: false, error: { code: `BIBLIOGRAPHIC_EVIDENCE_${error.code}`, message: error.message } })
        return
      }
      response.status(500).json({ ok: false, error: { code: 'BIBLIOGRAPHIC_EVIDENCES_FAILED', message: 'Não foi possível registrar a evidência bibliográfica.' } })
    }
  }

  static async updateBibliographicEvidence(request: Request, response: Response): Promise<void> {
    const profileId = getAuthenticatedProfileId(request)
    const paramsResult = BibliographicEvidenceParamsSchema.safeParse(request.params)
    const bodyResult = BibliographicEvidenceUpdateSchema.safeParse(request.body)
    if (!profileId) return sendUnauthorized(response)
    if (!paramsResult.success || !bodyResult.success) return sendValidationError(response)
    try {
      const evidence = await updateOwnedBibliographicEvidence({ projectId: paramsResult.data.projectId, profileId, evidenceId: paramsResult.data.evidenceId, ...bodyResult.data })
      if (!evidence) return sendProjectNotFound(response)
      response.status(200).json({ ok: true, evidence })
    } catch (error) {
      if (error instanceof BibliographicEvidenceError) {
        response.status(error.statusCode).json({ ok: false, error: { code: `BIBLIOGRAPHIC_EVIDENCE_${error.code}`, message: error.message } })
        return
      }
      response.status(500).json({ ok: false, error: { code: 'BIBLIOGRAPHIC_EVIDENCES_FAILED', message: 'Não foi possível atualizar a evidência bibliográfica.' } })
    }
  }

  static async removeBibliographicEvidence(request: Request, response: Response): Promise<void> {
    const profileId = getAuthenticatedProfileId(request)
    const paramsResult = BibliographicEvidenceParamsSchema.safeParse(request.params)
    const bodyResult = z.object({ expectedRevision: z.number().int().nonnegative() }).strict().safeParse(request.body)
    if (!profileId) return sendUnauthorized(response)
    if (!paramsResult.success || !bodyResult.success) return sendValidationError(response)
    try {
      const removed = await removeOwnedBibliographicEvidence(paramsResult.data.projectId, profileId, paramsResult.data.evidenceId, bodyResult.data.expectedRevision)
      if (!removed) return sendProjectNotFound(response)
      response.status(204).send()
    } catch (error) {
      if (error instanceof BibliographicEvidenceError) {
        response.status(error.statusCode).json({ ok: false, error: { code: `BIBLIOGRAPHIC_EVIDENCE_${error.code}`, message: error.message } })
        return
      }
      response.status(500).json({ ok: false, error: { code: 'BIBLIOGRAPHIC_EVIDENCES_FAILED', message: 'Não foi possível remover a evidência bibliográfica.' } })
    }
  }

  static async scientificDiagnosis(request: Request, response: Response): Promise<void> {
    const profileId = getAuthenticatedProfileId(request)
    const paramsResult = ProjectParamsSchema.safeParse(request.params)
    const bodyResult = ScientificDiagnosisRequestSchema.safeParse(request.body)

    if (!profileId) {
      sendUnauthorized(response)
      return
    }

    if (!isScientificDiagnosisEnabled()) {
      response.status(404).json({
        ok: false,
        error: { code: 'NOT_FOUND', message: 'Endpoint não encontrado.' },
      })
      return
    }

    if (!paramsResult.success || !bodyResult.success) {
      sendValidationError(response)
      return
    }

    try {
      if (response.destroyed) return
      const result = await runLimitedAiOperation(response, () => new ScientificDiagnosisService(undefined, { persist: persistScientificDiagnosis }).diagnose(
        paramsResult.data.projectId,
        profileId,
        bodyResult.data.expectedRevision,
        bodyResult.data.scope,
      ))
      if (response.writableEnded || response.destroyed) return

      if (result.status === 'not_found') {
        sendProjectNotFound(response)
        return
      }
      if (result.status === 'conflict') {
        response.status(409).json({
          ok: false,
          error: {
            code: 'SCIENTIFIC_CONTEXT_REVISION_CONFLICT',
            message: 'O contexto científico foi alterado. Recarregue a versão mais recente antes de analisar novamente.',
          },
          revision: result.revision,
        })
        return
      }
      if (result.status === 'invalid_provider_response') {
        response.status(502).json({
          ok: false,
          error: { code: 'SCIENTIFIC_DIAGNOSIS_INVALID_RESPONSE', message: 'O diagnóstico não pôde ser validado.' },
        })
        return
      }
      if (result.status === 'provider_error') {
        response.status(502).json({
          ok: false,
          error: { code: result.code, message: result.message },
        })
        return
      }

      response.status(200).json({ ok: true, data: result.diagnosis })
    } catch {
      response.status(500).json({
        ok: false,
        error: { code: 'SCIENTIFIC_DIAGNOSIS_FAILED', message: 'Não foi possível gerar o diagnóstico científico.' },
      })
    }
  }

  static async listScientificDiagnoses(request: Request, response: Response): Promise<void> {
    const profileId = getAuthenticatedProfileId(request)
    const paramsResult = ProjectParamsSchema.safeParse(request.params)
    const queryResult = ScientificDiagnosesQuerySchema.safeParse(request.query)

    if (!profileId) {
      sendUnauthorized(response)
      return
    }
    if (!isScientificDiagnosisEnabled()) {
      response.status(404).json({ ok: false, error: { code: 'NOT_FOUND', message: 'Endpoint não encontrado.' } })
      return
    }
    if (!paramsResult.success || !queryResult.success) {
      sendValidationError(response)
      return
    }

    try {
      const page = await listOwnedScientificDiagnoses(paramsResult.data.projectId, profileId, queryResult.data)
      if (!page) {
        sendProjectNotFound(response)
        return
      }
      response.status(200).json({ ok: true, diagnoses: page })
    } catch {
      sendProgressOperationError(response)
    }
  }

  static async getScientificDiagnosis(request: Request, response: Response): Promise<void> {
    const profileId = getAuthenticatedProfileId(request)
    const paramsResult = z.object({
      projectId: z.string().min(1).max(100),
      diagnosisId: z.string().min(1).max(120),
    }).strict().safeParse(request.params)

    if (!profileId) {
      sendUnauthorized(response)
      return
    }
    if (!isScientificDiagnosisEnabled()) {
      response.status(404).json({ ok: false, error: { code: 'NOT_FOUND', message: 'Endpoint não encontrado.' } })
      return
    }
    if (!paramsResult.success) {
      sendValidationError(response)
      return
    }

    try {
      const diagnosis = await getOwnedScientificDiagnosis(
        paramsResult.data.projectId,
        profileId,
        paramsResult.data.diagnosisId,
      )
      if (!diagnosis) {
        sendVersionNotFound(response)
        return
      }
      response.status(200).json({ ok: true, diagnosis })
    } catch {
      sendProgressOperationError(response)
    }
  }

  static async listScientificReviews(request: Request, response: Response): Promise<void> {
    const profileId = getAuthenticatedProfileId(request)
    const paramsResult = ProjectParamsSchema.safeParse(request.params)
    const queryResult = ScientificReviewListQuerySchema.safeParse(request.query)
    if (!profileId) return sendUnauthorized(response)
    if (!paramsResult.success || !queryResult.success) return sendValidationError(response)
    try {
      const reviews = await listOwnedScientificReviews(paramsResult.data.projectId, profileId, queryResult.data.diagnosisId)
      if (!reviews) return sendProjectNotFound(response)
      response.status(200).json({ ok: true, reviews })
    } catch {
      sendProgressOperationError(response)
    }
  }

  static async createScientificReview(request: Request, response: Response): Promise<void> {
    const profileId = getAuthenticatedProfileId(request)
    const paramsResult = z.object({ projectId: z.string().min(1).max(100), diagnosisId: z.string().min(1).max(120) }).strict().safeParse(request.params)
    const bodyResult = ScientificReviewCreateSchema.safeParse(request.body)
    if (!profileId) return sendUnauthorized(response)
    if (!paramsResult.success || !bodyResult.success) return sendValidationError(response)
    try {
      const review = await createScientificReview(paramsResult.data.projectId, profileId, paramsResult.data.diagnosisId, bodyResult.data.findingIndex, bodyResult.data.operationId)
      if (!review) return sendProjectNotFound(response)
      response.status(201).json({ ok: true, review })
    } catch (error) {
      if (error instanceof ScientificReviewRevisionConflictError) return sendScientificReviewConflict(response, 'O diagnóstico não representa mais a revisão atual. Analise novamente antes de comentar.')
      sendProgressOperationError(response)
    }
  }

  static async decideScientificReview(request: Request, response: Response): Promise<void> {
    const profileId = getAuthenticatedProfileId(request)
    const paramsResult = z.object({ projectId: z.string().min(1).max(100), reviewId: z.string().min(1).max(120) }).strict().safeParse(request.params)
    const bodyResult = ScientificReviewDecisionSchema.safeParse(request.body)
    if (!profileId) return sendUnauthorized(response)
    if (!paramsResult.success || !bodyResult.success) return sendValidationError(response)
    try {
      const review = await decideScientificReview(
        paramsResult.data.projectId,
        profileId,
        paramsResult.data.reviewId,
        bodyResult.data.decision,
        bodyResult.data.expectedRevision,
        bodyResult.data.operationId,
        bodyResult.data.decisionNote,
      )
      if (!review) return sendProjectNotFound(response)
      response.status(200).json({ ok: true, review })
    } catch (error) {
      if (error instanceof ScientificReviewRevisionConflictError) return sendScientificReviewConflict(response, 'A revisão do diagnóstico mudou. Recarregue o projeto antes de decidir.')
      if (error instanceof ScientificReviewDecisionConflictError) return sendScientificReviewConflict(response)
      sendProgressOperationError(response)
    }
  }

  static async listVersions(request: Request, response: Response): Promise<void> {
    const profileId = getAuthenticatedProfileId(request)
    const paramsResult = ProjectParamsSchema.safeParse(request.params)
    const queryResult = VersionsQuerySchema.safeParse(request.query)

    if (!profileId) {
      sendUnauthorized(response)
      return
    }

    if (!paramsResult.success || !queryResult.success) {
      sendValidationError(response)
      return
    }

    try {
      const page = await listOwnedResumoAcademicoTextVersionMetadata(
        paramsResult.data.projectId,
        profileId,
        queryResult.data,
      )

      if (!page) {
        sendProjectNotFound(response)
        return
      }

      response.status(200).json({ ok: true, versions: page })
    } catch {
      sendProgressOperationError(response)
    }
  }

  static async getVersion(request: Request, response: Response): Promise<void> {
    const profileId = getAuthenticatedProfileId(request)
    const paramsResult = z.object({
      projectId: z.string().min(1).max(100),
      versionId: z.string().min(1).max(100),
    }).strict().safeParse(request.params)

    if (!profileId) {
      sendUnauthorized(response)
      return
    }

    if (!paramsResult.success) {
      sendValidationError(response)
      return
    }

    try {
      const version = await getOwnedResumoAcademicoTextVersion(
        paramsResult.data.projectId,
        profileId,
        paramsResult.data.versionId,
      )

      if (!version) {
        sendVersionNotFound(response)
        return
      }

      response.status(200).json({ ok: true, version })
    } catch {
      sendProgressOperationError(response)
    }
  }

  static async restoreVersion(request: Request, response: Response): Promise<void> {
    const profileId = getAuthenticatedProfileId(request)
    const paramsResult = VersionRestoreParamsSchema.safeParse(request.params)
    const bodyResult = ResumoAcademicoRestoreRequestSchema.safeParse(request.body)

    if (!profileId) {
      sendUnauthorized(response)
      return
    }

    if (!paramsResult.success || !bodyResult.success) {
      sendValidationError(response)
      return
    }

    try {
      const result = await restoreResumoAcademicoTextVersion(
        paramsResult.data.projectId,
        profileId,
        paramsResult.data.versionId,
        bodyResult.data.expectedRevision,
        bodyResult.data.operationId,
      )

      if (result === undefined) {
        sendProjectNotFound(response)
        return
      }
      if (result.status === 'conflict') {
        sendRevisionConflict(response)
        return
      }
      if (result.status === 'version_not_found') {
        sendVersionNotFound(response)
        return
      }
      if (result.status === 'invalid_restore') {
        sendInvalidMilestone(response, result.message)
        return
      }

      response.status(200).json({
        ok: true,
        progress: result.progress,
        revision: result.revision,
        versionId: result.versionId,
        eventId: result.eventId,
      })
    } catch {
      sendProgressOperationError(response)
    }
  }

  static async getHistory(request: Request, response: Response): Promise<void> {
    const profileId = getAuthenticatedProfileId(request)
    const paramsResult = ProjectParamsSchema.safeParse(request.params)
    const queryResult = HistoryQuerySchema.safeParse(request.query)

    if (!profileId) {
      sendUnauthorized(response)
      return
    }

    if (!paramsResult.success || !queryResult.success) {
      sendValidationError(response)
      return
    }

    try {
      const history = await listOwnedResumoAcademicoHistory(
        paramsResult.data.projectId,
        profileId,
        queryResult.data.limit,
        queryResult.data.beforeSequence,
      )

      if (!history) {
        sendProjectNotFound(response)
        return
      }

      response.status(200).json({ ok: true, history })
    } catch {
      sendProgressOperationError(response)
    }
  }

  static async getProgress(request: Request, response: Response): Promise<void> {
    const profileId = getAuthenticatedProfileId(request)
    const paramsResult = ProjectParamsSchema.safeParse(request.params)

    if (!profileId) {
      sendUnauthorized(response)
      return
    }

    if (!paramsResult.success) {
      sendValidationError(response)
      return
    }

    try {
      const progress = await getResumoAcademicoProgress(paramsResult.data.projectId, profileId)

      if (progress === undefined) {
        sendProjectNotFound(response)
        return
      }

      response.status(200).json({ ok: true, progress: progress.progress, revision: progress.revision })
    } catch {
      sendProgressOperationError(response)
    }
  }

  static async putProgress(request: Request, response: Response): Promise<void> {
    const profileId = getAuthenticatedProfileId(request)
    const paramsResult = ProjectParamsSchema.safeParse(request.params)
    const bodyResult = ResumoAcademicoProgressRequestSchema.safeParse(request.body)

    if (!profileId) {
      sendUnauthorized(response)
      return
    }

    if (!paramsResult.success || !bodyResult.success) {
      sendValidationError(response)
      return
    }

    try {
      const result = await upsertResumoAcademicoProgress(
        paramsResult.data.projectId,
        profileId,
        bodyResult.data.progress,
        bodyResult.data.expectedRevision,
      )

      if (result === undefined) {
        sendProjectNotFound(response)
        return
      }

      if (result.status === 'conflict') {
        sendRevisionConflict(response)
        return
      }

      if (result.status === 'invalid_milestone') {
        sendInvalidMilestone(response, result.message)
        return
      }

      response.status(200).json({ ok: true, progress: result.progress, revision: result.revision })
    } catch {
      sendProgressOperationError(response)
    }
  }

  /**
   * Comando autenticado de aprovação. O PUT genérico continua reservado ao
   * autosave; somente esta rota cria o marco textual de aprovação.
   */
  static async approveSection(request: Request, response: Response): Promise<void> {
    const profileId = getAuthenticatedProfileId(request)
    const paramsResult = SectionApprovalParamsSchema.safeParse(request.params)
    const bodyResult = ResumoAcademicoMilestoneRequestSchema.safeParse(request.body)

    if (!profileId) {
      sendUnauthorized(response)
      return
    }

    if (!paramsResult.success || !bodyResult.success) {
      sendValidationError(response)
      return
    }

    try {
      const result = await approveResumoAcademicoSection(
        paramsResult.data.projectId,
        profileId,
        bodyResult.data.progress,
        bodyResult.data.expectedRevision,
        paramsResult.data.section,
      )

      if (result === undefined) {
        sendProjectNotFound(response)
        return
      }
      if (result.status === 'conflict') {
        sendRevisionConflict(response)
        return
      }
      if (result.status === 'invalid_milestone') {
        sendInvalidMilestone(response, result.message)
        return
      }

      response.status(200).json({ ok: true, progress: result.progress, revision: result.revision })
    } catch {
      sendProgressOperationError(response)
    }
  }

  /**
   * Comando autenticado de consolidação. A geração de IA continua fora deste
   * comando; ele apenas confirma o texto persistido pelo pesquisador.
   */
  static async consolidate(request: Request, response: Response): Promise<void> {
    const profileId = getAuthenticatedProfileId(request)
    const paramsResult = ProjectParamsSchema.safeParse(request.params)
    const bodyResult = ResumoAcademicoMilestoneRequestSchema.safeParse(request.body)

    if (!profileId) {
      sendUnauthorized(response)
      return
    }

    if (!paramsResult.success || !bodyResult.success) {
      sendValidationError(response)
      return
    }

    try {
      const result = await consolidateResumoAcademico(
        paramsResult.data.projectId,
        profileId,
        bodyResult.data.progress,
        bodyResult.data.expectedRevision,
      )

      if (result === undefined) {
        sendProjectNotFound(response)
        return
      }
      if (result.status === 'conflict') {
        sendRevisionConflict(response)
        return
      }
      if (result.status === 'invalid_milestone') {
        sendInvalidMilestone(response, result.message)
        return
      }

      response.status(200).json({ ok: true, progress: result.progress, revision: result.revision })
    } catch {
      sendProgressOperationError(response)
    }
  }
}
