CREATE TABLE "room_messages" (
  "id" UUID NOT NULL,
  "room_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "content" VARCHAR(1000) NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "room_messages_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "room_messages_room_id_created_at_idx" ON "room_messages"("room_id", "created_at" DESC);
CREATE INDEX "room_messages_user_id_created_at_idx" ON "room_messages"("user_id", "created_at" DESC);
ALTER TABLE "room_messages" ADD CONSTRAINT "room_messages_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "room_messages" ADD CONSTRAINT "room_messages_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "room_queue_votes" (
  "id" UUID NOT NULL,
  "queue_item_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "value" INTEGER NOT NULL DEFAULT 1,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "room_queue_votes_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "room_queue_votes_queue_item_id_user_id_key" ON "room_queue_votes"("queue_item_id", "user_id");
CREATE INDEX "room_queue_votes_queue_item_id_value_idx" ON "room_queue_votes"("queue_item_id", "value");
ALTER TABLE "room_queue_votes" ADD CONSTRAINT "room_queue_votes_queue_item_id_fkey" FOREIGN KEY ("queue_item_id") REFERENCES "room_queue_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "room_queue_votes" ADD CONSTRAINT "room_queue_votes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
