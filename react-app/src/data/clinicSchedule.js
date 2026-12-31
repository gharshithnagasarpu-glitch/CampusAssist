// IITH Hospital Office institute-wide announcement, issued 28 Dec 2026, for 28 Dec 2026–3 Jan 2027.

export const HOSPITAL_META = {
  opdHours: 'Mon–Fri 8:00 AM–8:00 PM · Sat 8:00 AM–2:00 PM (Closed Sun & Institute Holidays)',
  emergencyHours: 'Emergency & Casualty open 24/7',
  bookingRule:
    'Specialist clinics require an IITH Medical Officer referral and advance booking. Call 8331036233. The 28 Dec notice lists 10:00 AM–5:30 PM for this week; the official schedule page lists 9:00 AM–5:30 PM. Confirm with the booking desk. Bring your medical book and notify the hospital if you need to cancel. The notice lists Psychiatry on 1 January without a time and lists Thursday against 1 January (Friday) for both Psychiatry and Ophthalmology. Confirm these visits directly before travelling; the Ophthalmology time is as published.',
  noticeLabel: 'IITH Hospital weekly roster (28 Dec 2026–3 Jan 2027; notice issued 28 Dec)',
  clinicDateLabel: 'Dec 29–Jan 2',
  dutyDateLabel: 'Dec 28–Jan 3',
  dutyStartDate: '2026-12-28',
  dutyEndNextMorning: '2027-01-04',
  scheduleUrl: 'https://hospital.iith.ac.in/schedule/',
  portalUrl: 'https://hospital.iith.ac.in/',
  guidelinesUrl: 'https://hospital.iith.ac.in/general-guidelines/',
  phones: {
    helpline: { label: 'Hospital Helpline 24/7', number: '8331036101', tel: 'tel:+918331036101' },
    booking: { label: 'Speciality Booking', number: '8331036233', tel: 'tel:+918331036233' },
    blsAmbulance: { label: 'BLS Ambulance 24/7', number: '8331036100', tel: 'tel:+918331036100' },
    icuAmbulance: { label: 'ICU Ambulance 24/7', number: '8179186827', tel: 'tel:+918179186827' },
    hostelAmbulance: { label: 'Hostel Ambulance', number: '9440251740', tel: 'tel:+919440251740' },
    dispensary: { label: 'Dispensary Landline', number: '040-2301 6826', tel: 'tel:04023016826' },
  },
};

