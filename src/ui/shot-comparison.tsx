import {
  focusOptions,
  monitorValue,
  type Focus,
  type Shot,
  type Summary,
  type compareSeries,
} from "@/domain/comparison";
import type { Analysis, Markers } from "@/domain/analysis";

export type Swing = {
  file: File;
  shot: Shot;
  analysis: Analysis | null;
  markers: Markers;
};

export function ShotFields({
  shot,
  previous,
  change,
}: {
  shot: Shot;
  previous?: Summary["context"];
  change: (shot: Shot) => void;
}) {
  function field(
    key: keyof Shot,
    label: string,
    options?: string[],
    hint?: string,
  ) {
    const numeric = key === "carry" || key === "ballSpeed";
    const invalid =
      numeric && !!shot[key].trim() && monitorValue(shot[key]) === null;
    const props = {
      value: shot[key],
      onChange: (
        event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
      ) => change({ ...shot, [key]: event.target.value }),
    };
    return (
      <label>
        {label}
        {options ? (
          <select {...props}>
            <option value="">Unknown</option>
            {options.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        ) : (
          <input
            {...props}
            type="text"
            maxLength={numeric ? 10 : 80}
            inputMode={numeric ? "decimal" : "text"}
            aria-invalid={invalid}
            placeholder={hint}
          />
        )}
        {invalid && (
          <span className="uncertain">Use a non-negative number or clear.</span>
        )}
      </label>
    );
  }
  return (
    <section className="panel" aria-labelledby="shot-title">
      <div className="panel-heading">
        <h2 id="shot-title">04 / Shot record</h2>
        <span>Current clip</span>
      </div>
      <div className="panel-body controls">
        {previous && (
          <button onClick={() => change({ ...shot, ...previous })}>
            Use previous setup and task
          </button>
        )}
        <div className="shot-grid">
          {field("club", "Club", undefined, "e.g. 7 iron")}
          {field("hand", "Handedness", ["right", "left"])}
          {field("cameraView", "Camera view", ["down-the-line", "face-on"])}
          {field("playback", "Playback", [
            "normal",
            "constant slow",
            "variable / unknown",
          ])}
          {field(
            "setup",
            "Golfer + camera setup ID",
            undefined,
            "e.g. range A",
          )}
          {field("task", "Intended shot", undefined, "e.g. full swing")}
        </div>
        <p className="technical-note">
          Use one ID per golfer and fixed camera position, framing and zoom.
          Open swings in attempt order.
        </p>
        {field("cue", "Change tried (optional)", undefined, "One cue or drill")}
        <div className="shot-grid">
          {field("contact", "Reported contact", [
            "solid",
            "thin",
            "heavy",
            "toe",
            "heel",
            "other",
          ])}
          {field("direction", "Reported start direction", [
            "left",
            "on line",
            "right",
          ])}
        </div>
        <details>
          <summary>Launch monitor · optional readings</summary>
          <div className="shot-grid">
            {field("carry", "Carry (m)")}
            {field("ballSpeed", "Ball speed (m/s)")}
          </div>
          <p className="technical-note">
            Enter instrument readings only. Leave unknown values blank.
          </p>
        </details>
      </div>
    </section>
  );
}

export function ComparisonPanel({
  series,
  rows,
  active,
  focus,
  setFocus,
  inspect,
  clear,
  busy,
}: {
  series: Swing[];
  rows: ReturnType<typeof compareSeries>;
  active: number;
  focus: Focus;
  setFocus: (focus: Focus) => void;
  inspect: (index: number, time: number) => void;
  clear: () => void;
  busy: boolean;
}) {
  const { unit, phase } = focusOptions[focus];
  const current = rows[active];
  const reference = rows.find((row) => row.baseline);
  const before = reference?.report?.reported;
  const now = current?.report?.reported;
  const delta = current?.delta;
  const difference = (value: number) => {
    const rounded = Number(value.toFixed(1));
    return (
      (rounded > 0 ? "+" : "") +
      rounded.toFixed(1) +
      (unit === "%" ? " pp" : "°")
    );
  };
  return (
    <section className="panel" aria-labelledby="compare-title">
      <div className="panel-heading">
        <h2 id="compare-title">05 / Compare attempts</h2>
        <button disabled={busy} onClick={clear}>
          Clear series
        </button>
      </div>
      <div className="panel-body controls">
        <label>
          One focus
          <select
            value={focus}
            onChange={(e) => setFocus(e.target.value as Focus)}
          >
            {Object.entries(focusOptions).map(([key, option]) => (
              <option key={key} value={key}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <div role="status" className="message">
          {current?.reason ??
            (reference && delta !== null ? (
              <>
                #{active + 1} vs first match #{reference.index + 1} ·{" "}
                <strong>{difference(delta)}</strong> at {phase}.{" "}
                {before?.contact && now?.contact && (
                  <>
                    Reported contact #{reference.index + 1} → #{active + 1} ·{" "}
                    {before.contact} → {now.contact}.{" "}
                  </>
                )}
                {before?.direction && now?.direction && (
                  <>
                    Reported start · {before.direction} → {now.direction}.{" "}
                  </>
                )}
                Compare this same point on the next attempts.
              </>
            ) : (
              "No earlier match. Open a later attempt with the same setup to compare."
            ))}
        </div>
        <p className="technical-note">
          {unit === "%"
            ? "Nose from Address, as % of video height. Differences in percentage points (pp). Head rotation and camera movement affect this."
            : "Projected shoulder–elbow–wrist angle. A camera shift or a hidden joint can change the reading."}{" "}
          Manual events and nearby pose samples can miss the exact frame. Small
          differences may be tracking noise. No cause or ideal value is
          established.
        </p>
        <ol className="attempts">
          {rows.map(({ index, report, reason, baseline, delta }) => {
            const value = report?.[focus];
            const sample = report?.samples[phase];
            const monitor = report?.launchMonitor;
            return (
              <li
                key={index}
                aria-current={index === active ? "true" : undefined}
              >
                <div className="attempt-heading">
                  <strong>
                    #{index + 1} {index === active ? "· current " : ""}
                    {baseline ? "· reference" : ""}
                  </strong>
                  <span className="source-name">{series[index].file.name}</span>
                </div>
                {reason ? (
                  <p className="technical-note">{reason}</p>
                ) : (
                  <p className="reading">
                    {value?.toFixed(1)}
                    {unit}{" "}
                    {delta !== null && !baseline && (
                      <span>({difference(delta)})</span>
                    )}
                  </p>
                )}
                {!report && index !== active && (
                  <button disabled={busy} onClick={() => inspect(index, 0)}>
                    Return to clip
                  </button>
                )}
                {report && (
                  <>
                    <p>
                      Reported · {report.reported.contact ?? "contact unknown"}{" "}
                      / {report.reported.direction ?? "direction unknown"}
                    </p>
                    {monitor &&
                      (monitor.carryMetres !== null ||
                        monitor.ballSpeedMps !== null) && (
                        <p>
                          Monitor · {monitor.carryMetres ?? "—"} m carry /{" "}
                          {monitor.ballSpeedMps ?? "—"} m/s
                        </p>
                      )}
                    {report.cue && <p>Change · {report.cue}</p>}
                    <div className="attempt-links">
                      {unit === "%" && report.samples.address != null && (
                        <button
                          disabled={busy}
                          onClick={() =>
                            inspect(index, report.samples.address!)
                          }
                        >
                          Address {report.samples.address.toFixed(3)} s
                        </button>
                      )}
                      <button
                        disabled={busy}
                        onClick={() =>
                          inspect(index, sample ?? report.markers[phase] ?? 0)
                        }
                      >
                        {sample != null
                          ? `View ${phase} ${sample.toFixed(3)} s`
                          : "Review clip"}
                      </button>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ol>
        <p className="technical-note">
          Completed analyses stay in this tab until cleared or reloaded. Each
          clip represents one attempt. Compare the same club, hand, view, setup,
          playback and task.
        </p>
      </div>
    </section>
  );
}
