# Phase 5 — Official external music providers

## Implemented
- YouTube Data API search returns embeddable videos only; playback uses the official visible YouTube IFrame player.
- YouTube room playback follows the existing host-authoritative, versioned room state and corrects seek drift without extracting or proxying media.
- Spotify catalog search uses server-side client credentials and links each result to Spotify. Spotify playback remains user-controlled in Spotify and is not synchronized by Jam Room.
- Provider credentials are optional. Missing credentials disable that provider without breaking the room music library.

## Configuration
Set `YOUTUBE_API_KEY`, `SPOTIFY_CLIENT_ID`, and `SPOTIFY_CLIENT_SECRET` in the root environment file. Keep credentials server-side; never expose them with a `NEXT_PUBLIC_` prefix.

## Provider boundaries
YouTube playback keeps the official player visible with its controls, branding, links and ads. Jam Room does not download, cache, extract or separate YouTube audio/video.
Spotify content is searchable and opens through Spotify links only. Spotify's developer policy prohibits synchronizing sound recordings; the Web Playback SDK also requires Premium and is not enabled here. Do not add synchronized Spotify playback without written provider approval and a compliant product design.

## Validation
API adapter tests cover YouTube result mapping, missing-key behavior, Spotify search and token caching. CI runs workspace lint, API tests, type checks, builds and Playwright.
