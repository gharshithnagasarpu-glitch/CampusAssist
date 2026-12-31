export const UPDATE_CATEGORIES = [
  { id: 'scholarships', label: 'Scholarships', sources: [
    ['IITH scholarships and fellowships', 'https://iith.ac.in/academics/scholarships/'],
  ] },
  { id: 'careers', label: 'Internships & Careers', sources: [
    ['IITH Office of Career Services', 'https://ocs.iith.ac.in/'],
  ] },
  { id: 'maintenance', label: 'Repair Work & Outages' },
  { id: 'academics', label: 'Academics', sources: [
    ['IITH academic calendar', 'https://iith.ac.in/academics/calendars-timetables/'],
  ] },
  { id: 'general', label: 'General Info' },
  { id: 'events', label: 'Events & Activities', sources: [
    ['Dean (Students) calendar', 'https://dost.iith.ac.in/events.html'],
    ['IIT Hyderabad events', 'https://iith.ac.in/events/'],
  ] },
];

function getCategory(update) {
  if (UPDATE_CATEGORIES.some(({ id }) => id === update.category)) return update.category;

  const topic = [update.title, update.tag, update.severity].filter(Boolean).join(' ');
  if (/\b(?:scholarships?|fellowships?|financial aid|fee waiver)\b/i.test(topic)) return 'scholarships';
  if (/\b(?:internships?|career opportunity|recruitment|job openings?|project associate|placement drive)\b/i.test(topic)) return 'careers';
  if (/\b(?:repair work|maintenance|downtime|outages?|power (?:interruptions?|shutdown)|network notice|traffic diversion)\b/i.test(topic)) return 'maintenance';
  if (/\b(?:academic calendar|course registration|financial registration|new course|certificate (?:course|program(?:me)?)|certification program(?:me)?|semester classes|seminar|colloquium|viva|thesis|doctoral review|research (?:talk|presentation|proposals?))\b/i.test(topic)) return 'academics';
  if (update.tag || /\b(?:event|fest(?:ival)?|workshop|competition|hackathon|coordinator applications)\b/i.test(topic)) return 'events';
  return 'general';
}

function getCareerWarning(update) {
  if (update.warning) return update.warning;

  const text = [update.title, update.summary].join(' ');
  if (/\b(?:upfront (?:fee|payment)|security deposit|pay (?:to apply|to secure)|guaranteed (?:placement|job|stipend)|mandatory.{0,35}(?:enrollment|registration|internship)|(?:send|share|reply with) (?:your )?(?:otp|password|aadhaar|bank details))\b/i.test(text)) {
    return 'The listing uses pressure tactics or asks for money or sensitive details. Confirm it with IITH Career Services before responding.';
  }

  if (update.sourceUrl) {
    const link = URL.parse(update.sourceUrl);
    if (link?.protocol !== 'https:' || link.username || link.password ||
        /^(?:bit\.ly|tinyurl\.com|t\.co|cutt\.ly|is\.gd|buff\.ly|rebrand\.ly)$/.test(link.hostname) ||
        /(?:^|\.)xn--/.test(link.hostname) ||
        (/iith/.test(link.hostname) && !/(?:^|\.)iith\.ac\.in$/.test(link.hostname))) {
      return 'The application link hides its destination or uses an unusual address. Confirm it with IITH Career Services before opening it.';
    }
  }

  return '';
}

export function groupCampusUpdates(notices, events, today) {
  const groups = UPDATE_CATEGORIES.map((category) => ({ ...category, updates: [] }));

  for (const update of [...notices, ...events]) {
    const isEvent = Boolean(update.tag && !update.severity);
    const end = update.endDate || (isEvent ? update.startDate : '');
    if (end && end < today) continue;

    const group = groups.find(({ id }) => id === getCategory(update));
    const warning = group.id === 'careers' ? getCareerWarning(update) : '';
    group.updates.push({ ...update, isEvent, warning, sourceUrl: warning ? undefined : update.sourceUrl });
  }

  for (const { updates } of groups) {
    updates.sort((a, b) => Number(Boolean(b.warning)) - Number(Boolean(a.warning)) ||
      a.startDate.localeCompare(b.startDate));
  }
  return groups;
}
