import {
  getExpectedPlaybackPositionMs,
  getServerClockOffset,
  type PlaybackClockState,
} from "../../web/src/lib/room-playback";

describe("room playback clock", () => {
  const anchorAt = "2026-12-02T10:00:00.000Z";
  const anchorMs = new Date(anchorAt).getTime();

  const state = (
    status: PlaybackClockState["status"],
    overrides: Partial<PlaybackClockState> = {},
  ): PlaybackClockState => ({
    positionMs: 12_000,
    status,
    anchorAt,
    playbackRate: 1,
    ...overrides,
  });

  it("calculates server clock offset relative to the local clock", () => {
    expect(getServerClockOffset(10_500, 10_000)).toBe(500);
  });

  it("advances playing position using server time and playback rate", () => {
    expect(
      getExpectedPlaybackPositionMs(
        state("PLAYING", { playbackRate: 1.5 }),
        anchorMs + 2_000,
        500,
      ),
    ).toBe(15_750);
  });

  it.each(["PAUSED", "STOPPED"] as const)(
    "keeps %s playback at its stored position",
    (status) => {
      expect(
        getExpectedPlaybackPositionMs(state(status), anchorMs + 60_000, 5_000),
      ).toBe(12_000);
    },
  );

  it("never returns a negative media position", () => {
    expect(
      getExpectedPlaybackPositionMs(
        state("PLAYING", { positionMs: 0, anchorAt: "2026-12-02T10:00:10.000Z" }),
        anchorMs,
      ),
    ).toBe(0);
  });
});
