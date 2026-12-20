# BeatOverlay

A beat of the story set over its photo, with the scrim that keeps it readable, in reading or editing state.

- **Layers**: the photo (cropped by its focal point), `scrim-base` over all of it, a gradient to `scrim-text` behind the text, then the text in the author's beat font (`beat`, or its `option-*` style, on phone and desktop alike; Newsreader by default) in `ink`.
- **Editing**: the active beat gets a 1.5px `accent` outline at `radius-sm`, a faint `bg` fill and an `EDITING` tag in `label-small` on `accent`. The previous beat stays visible at 45% opacity so the writer keeps their place.
- **Position** (story default, scene can override). Phone: a full-width band at the bottom (default, above the toolbar, growing upward), centre or top. Desktop: a column on the left (default), centre or right. Never a half-width column on a phone. The gradient follows the position on each screen.
- **Alignment** (per story): left (default), centre or right, on phone and desktop.
- Layout classes come from `textFrameClasses()` / `textBlockClasses()` in `src/lib/story/text-layout.ts`.
- The consumer provides the photo and its focal point; the darkening level comes from the photo's measured brightness.
