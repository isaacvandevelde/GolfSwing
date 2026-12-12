# Temporary comparison series

12 December 2026. Accepted by the user for the browser analyzer. Number 0005 belongs to the separate automatic-detection experiment.

## Choice

Keep a single golfer's working series in the open tab. Users can inspect each source video and its current measurements in the same viewer, revise manual events and explicitly download a JSON result. Clear series releases the app's references after confirmation. A reload starts over. Browser eviction or closing the tab can lose the session. A downloaded JSON file remains under the user's control.

This extends the [browser-first decision](0002-browser-first-prototype.md). No local database, automatic history, upload, training or coaching service is authorized. The only active video URL belongs to the selected clip. Switching releases that URL. File handles and analysis arrays for the series consume resources until cleared. Keep series short on memory-constrained devices.

## Alternatives and reversibility

- Manually importing JSON could restore previous results after reload. It would require validating imported records and reconnecting each original video.
- Persistent browser storage could retain measurements between visits. That adds retention, deletion, migration and eviction behavior, and still needs a way to restore source footage.
- The selected tab-only approach keeps original videos available for immediate inspection without either storage mechanism. The cost is losing the series on reload. The domain functions operate on measurements and context independently of React, so another choice can be evaluated later. No implicit consent to persist previously entered data follows from this decision.

## Validation

Analyze three matching attempts, change the fourth camera view and inspect the same phase of the first and third clips. Check that the selected focus, reported outcomes and monitor readings stay attributable to their clips, that the fourth is excluded, and that clearing and reloading remove session data. Repeat on actual iPhone Safari with a short series and check memory, responsiveness and evidence alignment. See [desktop evidence and limits](../comparison-verification.md).
