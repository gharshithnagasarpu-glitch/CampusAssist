import test from 'node:test';
import assert from 'node:assert/strict';
import { HOSPITAL_META, CLINIC_SESSIONS, DUTY_SESSIONS, filterClinicSessions, getActiveDutyNow } from '../react-app/src/data/clinicSchedule.js';

test('28 Dec hospital announcement provides 19 timed clinic visits including institute specialists', () => {
  assert.equal(CLINIC_SESSIONS.length, 19);
  assert.ok(CLINIC_SESSIONS.every(s => s.date >= '2026-12-29' && s.date <= '2027-01-02'));
  assert.deepEqual(CLINIC_SESSIONS.filter(s => s.specialtyId === 'psychiatry').map(s => [s.date,s.start,s.end]), [
    ['2026-12-29','17:00','19:30']
  ]);
  assert.deepEqual(CLINIC_SESSIONS.filter(s => s.specialtyId === 'dental').map(s => [s.date,s.start,s.end]), [
    ['2026-12-30','16:00','18:00'], ['2027-01-02','10:00','12:00']
  ]);
  assert.deepEqual(CLINIC_SESSIONS.filter(s => s.specialtyId === 'homeopathy').map(s => [s.date,s.doctor]), [
    ['2026-12-30','Dr. Gayathri Prasad'], ['2027-01-02','Dr. Lily Anal']
  ]);
  assert.match(HOSPITAL_META.noticeLabel, /28 Dec 2026–3 Jan 2027/);
  assert.match(HOSPITAL_META.bookingRule, /10:00 AM–5:30 PM/);
  assert.match(HOSPITAL_META.bookingRule, /9:00 AM–5:30 PM/);
  assert.match(HOSPITAL_META.bookingRule, /Psychiatry on 1 January without a time/);
  assert.match(HOSPITAL_META.bookingRule, /Thursday against 1 January \(Friday\) for both Psychiatry and Ophthalmology/);
  assert.equal(filterClinicSessions('upcoming', 'all', Date.parse('2027-01-03T00:00:00+05:30')).fellBackToFullWeek, true);
  assert.equal(filterClinicSessions('upcoming', 'all', Date.parse('2026-12-28T10:00:00+05:30')).sessions.length, 19);
});

test('duty roster reflects explicit cell timings, weekend coverage and overnight expiry', () => {
  assert.equal(DUTY_SESSIONS.length, 22);
  assert.ok(DUTY_SESSIONS.every(s => s.date >= '2026-12-28' && s.date <= '2027-01-03'));
  const monday = getActiveDutyNow(Date.parse('2026-12-28T10:00:00+05:30'));
  assert.deepEqual(monday.active.map(s=>s.doctors), ['Dr. Anil','Dr. Mallikarjun']);
  assert.ok(DUTY_SESSIONS.filter(s => s.date === '2027-01-03').every(s => s.role === 'Weekend duty' || s.role === 'Night emergency'));
  const overnight = getActiveDutyNow(Date.parse('2027-01-04T07:59:00+05:30'));
  assert.equal(overnight.active.length, 1);
  assert.equal(overnight.active[0].doctors, 'Dr. Shiva');
  const expired = getActiveDutyNow(Date.parse('2027-01-04T08:00:00+05:30'));
  assert.equal(expired.withinNoticeWindow, false);
  assert.equal(expired.active.length, 0);
});
