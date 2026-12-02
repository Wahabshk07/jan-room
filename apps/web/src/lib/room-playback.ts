/**
 * Shared playback clock calculations for native audio and the YouTube player.
 *
 * The server timestamp is used to estimate clock skew. Playback position is then
 * derived from the server's anchor timestamp so every client follows one timeline.
 */
export type PlaybackClockState = {
  positionMs: number;
  status: "PLAYING" | "PAUSED" | "STOPPED";
  anchorAt: string;
  playbackRate: number;
};

/** Returns server time minus local time, in milliseconds. */
export function getServerClockOffset(
  serverNow: number,
  localNow: number = Date.now(),
): number {
  return serverNow - localNow;
}

/**
 * Calculates the expected media position at a given local time.
 * Paused/stopped playback remains at its stored position.
 */
export function getExpectedPlaybackPositionMs(
  state: PlaybackClockState,
  localNow: number = Date.now(),
  serverOffsetMs: number = 0,
): number {
  const elapsedMs =
    state.status === "PLAYING"
      ? (localNow + serverOffsetMs - new Date(state.anchorAt).getTime()) *
        state.playbackRate
      : 0;

  return Math.max(0, state.positionMs + elapsedMs);
}
