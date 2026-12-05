export type FocusPresenceMode = "auto-pause" | "track-only";

export type FocusSessionStatus =
  "running" | "paused" | "completed" | "abandoned";

export type FocusPauseReason = "manual" | "away";

export interface FocusInterval {
  startedAt: number;
  endedAt?: number;
}

export interface FocusPauseInterval extends FocusInterval {
  reason: FocusPauseReason;
}

export interface FocusSession {
  id: string;
  intent: string;
  sourceApp?: string;
  plannedDurationMs: number;
  presenceMode: FocusPresenceMode;
  awayGraceMs: number;
  startedAt: number;
  status: FocusSessionStatus;
  pauseIntervals: FocusPauseInterval[];
  awayIntervals: FocusInterval[];
  lastInteractionAt: number;
  completedAt?: number;
  abandonedAt?: number;
}

export interface StartFocusSessionInput {
  id: string;
  intent: string;
  sourceApp?: string;
  plannedDurationMs: number;
  startedAt: number;
  presenceMode?: FocusPresenceMode;
  awayGraceMs?: number;
  initiallyVisible?: boolean;
}

export interface FocusSessionSnapshot {
  status: FocusSessionStatus;
  pauseReason?: FocusPauseReason;
  plannedDurationMs: number;
  activeElapsedMs: number;
  remainingMs: number;
  pausedMs: number;
  awayActiveMs: number;
  attentiveMs: number;
  presenceRatio: number;
  presencePercent: number;
  progressRatio: number;
  isPaused: boolean;
  isAway: boolean;
  awayGraceRemainingMs: number | null;
  isReadyToComplete: boolean;
  earnedMinutes: number;
  attentiveMinutes: number;
}

export interface FocusCompletionReceipt {
  id: string;
  intent: string;
  sourceApp?: string;
  plannedDurationMs: number;
  activeElapsedMs: number;
  attentiveMs: number;
  presencePercent: number;
  earnedMinutes: number;
  completedAt: number;
}

export interface TumbleTimeIntent {
  intent?: string;
  minutes?: number;
  sourceApp?: string;
}

export interface BuildTumbleTimeHrefInput extends TumbleTimeIntent {
  baseUrl?: string;
}

export const DEFAULT_FOCUS_PRESETS_MINUTES = [10, 15, 20] as const;
export const DEFAULT_AWAY_GRACE_MS = 60_000;
export const DEFAULT_TUMBLETIME_BASE_URL = "https://tumbletime.app";

const MINUTE_MS = 60_000;
const MAX_INTENT_LENGTH = 80;
const MAX_SOURCE_LENGTH = 32;
const MIN_INTENT_MINUTES = 1;
const MAX_INTENT_MINUTES = 180;

export function startFocusSession(input: StartFocusSessionInput): FocusSession {
  assertNonEmpty(input.id, "id");
  const intent =
    sanitizeLabel(input.intent, MAX_INTENT_LENGTH) || "Focus sprint";
  const sourceApp = input.sourceApp
    ? sanitizeLabel(input.sourceApp, MAX_SOURCE_LENGTH)
    : undefined;
  assertPositiveFinite(input.plannedDurationMs, "plannedDurationMs");
  assertFinite(input.startedAt, "startedAt");

  const awayGraceMs = input.awayGraceMs ?? DEFAULT_AWAY_GRACE_MS;
  assertNonNegativeFinite(awayGraceMs, "awayGraceMs");

  const awayIntervals: FocusInterval[] =
    input.initiallyVisible === false ? [{ startedAt: input.startedAt }] : [];

  return {
    id: input.id.trim(),
    intent,
    ...(sourceApp ? { sourceApp } : {}),
    plannedDurationMs: input.plannedDurationMs,
    presenceMode: input.presenceMode ?? "auto-pause",
    awayGraceMs,
    startedAt: input.startedAt,
    status: "running",
    pauseIntervals: [],
    awayIntervals,
    lastInteractionAt: input.startedAt,
  };
}

