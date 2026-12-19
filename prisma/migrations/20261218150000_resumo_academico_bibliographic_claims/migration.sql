CREATE TYPE "ResumoAcademicoBibliographicAssessmentState" AS ENUM (
    'fonte_localizada',
    'pertinencia_em_avaliacao',
    'analise_declarada',
    'sustentacao_nao_confirmada'
);

CREATE TABLE "resumo_academico_bibliographic_claims" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "profile_id" UUID NOT NULL,
    "reference_id" TEXT NOT NULL,
    "claim" TEXT NOT NULL,
    "note" TEXT,
    "assessment_state" "ResumoAcademicoBibliographicAssessmentState" NOT NULL DEFAULT 'pertinencia_em_avaliacao',
    "section" "ResumoAcademicoSection",
    "text_version_id" TEXT,
    "progress_revision" INTEGER NOT NULL,
    "operation_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "resumo_academico_bibliographic_claims_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "resumo_academico_bibliographic_claims_operation_id_key"
ON "resumo_academico_bibliographic_claims"("operation_id");

CREATE INDEX "resumo_academico_bibliographic_claims_project_created_idx"
ON "resumo_academico_bibliographic_claims"("project_id", "created_at");

CREATE INDEX "resumo_academico_bibliographic_claims_project_reference_idx"
ON "resumo_academico_bibliographic_claims"("project_id", "reference_id");

CREATE INDEX "resumo_academico_bibliographic_claims_profile_id_idx"
ON "resumo_academico_bibliographic_claims"("profile_id");

ALTER TABLE "resumo_academico_bibliographic_claims"
ADD CONSTRAINT "resumo_academico_bibliographic_claims_project_id_fkey"
FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "resumo_academico_bibliographic_claims"
ADD CONSTRAINT "resumo_academico_bibliographic_claims_profile_id_fkey"
FOREIGN KEY ("profile_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "resumo_academico_bibliographic_claims"
ADD CONSTRAINT "resumo_academico_bibliographic_claims_reference_id_fkey"
FOREIGN KEY ("reference_id") REFERENCES "resumo_academico_bibliographic_references"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "resumo_academico_bibliographic_claims"
ADD CONSTRAINT "resumo_academico_bibliographic_claims_text_version_id_fkey"
FOREIGN KEY ("text_version_id") REFERENCES "resumo_academico_text_versions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
