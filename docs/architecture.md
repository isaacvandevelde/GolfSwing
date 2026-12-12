# Architecture

Status: browser analyzer implemented; Cloudflare Workers Static Assets hosting is authorized. See [the browser-first decision](decisions/0002-browser-first-prototype.md) and [the hosting decision](decisions/0003-cloudflare-pages.md).

## Accepted decisions

- Mobile-first web application usable in iPhone Safari without a running personal computer.
- Next.js, TypeScript and Tailwind. Vercel hosting was rejected; Cloudflare Workers Static Assets hosting is accepted. Hosting does not move video processing to the cloud.
- Analyzer before AI coaching.
- Hybrid processing, with client-side MediaPipe tracking and browser-side analysis as the starting preference.
- Supabase remains optional; no database, authentication system or cloud worker has been selected.

See [the decision record](decisions/0001-hybrid-processing.md) for alternatives and tradeoffs.

## Responsibilities

The application separates browser video processing (`src/browser/analyze-video.ts` and `public/pose-worker.js`), measurement functions (`src/domain/analysis.ts`) and React presentation (`src/ui/swing-studio.tsx`). These are modules in one app, not separate services.

```mermaid
flowchart LR
    V[Selected video] --> F[Frame extraction and timestamps]
    F --> P[Browser pose inference]
    P --> L[Landmarks and confidence]
    L --> M[Measurement calculations]
    M --> U[Timeline and charts]
    V --> O[Video with skeleton overlay]
    L --> O
    L -. Agreed upload boundary required .-> C[Optional cloud processing]
    V -. Explicit clip upload if selected .-> C
    C -. Results contract to be defined .-> U
```

The dotted cloud paths are alternatives under discussion, not implemented or authorized automatic uploads. Serving the website from a static host does not require running video inference there. A cloud inference service, if needed, will require its own runtime evaluation.

The browser pipeline should retain timestamps, landmarks and confidence alongside visual output. Measurements should not depend on React components or a particular inference location. Avoid creating a generic backend abstraction before a second implementation is justified.

## Implemented validation slice

Video selection, pose extraction, overlay, scrubber, joint-angle charts, address-referenced head displacement and manual phase markers are implemented. Processing time and detection coverage are reported. Desktop visual verification is now authorized; real iPhone verification remains pending.

Preserve slow-motion timing deliberately. Model-derived coordinates and projected joint angles are estimates; do not describe them as validated 3D biomechanics or automatically reliable impact detection.

## Proposed feedback integration

Use one source-video timeline to connect body landmarks, future ball/clubhead observations, swing phases and quality-gated measurements. Compare similar personal swings using recorded shot outcomes; expose evidence timestamps and uncertainty before offering a coach-reviewed focus point. Offline detector training is separate from personal comparison, and neither implies automatic uploads or retraining after each swing.

The recommended first slice uses existing body measurements and manual phases locally. Personal history, automatic phase/object recognition and language-model explanations remain proposed. See [the complete feedback-loop proposal](backend-feedback-proposal.md#proposed-swing-feedback-loop) for responsibilities, the validation experiment and model/data candidates. Storage, retention and any backend data flow still require an explicit choice under decisions 0001/0002.

## Pending choices

| Choice | Options to discuss | Evidence needed |
| --- | --- | --- |
| Cloud input | Derived landmarks, uploaded video, or explicit fallback | On-device failures and privacy expectations |
| Frame processing tuning | Current baseline: 15 samples/s, 640-pixel frames, CPU worker | Compare accuracy, time and memory on the target device |
| Persistence beyond this prototype | Session-only with local JSON export now; browser/server history later | History requirements and retention rules |
| Cloud runtime | Select only after identifying the actual workload | Model requirements, execution time, cost and deployment limits |

For each material choice, document pros, cons, recommendation and reversibility, then record the accepted outcome before implementing dependent infrastructure.

## Data and verification

Private videos and derived personal data are not repository fixtures. Use synthetic landmarks in committed tests. Upload behavior, access controls and retention must be agreed before introducing a cloud data path. No secrets belong in client bundles or Git.

Use the [verification skill](../.agents/skills/golfswing-verification/SKILL.md). A desktop test or successful build is not evidence of real iPhone performance.

## Recovered analyzer context

The original discussion prioritized timestamped raw landmarks, projected joint angles, head displacement and manually selected phases before AI coaching. The browser app preserves those landmarks in JSON; no new inference is needed to compute head displacement. Camera-specific recording guidance is shown in the interface.

Head displacement uses the nose landmark relative to the nearest sample at the manual address marker. Pixel-space displacement is divided by video height and shown as a percentage, not centimetres or a quality judgment. Missing or uncertain reference/current landmarks remain unavailable. Head rotation and camera motion influence this proxy. True 3D rotation, automatic impact detection, annotated-video export and swing comparison remain later work. Assisted clubhead and ball patch tracking is now implemented separately; it does not estimate shaft orientation or identify objects automatically.

## Analysis workbench interface

The user superseded the initial consumer coaching-tool visual direction with an engineering workbench, based on Jeremy Park's basketball visualization in https://github.com/jeremyipark/vision-demos. Use compact dark panels, prominent annotated video, color-coded body sides, signal plots and inspectable raw landmarks. No slogans, product onboarding or illustrative fake data. This changes presentation, not the accepted browser-first processing architecture. No source code or assets from that reference were copied.

## Assisted object tracking

Accepted in [decision 0004](decisions/0004-assisted-object-tracking.md). `src/browser/track-object.ts` decodes one short interval and crops at source resolution; `src/browser/object-tracking-worker.ts` runs the pure matching logic from `src/domain/object-tracking.ts`. `src/ui/object-tracking.tsx` owns marking/correction and presents the trails in the existing video viewport. Video decoding and worker requests reuse the existing browser helpers. No new dependency, trained model, service or upload is involved. Body and object runs are serialized to bound resource use.
