# Verification

These results are from the included Python run with Python 3.13, NumPy 2.5.5, Pygame 2.6.1 and Node 24. See the [reproduction commands](../README.md#reproduce-the-experiment).

| Check | Observed result |
| --- | --- |
| Python rules | Seven tests passed. Coverage includes rotation, the 72 encodings, growth, collision, moving into the departing tail, reward, terminal targets, decay, persistence and disjoint seeds. |
| Reproducibility | Two runs produced identical SHA-256 checksums for the episode log, both NumPy tables, the dashboard data and the test games. |
| Browser engine | Three Node tests passed. All 200 recorded Python outcomes matched, the worked update was reproduced, and a local run improved from its first to its last window. |
| Cross-language check | A separate comparison checked the state index, action and reward on each of the 60,718 greedy evaluation moves. All matched. |
| Pygame | The dummy display driver rendered the seed 1700 run, checking every action against the best score. The result was a body collision after 331 steps with 26 apples. Physical desktop keyboard input was not tested. |
| Browser | The same seed reached 26 apples and 331 moves. Restart cleared the score. Row 08 chose right. Game 0 broke the tie left. Manual turns, random play, speed changes, a fresh training session, replay selection, row inspection and guide dismissal worked. |

## Design review

The [three layout directions](../DESIGN.md) led to a board with a quiet landscape and a separate move panel. The same highlighted style identifies the active policy, navigation and chosen score. The outlined next square is visible when paused. The turn buttons give touch users the same choices as the keyboard. No third-party component kit was needed.

I reviewed the subject, contrast, spacing, typography, selected state, action feedback, navigation, mobile reflow and evidence labels in the local browser. I shortened the play controls for laptop heights, brought the action buttons into view on a 390 px phone, distinguished a fresh local policy from the reference model and added a score history to the row inspector.

[Desktop arena](arena.jpg) · [Phone](phone.jpg) · [Training](training.jpg) · [Table](table.jpg) · [Later move](play-mid.jpg) · [End of game](finish.jpg)

The phone evidence uses a browser viewport. Browser checks included 320, 390, 960, 1280, 1366 and 1440 pixel widths. Animation was reviewed under normal motion. Reduced motion disables autoplay, decorative animation and smooth scrolling. It was not tested with an operating system toggle. No claim about frame rate or accessibility certification is made.
