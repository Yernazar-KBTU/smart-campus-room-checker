# Smart Campus Room Availability Checker

A simple tool for students and staff to check whether a campus room is free for a chosen time slot.

## Features
- Room picker with five fictional rooms, filtered by number of attendees and required equipment (Computers, Projector, Video conference, Whiteboard).
- Start/end time check applying the booking rules: within 00:00-24:00, start after the current time, max 120 minutes, no blocked rooms, no overlap with existing bookings (touching times allowed).
- An editable "Current time" field for testing. It may move time forward only, never back.
- An optional "Explain availability" button that produces a short generated explanation. It never changes the booking decision.

## Data
All rooms and bookings are in-memory sample data. There is no backend, login, or database, and no bookings are created.

## Setup
Requires Node.js 20 or newer.

```
npm ci
```

## Run
```
npm run dev
```
Then open the local URL that Vite prints.

## Tests and checks
- `npm test` - run the test suite (Vitest)
- `npm run typecheck` - type-check the project
- `npm run lint` - lint
- `npm run build` - production build

## Acceptance criteria
- AC1 start time is in the future
- AC2 duration is > 0 and <= 120 minutes
- AC3 overlapping bookings are unavailable
- AC4 blocked room is unavailable
- AC5 result is clear; bookings remain unchanged
- AC6 invalid inputs show understandable feedback

## Team workflow
1. Every change starts with a GitHub issue (problem, steps, expected result, acceptance criteria).
2. The author creates a branch from `main` named after the change, for example `fix/duration-feedback`.
3. Small commits that reference the issue, for example `Improve feedback (#1)`.
4. A pull request to `main` with a description, test results and `Closes #N`.
5. A second team member reviews the pull request. All tests must pass.
6. The pull request is merged only after approval. Nobody pushes directly to `main`.