export function pauseFocusSession(
  session: FocusSession,
  pausedAt: number,
  reason: FocusPauseReason = "manual",
): FocusSession {
  assertMutable(session);
  if (session.status !== "running") {
    throw new Error(
      `Cannot pause a ${session.status} focus session; expected running.`,
    );
  }
  assertAtOrAfter(pausedAt, session.startedAt, "pausedAt");

  return {
    ...session,
    status: "paused",
    pauseIntervals: [
      ...session.pauseIntervals,
      { startedAt: pausedAt, reason },
    ],
  };
}

export function resumeFocusSession(
  session: FocusSession,
  resumedAt: number,
): FocusSession {
  assertMutable(session);
  if (session.status !== "paused") {
    throw new Error(
      `Cannot resume a ${session.status} focus session; expected paused.`,
    );
  }
  const openPause = getOpenInterval(session.pauseIntervals);
  if (!openPause) {
    throw new Error("Cannot resume a session without an open pause interval.");
  }
  assertAtOrAfter(resumedAt, openPause.startedAt, "resumedAt");

  const closedAwayIntervals = closeOpenIntervalAt(
    session.awayIntervals,
    resumedAt,
  );

  return {
    ...session,
    status: "running",
    pauseIntervals: closeOpenIntervalAt(session.pauseIntervals, resumedAt),
    awayIntervals: closedAwayIntervals,
    lastInteractionAt: Math.max(session.lastInteractionAt, resumedAt),
  };
}

export function recordFocusVisibility(
  session: FocusSession,
  isVisible: boolean,
  at: number,
  options: { autoResumeAwayPause?: boolean } = {},
): FocusSession {
  if (session.status === "completed" || session.status === "abandoned") {
    return session;
  }
  assertAtOrAfter(at, session.startedAt, "at");

  const reconciled = reconcileFocusPresence(session, at);
  const openAway = getOpenInterval(reconciled.awayIntervals);

  if (!isVisible) {
    if (openAway) {
      return reconciled;
    }
    return {
      ...reconciled,
      awayIntervals: [...reconciled.awayIntervals, { startedAt: at }],
    };
  }

  const nextAway = openAway
    ? closeOpenIntervalAt(
        reconciled.awayIntervals,
        Math.max(at, openAway.startedAt),
      )
    : reconciled.awayIntervals;

  const openPause = getOpenInterval(reconciled.pauseIntervals);
  const shouldAutoResume =
    options.autoResumeAwayPause !== false &&
    reconciled.status === "paused" &&
    openPause?.reason === "away";

  if (shouldAutoResume && openPause) {
    const resumeAt = Math.max(at, openPause.startedAt);
    return {
      ...reconciled,
      status: "running",
      awayIntervals: nextAway,
      pauseIntervals: closeOpenIntervalAt(reconciled.pauseIntervals, resumeAt),
      lastInteractionAt: Math.max(reconciled.lastInteractionAt, resumeAt),
    };
  }

  return {
    ...reconciled,
    awayIntervals: nextAway,
    lastInteractionAt: Math.max(reconciled.lastInteractionAt, at),
  };
}

export function recordFocusInteraction(
  session: FocusSession,
  at: number,
): FocusSession {
  if (session.status === "completed" || session.status === "abandoned") {
    return session;
  }
  assertAtOrAfter(at, session.startedAt, "at");
  return {
    ...session,
    lastInteractionAt: Math.max(session.lastInteractionAt, at),
  };
}

export function reconcileFocusPresence(
  session: FocusSession,
  now: number,
): FocusSession {
  if (session.status !== "running" || session.presenceMode !== "auto-pause") {
    return session;
  }
  assertFinite(now, "now");
  const openAway = getOpenInterval(session.awayIntervals);
  if (!openAway) {
    return session;
  }
  const awayElapsed = now - openAway.startedAt;
  if (awayElapsed < session.awayGraceMs) {
    return session;
  }
  const autoPausedAt = Math.max(
    session.startedAt,
    openAway.startedAt + session.awayGraceMs,
  );
  return pauseFocusSession(session, autoPausedAt, "away");
}

