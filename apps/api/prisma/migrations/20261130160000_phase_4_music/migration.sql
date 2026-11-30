CREATE TYPE "MusicProvider" AS ENUM ('ROYALTY_FREE', 'UPLOAD', 'YOUTUBE', 'SPOTIFY');
CREATE TYPE "PlaybackStatus" AS ENUM ('PLAYING', 'PAUSED', 'STOPPED');

CREATE TABLE "music_tracks" (
  "id" UUID NOT NULL,
  "provider" "MusicProvider" NOT NULL,
  "provider_track_id" VARCHAR(512),
  "title" VARCHAR(200) NOT NULL,
  "artist" VARCHAR(200),
  "album" VARCHAR(200),
  "duration_ms" INTEGER NOT NULL,
  "artwork_url" VARCHAR(2048),
  "storage_key" VARCHAR(512),
  "mime_type" VARCHAR(100),
  "file_size_bytes" INTEGER,
  "rights_confirmed_at" TIMESTAMPTZ(3),
  "license_name" VARCHAR(200),
  "license_url" VARCHAR(2048),
  "attribution" VARCHAR(1000),
  "uploaded_by_id" UUID,
  "is_available" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "music_tracks_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "music_tracks_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "music_tracks_storage_key_key" ON "music_tracks"("storage_key");
CREATE UNIQUE INDEX "music_tracks_provider_provider_track_id_key" ON "music_tracks"("provider","provider_track_id");
CREATE INDEX "music_tracks_provider_is_available_title_idx" ON "music_tracks"("provider","is_available","title");
CREATE INDEX "music_tracks_uploaded_by_id_created_at_idx" ON "music_tracks"("uploaded_by_id","created_at" DESC);

CREATE TABLE "room_queue_items" (
  "id" UUID NOT NULL,
  "room_id" UUID NOT NULL,
  "track_id" UUID NOT NULL,
  "added_by_id" UUID NOT NULL,
  "position" INTEGER NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "room_queue_items_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "room_queue_items_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "room_queue_items_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "music_tracks"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "room_queue_items_added_by_id_fkey" FOREIGN KEY ("added_by_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "room_queue_items_room_id_position_key" ON "room_queue_items"("room_id","position");
CREATE INDEX "room_queue_items_room_id_position_idx" ON "room_queue_items"("room_id","position");

CREATE TABLE "room_playback_states" (
  "room_id" UUID NOT NULL,
  "track_id" UUID,
  "status" "PlaybackStatus" NOT NULL DEFAULT 'STOPPED',
  "position_ms" INTEGER NOT NULL DEFAULT 0,
  "anchor_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "playback_rate" DOUBLE PRECISION NOT NULL DEFAULT 1,
  "version" INTEGER NOT NULL DEFAULT 0,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "room_playback_states_pkey" PRIMARY KEY ("room_id"),
  CONSTRAINT "room_playback_states_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
