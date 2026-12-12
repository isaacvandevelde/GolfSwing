# Phase comparison verification

12 December 2026 · Windows desktop. No physical iPhone test, accuracy certification or coaching validation.

## What a number means

- Manual Address, Top and Impact times use playback seconds. Each marker resolves to the nearest requested sample within 0.75 of a sample interval (50 ms at 15 Hz). The three sample times must be distinct and ordered. A missing pose stays missing even when a neighboring sample looks usable. Times are not guaranteed decoded frame timestamps.
- Back and down durations are the differences between ordered manual events. The back/down ratio requires distinct samples and a declared normal or constant slow playback factor. Variable or unknown playback leaves the ratio empty. Neither interval estimates club speed.
- The lead elbow at Top uses shoulder, elbow and wrist indices 11/13/15 for a right-handed swing and 12/14/16 for a left-handed swing. The projected angle uses source pixel aspect ratio. Head displacement uses nose index 0 from Address to Impact as percent of image height. Camera motion, rotation and framing affect this proxy.
- Off-image coordinates, missing landmarks, visibility below 0.5, supplied presence below 0.5 or degenerate joints suppress the affected value. These gates do not establish accuracy. A missing metric does not turn into zero or suppress a different usable metric.
- For an earlier reference, require the same nonempty club, handedness, view, user-assigned golfer and camera setup ID, task, playback category, aspect ratio, model and sample rate. Trimmed text matches case-insensitively. The first earlier usable match in opening order provides the reference for that focus. No later result becomes an earlier baseline. Each delta subtracts that reference in degrees or percentage points. Outcomes and changes tried stay separate so they can vary across attempts. No difference is classified as good, significant or causal.
- Version 4 JSON carries the active clip's source name, requested times, landmarks, model, input dimensions, runtime, events, shot record and quality rules. Matching attempts include the original phase samples, measurements, reference flag and delta. The file can contain personal data. It omits video bytes and object tracking. Local downloads are user-controlled.

## Checks and boundaries

The Windows checks were `npm.cmd test` (16 passing), `npm.cmd run typecheck`, `npm.cmd run format:check`, `npm.cmd run build` and `git diff --check`. The original Turbopack build failed connecting to the CSS child process in this environment. The build script now selects the bundled Webpack option, preserving asset preparation, static export and the existing deploy command. No dependencies were added. Local generated experimental ONNX runtime files are ignored and were not committed. Git ignore rules do not exclude files from a local Next.js public directory. Publish from a clean checkout.

Desktop Chrome 158.0.8127.108 with Playwright 1.65.1 loaded the production HTML, JavaScript, WASM and model from the local static export via intercepted requests. Non-local requests and non-GET traffic were blocked. No external app requests or uncaught page errors were observed. Playwright and local fixtures are development tools outside the application dependencies.

The complete desktop sequence below passed before the final layout adjustment. The last revision moved the manual events to the transport, kept edited pending shots and added reported outcome changes to the comparison text. On that revision the 16 tests, type check, formatting and static build passed. The browser repeat confirmed the first two attempts, including expanded touch marking, playback and export. The Windows host disconnected before the remaining browser results could be collected. Repeat the full sequence on that revision before release.

| Check | Observation |
| --- | --- |
| Four attempts | Repeated 3 s, 1000 × 668 H.264 pose fixture with distinct test filenames, phase times and synthetic shot records. All 45 samples detected per run. Three matching records were compared, and the changed camera view was excluded. The same still image produced slightly different angles across times. Small differences can be tracking noise. |
| Evidence and results | Verified timestamp jumps back to the first clip and forward to a later clip, skeleton and signal, both focus choices, retained contact, separate monitor input, decimal comma handling, invalid reading rejection, unknown-speed ratio suppression and JSON phase evidence. |
| Mobile layout | Touch simulation, no page overflow at widths 320, 390, 844 and 1300. Expanded video and SVG bounds agreed within 1 CSS pixel at 390 × 844 and 844 × 390. Skeleton toggle, stepping, playback and setting phases were exercised. |
| Failure and cleanup | Progress advanced. Cancelling a re-run retained the previous result. Invalid video, over-duration input, phase ordering and a 360 × 640 portrait clip with no detected pose were checked. Clear series and page reload removed the series. |
| Moving swing | A locally transcoded H.264 copy of the [Asterisk18 demo](https://github.com/Asterisk18/Golf-Swing-Analysis/blob/main/sample_videos/test_video.mp4), 160 × 160, 29.97 playback fps, 8.81 s. 133/133 requested samples contained a pose. Manual test events at about 1.800, 4.400 and 5.533 s exercised extraction and export. These marks are test inputs, not verified swing phases. No actual shot outcome was assigned. |

The comparison test exercises data flow with controlled inputs. It does not show improvement on multiple genuine swings. The 30 s and 300 MiB input limits were retained from the separate experiment. They are bounds, not a memory or performance guarantee.

## Still needed

Use consented face-on and down-the-line swings in ordinary and slow motion on the target iPhone. Record model, iOS/Safari, orientation, codec including HEVC/MOV, dimensions, capture and playback timing, memory, heat, time, cancellation and repeated selection behavior. Check the actual pose against independent image annotations at each event. Repeat with matched swings and known results across several attempts. A coach must assess any interpretation or exercise before coaching can be offered. Offline detector evaluation remains separate from this workflow.