export function setFocusPresenceMode(
  session: FocusSession,
  presenceMode: FocusPresenceMode,
  now: number,
): FocusSession {
  if (session.status === "completed" || session.status === "abandoned") {
    return session;
  }
  const updated: FocusSession = {
    ...session,
    presenceMode,
  };
  return reconcileFocusPresence(updated, now);
}

export function completeFocusSession(
  session: FocusSession,
  completedAt: number,
): FocusSession {
  assertMutable(session);
  assertAtOrAfter(completedAt, session.startedAt, "completedAt");
  const reconciled = reconcileFocusPresence(session, completedAt);
  return closeFocusSession(reconciled, "completed", completedAt);
}

export function abandonFocusSession(
  session: FocusSession,
  abandonedAt: number,
): FocusSession {
  assertMutable(session);
  assertAtOrAfter(abandonedAt, session.startedAt, "abandonedAt");
  const reconciled = reconcileFocusPresence(session, abandonedAt);
  return closeFocusSession(reconciled, "abandoned", abandonedAt);
}

export function getFocusSessionSnapshot(
  session: FocusSession,
  now: number,
): FocusSessionSnapshot {
  assertFinite(now, "now");
  const effectiveNow = getEffectiveNow(session, now);
  const reconciled =
    session.status === "running"
      ? reconcileFocusPresence(session, effectiveNow)
      : session;

  const pausedMs = sumIntervals(reconciled.pauseIntervals, effectiveNow);
  const rawElapsed = Math.max(
    0,
    effectiveNow - reconciled.startedAt - pausedMs,
  );
  const activeElapsedMs = Math.min(rawElapsed, reconciled.plannedDurationMs);
  const remainingMs = Math.max(
    0,
    reconciled.plannedDurationMs - activeElapsedMs,
  );

  const activeEndAt = findTimestampAtActiveElapsed(
    reconciled,
    effectiveNow,
    activeElapsedMs,
  );
  const awayActiveMs = Math.min(
    activeElapsedMs,
    computeAwayDuringActiveMs(reconciled, activeEndAt),
  );
  const attentiveMs = Math.max(0, activeElapsedMs - awayActiveMs);
  const presenceRatio =
    activeElapsedMs > 0
      ? Math.min(1, Math.max(0, attentiveMs / activeElapsedMs))
      : 1;
  const presencePercent = Math.round(presenceRatio * 100);
  const progressRatio = Math.min(
    1,
    Math.max(0, activeElapsedMs / reconciled.plannedDurationMs),
  );

  const openPause = getOpenInterval(reconciled.pauseIntervals);
  const openAway = getOpenInterval(reconciled.awayIntervals);
  const isAway = Boolean(
    openAway &&
    reconciled.status !== "completed" &&
    reconciled.status !== "abandoned",
  );
  const awayGraceRemainingMs =
    isAway &&
    openAway &&
    reconciled.status === "running" &&
    reconciled.presenceMode === "auto-pause"
      ? Math.max(0, openAway.startedAt + reconciled.awayGraceMs - effectiveNow)
      : null;

  return {
    status: reconciled.status,
    ...(openPause ? { pauseReason: openPause.reason } : {}),
    plannedDurationMs: reconciled.plannedDurationMs,
    activeElapsedMs,
    remainingMs,
    pausedMs,
    awayActiveMs,
    attentiveMs,
    presenceRatio,
    presencePercent,
    progressRatio,
    isPaused: reconciled.status === "paused",
    isAway,
    awayGraceRemainingMs,
    isReadyToComplete: rawElapsed >= reconciled.plannedDurationMs,
    earnedMinutes: Math.floor(activeElapsedMs / MINUTE_MS),
    attentiveMinutes: Math.floor(attentiveMs / MINUTE_MS),
  };
}

