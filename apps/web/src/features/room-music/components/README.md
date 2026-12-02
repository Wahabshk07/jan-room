# components

> Folder guide · Path: `apps/web/src/features/room-music/components/`

## Purpose

Small, focused views used by the room music route.

## Files

- `music-library-panel.tsx` — Search results and add-to-queue actions.
- `shared-queue-panel.tsx` — Queue items, votes and playback controls.
- `room-chat-panel.tsx` — Room chat history and message composer.
- `music-upload-form.tsx` — Track metadata, file selection and rights confirmation.

## Safe change workflow

1. Receive data and actions through typed props.
2. Keep network calls and socket lifecycle out of view components.
3. Preserve accessible labels, disabled states and keyboard form behavior.
4. Keep every source file at or below 300 physical lines.
