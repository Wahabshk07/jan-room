CREATE TYPE "RoomVisibility" AS ENUM ('PUBLIC', 'PRIVATE');
CREATE TYPE "RoomMemberRole" AS ENUM ('HOST', 'MEMBER');

CREATE TABLE "rooms" (
  "id" UUID NOT NULL,
  "name" VARCHAR(80) NOT NULL,
  "description" VARCHAR(280),
  "visibility" "RoomVisibility" NOT NULL DEFAULT 'PUBLIC',
  "capacity" INTEGER NOT NULL DEFAULT 20,
  "member_count" INTEGER NOT NULL DEFAULT 1,
  "created_by_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "rooms_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "rooms_capacity_check" CHECK ("capacity" BETWEEN 2 AND 100),
  CONSTRAINT "rooms_member_count_check" CHECK ("member_count" >= 1 AND "member_count" <= "capacity")
);

CREATE TABLE "room_members" (
  "id" UUID NOT NULL,
  "room_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "role" "RoomMemberRole" NOT NULL DEFAULT 'MEMBER',
  "joined_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "room_members_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "room_invites" (
  "id" UUID NOT NULL,
  "room_id" UUID NOT NULL,
  "created_by_id" UUID NOT NULL,
  "token_hash" CHAR(64) NOT NULL,
  "expires_at" TIMESTAMPTZ(3) NOT NULL,
  "max_uses" INTEGER,
  "use_count" INTEGER NOT NULL DEFAULT 0,
  "revoked_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "room_invites_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "room_invites_max_uses_check" CHECK ("max_uses" IS NULL OR "max_uses" > 0)
);

CREATE UNIQUE INDEX "room_members_room_id_user_id_key" ON "room_members"("room_id", "user_id");
CREATE UNIQUE INDEX "room_invites_token_hash_key" ON "room_invites"("token_hash");
CREATE INDEX "rooms_visibility_created_at_idx" ON "rooms"("visibility", "created_at" DESC);
CREATE INDEX "rooms_created_by_id_created_at_idx" ON "rooms"("created_by_id", "created_at" DESC);
CREATE INDEX "room_members_user_id_joined_at_idx" ON "room_members"("user_id", "joined_at" DESC);
CREATE INDEX "room_members_room_id_joined_at_idx" ON "room_members"("room_id", "joined_at");
CREATE INDEX "room_invites_room_id_created_at_idx" ON "room_invites"("room_id", "created_at" DESC);
CREATE INDEX "room_invites_expires_at_idx" ON "room_invites"("expires_at");

ALTER TABLE "rooms" ADD CONSTRAINT "rooms_created_by_id_fkey"
  FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "room_members" ADD CONSTRAINT "room_members_room_id_fkey"
  FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "room_members" ADD CONSTRAINT "room_members_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "room_invites" ADD CONSTRAINT "room_invites_room_id_fkey"
  FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "room_invites" ADD CONSTRAINT "room_invites_created_by_id_fkey"
  FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