export const CLINIC_SPECIALTIES = [
  { id: 'medicine', label: 'General Medicine', terms: ['general physician', 'general practitioner', 'family doctor', 'internal medicine', 'internist', 'జనరల్ ఫిజీషియన్', 'जनरल फिजिशियन'] },
  { id: 'dermatology', label: 'Dermatology', terms: ['dermatologist', 'dermotology', 'dermotologist', 'dermatologyst', 'dermatolgist', 'derma doctor', 'skin doctor', 'skin specialist', 'skin clinic', 'charma doctor', 'acne', 'pimple', 'pimples', 'eczema', 'psoriasis', 'skin rash', 'itchy rash', 'itchy skin', 'scalp itching', 'dandruff', 'hair loss', 'त्वचा विशेषज्ञ', 'स्किन डॉक्टर', 'मुंहासे', 'मुँहासे', 'చర్మ వైద్యుడు', 'చర్మ వైద్యులను', 'స్కిన్ డాక్టర్', 'మొటిమలు'] },
  { id: 'dental', label: 'Dental', terms: ['dentist', 'dentst', 'dentis', 'dental surgeon', 'dental clinic', 'toothache', 'tooth ache', 'tooth pain', 'tooth hurts', 'gum pain', 'bleeding gums', 'gums are bleeding', 'gum bleeding', 'broken tooth', 'dental cavity', 'dental checkup', 'sensitive teeth', 'दांत में दर्द', 'दाँत में दर्द', 'పంటి నొప్పి', 'tooth doctor', 'teeth doctor', 'दंत चिकित्सक', 'दांत का डॉक्टर', 'దంత వైద్యుడు', 'డెంటిస్ట్'] },
  { id: 'psychiatry', label: 'Psychiatry', terms: ['psychiatrist', 'psychaitrist', 'psycatrist', 'psychiatric clinic', 'mental health doctor', 'मनोचिकित्सक', 'సైకియాట్రిస్ట్'] },
  { id: 'paediatrics', label: 'Paediatrics', terms: ['paediatric', 'paediatrician', 'pediatric', 'pediatrics', 'pediatrician', 'child doctor', 'children doctor', 'child specialist', 'baby doctor', 'बाल रोग विशेषज्ञ', 'बच्चों का डॉक्टर', 'పిల్లల డాక్టర్'] },
  { id: 'ent', label: 'ENT', terms: ['e n t', 'otolaryngologist', 'otolaryngology', 'ear nose and throat', 'ear nose throat', 'ear doctor', 'earache', 'ear pain', 'ear hurts', 'ear feels clogged', 'blocked ear', 'ear discharge', 'tinnitus', 'ringing in my ears', 'hearing loss', 'कान में दर्द', 'చెవి నొప్పి', 'ear specialist', 'throat doctor', 'ईएनटी', 'ఈఎన్‌టీ'] },
  { id: 'orthopaedics', label: 'Orthopaedics', terms: ['orthopaedic', 'orthopaedist', 'orthopedics', 'orthopedic', 'orthopedist', 'ortho', 'ortho doctor', 'bone doctor', 'bone specialist', 'joint specialist', 'knee pain', 'shoulder pain', 'shoulder hurts', 'lower back pain', 'lower back hurts', 'joint pain', 'ankle pain', 'wrist pain', 'neck stiffness', 'हड्डी का डॉक्टर', 'ఎముకల డాక్టర్'] },
  { id: 'eyes', label: 'Ophthalmology', terms: ['ophthalmologist', 'opthalmologist', 'opthalmology', 'eye doctor', 'eye specialist', 'eye clinic', 'blurry vision', 'blurred vision', 'vision is blurry', 'eye irritation', 'itchy eyes', 'red eyes', 'dry eyes', 'watery eyes', 'eye checkup', 'नेत्र विशेषज्ञ', 'आंख का डॉक्टर', 'కంటి డాక్టర్'] },
  { id: 'gynaecology', label: 'Gynaecology', terms: ['gynaecologist', 'gynecology', 'gynecologist', 'gynocologist', 'gyneacologist', 'gynae', 'ob gyn', 'ob-gyn', 'obstetrician', 'period cramps', 'menstrual cramps', 'irregular periods', 'missed period', 'antenatal checkup', 'pregnancy checkup', 'स्त्री रोग विशेषज्ञ', 'గైనకాలజిస్ట్'] },
  { id: 'pulmonology', label: 'Pulmonology', terms: ['pulmonologist', 'pulmanologist', 'lung doctor', 'lung specialist', 'chest specialist', 'respiratory specialist', 'फेफड़ों का डॉक्टर', 'ఊపిరితిత్తుల డాక్టర్'] },
  { id: 'homeopathy', label: 'Homeopathy', terms: ['homoeopathy', 'homeopath', 'homoeopath', 'homeopathic doctor', 'होम्योपैथी', 'హోమియోపతి'] },
  { id: 'radiology', label: 'Radiology', terms: ['radiologist', 'radioligist', 'radiology appointment', 'ultrasound appointment', 'sonography appointment', 'रेडियोलॉजिस्ट', 'రేడియాలజిస్ట్'] },
];

export const SPECIALTY_FILTERS = [
  { id: 'all', label: 'All' },
  ...CLINIC_SPECIALTIES.map(({ id, label }) => ({ id, label })),
];

