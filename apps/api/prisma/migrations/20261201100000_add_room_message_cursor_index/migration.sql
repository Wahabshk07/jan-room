CREATE INDEX "room_messages_room_created_cursor_idx"
ON "room_messages" ("room_id", "created_at" DESC, "id" DESC);
