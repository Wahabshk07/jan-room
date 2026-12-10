CREATE TYPE "UserRole" AS ENUM ('LISTENER', 'ARTIST', 'OPERATOR', 'ADMIN');
CREATE TYPE "ArtistApplicationStatus" AS ENUM ('PENDING_REVIEW', 'INFORMATION_REQUESTED', 'APPROVED', 'REJECTED', 'SUSPENDED');

ALTER TABLE "users" ADD COLUMN "roles" "UserRole"[] NOT NULL DEFAULT ARRAY['LISTENER']::"UserRole"[];

CREATE TABLE "artist_applications" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "status" "ArtistApplicationStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
  "submitted_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewed_at" TIMESTAMPTZ(3),
  "reviewed_by_id" UUID,
  "operator_note" VARCHAR(2000),
  CONSTRAINT "artist_applications_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "artist_applications_user_id_key" ON "artist_applications"("user_id");
CREATE INDEX "artist_applications_status_submitted_at_idx" ON "artist_applications"("status", "submitted_at");
ALTER TABLE "artist_applications" ADD CONSTRAINT "artist_applications_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "artist_reviews" (
  "id" UUID NOT NULL,
  "application_id" UUID NOT NULL,
  "reviewer_id" UUID NOT NULL,
  "action" VARCHAR(40) NOT NULL,
  "note" VARCHAR(2000),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "artist_reviews_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "artist_reviews_application_id_created_at_idx" ON "artist_reviews"("application_id", "created_at" DESC);
CREATE INDEX "artist_reviews_reviewer_id_created_at_idx" ON "artist_reviews"("reviewer_id", "created_at" DESC);
ALTER TABLE "artist_reviews" ADD CONSTRAINT "artist_reviews_application_id_fkey"
  FOREIGN KEY ("application_id") REFERENCES "artist_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;