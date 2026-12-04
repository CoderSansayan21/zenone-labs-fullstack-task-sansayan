# TaskFlow design system

## 1. Visual style and principles

- Flat, calm, and focused productivity UI with teal actions, warm orange emphasis, crisp borders, and restrained elevation.
- Prioritize one clear next action, short readable text, visible system status, and generous whitespace.
- Use semantic tokens for every color; never use raw color values in components.

## 2. Colour palette

| Token | Light | Dark |
| --- | --- | --- |
| Primary / on primary | `#0F766E` / `#FFFFFF` | `#5EEAD4` / `#06201E` |
| Accent / on accent | `#C2410C` / `#FFFFFF` | `#FB923C` / `#2A1004` |
| Background / text | `#F7FAF9` / `#102A2A` | `#071A19` / `#E7F5F2` |
| Surface / text | `#FFFFFF` / `#102A2A` | `#0D2422` / `#E7F5F2` |
| Muted surface / text | `#E9F2F0` / `#466260` | `#173B37` / `#B4CFCA` |
| Border | `#C7DED9` | `#28534E` |
| Success / soft | `#166534` / `#DCFCE7` | `#86EFAC` / `#14532D` |
| Warning / soft | `#854D0E` / `#FEF3C7` | `#FDE047` / `#713F12` |
| Danger / soft | `#B91C1C` / `#FEE2E2` | `#FCA5A5` / `#7F1D1D` |
| Info / soft | `#1D4ED8` / `#DBEAFE` | `#93C5FD` / `#1E3A8A` |

- Task status: To Do `#475569` / `#E2E8F0` light and `#CBD5E1` / `#334155` dark; In Progress uses primary; Completed uses success.
- Overdue uses danger and danger-soft in both modes.
- Normal text and background pairs are selected for WCAG AA contrast at 4.5:1 or better. Status meaning always includes a text label.

## 3. Typography

- Font family: Inter via `next/font/google`, licensed under the SIL Open Font License; fallback `system-ui`, `-apple-system`, `"Segoe UI"`, Roboto, `sans-serif`. Inter is used for both body and headings.
- Scale: 12px caption, 14px label, 16px body, 18px lead, 24px title, 32px section, 48px display.
- Weights: 400 regular, 500 medium, 600 semibold, 700 bold.
- Line heights: 1.4 headings, 1.5 body, 1.6 long-form text; letter spacing `-0.04em` only for display headings.

## 4. Spacing, radius, shadows, and borders

- Spacing scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64px.
- Radius: 8px controls, 12px inputs, 16px cards, 999px status badges.
- Shadows: cards use `0 16px 36px -28px rgb(15 118 110 / 45%)`; focus uses a 4px primary ring.
- Borders: 1px solid semantic border; no gradients; dividers are subdued but visible in both themes.

## 5. Layout

- Breakpoints: 375px base, 640px small, 768px tablet, 1024px desktop, 1280px wide.
- Containers: 100% width with 20px mobile gutters, 32px tablet gutters, 48px desktop gutters; content max-width 1152px.
- Mobile-first layout; stack content vertically below 768px and use two-column grids at 1024px and above.
- Keep body text between 35–60 characters per line on mobile and 60–75 on desktop. Use `min-h-dvh` for viewport layouts.

## 6. Component style rules

- Buttons: minimum 44px height, semibold label, one primary action per view, clear hover and pressed states.
- Inputs: visible labels, 44px minimum height, 12px radius, semantic focus ring, inline error text.
- Cards: surface background, 1px border, 16px radius, restrained card shadow, 24px internal padding on desktop and 20px on mobile.
- Badges: pill shape, 12px semibold text, dot plus text for live states, never color alone.
- Dialogs: surface-raised panel, scrim only for dismissal context, keyboard escape and focus return.
- Toasts: polite live region, concise cause and recovery action, auto-dismiss after 3–5 seconds.
- Empty states: explain what is missing and provide one useful next action.
- Skeletons: use muted surface blocks with a subtle opacity pulse; preserve final layout dimensions.

## 7. Motion

- Fast feedback: 150ms; content transitions: 200ms; larger entrances: 240ms.
- Use `ease-out` for entering and `ease-in` for leaving; animate opacity and transform only.
- Keep motion to one or two meaningful elements per view. Disable or reduce animation under `prefers-reduced-motion: reduce`.

## 8. Accessibility

- Use a visible 4px focus ring with primary color and sufficient contrast.
- Minimum interactive target is 44×44px with at least 8px separation.
- Use semantic HTML, keyboard-operable controls, logical focus order, descriptive labels, and `aria-live="polite"` for changing status.
- Do not communicate state by color alone; preserve readable text in all themes and at increased text sizes.
