import assert from 'node:assert/strict';
import test from 'node:test';
import { runOfflineTriage } from '../react-app/src/lib/triageEngine.js';

// Representative reasons informed by CDC NHAMCS 2022 ED Table 9 and the
// IIT Hyderabad Hospital service directory. These are synthetic test inputs,
// not patient records or estimates of visit frequency at IITH.
const complaintGroups = {
  opd: [
    'fever', 'headache', 'nausea', 'vomiting', 'diarrhea', 'constipation', 'dizziness',
    'fatigue', 'cough', 'sore throat', 'nasal congestion', 'stomach pain', 'abdominal pain',
    'stomach cramps', 'acid reflux', 'heartburn', 'indigestion', 'bloating',
    'upset stomach', 'food poisoning', 'loose stools', 'body aches', 'chills',
    'sneezing', 'runny nose', 'blocked nose', 'mild nosebleed', 'minor cut', 'small cut',
    'cut my finger', 'bruised hand', 'finger injury', 'hand swelling', 'ankle sprain',
    'burning urination', 'painful urination', 'urinary frequency', 'uti',
    'poor appetite', 'feel weak', 'lightheaded', 'dehydration', 'feel unwell',
    'I am not feeling well', 'need a blood test', 'vaccination', 'prescription refill',
    'medical follow-up', 'medical checkup', 'diabetes check', 'blood pressure check',
    'high blood pressure', 'बुखार', 'सिर दर्द', 'పంటి నొప్పి లేదు, కడుపు నొప్పి',
    'తలనొప్పి', 'వాంతులు', 'କାଶ', 'காய்ச்சல்', 'ಜ್ವರ', 'പനി', 'জ্বর', 'બુખાર',
  ],
  dermatology: ['acne', 'pimples', 'itchy rash', 'eczema', 'psoriasis', 'itchy skin', 'skin rash', 'scalp itching', 'dandruff', 'hair loss', 'मुंहासे', 'మొటిమలు'],
  dental: ['toothache', 'tooth hurts', 'tooth pain', 'gum pain', 'bleeding gums', 'broken tooth', 'dental cavity', 'dental checkup', 'sensitive teeth', 'दांत में दर्द', 'పంటి నొప్పి'],
  ent: ['earache', 'ear pain', 'ear feels clogged', 'ringing in my ears', 'hearing loss', 'ear discharge', 'blocked ear', 'tinnitus', 'कान में दर्द', 'చెవి నొప్పి'],
  eyes: ['blurry vision', 'vision is blurry', 'eye irritation', 'itchy eyes', 'red eyes', 'dry eyes', 'watery eyes', 'eye checkup', 'ophthalmologist'],
  orthopaedics: ['knee pain', 'my knee hurts', 'shoulder pain', 'lower back pain', 'joint pain', 'ankle pain', 'wrist pain', 'neck stiffness', 'घुटने में दर्द', 'మోకాలి నొప్పి'],
  gynaecology: ['gynaecologist', 'gynecologist', 'period cramps', 'menstrual cramps', 'irregular periods', 'missed period', 'antenatal checkup', 'pregnancy checkup'],
  sunshine: ['panic attack', 'feeling anxious', 'anxiety support', 'depression support', 'exam stress', 'mental health support', 'campus counselling'],
  breathing: ['short of breath', 'shortness of breath', 'difficulty breathing', 'trouble breathing', 'breathlessness', 'breathing trouble', 'wheezing'],
  ambulance: [
    'severe difficulty breathing', 'struggling to breathe', 'cannot breathe', 'gasping for air',
    'chest pain', 'unconscious', 'not breathing', 'seizure', 'slurred speech',
    'face drooping', 'sudden vision loss', 'bleeding heavily', 'heavy bleeding',
    'bleeding will not stop', 'choking', 'electric shock', 'broken leg', 'coughing up blood with chest pain',
  ],
};