export const CLINIC_SESSIONS = [
  { date: '2026-12-29', start: '09:00', end: '11:00', specialtyId: 'dermatology', specialty: 'Dermatology', doctor: 'Dr. Neha' },
  { date: '2026-12-29', start: '15:00', end: '17:00', specialtyId: 'medicine', specialty: 'General Medicine', doctor: 'Dr. Alfia Rachel' },
  { date: '2026-12-29', start: '17:00', end: '19:30', specialtyId: 'psychiatry', specialty: 'Psychiatry', doctor: 'Dr. Vijay Kumar B' },
  { date: '2026-12-30', start: '10:00', end: '12:00', specialtyId: 'gynaecology', specialty: 'Gynaecology', doctor: 'Dr. Shabnam' },
  { date: '2026-12-30', start: '10:00', end: '12:00', specialtyId: 'radiology', specialty: 'Radiology', doctor: 'Dr. Sushma' },
  { date: '2026-12-30', start: '10:00', end: '14:30', specialtyId: 'homeopathy', specialty: 'Homeopathy', doctor: 'Dr. Gayathri Prasad' },
  { date: '2026-12-30', start: '15:00', end: '17:00', specialtyId: 'dermatology', specialty: 'Dermatology', doctor: 'Dr. Neha' },
  { date: '2026-12-30', start: '15:00', end: '17:00', specialtyId: 'medicine', specialty: 'General Medicine', doctor: 'Dr. Alfia Rachel' },
  { date: '2026-12-30', start: '16:00', end: '18:00', specialtyId: 'dental', specialty: 'Dental', doctor: 'Dr. Balaji Rathod' },
  { date: '2026-12-31', start: '15:00', end: '17:00', specialtyId: 'medicine', specialty: 'General Medicine', doctor: 'Dr. Alfia Rachel' },
  { date: '2026-12-31', start: '16:00', end: '18:00', specialtyId: 'ent', specialty: 'ENT', doctor: 'Dr. P. Suresh Kumar' },
  { date: '2027-01-01', start: '08:00', end: '16:00', specialtyId: 'paediatrics', specialty: 'Paediatrics', doctor: 'Dr. Sonia Madhav Naik' },
  { date: '2027-01-01', start: '14:00', end: '16:00', specialtyId: 'eyes', specialty: 'Ophthalmology', doctor: 'Dr. Vasantha' },
  { date: '2027-01-01', start: '15:00', end: '17:00', specialtyId: 'dermatology', specialty: 'Dermatology', doctor: 'Dr. Neha' },
  { date: '2027-01-01', start: '16:00', end: '18:00', specialtyId: 'orthopaedics', specialty: 'Orthopaedics', doctor: 'Dr. Babul Reddy' },
  { date: '2027-01-02', start: '09:30', end: '11:30', specialtyId: 'medicine', specialty: 'General Medicine', doctor: 'Dr. Alfia Rachel' },
  { date: '2027-01-02', start: '10:00', end: '12:00', specialtyId: 'dental', specialty: 'Dental', doctor: 'Dr. Balaji Rathod' },
  { date: '2027-01-02', start: '10:00', end: '14:30', specialtyId: 'homeopathy', specialty: 'Homeopathy', doctor: 'Dr. Lily Anal' },
  { date: '2027-01-02', start: '15:00', end: '17:00', specialtyId: 'paediatrics', specialty: 'Paediatrics', doctor: 'Dr. Chakrapani' },
];

export const DUTY_SESSIONS = [
  { date: '2026-12-28', start: '09:00', end: '17:30', overnight: false, role: 'General OPD', doctors: 'Dr. Anil' },
  { date: '2026-12-28', start: '08:00', end: '20:00', overnight: false, role: 'Casualty', doctors: 'Dr. Mallikarjun' },
  { date: '2026-12-28', start: '20:00', end: '08:00', overnight: true, role: 'Night emergency', doctors: 'Dr. Arun' },
  { date: '2026-12-29', start: '09:00', end: '17:30', overnight: false, role: 'General OPD', doctors: 'Dr. Anil' },
  { date: '2026-12-29', start: '08:00', end: '20:00', overnight: false, role: 'Casualty', doctors: 'Dr. Prashanth' },
  { date: '2026-12-29', start: '20:00', end: '08:00', overnight: true, role: 'Night emergency', doctors: 'Dr. Shiva' },
  { date: '2026-12-30', start: '09:00', end: '17:30', overnight: false, role: 'General OPD', doctors: 'Dr. Anil' },
  { date: '2026-12-30', start: '08:00', end: '20:00', overnight: false, role: 'Casualty', doctors: 'Dr. Arun' },
  { date: '2026-12-30', start: '20:00', end: '08:00', overnight: true, role: 'Night emergency', doctors: 'Dr. Prashanth' },
  { date: '2026-12-31', start: '08:00', end: '16:00', overnight: false, role: 'Casualty', doctors: 'Dr. Shiva' },
  { date: '2026-12-31', start: '14:00', end: '20:00', overnight: false, role: 'Casualty', doctors: 'Dr. Arun' },
  { date: '2026-12-31', start: '20:00', end: '08:00', overnight: true, role: 'Night emergency', doctors: 'Dr. Anil' },
  { date: '2027-01-01', start: '08:00', end: '12:00', overnight: false, role: 'OPD', doctors: 'Dr. Sonia' },
  { date: '2027-01-01', start: '10:00', end: '18:00', overnight: false, role: 'General OPD', doctors: 'Dr. Raja' },
  { date: '2027-01-01', start: '12:00', end: '20:00', overnight: false, role: 'Casualty', doctors: 'Dr. Prashanth' },
  { date: '2027-01-01', start: '20:00', end: '08:00', overnight: true, role: 'Night emergency', doctors: 'Dr. Mallikarjun' },
  { date: '2027-01-02', start: '08:00', end: '14:00', overnight: false, role: 'Weekend duty', doctors: 'Dr. Prashanth' },
  { date: '2027-01-02', start: '14:00', end: '20:00', overnight: false, role: 'Weekend duty', doctors: 'Dr. Shiva' },
  { date: '2027-01-02', start: '20:00', end: '08:00', overnight: true, role: 'Night emergency', doctors: 'Dr. Arun' },
  { date: '2027-01-03', start: '08:00', end: '14:00', overnight: false, role: 'Weekend duty', doctors: 'Dr. Prashanth' },
  { date: '2027-01-03', start: '14:00', end: '20:00', overnight: false, role: 'Weekend duty', doctors: 'Dr. Mallikarjun' },
  { date: '2027-01-03', start: '20:00', end: '08:00', overnight: true, role: 'Night emergency', doctors: 'Dr. Shiva' },
];

