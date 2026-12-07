# BeatOverlay

A beat of the story set over its photo, with the scrim that keeps it readable, in reading or editing state.

- **Layers**: the photo (cropped by its focal point), `scrim-base` over all of it, a gradient to `scrim-text` behind the text, then the text in the author's beat font (`beat` on phone, `beat-wide` on desktop; IBM Plex Sans by default) in `ink`.
- **Editing**: the active beat gets a 1.5px `accent` outline at `radius-sm`, a faint `bg` fill and an `EDITING` tag in `label-small` on `accent`. The previous beat stays visible at 45% opacity so the writer keeps their place.
- Phone: text anchored to the bottom, above the toolbar, growing upward. Desktop: text in a column on the left, right or centre, with the gradient on that side.
- The consumer provides the photo and its focal point; the darkening level comes from the photo's measured brightness.
