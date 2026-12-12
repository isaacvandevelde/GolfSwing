# Offline ball and clubhead check

12 December 2026 · Development evidence only. Keep both overlays out of the analyzer.

This checks the feet crop from the November experiment against an additional public demo and different swings in an already explored recording. There is no independent final test set. No model was trained, no points were interpolated and no inputs were uploaded. Source videos, models, frame annotations, trial scripts and raw outputs stay under ignored `local-data/`.

## Inputs and provenance

- [Asterisk18 demo](https://github.com/Asterisk18/Golf-Swing-Analysis/blob/main/sample_videos/test_video.mp4), Git blob `3369465444938e9539fa965e66eb077d5adcbab8`, SHA-256 `bb9ad5c4c498ff20b3d6611279a469a15acb822283aa61862b47facadcaf1e44`. MPEG-4, 160 × 160 including side bars, 29.97 playback fps, 8.81 s. This demo differs from the previously examined GolfDB example. The [repository](https://github.com/Asterisk18/Golf-Swing-Analysis) presents it as a demo input and shows a CC BY-NC 4.0 badge. Underlying video rights, golfer identity and overlap with pretrained data are unknown. Local inspection only. Exclude from training and redistribution.
- [Hut2026, Suvichaya Vinijchaitham Golf Swing Slow Mo 2026](https://commons.wikimedia.org/wiki/File:Suvichaya_Vinijchaitham_Golf_Swing_Slow_Mo_2026.webm), CC0, SHA-256 `7b748b86b794790bd079b629fb124b71e446d228aeabf12ddfe11b46a1406c44`. Original VP9, 1080 × 1920, 30 playback fps. Driver swings in two views. The golfer and original recording are shared with the earlier exploratory iron swings. All these segments belong in one development partition.
- [Golf Ball Tracker](https://huggingface.co/notjulietxd/golf-ball-tracker/tree/b8c28e8d26ab6dc7920a708bb03a8b763c61ef6e) ONNX SHA-256 `9e948135c9898c2b0e4194fa992308a0bbb478e21f6407dda12cb49e3e91ac22`. The previous inspection found conflicting model-card and embedded terms. No distribution.
- [SwingTrace](https://github.com/nishsm/golf-club-detection-swingtrace/tree/609af10e19bae6741e016c41caa966c6e6124faf) YOLO11m, author declares AGPL-3.0. Local ONNX export SHA-256 `18ee62dc1b0e9c3732d017bfcefe03cdcb12541612d6bdc8364879aae57d92b8`. Use direct head detections only. Exclude shaft, hands and reconstructed trails.

## Procedure

Reused the pose-frame runner and model conventions from local experiment `8efaf0a`, without merging its UI, runtime or assisted tracking. Decoded original frames in order with OpenCV 4.13. Source frame index divided by playback fps is the common clock here. The browser analyzer uses requested seek times instead. Pose and both detectors saw the same source image at each index. Chrome 158.0.8127.108 ran the existing MediaPipe Lite float16 v1 worker at up to 640 px on the longest edge in one sequence per source. Source pixels were used for box evaluation. No capture rate or impact time was inferred.

- Sample every sixth frame, inclusive. Demo 48–174 (22 frames). Driver 1170–1212, 1620–1662 and 1920–1962 (24 frames). Each interval is about 5 samples per playback second. The last interval shows spare balls after the strike.
- Visually inspect source images separately from predictions. Use an approximate fixed center for the stationary ball in each pre-strike view. Demo frames 54–162 around (122.5, 142), driver first two intervals around (822, 1160) and (588, 1302). Count matches within 4 and 20 source pixels respectively. The three other demo frames and last driver interval are outside the stationary-target score.
- Score the clubhead separately on visually locatable examples. Demo indices 48, 54, 60, 78, 84, 96, 102, 108, 114, 120, 126, 132, 138, 144, 150, 156, 162. Driver indices 1170, 1176, 1182, 1188, 1620 and 1920–1962 every sixth frame. Center tolerances 6 and 36 px respectively. Reference placement was reviewed at larger scale after initial scoring and ambiguous demo frame 90 excluded. Single-reviewer, approximate references and exploratory thresholds limit these counts.
- Both models use RGB / 255, aspect-preserving 640-square letterboxing with padding 114, score threshold 0.25 and NMS IoU 0.45. Convert normalized ball coordinates to input pixels first. SwingTrace already emits pixels, with head at winning class index 1. Reverse the letterboxing and any crop offset before measuring. The baseline uses the highest remaining score.
- Ball crop follows November's symmetric geometry. Require both shoulders and ankles with visibility and available presence at least 0.5. Let F be the mean reliable ankle, heel and toe position and H its vertical separation below the shoulder midpoint. Reject absent or non-positive geometry. Clip the region F ± 0.85H horizontally and −0.2H to +0.6H vertically to the image. For each detected box use center offsets dx, dy from F and longer edge d. Rank by raw score times `exp(-0.5 * ((dx/(0.85H))² + (dy/(0.5H))² + ln(d/(0.04H))²))`. The rank is a heuristic.
- For the stricter stationary-ball trial reject the frame if runner-up rank reaches 60% of the first. Return the current observed center only after three consecutive eligible samples, gaps at most 210 ms and each step at most 0.02 times the newer H. No backfill. This cannot track ball flight.
- For a separate exploratory club check require exactly one head candidate and at least one visible wrist in frame (same 0.5 thresholds) on both consecutive samples. Accept the current observed candidate only if the step is within 25% of image diagonal and the gap at most 210 ms. This rejects some real fast swings too. These post-hoc rules need new validation.

## Observations

Counts use only the references above. A miss includes deliberate abstention. Wrong means the chosen center was outside tolerance. Scores are neither calibrated probabilities nor measured precision over whole videos.

| Source | Method | Within tolerance | Wrong | Missing |
| --- | --- | ---: | ---: | ---: |
| Demo | Full-frame ball | 1 | 17 | 1 |
| Demo | Feet crop and rank | 10 | 0 | 9 |
| Demo | Crop plus three observations | 5 | 0 | 14 |
| Driver | Full-frame ball | 0 | 14 | 2 |
| Driver | Feet crop and rank | 12 | 4 | 0 |
| Driver | Crop plus three observations | 6 | 0 | 10 |
| Demo | SwingTrace head | 12 | 1 | 4 |
| Demo | Head plus wrist and time check | 6 | 0 | 11 |
| Driver | SwingTrace head | 9 | 0 | 4 |
| Driver | Head plus wrist and time check | 5 | 0 | 8 |

The four wrong driver crop picks were about 303 px off. The crop also returned candidates on all eight post-strike driver frames, where spare balls remained. The three-observation rule abstained on all eight, but also on all eight face-on pre-strike frames. No flight point was verified. An absence of errors among the few retained references is insufficient to identify the struck ball. Wrist checks plus continuity also discard too many heads to support a trustworthy trail.

## Runtime and next gate

Windows desktop, Ryzen AI 9 365, ONNX Runtime 1.24.4 CPU, four intra-op threads. Median milliseconds per native detector call in the reviewed run, including input conversion and box decoding. Cropping geometry, pose, ball ranking, video decode and temporal filtering are outside these times. Crop calls ran on 16/22 demo and 24/24 driver frames with usable geometry.

| Source | Full ball | Single crop | Clubhead |
| --- | ---: | ---: | ---: |
| Demo | 78 | 78 | 434 |
| Driver | 78 | 71 | 424 |

The prior browser lab measured roughly 5–6 seconds per sampled frame for both full-image models on desktop. Native timings here cannot establish browser latency. No new browser object pipeline or iPhone run was measured. Benchmark end-to-end decode, inference, memory, heat and cancellation on device separately from detection quality.

Before considering YOLO11n transfer learning, inspect actual source rights, images, class aliases and label completeness, including distractors, occlusions and absent targets. No SwingFeed archive was available locally. Its export and source identities would need verification. Split by golfer and original recording before deriving crops. Tune on validation only and keep final testing untouched. Never recycle unreviewed predictions. Local PyTorch 2.10.0+cpu reported no CUDA devices, which does not establish the absence of a physical GPU. No training runtime, paid service or upload was selected. See the [feedback proposal](backend-feedback-proposal.md#detector-training-versus-personal-learning).
