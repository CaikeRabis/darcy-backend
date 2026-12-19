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


import { Router } from 'express'
import { ResumoAcademicoController } from '../controllers/ResumoAcademicoController'
import { requireAuth } from '../middlewares/requireAuth'
import { createAiUsageLimit } from '../middlewares/aiUsageLimit'
import { requireProfile } from '../middlewares/requireProfile'

const router = Router()

router.post('/:projectId/scientific-diagnosis', requireAuth, requireProfile, createAiUsageLimit('diagnosis'), ResumoAcademicoController.scientificDiagnosis)
router.get('/:projectId/scientific-diagnoses', requireAuth, requireProfile, ResumoAcademicoController.listScientificDiagnoses)
router.get('/:projectId/scientific-diagnoses/:diagnosisId', requireAuth, requireProfile, ResumoAcademicoController.getScientificDiagnosis)
router.get('/:projectId/scientific-reviews', requireAuth, requireProfile, ResumoAcademicoController.listScientificReviews)
router.get('/:projectId/literature/search', requireAuth, requireProfile, ResumoAcademicoController.searchLiterature)
router.get('/:projectId/literature/doi', requireAuth, requireProfile, ResumoAcademicoController.getLiteratureByDoi)
router.get('/:projectId/literature', requireAuth, requireProfile, ResumoAcademicoController.listBibliographicReferences)
router.get('/:projectId/literature/context', requireAuth, requireProfile, ResumoAcademicoController.getBibliographicContext)
router.get('/:projectId/literature/critical-review', requireAuth, requireProfile, ResumoAcademicoController.getBibliographicCriticalReview)
router.post('/:projectId/literature', requireAuth, requireProfile, ResumoAcademicoController.addBibliographicReference)
router.patch('/:projectId/literature/:referenceId', requireAuth, requireProfile, ResumoAcademicoController.updateBibliographicReferenceNote)
router.delete('/:projectId/literature/:referenceId', requireAuth, requireProfile, ResumoAcademicoController.removeBibliographicReference)
router.get('/:projectId/literature/claims', requireAuth, requireProfile, ResumoAcademicoController.listBibliographicClaims)
router.post('/:projectId/literature/claims', requireAuth, requireProfile, ResumoAcademicoController.createBibliographicClaim)
router.patch('/:projectId/literature/claims/:claimId', requireAuth, requireProfile, ResumoAcademicoController.updateBibliographicClaim)
router.delete('/:projectId/literature/claims/:claimId', requireAuth, requireProfile, ResumoAcademicoController.removeBibliographicClaim)
router.get('/:projectId/literature/evidences', requireAuth, requireProfile, ResumoAcademicoController.listBibliographicEvidences)
router.post('/:projectId/literature/claims/:claimId/evidences', requireAuth, requireProfile, ResumoAcademicoController.createBibliographicEvidence)
router.patch('/:projectId/literature/evidences/:evidenceId', requireAuth, requireProfile, ResumoAcademicoController.updateBibliographicEvidence)
router.delete('/:projectId/literature/evidences/:evidenceId', requireAuth, requireProfile, ResumoAcademicoController.removeBibliographicEvidence)
router.post('/:projectId/scientific-diagnoses/:diagnosisId/reviews', requireAuth, requireProfile, ResumoAcademicoController.createScientificReview)
router.post('/:projectId/scientific-reviews/:reviewId/decision', requireAuth, requireProfile, ResumoAcademicoController.decideScientificReview)
router.get('/:projectId/history', requireAuth, requireProfile, ResumoAcademicoController.getHistory)
router.get('/:projectId/versions/:versionId', requireAuth, requireProfile, ResumoAcademicoController.getVersion)
router.post('/:projectId/versions/:versionId/restore', requireAuth, requireProfile, ResumoAcademicoController.restoreVersion)
router.get('/:projectId/versions', requireAuth, requireProfile, ResumoAcademicoController.listVersions)
router.get('/:projectId', requireAuth, requireProfile, ResumoAcademicoController.getProgress)
router.put('/:projectId', requireAuth, requireProfile, ResumoAcademicoController.putProgress)
// Comandos explícitos; o PUT acima permanece reservado ao autosave.
router.post('/:projectId/sections/:section/approve', requireAuth, requireProfile, ResumoAcademicoController.approveSection)
router.post('/:projectId/consolidate', requireAuth, requireProfile, ResumoAcademicoController.consolidate)

export default router
