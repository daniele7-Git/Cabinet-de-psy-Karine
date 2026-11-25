const assert = require('node:assert/strict');
const test = require('node:test');
const { agendaTimes, applyConsultationStatus, filterRowsByRange, normalizeWeekdays, periodRange, rowsForDate, summarizeConsultations } = require('./data-model.js');

test('filters consultations by the selected date and keeps agenda slots within weekday hours', () => {
  const rows = [{ date: '2026-11-25' }, { date: '2026-11-26' }];
  const times = agendaTimes();

  assert.deepEqual(rowsForDate(rows, '2026-11-26'), [rows[1]]);
  assert.equal(times[0], '07:00');
  assert.equal(times.at(-1), '21:40');
  assert.equal(times.includes('22:00'), false);
});

test('normalizes legacy weekday values to the keys used by the schedule', () => {
  assert.deepEqual(normalizeWeekdays(['L', 'Jeu', 'Zone C', 'Lun']), ['Lun', 'Jeu', 'ZoneC']);
});

test('calculates week and month ranges from the selected period', () => {
  const reference = new Date(2026, 10, 25, 12);
  assert.deepEqual(periodRange('Semaine dernière', reference), { start: '2026-11-16', end: '2026-11-22' });
  assert.deepEqual(periodRange('Novembre 2026', reference), { start: '2026-11-01', end: '2026-11-30' });
});

test('filters dated consultations and derives payment and attendance totals', () => {
  const rows = [
    { date: '2026-11-23', paid: true, place: 'cabinet' },
    { date: '2026-11-24', debt: 2, place: 'remote' },
    { date: '2026-11-16', paid: true, place: 'cabinet' }
  ];
  const inWeek = filterRowsByRange(rows, { start: '2026-11-23', end: '2026-11-29' });
  const summary = summarizeConsultations(inWeek, row => row.debt ? 60 : 50);

  assert.deepEqual(inWeek, rows.slice(0, 2));
  assert.equal(summary.settledTotal, 50);
  assert.equal(summary.supplementTotal, 120);
  assert.equal(summary.dueCount, 2);
  assert.equal(summary.honoredCount, 2);
  assert.equal(summary.remoteCount, 1);
});

test('changing payment and attendance status keeps dated records consistent', () => {
  const row = { date: '2026-11-25', place: 'remote', debt: 2 };

  applyConsultationStatus(row, 'payment', 'paid', true);
  assert.equal(row.paidAt, '2026-11-25');
  assert.equal(row.debt, 0);
  applyConsultationStatus(row, 'place', 'absent', true);
  assert.equal(row.paid, false);
  assert.equal(row.paidAt, undefined);
});

test('counts a settled consultation in its payment period when specified', () => {
  const rows = [{ date: '2026-11-16', paid: true, paidAt: '2026-11-24' }];
  const lastWeek = periodRange('Semaine dernière', new Date(2026, 10, 25, 12));
  const thisWeek = periodRange('Cette semaine', new Date(2026, 10, 25, 12));

  assert.equal(filterRowsByRange(rows, lastWeek, true).length, 0);
  assert.equal(filterRowsByRange(rows, thisWeek, true).length, 1);
});
