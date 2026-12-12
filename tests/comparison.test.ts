import test from "node:test";
import assert from "node:assert/strict";
import {
  comparison,
  compareSeries,
  emptyShot,
  monitorValue,
  summarize,
} from "../src/domain/comparison.ts";
import { MODEL, type Analysis } from "../src/domain/analysis.ts";

const shot = {
  ...emptyShot,
  hand: "right",
  club: "7 iron",
  cameraView: "face-on",
  setup: "A",
  task: "full",
  playback: "normal",
};
const markers = { address: 0, top: 1.021, impact: 1.5 };
const point = (x: number, y: number) => ({ x, y, z: 0, visibility: 1 });
function clip(): Analysis {
  const frames = [0, 1, 1.5].map((time) => {
    const landmarks = Array.from({ length: 33 }, () => point(0.5, 0.5));
    landmarks[0] = point(0.2 + time / 3, 0.5);
    landmarks[11] = point(0.2, 0.5);
    landmarks[15] = point(0.5, 0.1);
    landmarks[12] = point(0.3, 0.5);
    landmarks[16] = point(0.7, 0.5);
    return { time, landmarks };
  });
  return {
    version: 1,
    duration: 2,
    width: 100,
    height: 200,
    model: MODEL,
    sampleRate: 15,
    processingSeconds: 1,
    frames,
  };
}
test("manual times stay separate from nearby samples and projected evidence", () => {
  const right = summarize(clip(), markers, shot);
  assert.deepEqual(right.samples, { address: 0, top: 1, impact: 1.5 });
  assert.equal(right.markers.top, 1.021);
  assert.equal(right.leadElbowAtTop, 90);
  assert.ok(Math.abs(right.headAtImpact! - 25) < 1e-8);
  assert.equal(
    summarize(clip(), markers, { ...shot, hand: "left" }).leadElbowAtTop,
    180,
  );
  assert.equal(summarize(clip(), markers, emptyShot).leadElbowAtTop, null);
  assert.equal(right.ratio, markers.top / (markers.impact - markers.top));
  const unknown = summarize(clip(), markers, {
    ...shot,
    playback: "variable / unknown",
  });
  assert.equal(unknown.ratio, null);
  assert.equal(unknown.backswingPlaybackSeconds, markers.top);
});
test("incomplete or overlapping phases cannot produce a comparison", () => {
  for (const phase of [
    {},
    { ...markers, address: -1 },
    { ...markers, impact: 2.1 },
    { ...markers, top: 1.07 },
    { ...markers, impact: 1.03 },
  ]) {
    const summary = summarize(clip(), phase, shot);
    assert.ok(summary.problem);
    assert.equal(summary.ratio, null);
    assert.equal(summary.leadElbowAtTop, null);
    assert.equal(summary.headAtImpact, null);
  }
});
test("missing and off-screen landmarks suppress only the affected measurement", () => {
  for (const failure of [
    { visibility: 0.49 },
    { presence: 0.49 },
    { visibility: Infinity },
    { x: -0.1 },
    { y: 1.01 },
  ]) {
    const video = clip();
    Object.assign(video.frames[1].landmarks![13], failure);
    const s = summarize(video, markers, shot);
    assert.equal(s.leadElbowAtTop, null);
    assert.notEqual(s.headAtImpact, null);
    video.frames[0].landmarks = null;
    assert.equal(summarize(video, markers, shot).headAtImpact, null);
  }
  const video = clip();
  video.frames[1].landmarks = null;
  video.frames.push({ ...clip().frames[1], time: 1.05 });
  assert.equal(summarize(video, markers, shot).leadElbowAtTop, null);
});
test("reported outcomes and instrument readings remain distinct, including absent and zero", () => {
  const s = summarize(clip(), markers, {
    ...shot,
    contact: "thin",
    carry: "0",
    ballSpeed: "51,2",
  });
  assert.deepEqual(s.reported, { contact: "thin", direction: null });
  assert.deepEqual(s.launchMonitor, { carryMetres: 0, ballSpeedMps: 51.2 });
  for (const raw of ["", " ", "NaN", "-3", "3m", "0x20", "1e5", "1,2.3"])
    assert.equal(monitorValue(raw), null);
  assert.ok(summarize(clip(), markers, { ...shot, carry: "-2" }).problem);
});
test("only comparable shots with the same focus and pipeline contribute", () => {
  const first = summarize(clip(), markers, shot);
  for (const key of Object.keys(first.context)) {
    for (const value of ["", "different"]) {
      const other = summarize(clip(), markers, { ...shot, [key]: value });
      assert.equal(comparison(first, other, "leadElbowAtTop").delta, null);
    }
  }
  for (const change of [
    { model: "other" },
    { sampleRate: 10 },
    { width: 200 },
    { leadElbowAtTop: null },
  ]) {
    assert.equal(
      comparison(first, { ...first, ...change }, "leadElbowAtTop").delta,
      null,
    );
  }
});
test("follow-ups use a fixed earlier reference, never a future result or a missing value", () => {
  const first = summarize(clip(), markers, shot);
  const second = summarize(clip(), markers, {
    ...shot,
    club: " 7 IRON ",
    cue: "pause",
    direction: "left",
  });
  const list = [
    null,
    { ...first, leadElbowAtTop: null },
    first,
    { ...second, leadElbowAtTop: 85 },
    { ...second, leadElbowAtTop: 100 },
  ];
  const rows = compareSeries(list, 4, "leadElbowAtTop");
  assert.deepEqual(
    rows.map((row) => row.delta),
    [null, null, 0, -5, 10],
  );
  assert.equal(rows[2].baseline, true);
  assert.deepEqual(
    compareSeries(list, 2, "leadElbowAtTop").map((row) => row.delta),
    [null, null, null, null, null],
  );
  assert.equal(compareSeries(list, 4, "headAtImpact")[1].baseline, true);
});
