# Swing feedback and backend options

Status: research/proposal, not an accepted backend architecture. Source research checked 2026-11-07; feedback-loop proposal documented 2026-12-12.

## Proposed swing feedback loop

Documented on 2026-12-12 from the project discussion. This is a staged implementation proposal, not a claim that coaching, personal history or automatic recognition is already available. No backend, storage service, upload policy or training run is selected by this document.

The aim is to connect a measured swing to its shot outcome and use that evidence to guide the next attempt.

```mermaid
flowchart TD
    A["Video, club, handedness and camera view"] --> B["Body, clubhead and ball observations on one timeline"]
    B --> C["Swing phases and measurement-quality checks"]
    C --> D["Reliable measurements with evidence timestamps"]
    D --> E["Compare similar personal swings and shot outcomes"]
    E --> F["One focus point with supporting video"]
    F --> G["Try a change and measure subsequent swings"]
    G --> E
```

### Shared timeline and measurement quality

- Body landmarks and future clubhead/ball detections must refer to the same source video, image coordinates and playback timestamps. Preserve sample timing and model identity; do not assume different sampling rates imply simultaneous observations.
- Pose can guide searches: feet constrain the address-ball region, hands guide the club search, and observations across frames help distinguish the struck ball from spare balls. These are hypotheses to validate, not permission to fabricate missing detections.
- Keep observed points, manual corrections and any inferred positions distinguishable. Missing or competing candidates remain unavailable. Raw model scores and geometric ranking scores are not calibrated accuracy probabilities.
- Use manual address, top and impact markers first. Automatic phase recognition is a later experiment. A joint angle is interpreted at a specific phase and camera view, with sufficient landmark quality.
- Start with playback-based backswing/downswing timing, projected lead-arm angle at top and address-referenced head displacement. A timing ratio needs a consistent playback-speed factor across the measured interval; edited or unknown variable-speed footage cannot establish capture timing. Do not infer physical speed, carry or validated 3D mechanics from these measurements.

### Shot context and personal comparison

Proposed per-swing context is club, handedness, camera view, intended task, the applied instruction/drill and the observed shot result. Distinguish user-reported contact and direction from optional measured launch-monitor outcomes. Do not invent unavailable outcomes.

Compare the golfer's own swings under comparable club, view and recording conditions, aligning them by swing phase. A difference from a professional swing is not itself an error. Repeated association with better contact or direction is a reason to investigate, not proof of cause. History and retention requirements must be chosen before implementing persistence.

### Evidence-backed feedback

Show at most one or two observations, each with a relevant frame/time interval, a comparison and an uncertainty statement. A useful observation might identify a changed projected arm angle at top compared with the golfer's previous good-contact swings, and show those images together.

Measurement functions supply the facts. Coach-reviewed rules determine whether an interpretation and exercise are appropriate. An optional language model can explain those supported findings; it must not invent measurements, universal ideal angles or causal diagnoses. If input quality is inadequate, explain what could not be assessed.

The feedback loop is: observe, try one change, measure several subsequent swings, and check whether both the movement and shot outcome change consistently. A single better shot does not establish that an instruction worked.

### Detector training versus personal learning

Detector improvement is an offline development process: fine-tune pretrained weights using checked ball/clubhead labels. Corrections can become training examples only after review and explicit permission to use that data.

Personal comparison uses recorded measurements, shot outcomes and coach feedback; it does not require retraining a neural network after every swing. Never train the detector on its own unverified predictions as if they were ground truth.

Split training, validation and final test data by golfer and original source clip before generating crops or augmentations. Keep related frames together. Use validation data for tuning and keep final test data untouched. Existing exploratory clips are development material, not fresh evidence of generalization.

### First complete validation slice

