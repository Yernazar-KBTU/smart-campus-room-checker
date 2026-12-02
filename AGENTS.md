# AGENTS.md - Smart Campus Room Booking

## Project
Smart Campus room availability checker; five fictional rooms, in-memory data. No backend, no login, no database, no booking creation.

## Structure
- src/validation.ts - slot rules (validateSlot, parseDuration), result codes and messages
- src/availability.ts - room-level rules (checkAvailability: blocked room, overlap)
- src/availabilityLogic.ts - time and interval helpers
- src/roomFilter.ts - pure seats/equipment filter
- src/explanation.ts - toReasonCode, mock explain adapter, explainWithFallback
- src/types.ts - shared types
- src/components/RoomChecker.tsx - UI only
- src/sampleData.ts - fixture data
- src/acceptance.test.ts - one test per acceptance criterion
- src/contract.test.ts - availability contract tests against the sample data
- src/roomFilter.test.ts - filter tests
- src/explanation.test.ts - explanation/adapter tests
- src/components/RoomChecker.test.tsx - UI tests (testing-library + jsdom)

## Constraints
Preserve AC1-AC6; no backend, login or booking creation. The explanation adapter never receives the bookings list and never changes the decision.

## Engineering rules
Prefer pure functions and minimal changes; use at most 2 justified patterns.
Do not mutate booking fixtures; keep responsive UI feedback.

## Commands
- npm test - run tests
- npm run build - build the project
- npm run lint - lint the project
- npm run typecheck - type-check the project

## Verification
Run existing tests and add focused regression tests.
Report changed files, rationale and test evidence.

## Review gate
Before landing changes that touch booking rules or fixtures: show a diff and wait for explicit approval.