function toIstEpochMs(dateIso, hhmm, addDays = 0) {
  const [y, m, d] = dateIso.split('-').map(Number);
  const [hh, mm] = hhmm.split(':').map(Number);
  // Build UTC timestamp corresponding to IST (UTC+05:30)
  const utcMs = Date.UTC(y, m - 1, d + addDays, hh - 5, mm - 30, 0);
  return utcMs;
}

export function getIstNowParts(nowMs = Date.now()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = Object.fromEntries(
    formatter.formatToParts(new Date(nowMs)).map((p) => [p.type, p.value])
  );
  const hour = parts.hour === '24' ? '00' : parts.hour;
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${hour}:${parts.minute}`,
    nowMs,
  };
}

export function formatTime12h(hhmm) {
  if (!hhmm || !hhmm.includes(':')) return hhmm || '';
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr} ${period}`;
}

export function formatTimeRange12h(start, end, overnight = false) {
  const base = `${formatTime12h(start)} – ${formatTime12h(end)}`;
  return overnight ? `${base} (next day)` : base;
}

export function formatSessionDayLabel(dateIso) {
  if (!dateIso) return '';
  const [y, m, d] = dateIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return dt.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function getActiveDutyNow(nowMs = Date.now()) {
  const active = DUTY_SESSIONS.filter((shift) => {
    const startMs = toIstEpochMs(shift.date, shift.start, 0);
    const endMs = toIstEpochMs(shift.date, shift.end, shift.overnight ? 1 : 0);
    return nowMs >= startMs && nowMs < endMs;
  });
  return {
    active,
    ist: getIstNowParts(nowMs),
    withinNoticeWindow:
      nowMs >= toIstEpochMs(HOSPITAL_META.dutyStartDate, '00:00', 0) &&
      nowMs < toIstEpochMs(HOSPITAL_META.dutyEndNextMorning, '08:00', 0),
  };
}

export function filterClinicSessions(mode = 'upcoming', specialtyId = 'all', nowMs = Date.now()) {
  const { date: istToday } = getIstNowParts(nowMs);
  const bySpecialty = CLINIC_SESSIONS.filter(
    (s) => specialtyId === 'all' || s.specialtyId === specialtyId
  );

  if (mode === 'all') {
    return { sessions: bySpecialty, fellBackToFullWeek: false };
  }

  if (mode === 'today') {
    const todayMatches = bySpecialty.filter((s) => s.date === istToday);
    if (todayMatches.length > 0) {
      return { sessions: todayMatches, fellBackToFullWeek: false };
    }
    return { sessions: bySpecialty, fellBackToFullWeek: true };
  }

  // 'upcoming' mode: sessions whose end time > now (IST)
  const upcoming = bySpecialty.filter((s) => toIstEpochMs(s.date, s.end, 0) > nowMs);
  if (upcoming.length > 0) {
    return { sessions: upcoming, fellBackToFullWeek: false };
  }
  return { sessions: bySpecialty, fellBackToFullWeek: true };
}