function routeProblem(query, expected) {
  const answer = runOfflineTriage(query);
  const top = answer.routes[0];
  if (answer.engine !== 'offline' || answer.needsAiAssist) return 'expected a local result';
  if (expected === 'ambulance' || expected === 'sunshine') {
    return top?.id === expected ? '' : 'first result should be ' + expected;
  }
  if (top?.id !== 'hospital') return 'first result should be hospital';
  if (expected === 'breathing') return top.title.startsWith('Breathing Difficulty') ? '' : 'expected the Duty Desk breathing route';
  if (answer.hasEmergency) return 'routine presentation should not receive an emergency label';
  if (expected === 'opd') return top.title.startsWith('General OPD') ? '' : 'expected the General OPD card';
  return top.specialties?.length === 1 && top.specialties[0].id === expected
    ? '' : 'expected the ' + expected + ' specialty';
}

function checkCases(cases) {
  const failures = [];
  for (const [query, expected] of cases) {
    const problem = routeProblem(query, expected);
    if (problem) failures.push(query + ': ' + problem);
  }
  assert.equal(failures.length, 0, failures.slice(0, 45).join('\n'));
}

test('base complaints have the expected first route', () => {
  checkCases(Object.entries(complaintGroups).flatMap(([expected, phrases]) =>
    phrases.map((phrase) => [phrase, expected])
  ));
});

test('at least 10,000 distinct wording variants keep the expected health route', () => {
  const openings = ['', 'IITH student: ', 'Student reports: ', 'Search: ', 'Please help: ',
    'Quick question: ', 'Campus query: ', 'Can someone guide me? ', 'Looking for help: ', 'IITH: '];
  const endings = ['', '?', '.', '!', ' — where should I go?', ' — who can I contact?',
    ' — please help', ' — at IITH', ' — on campus'];
  const cases = new Map();
  for (const [expected, phrases] of Object.entries(complaintGroups)) {
    for (const phrase of phrases) {
      for (const opening of openings) {
        for (const ending of endings) cases.set(opening + phrase + ending, expected);
      }
    }
  }
  assert.ok(cases.size >= 10_000);
  checkCases(cases);
  const baseCount = Object.values(complaintGroups).flat().length;
  console.log('Verified %d wording variants across %d base complaints.', cases.size, baseCount);
});

test('mixed concerns, negation, and unrelated searches keep their separate paths', () => {
  checkCases([
    ['nausea but no chest pain', 'opd'],
    ['no chest pain but severe difficulty breathing', 'ambulance'],
    ['toothache and my gums are bleeding', 'dental'],
    ['bleeding gums and heavy bleeding', 'ambulance'],
    ['headache without any nausea', 'opd'],
    ['acne, no chest pain and I cannot breathe', 'ambulance'],
  ]);
  const mixed = runOfflineTriage('itchy rash and hostel wifi is down');
  assert.ok(mixed.routes.some(({id}) => id === 'wifi'));
  assert.ok(mixed.routes.some(({specialties}) => specialties?.some(({id}) => id === 'dermatology')));
  for (const query of ['network congestion', 'this shirt fits', 'campus health insurance form', 'campus internet down']) {
    const result = runOfflineTriage(query);
    assert.equal(result.routes.some(({id}) => id === 'ambulance'), false, query);
  }
  assert.equal(runOfflineTriage('What is 1+1?').status,'out_of_scope');
});

test('the result highlights the actual health phrase that matched', () => {
  for (const [query, expectedId, phrase] of [
    ['I am having chest pain', 'ambulance', 'chest pain'],
    ['I am having Chest   Pain', 'ambulance', 'Chest   Pain'],
    ['chespain', 'ambulance', 'chespain'],
    ['chestpain', 'ambulance', 'chestpain'],
    ['no chest pain but severe difficulty breathing', 'ambulance', 'severe difficulty breathing'],
    ['no chespain but I have nausea', 'hospital', 'nausea'],
    ['nausea but no chest pain', 'hospital', 'nausea'],
    ['my toothache and my Wi-Fi is down', 'hospital', 'toothache'],
    ['I have acne', 'hospital', 'acne'],
  ]) {
    const result = runOfflineTriage(query);
    assert.equal(result.routes[0]?.id, expectedId, query);
    assert.equal(result.routes[0]?.matchedPhrase, phrase, query);
    assert.equal(result.needsAiAssist, false, query);
  }
});
