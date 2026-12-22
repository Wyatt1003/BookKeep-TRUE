# Project memory

## Product intent & audience

- Vite + React project containing a "Reading Tracker" / BookKeep app; audience and full feature scope not yet specified.

## Brand personality & voice

- No brand/voice signals yet.

## Visual design & UX direction

- No explicit visual or UX direction observed yet.

## Decisions, constraints & rationale

- Framework: Vite + React.
- Project files were originally at root (`BookKeep.jsx`, `main.jsx`); corrected mismatched import paths (HTML entry pointed to non-existent `src/`, and entry imported the tracker via a wrong parent-directory path). Files and imports now resolve within the same directory; build verified clean.

## Open questions & assumptions

- User expects the app to render in the preview; blank-screen issue was path-related and believed fixed — confirm rendering.
- Whether files should be moved into a conventional `src/` structure is undecided.
- App's full feature set, styling, and target users unknown.