1. Confirm body measurements and phase-marker alignment on real iPhone footage.
2. With consented clips, compare a small set of the golfer's swings with the same club and camera view, manual phases and recorded contact/direction. Begin with the existing body measurements.
3. Have a coach assess whether each displayed observation is correct and useful. Try one reviewed instruction and inspect multiple subsequent swings.
4. Evaluate missing measurements, false observations, outcome consistency, processing time and cancellation; record device, OS and clip properties. This small pilot tests the workflow, not broad coaching efficacy.
5. Add automatic ball/clubhead recognition only where it improves the measured result. Evaluate detection error on held-out labelled clips and measure end-to-end browser latency before integration.

Keep inference, measurement and presentation as separate modules in the existing app. The recommended first slice runs locally. The backend alternatives below remain open, and the same measurement functions can move later if evidence justifies it.

### Model and dataset research snapshot

The following candidates were discussed on 2026-11-30; they are not final selections or new December benchmarks.

| Candidate | Proposed role and limits |
| --- | --- |
| [Ultralytics YOLO11n](https://huggingface.co/Ultralytics/YOLO11) | First small baseline to fine-tune for ball and clubhead; aligns with the local YOLO/ONNX experiment. AGPL-3.0. |
| [SwingTrace YOLO11m](https://huggingface.co/nishsm/golf-club-detection-swingtrace) | Golf-trained clubhead/shaft/hands comparison model; no ball class. Reconstructed trails must not be counted as detections. AGPL-3.0. |
| [Golf Ball Tracker](https://huggingface.co/notjulietxd/golf-ball-tracker) | Existing ball baseline. Local exploratory tests found substantial false positives. Model-card and artifact license declarations need reconciliation before distribution. |
| [RF-DETR Nano](https://huggingface.co/Roboflow/rf-detr-nano) | Apache-2.0 alternative requiring golf fine-tuning, integration work and browser performance evaluation. |

The November access check found that [SwingFeed golf v3](https://universe.roboflow.com/swingfeed/golf-49wbh-spfor/dataset/3) required a [Roboflow login](https://app.roboflow.com/login) for export. Download a YOLO detection ZIP into ignored `local-data/`, then inspect its labels, source rights and source-level splits before training. See the [official export procedure](https://docs.roboflow.com/universe/download-a-universe-dataset).

The Hugging Face SwingTrace repository required login and acceptance of its access conditions at that check. The earlier downloaded local checkpoint remains separate from that access request. Do not put credentials, model weights, footage or personal results in Git. Recheck access and licenses when acquiring artifacts.

## Data actually retrieved

[CaddieSet](https://github.com/damilab/CaddieSet) publishes a CSV of shot outcomes and extracted pose features. The CSV and repository MIT notice were downloaded to ignored `local-data/`; no dataset or personal video is bundled with the app.

- File: `data/CaddieSet.csv`, Git blob `2a1c04f0f47cf1714bdcfcddf703050c3722a811`.
- SHA-256: `646459b081863e244d75efe6f09fad4d34750d2fed7fde44db654e7720a9a306`.
- Verified: 1,757 rows, 80 columns; every row has 80 fields. 924 face-on and 833 down-the-line shots.
- Eight golfers, with 235, 330, 460, 135, 352, 142, 13 and 90 rows respectively. 1,137 rows use a driver; other clubs have fewer examples.
- The first 11 columns (view, club, ball outcomes, golfer ID) have no blank cells. Pose-feature availability varies strongly: `1-HIP-LINE` is blank in 1,094 rows. View-specific features and failed/missing observations must be distinguished; never replace blanks with zero.
- Outcomes include carry, ball speed, direction and spin. These are reference launch-monitor measurements, not quantities our phone skeleton can directly measure.
- The published data directory contains the feature CSV, not raw swing videos. It cannot directly train a new video pose detector. Feature definitions, units and event numbering must be reconciled with the paper before joining our measurements to these columns. For example, our head displacement is normalized by video height; do not compare it directly with a differently normalized `HEAD-LOC`.

## Other sources

| Source                                                                                                                                                                    | Useful for                                                       | Access / limitation                                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [GolfDB / SwingNet](https://github.com/wmcnally/golfdb)                                                                                                                   | Eight swing events; automatic address/top/impact timing research | 1,400 swings in the paper. Reference code is CC BY-NC 4.0. It is not a coach-labelled error-to-drill dataset; source-video rights are separate.                                        |
| [GolfPose](https://github.com/MingHanLee/GolfPose)                                                                                                                        | Golf-specific body and club pose estimation                      | Dataset download requires author authorization. Custom EULA permits commercial model training but prohibits raw-data redistribution. No permission request or model download was made. |
| [CaddieSet paper](https://openaccess.thecvf.com/content/CVPR2025W/CVSPORTS/papers/Jung_CaddieSet_A_Golf_Swing_Dataset_with_Human_Joint_Features_and_CVPRW_2025_paper.pdf) | Feature/outcome associations and definitions                     | Eight golfers limit generalization; association alone does not show that changing a feature improves a shot.                                                                           |

## Recommended order

1. Validate overlay alignment and timing on the target iPhone, using face-on and down-the-line clips, slow motion and ordinary playback. Separate screen alignment, sampling error and incorrect model landmarks.
2. Compare Lite versus Full and denser sampling only in a short swing interval. Measure annotated landmark error, processing time, peak memory, heat and cancellation responsiveness on the same device/clips. Higher sampling increases work and cannot recover motion blur or hidden joints. Keep the current lightweight default until the experiment justifies a change.
3. Prototype a small set of measurable observations: phase timing, projected lead-arm bend and head displacement with a clear reference. Require handedness, camera view and sufficient confidence. A coach must validate interpretations and drills. Do not invent an ideal universal angle or score.
4. Evaluate CaddieSet offline with entire golfers held out, separated by view and club. Eight golfers and the unbalanced counts make a random row split misleading. Reconcile feature definitions and missingness before fitting a simple baseline. Test whether it improves on predicting each club/view's average outcome. Validate on new consented iPhone recordings paired with launch-monitor measurements and coach annotations before offering performance claims.
5. A language model can explain validated observations with evidence timestamps and curated references. It should not invent missing measurements or turn correlations into guaranteed corrections. No research dataset here supplies a ready-made reliable coaching API.

## Architecture choice still required

| Option                                                                    | Benefits                                                            | Costs and limits                                                                                                            | Reversibility                                                     |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Measurements + reviewed rules on iPhone first (recommended initial slice) | Works offline; no upload; directly inspectable findings             | Limited to reliable local landmarks; coach review needed                                                                    | Pure measurement/rule functions can later run on a server         |
| Explicitly send landmarks/measurements to a backend for feedback          | Small request; central rules and optional text generation           | Landmarks are personal data; cannot fix a misplaced joint without images; authorization, retention and rate limits needed   | Keep a versioned result contract; browser analysis remains usable |
| Explicitly upload a clip for server pose reanalysis                       | Can compare stronger golf/body/club models without taxing the phone | Upload delay, compute cost, job status/cancellation, access control and deletion policy; no guaranteed accuracy improvement | Keep an optional path beside browser processing                   |

The existing Cloudflare Worker serves static files only. A future Worker could validate feedback requests and orchestrate jobs; a video model needs a separately benchmarked inference runtime. Do not treat a Worker as an unrestricted Python/GPU host: see [Workers limits](https://developers.cloudflare.com/workers/platform/limits/). For a later video path, evaluate temporary object storage plus a bounded job worker, with explicit consent and short retention. No provider, paid service, storage, automatic upload or backend has been provisioned by this change.

A useful first backend experiment is a single opt-in landmark request returning at most two coach-reviewed observations with evidence and uncertainty, then comparing those with a coach's assessment. If tracking itself is wrong, test the optional video-reanalysis path separately. The user must choose the data flow before either is implemented, per AGENTS.md and decisions 0001/0002.
