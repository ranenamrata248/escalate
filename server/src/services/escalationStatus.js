const SLA_DAYS = 7;

function toUtcDay(value, fieldName) {
  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new TypeError(`Invalid date supplied for ${fieldName}`);
  }

  return Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate()
  );
}

function getEscalationStatus(complaint, today = new Date()) {
  if (!complaint || typeof complaint !== 'object') {
    throw new TypeError('A valid complaint object is required');
  }

  // Resolved complaints never escalate further.
  if (
    String(complaint.status || '').toUpperCase() === 'RESOLVED' ||
    complaint.resolved === true
  ) {
    return {
      code: 'RESOLVED',
      label: 'Resolved',
      daysLeft: null,
      overdueBy: 0,
    };
  }

  // Highest escalation level takes priority over the SLA countdown.
  if (
    String(complaint.currentLevel || '').toUpperCase() === 'TOP_LEVEL' ||
    complaint.isTopLevel === true
  ) {
    return {
      code: 'TOP_LEVEL',
      label: 'Reached highest authority',
      daysLeft: null,
      overdueBy: 0,
    };
  }

  const filedDate = toUtcDay(complaint.createdAt, 'createdAt');
  const currentDate = toUtcDay(today, 'today');

  // A valid follow-up or escalation restarts the SLA clock.
  let slaStartDate = filedDate;

  if (Array.isArray(complaint.timeline)) {
    for (const event of complaint.timeline) {
      const eventType = String(event?.type || '')
        .toUpperCase()
        .replace(/[\s-]+/g, '_');

      const resetsSla = [
        'FOLLOW_UP',
        'ESCALATE',
        'ESCALATION',
        'ESCALATED',
      ].includes(eventType);

      if (!resetsSla || !event.createdAt) {
        continue;
      }

      const eventDate = toUtcDay(event.createdAt, 'timeline event');

      if (eventDate <= currentDate && eventDate > slaStartDate) {
        slaStartDate = eventDate;
      }
    }
  }

  const daysElapsed = Math.max(
    0,
    Math.floor((currentDate - slaStartDate) / 86400000)
  );

  if (daysElapsed < SLA_DAYS) {
    return {
      code: 'ON_TRACK',
      label: 'On track',
      daysLeft: SLA_DAYS - daysElapsed,
      overdueBy: 0,
    };
  }

  if (daysElapsed === SLA_DAYS) {
    return {
      code: 'DUE_NOW',
      label: 'Due today',
      daysLeft: 0,
      overdueBy: 0,
    };
  }

  return {
    code: 'OVERDUE',
    label: 'Overdue',
    daysLeft: 0,
    overdueBy: daysElapsed - SLA_DAYS,
  };
}

module.exports = {
  getEscalationStatus,
  SLA_DAYS,
};