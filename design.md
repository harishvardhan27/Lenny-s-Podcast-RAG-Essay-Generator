# UI & UX Design Documentation

This document describes the design system, components layout, and user experience patterns.

## 1. Visual Styling & Color System
We utilize a modern, sleek dark mode palette inspired by glassmorphic and terminal themes, styled with basic Tailwind CSS utility classes:

- **Backgrounds**: Slate-950 (`bg-slate-950`) for the main window, Slate-900 (`bg-slate-900`) for sidebars and panels.
- **Borders & Dividers**: Slate-800 (`border-slate-800`) to create sharp, premium dividing lines.
- **Accents**: Blue-600 (`bg-blue-600`, `border-blue-500`) for primary action buttons, active states, and user message bubbles.
- **Text Hierarchy**: Slate-100/200 for active readability, Slate-400/500 for captions, timestamps, and secondary info.
- **Typography**: `Inter` font is imported from Google Fonts to replace default browser sans-serifs, giving text a clean, editorial look.

## 2. Layout Structure
The application employs a horizontal flex container filling 100% viewport width and height:

```
+-------------------------------------------------------+
|          | Lenny Knowledge Agent (OPENAI Mode)        |
|          |--------------------------------------------|
|          |                                     |      |
|          |  User: How does PLG work?           | Art  |
|          |                                     | View |
| Sidebar  |  AI: PLG works by...                | Panel|
|          |                                     |      |
|          |  [View Artifact Card]               | (MD/ |
|          |                                     | HTML)|
|          |-------------------------------------|      |
|          | [ Input prompt text...            ] |      |
+-------------------------------------------------------+
```

1. **Sidebar**: Width fixed at `w-80` (320px). Fixed heights, scrollable session items list.
2. **Chat Area**: Flex-1 container. Fills remaining width. Header at top, message history list in center, form input anchored at bottom.
3. **Artifact Viewer**: Slided panel on the right. Takes `w-[500px]` or `w-[650px]` on large screens. Appears dynamically when an artifact is active.

## 3. UI Component Details

### A. Sidebar Settings & Seeding
The engine toggle is rendered as a segmented button group. The status bar displays a pulsing green indicator if the engine health check succeeds, or a detailed red warning alert if it fails. The "Seed KB" button changes states and disables inputs during ingestion.

### B. Chat Bubbles & Artifact Cards
- **User Message**: Aligned right, blue background, white text.
- **AI Response**: Aligned left, dark slate background, light text, parsed using `react-markdown`.
- **Artifact Card**: If a message contains an artifact, a custom border-slate-800 card appears under the message bubble containing an icon representing the type (code file vs text document) and a button to view it.

### C. Artifact Panel Preview
The viewer split screen features a tab bar to toggle between "Preview" and "Source" (raw text code).
- **HTML Preview**: Loaded inside a sandboxed `<iframe>` with `srcDoc`. The sandboxed frame blocks parent cookies, token thefts, or cross-origin access.
- **Markdown Preview**: Formatted in a readable paper-like block using `react-markdown`.
- **Source View**: Placed in a read-only textarea with a monospace font (`font-mono`) and selection abilities.
