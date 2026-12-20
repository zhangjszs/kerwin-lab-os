# Driving Perception links

Links are local desktop routes, not bookmarked runtime state. The published origin and base path are `https://zhangjszs.github.io/kerwin-lab-os/`.

- `?open=perception` opens the existing app introduction without moving focus to a lesson.
- `?open=perception&lesson=pipeline&step=6&scenario=replace` opens the paused step-6 result for the V18 replacement case. Step numbers are one-based, 1–8; scenarios are `stable`, `replace`, `revoke`, `restart`. Invalid or missing step/scenario falls back individually to 1/`stable`, and an unknown lesson falls back to the app introduction.
- `?open=perception&lesson=cloud|pose|clearance|handoff|latency` (choose one) scrolls and focuses the standalone lesson heading. `step` and `scenario` are ignored for those lessons.
- A lesson navigation request while the window is already open does not reopen the window. Back and Forward replay the destination; opening another app clears dedicated query keys. These query keys are not stored in saved desktop layouts.

Use **Share this replay stage** in the F001 walkthrough to copy the current stage and scenario. The copied address opens the named stage paused but does not serialize a sub-step playback cursor, parameter edits, moved obstacles, or extra injected faults. Only the allowlisted replay route is shared; existing query parameters and fragments are discarded.

The **F001 stage record** can be downloaded as CSV. Rows are ordered by stage; future rows are marked pending and contain no stage results. Counts describe the point reached in the replay, including separate delivery and recovery counts. The file identifies its synthetic teaching data and includes the active settings for interpretation, not import or real-vehicle validation.

## ROS 1 series targets

| Article | Path under Lab OS |
| --- | --- |
| 01 Clustering | `?open=perception&lesson=cloud` |
| 02 End-to-end timing | `?open=perception&lesson=latency` |
| 03 Pose sync | `?open=perception&lesson=pose` |
| 04 Validation and handoff | `?open=perception&lesson=pipeline&step=6&scenario=replace`, with an additional link to `lesson=clearance` |
| 05 Scheduling | `?open=perception&lesson=pipeline&step=7&scenario=stable` |
| 06 Delivery and recovery | `?open=perception&lesson=pipeline&step=8&scenario=restart` |

For 05, the fixed-period clock is a synthetic example, not a measurement of the hybrid scheduler. For 06, deduplication requires the receiver's processed-ID record to survive; the replay is not an exactly-once guarantee for ROS. Experimental screenshots and automated tests are not deployed evidence.
