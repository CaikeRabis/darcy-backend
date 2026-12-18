-- F23: biblioteca bibliográfica selecionada explicitamente pelo pesquisador.
-- Migration aditiva; não altera progresso, histórico ou versões existentes.
CREATE TABLE "resumo_academico_bibliographic_references" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "profile_id" UUID NOT NULL,
    "source_key" VARCHAR(128) NOT NULL,
    "doi" VARCHAR(300),
    "title" TEXT,
    "authors" JSONB NOT NULL,
    "published_year" INTEGER,
    "container_title" TEXT,
    "publication_type" VARCHAR(120),
    "publisher" TEXT,
    "url" TEXT,
    "source" VARCHAR(40) NOT NULL DEFAULT 'crossref',
    "identity_verification" VARCHAR(40) NOT NULL,
    "relevance_assessment" VARCHAR(40) NOT NULL,
    "evidence_assessment" VARCHAR(40) NOT NULL,
    "retrieved_at" TIMESTAMP(3) NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "resumo_academico_bibliographic_references_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "resumo_academico_bibliographic_references_project_source_key_key"
ON "resumo_academico_bibliographic_references"("project_id", "source_key");

CREATE INDEX "resumo_academico_bibliographic_references_project_created_at_idx"
ON "resumo_academico_bibliographic_references"("project_id", "created_at");

CREATE INDEX "resumo_academico_bibliographic_references_profile_id_idx"
ON "resumo_academico_bibliographic_references"("profile_id");

ALTER TABLE "resumo_academico_bibliographic_references"
ADD CONSTRAINT "resumo_academico_bibliographic_references_project_id_fkey"
FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "resumo_academico_bibliographic_references"
ADD CONSTRAINT "resumo_academico_bibliographic_references_profile_id_fkey"
FOREIGN KEY ("profile_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
