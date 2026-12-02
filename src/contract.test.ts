import { describe, it, expect } from 'vitest';
import { checkAvailability } from '@/availability';
import { parseDuration, validateSlot } from '@/validation';
import { sampleRooms, sampleBookings } from '@/sampleData';
import type { Booking } from '@/types';

// Contract checks against the sample data with "now" fixed at 08:00.
const NOW = 8 * 60;

function check(roomId: string, startHHMM: string, duration: number) {
  const room = sampleRooms.find((r) => r.id === roomId)!;
  const start = Number(startHHMM.slice(0, 2)) * 60 + Number(startHHMM.slice(3));
  return checkAvailability({
    roomName: room.name,
    start,
    duration,
    now: NOW,
    blocked: room.blocked,
    bookings: sampleBookings,
  });
}

describe('availability contract', () => {
  it('T1: Whitman Hall 101, 11:00, 60 -> OK', () => {
    // 11:00–12:00 is free: bookings are 09–10, 10–11, 13–14.
    expect(check('r1', '11:00', 60)).toEqual({
      available: true,
      reasonCode: 'OK',
      message: 'Whitman Hall 101 is available for 11:00–12:00.',
    });
  });

  it('T2: Whitman Hall 101, 12:30, 60 -> OVERLAP', () => {
    // 12:30–13:30 overlaps 13:00–14:00 (Faculty Meeting).
    expect(check('r1', '12:30', 60)).toMatchObject({ available: false, reasonCode: 'OVERLAP' });
  });

  it('T3: Aurora Center 201, 11:00, 60 -> BLOCKED', () => {
    expect(check('r3', '11:00', 60)).toMatchObject({ available: false, reasonCode: 'BLOCKED' });
  });

  it('T4: duration 0 -> INVALID_DURATION', () => {
    expect(check('r1', '11:00', 0)).toMatchObject({
      available: false,
      reasonCode: 'INVALID_DURATION',
    });
  });

  it('T5: duration 121 -> INVALID_DURATION', () => {
    expect(check('r1', '11:00', 121)).toMatchObject({
      available: false,
      reasonCode: 'INVALID_DURATION',
    });
  });

  it("T5b: duration '1e9' (not digits-only) -> INVALID_DURATION", () => {
    // Regression: "1e9" must not be coerced to a valid number by Number().
    const room = sampleRooms.find((r) => r.id === 'r1')!;
    const result = checkAvailability({
      roomName: room.name,
      start: 11 * 60,
      duration: parseDuration('1e9') ?? NaN,
      now: NOW,
      blocked: room.blocked,
      bookings: sampleBookings,
    });
    expect(parseDuration('1e9')).toBeNull();
    expect(result.reasonCode).toBe('INVALID_DURATION');
  });

  it('T6: 07:00, 60 -> PAST_START', () => {
    // Start at or before "now" (08:00) is rejected.
    expect(check('r1', '07:00', 60)).toMatchObject({ available: false, reasonCode: 'PAST_START' });
  });

  it('T7: Whitman Hall 101, 14:00, 60 -> OK', () => {
    // Touching the 13:00–14:00 booking is allowed (half-open intervals).
    expect(check('r1', '14:00', 60)).toMatchObject({ available: true, reasonCode: 'OK' });
  });

  it('T8: bookings are unchanged after all checks (AC5)', () => {
    const snapshot: Booking[] = sampleBookings.map((b) => ({ ...b }));
    check('r1', '11:00', 60);
    check('r1', '12:30', 60);
    check('r3', '11:00', 60);
    check('r1', '11:00', 0);
    check('r1', '11:00', 121);
    check('r1', '07:00', 60);
    check('r1', '14:00', 60);
    expect(sampleBookings).toEqual(snapshot);
    expect(sampleBookings).toHaveLength(snapshot.length);
  });
});

describe('duration feedback regression (issues #1 and #2)', () => {
  const OLD_MESSAGE = 'Duration must be between 1 and 120 minutes and end by 24:00.';

  it('R1: duration 121 -> INVALID_DURATION with the new message', () => {
    expect(check('r1', '11:00', 121)).toEqual({
      available: false,
      reasonCode: 'INVALID_DURATION',
      message: 'Booking is too long: 121 minutes requested, maximum is 120 minutes.',
    });
  });

  it('R2: the message names the entered value for other durations over 120', () => {
    expect(check('r1', '11:00', 180).message).toBe(
      'Booking is too long: 180 minutes requested, maximum is 120 minutes.',
    );
  });

  it('R3: duration 0 -> INVALID_DURATION with the old message', () => {
    expect(check('r1', '11:00', 0)).toEqual({
      available: false,
      reasonCode: 'INVALID_DURATION',
      message: OLD_MESSAGE,
    });
  });

  it('R4: duration 120 -> available', () => {
    expect(check('r1', '11:00', 120)).toEqual({
      available: true,
      reasonCode: 'OK',
      message: 'Whitman Hall 101 is available for 11:00\u201313:00.',
    });
  });

  it('R5: an end after 24:00 keeps the old message', () => {
    expect(validateSlot({ start: 1380, duration: 61, now: NOW })).toEqual({
      available: false,
      reasonCode: 'INVALID_DURATION',
      message: OLD_MESSAGE,
    });
  });

  it('R6: a past start keeps the PAST_START message', () => {
    expect(check('r1', '07:00', 60)).toEqual({
      available: false,
      reasonCode: 'PAST_START',
      message: 'Start time must be after the current time.',
    });
  });

  it('R7: overlap, blocked room and touching intervals give the same results', () => {
    expect(check('r1', '12:30', 60)).toMatchObject({ available: false, reasonCode: 'OVERLAP' });
    expect(check('r3', '11:00', 60)).toMatchObject({ available: false, reasonCode: 'BLOCKED' });
    expect(check('r1', '14:00', 60)).toMatchObject({ available: true, reasonCode: 'OK' });
  });

  it('R8: a blocked room is still reported as BLOCKED for 121 minutes', () => {
    expect(check('r3', '11:00', 121)).toMatchObject({ available: false, reasonCode: 'BLOCKED' });
  });

  it('R10: start 23:30 with 150 minutes -> "too long" wins over the 24:00 rule', () => {
    expect(validateSlot({ start: 23 * 60 + 30, duration: 150, now: NOW })).toEqual({
      available: false,
      reasonCode: 'INVALID_DURATION',
      message: 'Booking is too long: 150 minutes requested, maximum is 120 minutes.',
    });
  });

  it('R9: bookings are deep-equal before and after a 121-minute check (AC5)', () => {
    const snapshot: Booking[] = structuredClone(sampleBookings);
    check('r1', '11:00', 121);
    expect(sampleBookings).toEqual(snapshot);
  });
});
