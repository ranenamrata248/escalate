
const {
  getEscalationStatus,
  SLA_DAYS,
} = require('../services/escalationStatus');

describe('getEscalationStatus', () => {
  const today = new Date('2026-12-19T12:00:00.000Z');

  function daysAgo(days) {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - days);
    return date;
  }

  const baseComplaint = {
    status: 'OPEN',
    currentLevel: 'LEVEL_1',
    createdAt: daysAgo(6),
    timeline: [],
  };

  test('returns ON_TRACK when fewer than 7 days have passed', () => {
    expect(getEscalationStatus(baseComplaint, today)).toEqual({
      code: 'ON_TRACK',
      label: 'On track',
      daysLeft: 1,
      overdueBy: 0,
    });
  });

  test('returns DUE_NOW when exactly 7 days have passed', () => {
    expect(getEscalationStatus({
      ...baseComplaint,
      createdAt: daysAgo(7),
    }, today).code).toBe('DUE_NOW');
  });

  test('returns OVERDUE when more than 7 days have passed', () => {
    expect(getEscalationStatus({
      ...baseComplaint,
      createdAt: daysAgo(9),
    }, today).overdueBy).toBe(2);
  });

  test('returns TOP_LEVEL when complaint reaches highest authority', () => {
    expect(getEscalationStatus({
      ...baseComplaint,
      currentLevel: 'TOP_LEVEL',
    }, today).code).toBe('TOP_LEVEL');
  });

  test('returns RESOLVED for resolved complaints', () => {
    expect(getEscalationStatus({
      ...baseComplaint,
      status: 'RESOLVED',
    }, today).code).toBe('RESOLVED');
  });

  test('resets SLA after follow-up', () => {
    expect(getEscalationStatus({
      ...baseComplaint,
      createdAt: daysAgo(20),
      timeline: [{ type: 'FOLLOW_UP', createdAt: daysAgo(2) }],
    }, today).daysLeft).toBe(5);
  });

  test('uses a fixed 7-day SLA', () => {
    expect(SLA_DAYS).toBe(7);
  });

  test('rejects a missing complaint', () => {
    expect(() => getEscalationStatus(null, today))
      .toThrow('A valid complaint object is required');
  });

  test('rejects a non-object complaint', () => {
    expect(() => getEscalationStatus('invalid', today))
      .toThrow(TypeError);
  });

  test('recognizes the resolved boolean flag', () => {
    expect(getEscalationStatus({
      ...baseComplaint,
      resolved: true,
    }, today).code).toBe('RESOLVED');
  });

  test('recognizes the top-level boolean flag', () => {
    expect(getEscalationStatus({
      ...baseComplaint,
      isTopLevel: true,
    }, today).code).toBe('TOP_LEVEL');
  });

  test('ignores a missing or non-array timeline', () => {
    expect(getEscalationStatus({
      ...baseComplaint,
      timeline: null,
    }, today).code).toBe('ON_TRACK');
  });

  test('ignores follow-ups without dates', () => {
    expect(getEscalationStatus({
      ...baseComplaint,
      createdAt: daysAgo(10),
      timeline: [{ type: 'FOLLOW_UP' }],
    }, today).code).toBe('OVERDUE');
  });

  test('ignores future follow-up dates', () => {
    expect(getEscalationStatus({
      ...baseComplaint,
      createdAt: daysAgo(10),
      timeline: [{
        type: 'FOLLOW_UP',
        createdAt: new Date('2026-12-25T12:00:00Z'),
      }],
    }, today).code).toBe('OVERDUE');
  });

  test('accepts escalation event types and normalizes separators', () => {
    const result = getEscalationStatus({
      ...baseComplaint,
      createdAt: daysAgo(20),
      timeline: [{
        type: 'escalation',
        createdAt: daysAgo(2),
      }],
    }, today);

    expect(result.code).toBe('ON_TRACK');
    expect(result.daysLeft).toBe(5);
  });

  test('rejects an invalid complaint creation date', () => {
    expect(() => getEscalationStatus({
      ...baseComplaint,
      createdAt: 'not-a-date',
    }, today)).toThrow(TypeError);
  });

  test('rejects an invalid current date', () => {
    expect(() => getEscalationStatus(
      baseComplaint,
      'not-a-date'
    )).toThrow(TypeError);
  });
});
