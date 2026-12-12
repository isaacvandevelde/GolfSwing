import { metricValue, nearestFrame } from "./analysis.ts";
import type { Analysis, Markers, Metric } from "./analysis.ts";

export const emptyShot = {
  club: "",
  hand: "",
  cameraView: "",
  setup: "",
  task: "",
  playback: "",
  cue: "",
  contact: "",
  direction: "",
  carry: "",
  ballSpeed: "",
};
export type Shot = typeof emptyShot;
export const focusOptions = {
  leadElbowAtTop: { label: "Lead elbow at Top", phase: "top", unit: "°" },
  headAtImpact: {
    label: "Head displacement at Impact",
    phase: "impact",
    unit: "%",
  },
} as const;
export type Focus = keyof typeof focusOptions;

export function sampleAt(analysis: Analysis, time?: number) {
  return time === undefined || time < 0 || time > analysis.duration
    ? null
    : nearestFrame(analysis.frames, time, 0.75 / analysis.sampleRate);
}

// Accept a decimal comma on mobile keyboards. Keep an empty reading distinct from zero.
export function monitorValue(input: string) {
  const clean = input.trim().replace(",", ".");
  const value = Number(clean);
  return /^\d+(\.\d+)?$/.test(clean) && Number.isFinite(value) ? value : null;
}

export function summarize(analysis: Analysis, markers: Markers, shot: Shot) {
  const { width, height, model, sampleRate } = analysis;
  const { address, top, impact } = markers;
  const start = sampleAt(analysis, address);
  const apex = sampleAt(analysis, top);
  const strike = sampleAt(analysis, impact);
  const ordered =
    address !== undefined &&
    top !== undefined &&
    impact !== undefined &&
    0 <= address &&
    address < top &&
    top < impact &&
    impact <= analysis.duration;
  const back = ordered ? top - address : null;
  const down = ordered ? impact - top : null;
  const constant =
    shot.playback === "normal" || shot.playback === "constant slow";
  const lead: Metric | null =
    shot.hand === "right"
      ? "leftElbow"
      : shot.hand === "left"
        ? "rightElbow"
        : null;
  const distinct =
    start &&
    apex &&
    strike &&
    start.time < apex.time &&
    apex.time < strike.time;
  const launchMonitor = {
    carryMetres: monitorValue(shot.carry),
    ballSpeedMps: monitorValue(shot.ballSpeed),
  };
  const invalidMonitor =
    (!!shot.carry.trim() && launchMonitor.carryMetres === null) ||
    (!!shot.ballSpeed.trim() && launchMonitor.ballSpeedMps === null);
  const context = {
    club: shot.club.trim(),
    hand: lead ? shot.hand : "",
    cameraView: shot.cameraView,
    setup: shot.setup.trim(),
    task: shot.task.trim(),
    playback: shot.playback,
  };
  const problem = !Object.values(context).every(Boolean)
    ? "Complete club, hand, view, setup, task and playback."
    : !ordered
      ? "Mark Address, Top and Impact in order."
      : !distinct
        ? "Each event needs a distinct nearby sample. Review the event times."
        : invalidMonitor
          ? "Correct or clear the invalid monitor reading."
          : null;
  return {
    context,
    cue: shot.cue.trim() || null,
    reported: {
      contact: shot.contact || null,
      direction: shot.direction || null,
    },
    launchMonitor,
    invalidMonitor,
    model,
    inference: analysis.inference,
    sampleRate,
    width,
    height,
    markers,
    samples: {
      address: start?.time ?? null,
      top: apex?.time ?? null,
      impact: strike?.time ?? null,
    },
    backswingPlaybackSeconds: back,
    downswingPlaybackSeconds: down,
    ratio:
      constant && distinct && back !== null && down !== null
        ? back / down
        : null,
    leadJoint: lead,
    leadElbowAtTop:
      distinct && lead
        ? metricValue(lead, apex.landmarks, width, height, null)
        : null,
    headAtImpact: distinct
      ? metricValue(
          "headMovement",
          strike.landmarks,
          width,
          height,
          start.landmarks,
        )
      : null,
    problem,
  };
}
export type Summary = ReturnType<typeof summarize>;

export function comparison(current: Summary, other: Summary, focus: Focus) {
  if (current.problem || other.problem)
    return { reason: current.problem || other.problem, delta: null };
  for (const key of Object.keys(
    current.context,
  ) as (keyof Summary["context"])[]) {
    if (current.context[key].toLowerCase() !== other.context[key].toLowerCase())
      return {
        reason: "Different " + (key === "cameraView" ? "camera view" : key),
        delta: null,
      };
  }
  if (current.width * other.height !== other.width * current.height)
    return { reason: "Different framing ratio", delta: null };
  if (current.model !== other.model || current.sampleRate !== other.sampleRate)
    return { reason: "Different pose pipeline", delta: null };
  const a = current[focus],
    b = other[focus];
  if (a === null || b === null)
    return { reason: "Missing or uncertain landmarks", delta: null };
  return { reason: null, delta: a - b };
}

export function compareSeries(
  reports: (Summary | null)[],
  active: number,
  focus: Focus,
) {
  const current = reports[active];
  const baseline = current
    ? reports.findIndex(
        (report, i) =>
          i < active &&
          report !== null &&
          comparison(current, report, focus).delta !== null,
      )
    : -1;
  const reference = reports[baseline];
  return reports.map((report, index) => {
    const match = report && current ? comparison(report, current, focus) : null;
    return {
      index,
      report,
      reason: match ? match.reason : "Run pose extraction.",
      baseline: index === baseline,
      delta:
        reference && report && match?.delta != null
          ? comparison(report, reference, focus).delta
          : null,
    };
  });
}
