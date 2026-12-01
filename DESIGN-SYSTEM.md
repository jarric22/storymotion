# Storymotion — Design System

This is a starter. Define the real system (palette, type, motion) as the first screens get designed, then keep this file as the single source of truth. `/new-feature` and `/review` check UI work against it.

## Design Philosophy
_TBD — what should reading a Storymotion essay feel like?_

## Colors
| Token | Value | Use |
|-------|-------|-----|
| `background` | `#ffffff` / dark `#0a0a0a` | Page background (`src/app/globals.css`) |
| `foreground` | `#171717` / dark `#ededed` | Body text |
| neutral-900 | Tailwind | Primary button background |
| neutral-500 | Tailwind | Secondary text |

### Color Rules
- Never hardcode a color that isn't listed here. Add it here first.

## Typography
- Sans: Geist (`--font-geist-sans`), Mono: Geist Mono
- _Essay body typeface: TBD_

## Spacing
- Tailwind's 4px scale. Stay on the grid.

## Motion
_TBD — scroll-driven scenes, transitions, reduced-motion behavior (always respect `prefers-reduced-motion`)._

## Shared Component Catalog
_None yet. When you build a reusable component (button, input, modal…), add it here with its path and props._
