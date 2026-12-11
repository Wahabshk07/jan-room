CREATE TABLE "artist_profiles" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "stage_name" VARCHAR(80) NOT NULL,
  "city" VARCHAR(80) NOT NULL,
  "genres" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "bio" VARCHAR(500),
  "instagram_url" VARCHAR(2048),
  "spotify_url" VARCHAR(2048),
  "youtube_url" VARCHAR(2048),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "artist_profiles_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "artist_profiles_user_id_key" ON "artist_profiles"("user_id");
ALTER TABLE "artist_profiles" ADD CONSTRAINT "artist_profiles_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;