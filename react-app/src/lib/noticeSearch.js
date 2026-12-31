import { groupCampusUpdates } from './campusUpdates.js';

const topics = [
  [/\b(scholarships?|financial aid)\b/i, 'scholarships', /scholarship/i],
  [/\b(internships?|outlier|project associate)\b/i, 'careers', /internship|outlier|project associate/i],
  [/\b(fees?|tuition|financial registration)\b/i, 'fees', /fee payment|financial registration/i],
  [/\b(course registration|la & ca|la and ca|register for courses)\b/i, 'registration', /course registration|la & ca registration/i],
  [/\b(power (?:cut|shutdown|interruption)|network downtime|repair work|traffic diversion)\b/i, 'maintenance', /power|downtime|traffic diversion/i],
  [/\b(clinic schedule|hospital schedule|clinic timings)\b/i, 'health', /clinic schedule/i],
];

export function noticeIntent(query) {
  if (/\b(other campus|iit (?!hyderabad)|iiit|nit |bits |previous semester|last year)\b/i.test(query)) return null;
  const match = topics.find(([pattern]) => pattern.test(query));
  if (!match) return null;
  if (match[1] === 'fees' && !/deadline|when|due|last date|pay by|payment date|extension/i.test(query)) return null;
  return match[1];
}

export function searchNotices(query, notices, events, today) {
  const intent = noticeIntent(query);
  const topic = topics.find(([, id]) => id === intent);
  if (!topic) return [];
  const focus = query.match(/\b(adani|outlier|internship|project associate|tuition|hostel|mess|traffic|power|network|LA & CA)\b/i)?.[0].toLowerCase();
  const groups = groupCampusUpdates(notices, events, today);
  return groups.flatMap(group => group.updates).filter(item => {
    if (!topic[2].test(item.title)) return false;
    if (item.superseded || item.approved === false) return false;
    if (focus === 'tuition') return /financial registration/i.test(item.title);
    return !focus || item.title.toLowerCase().includes(focus);
  });
}
