# Music provider architecture

## Provider contract

The application core depends on `MusicProviderAdapter`, not on a specific provider SDK. Each adapter declares a stable provider ID and implements catalog search and track lookup. A registry rejects duplicate IDs. Provider-specific playback must remain provider-specific:

- `DIRECT_AUDIO`: only for content the application is licensed to serve directly (owned uploads and catalog tracks).
- `EMBEDDED_PLAYER`: official provider-controlled embed/player (for example, YouTube).
- `EXTERNAL_DEVICE`: playback delegated to a supported provider device SDK.

Never download, proxy, extract, or rehost external streaming-service audio. The current adapters deliberately do not enable YouTube or Spotify until their official auth/player implementations and policy checks are complete.

## Catalog and licensing

Royalty-free tracks are first-party catalog records with license name, source URL and attribution. Empty catalog is the safe default; operators must verify the exact license covers public/synchronized listening, distribution, and the intended commercial use before publishing a track.

## Upload storage

The storage service is an interface boundary implemented with private local disk for development. Production should inject an S3-compatible private bucket implementation, malware scanning, lifecycle cleanup and short-lived signed delivery. Uploaded files are only visible to their uploader in this phase. Rights confirmation is required at upload time.

## Synchronization

The API stores a server timestamp anchor and monotonically increasing version for each room playback state. Clients estimate position as:

`position = storedPosition + (serverNow - anchorAt) * playbackRate`

while playing. Socket events distribute snapshots; clients must reject snapshots with a lower version and correct drift gradually rather than repeatedly seeking. Network buffering and provider player restrictions mean synchronization is best-effort, not sample-accurate.
