import assert from 'node:assert/strict';
import test from 'node:test';
import { CAMPUS_SERVICES, HOSTEL_BLOCKS, QUICK_EMERGENCY_CONTACTS, CLASSROOM_GUIDES } from '../react-app/src/data/iithData.js';
import { HOSPITAL_META } from '../react-app/src/data/clinicSchedule.js';
import { runOfflineTriage } from '../react-app/src/lib/triageEngine.js';
const service = id => CAMPUS_SERVICES.find(s => s.id === id);
const quick = id => QUICK_EMERGENCY_CONTACTS.find(s => s.id === id);
test('published clinic helpline and ambulance contacts are distinct', () => {
  assert.equal(service('hospital').phones[0].tel, HOSPITAL_META.phones.helpline.tel);
  assert.equal(service('ambulance').phones[0].tel, HOSPITAL_META.phones.blsAmbulance.tel);
  assert.equal(runOfflineTriage('fever').routes[0].phones[0].tel, 'tel:+918331036101');
  assert.equal(runOfflineTriage('chest pain').routes[0].phones[0].tel, 'tel:+918331036100');
  assert.equal(service('hospital').email, 'office.hospital@iith.ac.in');
});
test('electricity, hostel and counselling contacts do not cross-route', () => {
  for (const block of HOSTEL_BLOCKS) {
    assert.ok(!['tel:+918331036105','tel:+919440251740'].includes(block.electricalTel), block.name);
  }
  assert.ok(service('electrical').phones.some(p => p.tel === 'tel:+918331994063'));
  assert.equal(quick('em-electrical').tel, 'tel:+914023016798');
  assert.ok(!service('sunshine').phones.some(p => p.tel === 'tel:+918331994063'));
  assert.equal(service('sunshine').email, 'office.sunshine@campus.iith.ac.in');
});
test('official programme desks and computer centre office links are consistent', () => {
  assert.deepEqual(service('academic').phones.map(p => p.tel), [
    'tel:+914023596770','tel:+914023596767','tel:+914023596768'
  ]);
  for (const id of ['wifi','disha']) assert.equal(service(id).phones[0].tel, quick('em-it').tel);
  assert.equal(service('wifi').portalUrl, 'https://support.comp.iith.ac.in/');
  assert.equal(quick('em-fire').tel, service('fire').phones[0].tel);
});

test('UG registration and grade history migration points to DISHA/Pulse without replacing academic forms', () => {
  const guide = CLASSROOM_GUIDES.find(g => g.id === 'guide-disha');
  assert.equal(guide.officialUrl, 'https://pulse.iith.ac.in/');
  assert.equal(service('disha').portalUrl, guide.officialUrl);
  assert.ok(guide.steps.some(step => /every semester.*first.*AIMS to DISHA\/Pulse.*21 Dec 2026/.test(step)));
  assert.match(service('academic').summary, /UG course registration history and grades.*pulse\.iith\.ac\.in/);
  assert.equal(service('academic').portalUrl, 'https://www.iith.ac.in/academics/forms/');
  assert.equal(runOfflineTriage('cannot log into DISHA').routes[0].id, 'disha');
});

test('dated HCU fee and academic registration notices use Pulse and preserve original service links', () => {
  const pulse = CLASSROOM_GUIDES.find(g => g.id === 'guide-disha');
  const academic = CLASSROOM_GUIDES.find(g => g.id === 'guide-academic');
  assert.equal(pulse.officialUrl, 'https://pulse.iith.ac.in/');
  assert.match(service('hostel-general').summary, /Jan–May 2027.*Finance → Hostel and Mess Fee.*24 Dec 2026/);
  assert.match(service('mess-refund').ruleTip, /wait 1–2 working days; do not pay again/);
  assert.ok(pulse.steps.some(step => /Finance → Transaction History/.test(step)));
  assert.match(service('academic').summary, /2 Jan 2027, 5:00 PM IST/);
  for (const guide of [pulse, academic]) {
    assert.ok(guide.steps.some(step => /2 Jan 2027, 5:00 PM IST/.test(step)));
    assert.ok(!guide.steps.some(step => /28 Dec 2026 (at )?5:00 PM IST/.test(step)));
  }
  assert.ok(academic.steps.some(step => /not permitted after its add\/drop period/.test(step)));
  assert.equal(service('academic').portalUrl, 'https://www.iith.ac.in/academics/forms/');
  assert.equal(academic.secondaryUrl, 'https://www.iith.ac.in/academics/');
  assert.ok(runOfflineTriage('mess fee payment').routes.some(route => route.id === 'mess-refund'));
  assert.ok(runOfflineTriage('course registration').routes.some(route => route.id === 'academic'));
});

test('28 Dec HCU update adds dated UPI deadline, late fee and payment safety instructions', () => {
  const pulse = CLASSROOM_GUIDES.find(g => g.id === 'guide-disha');
  assert.equal(pulse.officialUrl, 'https://pulse.iith.ac.in/');
  assert.match(service('hostel-general').summary, /UPI is now enabled; payment deadline 31 Dec 2026/);
  assert.match(service('mess-refund').summary, /₹1,000 per day for the first 7 late days, then ₹10,000/);
  assert.match(service('mess-refund').ruleTip, /do not close or refresh/i);
  assert.ok(pulse.steps.some(step => /automatic redirect.*Finance → Transaction History.*wait 1–2 working days without paying again/.test(step)));
  assert.ok(pulse.steps.some(step => /Education loans.*29 Dec 2026.*transaction receipt in Pulse.*only hostel and mess charges/.test(step)));
  assert.ok(pulse.steps.some(step => /support ticket rather than individual emails/.test(step)));
  assert.ok(runOfflineTriage('mess fee payment').routes.some(route => route.id === 'mess-refund'));
});


test('29 Dec HCU, Accounts and UG notices distinguish fee portals and LA/CA reopening', () => {
  const pulse = CLASSROOM_GUIDES.find(g => g.id === 'guide-disha');
  const academic = CLASSROOM_GUIDES.find(g => g.id === 'guide-academic');
  assert.match(service('hostel-general').summary, /29 Dec HCU update.*transaction receipt in Pulse.*only hostel and mess charges/);
  assert.match(service('mess-refund').summary, /only hostel and mess charges in Pulse/);
  assert.ok(pulse.steps.some(step => /financial registration in AIMS.*30 Dec 2026/.test(step)));
  assert.ok(pulse.steps.some(step => /AIMS Loan Declaration Form.*full amount.*remaining balance.*ePay/.test(step)));
  assert.ok(pulse.steps.some(step => /Do not make a duplicate transfer/.test(step)));
  for (const guide of [pulse, academic]) {
    assert.ok(guide.steps.some(step => /B.Tech 2026 batch.*LA & CA.*1 Jan 2027 at 10:00 AM IST.*pre-registrations were cleared/.test(step)));
  }
});