export function createFocusCompletionReceipt(
  session: FocusSession,
): FocusCompletionReceipt {
  if (session.status !== "completed" || session.completedAt === undefined) {
    throw new Error("Completion receipts require a completed focus session.");
  }
  const snapshot = getFocusSessionSnapshot(session, session.completedAt);
  return {
    id: session.id,
    intent: session.intent,
    ...(session.sourceApp ? { sourceApp: session.sourceApp } : {}),
    plannedDurationMs: session.plannedDurationMs,
    activeElapsedMs: snapshot.activeElapsedMs,
    attentiveMs: snapshot.attentiveMs,
    presencePercent: snapshot.presencePercent,
    earnedMinutes: Math.max(
      1,
      snapshot.earnedMinutes ||
        Math.round(snapshot.activeElapsedMs / MINUTE_MS),
    ),
    completedAt: session.completedAt,
  };
}

export function formatFocusCountdown(ms: number): string {
  const safeMs = Number.isFinite(ms) ? Math.max(0, ms) : 0;
  const totalSeconds = Math.ceil(safeMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function buildTumbleTimeHref(
  input: BuildTumbleTimeHrefInput = {},
): string {
  const rawBase = (input.baseUrl ?? DEFAULT_TUMBLETIME_BASE_URL).trim();
  const base = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;
  const url = new URL(base);
  const intent = input.intent
    ? sanitizeLabel(input.intent, MAX_INTENT_LENGTH)
    : "";
  const sourceApp = input.sourceApp
    ? sanitizeLabel(input.sourceApp, MAX_SOURCE_LENGTH)
    : "";
  if (intent) {
    url.searchParams.set("intent", intent);
  }
  if (
    typeof input.minutes === "number" &&
    Number.isFinite(input.minutes) &&
    input.minutes >= MIN_INTENT_MINUTES
  ) {
    const clampedMinutes = Math.min(
      MAX_INTENT_MINUTES,
      Math.max(MIN_INTENT_MINUTES, Math.round(input.minutes)),
    );
    url.searchParams.set("minutes", String(clampedMinutes));
  }
  if (sourceApp) {
    url.searchParams.set("source", sourceApp);
  }
  return url.toString();
}

export function parseTumbleTimeIntentSearch(search: string): TumbleTimeIntent {
  const normalized = search.startsWith("?") ? search.slice(1) : search;
  const params = new URLSearchParams(normalized);
  const rawIntent = params.get("intent");
  const rawMinutes = params.get("minutes");
  const rawSource = params.get("source");

  const result: TumbleTimeIntent = {};
  if (rawIntent) {
    const cleanIntent = sanitizeLabel(rawIntent, MAX_INTENT_LENGTH);
    if (cleanIntent) {
      result.intent = cleanIntent;
    }
  }
  if (rawMinutes !== null && /^\d{1,3}$/.test(rawMinutes.trim())) {
    const parsed = Number.parseInt(rawMinutes.trim(), 10);
    if (parsed >= MIN_INTENT_MINUTES && parsed <= MAX_INTENT_MINUTES) {
      result.minutes = parsed;
    }
  }
  if (rawSource) {
    const cleanSource = sanitizeLabel(rawSource, MAX_SOURCE_LENGTH);
    if (cleanSource) {
      result.sourceApp = cleanSource;
    }
  }
  return result;
}

function closeFocusSession(
  session: FocusSession,
  status: "completed" | "abandoned",
  closedAt: number,
): FocusSession {
  return {
    ...session,
    status,
    pauseIntervals: closeOpenIntervalAt(session.pauseIntervals, closedAt),
    awayIntervals: closeOpenIntervalAt(session.awayIntervals, closedAt),
    ...(status === "completed" ? { completedAt: closedAt } : {}),
    ...(status === "abandoned" ? { abandonedAt: closedAt } : {}),
  };
}

function getEffectiveNow(session: FocusSession, now: number): number {
  if (session.completedAt !== undefined) {
    return session.completedAt;
  }
  if (session.abandonedAt !== undefined) {
    return session.abandonedAt;
  }
  return now;
}

function getOpenInterval<T extends FocusInterval>(
  intervals: readonly T[],
): T | undefined {
  for (let i = intervals.length - 1; i >= 0; i -= 1) {
    if (intervals[i]?.endedAt === undefined) {
      return intervals[i];
    }
  }
  return undefined;
}

function closeOpenIntervalAt<T extends FocusInterval>(
  intervals: readonly T[],
  endedAt: number,
): T[] {
  return intervals.map((interval, index) =>
    index === intervals.length - 1 && interval.endedAt === undefined
      ? { ...interval, endedAt: Math.max(interval.startedAt, endedAt) }
      : interval,
  );
}

function sumIntervals(
  intervals: readonly FocusInterval[],
  now: number,
): number {
  return intervals.reduce((acc, interval) => {
    const end = interval.endedAt ?? now;
    return acc + Math.max(0, end - interval.startedAt);
  }, 0);
}

function findTimestampAtActiveElapsed(
  session: FocusSession,
  effectiveNow: number,
  targetActiveMs: number,
): number {
  if (targetActiveMs <= 0) {
    return session.startedAt;
  }
  let cursor = session.startedAt;
  let remainingActive = targetActiveMs;
  for (const pause of session.pauseIntervals) {
    const pauseStart = Math.max(cursor, pause.startedAt);
    const activeBeforePause = Math.max(0, pauseStart - cursor);
    if (remainingActive <= activeBeforePause) {
      return cursor + remainingActive;
    }
    remainingActive -= activeBeforePause;
    cursor = Math.max(cursor, pause.endedAt ?? effectiveNow);
  }
  return Math.min(effectiveNow, cursor + remainingActive);
}

function computeAwayDuringActiveMs(
  session: FocusSession,
  upToTimestamp: number,
): number {
  if (
    upToTimestamp <= session.startedAt ||
    session.awayIntervals.length === 0
  ) {
    return 0;
  }
  const activeSegments: Array<{ start: number; end: number }> = [];
  let cursor = session.startedAt;
  for (const pause of session.pauseIntervals) {
    const pauseStart = Math.min(
      upToTimestamp,
      Math.max(cursor, pause.startedAt),
    );
    if (pauseStart > cursor) {
      activeSegments.push({ start: cursor, end: pauseStart });
    }
    const pauseEnd = pause.endedAt ?? upToTimestamp;
    cursor = Math.max(cursor, Math.min(upToTimestamp, pauseEnd));
    if (cursor >= upToTimestamp) {
      break;
    }
  }
  if (cursor < upToTimestamp) {
    activeSegments.push({ start: cursor, end: upToTimestamp });
  }

  let awayActiveMs = 0;
  for (const away of session.awayIntervals) {
    const awayStart = away.startedAt;
    const awayEnd = Math.min(upToTimestamp, away.endedAt ?? upToTimestamp);
    if (awayEnd <= awayStart) {
      continue;
    }
    for (const seg of activeSegments) {
      const overlapStart = Math.max(seg.start, awayStart);
      const overlapEnd = Math.min(seg.end, awayEnd);
      if (overlapEnd > overlapStart) {
        awayActiveMs += overlapEnd - overlapStart;
      }
    }
  }
  return awayActiveMs;
}

function sanitizeLabel(value: string, maxLength: number): string {
  let normalized = "";
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    normalized += code <= 31 || code === 127 ? " " : value[i];
  }
  const collapsed = normalized
    .split(" ")
    .filter((token) => token.length > 0)
    .join(" ");
  return collapsed.slice(0, maxLength);
}

function assertMutable(session: FocusSession): void {
  if (session.status === "completed" || session.status === "abandoned") {
    throw new Error(`Cannot modify a ${session.status} focus session.`);
  }
}

function assertNonEmpty(value: string, name: string): void {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${name} must be a non-empty string.`);
  }
}

function assertFinite(value: number, name: string): void {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${name} must be a finite number.`);
  }
}

function assertPositiveFinite(value: number, name: string): void {
  assertFinite(value, name);
  if (value <= 0) {
    throw new Error(`${name} must be greater than zero.`);
  }
}

function assertNonNegativeFinite(value: number, name: string): void {
  assertFinite(value, name);
  if (value < 0) {
    throw new Error(`${name} must be zero or greater.`);
  }
}

function assertAtOrAfter(value: number, minimum: number, name: string): void {
  assertFinite(value, name);
  if (value < minimum) {
    throw new Error(`${name} cannot precede ${minimum}.`);
  }
}
