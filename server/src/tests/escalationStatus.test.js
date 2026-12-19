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

  test('returns ON_TRACK when fewer than 7 days have passed', () => {
    const complaint = {
      status: 'OPEN',
      currentLevel: 'LEVEL_1',
      createdAt: daysAgo(6),
      timeline: [],
    };

    const result = getEscalationStatus(complaint, today);

    expect(result).toEqual({
      code: 'ON_TRACK',
      label: 'On track',
      daysLeft: 1,
      overdueBy: 0,
    });
  });

  test('returns DUE_NOW when exactly 7 days have passed', () => {
    const complaint = {
      status: 'OPEN',
      currentLevel: 'LEVEL_1',
      createdAt: daysAgo(7),
      timeline: [],
    };

    const result = getEscalationStatus(complaint, today);

    expect(result).toEqual({
      code: 'DUE_NOW',
      label: 'Due today',
      daysLeft: 0,
      overdueBy: 0,
    });
  });

  test('returns OVERDUE when more than 7 days have passed', () => {
    const complaint = {
      status: 'OPEN',
      currentLevel: 'LEVEL_1',
      createdAt: daysAgo(9),
      timeline: [],
    };

    const result = getEscalationStatus(complaint, today);

    expect(result).toEqual({
      code: 'OVERDUE',
      label: 'Overdue',
      daysLeft: 0,
      overdueBy: 2,
    });
  });

  test('returns TOP_LEVEL when complaint reaches highest authority', () => {
    const complaint = {
      status: 'OPEN',
      currentLevel: 'TOP_LEVEL',
      createdAt: daysAgo(15),
      timeline: [],
    };

    const result = getEscalationStatus(complaint, today);

    expect(result).toEqual({
      code: 'TOP_LEVEL',
      label: 'Reached highest authority',
      daysLeft: null,
      overdueBy: 0,
    });
  });

  test('returns RESOLVED regardless of how old the complaint is', () => {
    const complaint = {
      status: 'RESOLVED',
      currentLevel: 'LEVEL_1',
      createdAt: daysAgo(20),
      timeline: [],
    };

    const result = getEscalationStatus(complaint, today);

    expect(result).toEqual({
      code: 'RESOLVED',
      label: 'Resolved',
      daysLeft: null,
      overdueBy: 0,
    });
  });

  test('resets the SLA clock after a recorded follow-up', () => {
    const complaint = {
      status: 'OPEN',
      currentLevel: 'LEVEL_1',
      createdAt: daysAgo(20),
      timeline: [
        {
          type: 'FOLLOW_UP',
          createdAt: daysAgo(2),
        },
      ],
    };

    const result = getEscalationStatus(complaint, today);

    expect(result).toEqual({
      code: 'ON_TRACK',
      label: 'On track',
      daysLeft: 5,
      overdueBy: 0,
    });
  });

  test('uses a fixed 7-day SLA', () => {
    expect(SLA_DAYS).toBe(7);
  });
});