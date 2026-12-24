import { describe, expect, it } from "vitest";
import {
  abandonFocusSession,
  buildTumbleTimeHref,
  completeFocusSession,
  createFocusCompletionReceipt,
  formatFocusCountdown,
  getFocusSessionSnapshot,
  parseTumbleTimeIntentSearch,
  pauseFocusSession,
  reconcileFocusPresence,
  recordFocusVisibility,
  resumeFocusSession,
  setFocusPresenceMode,
  startFocusSession,
} from "./focus.js";

describe("focus session & presence physics", () => {
  it("tracks attentive vs away time in track-only mode without pausing", () => {
    const t0 = 1_000_000;
    let session = startFocusSession({
      id: "s-1",
      intent: "Monthly budget review",
      sourceApp: "fiscally",
      plannedDurationMs: 10 * 60_000,
      presenceMode: "track-only",
      startedAt: t0,
    });

    session = recordFocusVisibility(session, false, t0 + 2 * 60_000);
    session = recordFocusVisibility(session, true, t0 + 4 * 60_000);

    const snapshot = getFocusSessionSnapshot(session, t0 + 10 * 60_000);
    expect(snapshot.status).toBe("running");
    expect(snapshot.isReadyToComplete).toBe(true);
    expect(snapshot.activeElapsedMs).toBe(10 * 60_000);
    expect(snapshot.awayActiveMs).toBe(2 * 60_000);
    expect(snapshot.attentiveMs).toBe(8 * 60_000);
    expect(snapshot.presencePercent).toBe(80);
    expect(snapshot.earnedMinutes).toBe(10);
    expect(snapshot.attentiveMinutes).toBe(8);
  });

  it("auto-pauses at exact grace boundary when tab stays hidden and auto-resumes on return", () => {
    const t0 = 2_000_000;
    let session = startFocusSession({
      id: "s-2",
      intent: "Household triage",
      sourceApp: "webbery",
      plannedDurationMs: 15 * 60_000,
      presenceMode: "auto-pause",
      awayGraceMs: 60_000,
      startedAt: t0,
    });

    // Leave tab at +3m
    session = recordFocusVisibility(session, false, t0 + 3 * 60_000);

    // Within 60s grace window (+3m30s): still running, 30s grace left
    const midGrace = getFocusSessionSnapshot(session, t0 + 3.5 * 60_000);
    expect(midGrace.status).toBe("running");
    expect(midGrace.isAway).toBe(true);
    expect(midGrace.awayGraceRemainingMs).toBe(30_000);

    // Even if background timer wakes up late at +8m, pause is stamped at +4m (3m + 60s grace)
    session = reconcileFocusPresence(session, t0 + 8 * 60_000);
    expect(session.status).toBe("paused");
    expect(session.pauseIntervals).toEqual([
      { startedAt: t0 + 4 * 60_000, reason: "away" },
    ]);

    const whileAwayPaused = getFocusSessionSnapshot(session, t0 + 8 * 60_000);
    expect(whileAwayPaused.activeElapsedMs).toBe(4 * 60_000);
    expect(whileAwayPaused.pausedMs).toBe(4 * 60_000);
    expect(whileAwayPaused.pauseReason).toBe("away");

    // Returning to tab at +8m automatically resumes away-paused session
    session = recordFocusVisibility(session, true, t0 + 8 * 60_000);
    expect(session.status).toBe("running");

    const afterReturn = getFocusSessionSnapshot(session, t0 + 10 * 60_000);
    expect(afterReturn.activeElapsedMs).toBe(6 * 60_000);
    expect(afterReturn.awayActiveMs).toBe(60_000);
    expect(afterReturn.attentiveMs).toBe(5 * 60_000);
  });

  it("does not auto-resume a manual pause when tab visibility changes", () => {
    const t0 = 3_000_000;
    let session = startFocusSession({
      id: "s-3",
      intent: "Snapshot entry",
      plannedDurationMs: 10 * 60_000,
      startedAt: t0,
    });
    session = pauseFocusSession(session, t0 + 60_000, "manual");
    session = recordFocusVisibility(session, false, t0 + 90_000);
    session = recordFocusVisibility(session, true, t0 + 120_000);

    expect(session.status).toBe("paused");
    const resumed = resumeFocusSession(session, t0 + 150_000);
    expect(resumed.status).toBe("running");
  });

  it("produces completion receipts and supports mode switching and abandonment", () => {
    const t0 = 4_000_000;
    let session = startFocusSession({
      id: "s-4",
      intent: "Tax folder cleanup",
      sourceApp: "webbery",
      plannedDurationMs: 10 * 60_000,
      presenceMode: "track-only",
      awayGraceMs: 30_000,
      startedAt: t0,
    });
    session = recordFocusVisibility(session, false, t0 + 60_000);
    session = setFocusPresenceMode(session, "auto-pause", t0 + 120_000);
    expect(session.status).toBe("paused");

    session = recordFocusVisibility(session, true, t0 + 120_000);
    const completed = completeFocusSession(session, t0 + 11 * 60_000);
    const receipt = createFocusCompletionReceipt(completed);
    expect(receipt.intent).toBe("Tax folder cleanup");
    expect(receipt.sourceApp).toBe("webbery");
    expect(receipt.earnedMinutes).toBe(10);
    expect(receipt.presencePercent).toBeGreaterThanOrEqual(90);

    const abandoned = abandonFocusSession(
      startFocusSession({
        id: "s-5",
        intent: "Short sprint",
        plannedDurationMs: 5 * 60_000,
        startedAt: t0,
      }),
      t0 + 30_000,
    );
    expect(abandoned.status).toBe("abandoned");
  });

  it("formats countdowns and round-trips TumbleTime deep-link intents safely", () => {
    expect(formatFocusCountdown(15 * 60_000)).toBe("15:00");
    expect(formatFocusCountdown(9_100)).toBe("00:10");
    expect(formatFocusCountdown(65 * 60_000)).toBe("1:05:00");

    const href = buildTumbleTimeHref({
      intent: "  Monthly   budget\nreview  ",
      minutes: 20,
      sourceApp: "fiscally",
    });
    expect(href).toBe(
      "https://tumbletime.app/?intent=Monthly+budget+review&minutes=20&source=fiscally",
    );

    const parsed = parseTumbleTimeIntentSearch(new URL(href).search);
    expect(parsed).toEqual({
      intent: "Monthly budget review",
      minutes: 20,
      sourceApp: "fiscally",
    });

    expect(parseTumbleTimeIntentSearch("?minutes=9999&intent=")).toEqual({});
  });
});
