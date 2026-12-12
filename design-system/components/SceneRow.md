# SceneRow

One scene in the script view: a header with its photo thumbnail and mono label, and its beats indented beneath on a hairline.

- **Header**: `surface` bar, `radius-sm`, 56×40 thumbnail, `label` text like `SC 02 · little league`. The selected scene gets an inset 1px `accent` ring.
- **Beats**: `script-beat` in `ink-soft`, indented with a 1px `border` rule on the left. The active beat gets a 2px `accent` rule and `ink` text.
- **Cut line**: where a new scene will start, a 2px `accent` line with a square end and the label `CUT · NEW SCENE`.
- A scene with no beats is a breather; its label says so (`breather 3s`).
- A scene that needs attention adds an `attention` StatusDot to its header.
