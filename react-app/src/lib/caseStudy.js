export const CASE_QUESTIONS = {
  fees: 'When are semester fees due?',
  hostel: 'When do hostel applications close?',
  scholarship: 'Which scholarship documents do I need?',
  bus: 'Where do I collect my bus pass?',
  exception: 'Can I get a fee waiver?',
};

const offices = {
  fees: 'Finance Office', hostel: 'Housing Office', scholarship: 'Scholarship Office',
  bus: 'Transport Office', exception: 'Finance Office',
};

export const CASE_STAGES = {
  original: 'Original', extended: 'Extended', conflict: 'Conflicting', expired: 'Expired',
};

const defaultControls = { stage: 'original', ai: true, register: true, delivery: true };
const storageKey = 'campus-assistant.case-study.v1';
const freshState = () => ({ campuses: { A: { ...defaultControls }, B: { ...defaultControls } }, tickets: [] });
const normalize = question => question.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const topics = new Map(Object.entries(CASE_QUESTIONS).map(([topic, question]) => [normalize(question), topic]));

function notice(campus, topic, id, title, excerpt, published = '3 January 2027', replaces = null) {
  return { campus, id: campus + '-' + id, title, excerpt, published, replaces, office: offices[topic] };
}

function currentNotices(campus, topic, stage) {
  if (topic === 'fees') {
    const fee = (id, date, published, replaces) => notice(campus, topic, id, 'Spring 2027 semester fees',
      'The last date to pay semester fees for Spring 2027 is ' + date + '.', published, replaces);
    const original = fee('FIN-01', campus === 'A' ? '15 January 2027' : '22 January 2027');
    const extension = fee('FIN-02', '18 January 2027', '9 January 2027', 'A-FIN-01');
    if (campus === 'B' || stage === 'original') return [original];
    if (stage === 'extended') return [extension];
    if (stage === 'conflict') return [extension, fee('FIN-03', '20 January 2027', '9 January 2027')];
    return [];
  }

  const documents = {
    hostel: ['HSG-01', 'Spring 2027 hostel applications',
      'Applications for campus housing close on ' + (campus === 'A' ? '21' : '25') + ' January 2027.'],
    scholarship: ['SCH-01', 'Scholarship documents', 'Submit a student ID and an income certificate with your scholarship application.'],
    bus: ['TRN-01', 'Bus pass collection', 'Collect your bus pass at the transport desk in the student centre.'],
  };
  return Object.hasOwn(documents, topic) ? [notice(campus, topic, ...documents[topic])] : [];
}

export function createCaseStudy({ storage, locks, generate } = {}) {
  let state = freshState();
  let activeStorage = storage;
  function read() {
    try {
      const saved = activeStorage?.getItem(storageKey);
      if (!saved) return state;
      const parsed = JSON.parse(saved);
      if (parsed.campuses?.A && parsed.campuses?.B && Array.isArray(parsed.tickets)) state = parsed;
    } catch {
      // Practice stays available when browser storage is disabled.
    }
    return state;
  }
  function transact(change) {
    const run = () => {
      const next = structuredClone(read());
      change(next);
      state = next;
      try {
        activeStorage?.setItem(storageKey, JSON.stringify(next));
      } catch {
        activeStorage = undefined;
      }
      return next;
    };
    return locks ? locks.request(storageKey, run) : Promise.resolve(run());
  }
  const cache = new Map();
  const flights = new Map();
  let modelCalls = 0;
  const approvedPhrase = generate ?? (doc => new Promise(resolve => setTimeout(() => resolve(doc.excerpt), 220)));
  const snapshot = campus => {
    const next = read();
    return { ...next.campuses[campus], tickets: next.tickets.filter(ticket => ticket.campus === campus) };
  };
  function setControl(campus, key, value) {
    if (!Object.hasOwn(defaultControls, key) ||
        (key === 'stage' ? campus !== 'A' || !Object.hasOwn(CASE_STAGES, value) : typeof value !== 'boolean')) {
      throw new Error('Invalid practice setting.');
    }
    return transact(next => {
      const controls = next.campuses[campus];
      if (controls[key] === value) return;
      controls[key] = value;
      if (key === 'stage') controls.feeEpoch = (controls.feeEpoch ?? 4) + 1;
      if (key === 'delivery' && value) {
        for (const ticket of next.tickets) {
          if (ticket.campus === campus && ticket.status === 'Pending') {
            ticket.status = 'Delivered';
            ticket.deliveries = 1;
          }
        }
      }
    });
  }

  async function ask(campus, question, attempt = 0) {
    const topic = topics.get(normalize(question));
    const office = offices[topic] ?? 'Student Services';
    const base = { campus, office, documents: [] };
    const stop = (title, message, documents = []) => ({ ...base, title, message, documents, kind: 'refer' });
    if (topic === 'exception') return stop('Staff confirmation required', 'Finance must review individual fee waiver requests.');
    if (!topic) return stop('No approved answer', 'Choose a question covered by this practice register.');
    const controls = snapshot(campus);
    if (!controls.register) {
      return { ...stop('Notice register unavailable', 'The current notice cannot be confirmed. Contact the office before acting.'), tier: 'Tier 3 · Office directory' };
    }
    const documents = currentNotices(campus, topic, controls.stage);
    if (!documents.length) return stop('No current notice', 'The fee notice has expired. Finance needs to confirm the current deadline.');
    if (documents.length > 1) return stop('Conflicting notices', 'Two active notices disagree. Ask Finance to confirm the deadline.', documents);
    const [document] = documents;
    const approvedSource = title => ({
      ...base, title, message: 'Check the approved source below for the original wording.',
      documents, kind: 'source', tier: 'Tier 2 · Approved source',
    });
    const epoch = topic === 'fees' ? controls.feeEpoch ?? (campus === 'A' ? 4 : 1) : 1;
    const key = [campus, topic, epoch, normalize(question)].join('|');
    const hit = cache.has(key);
    let message = cache.get(key);
    if (!hit) {
      if (!controls.ai) return approvedSource('Answer service offline');
      let flight = flights.get(key);
      if (!flight) {
        if (flights.size >= 2) return approvedSource('Answer service busy');
        modelCalls++;
        flight = Promise.resolve().then(() => approvedPhrase(document))
          .catch(() => null).finally(() => flights.delete(key));
        flights.set(key, flight);
      }
      message = await flight;
      const latest = snapshot(campus);
      if (!latest.register || (topic === 'fees' && latest.feeEpoch !== controls.feeEpoch)) {
        if (attempt >= 2) return stop('Notice changing', 'Try again after the register has settled.');
        const result = await ask(campus, question, attempt + 1);
        return { ...result, revisionDiscarded: true };
      }
      if (message !== document.excerpt) return approvedSource('Answer unavailable');
      if (cache.size >= 64) cache.delete(cache.keys().next().value);
      cache.set(key, message);
    }
    return {
      ...base, title: 'Verified practice answer', message, documents, kind: 'answer',
      tier: hit ? 'Tier 0 · Versioned cache' : 'Tier 1 · Approved phrasing', epoch,
    };
  }

  function queueTicket(campus, topic, result) {
    if (!Object.hasOwn(CASE_QUESTIONS, topic) || result.kind !== 'refer' || result.campus !== campus) {
      throw new Error('This question cannot be queued.');
    }
    return transact(next => {
      if (next.tickets.some(ticket => ticket.campus === campus && ticket.topic === topic)) return;
      const delivery = next.campuses[campus].delivery;
      next.tickets.unshift({
        id: campus + '-' + crypto.randomUUID().replaceAll('-', '').slice(0, 12),
        campus, topic, office: result.office, sources: result.documents.map(document => document.id),
        status: delivery ? 'Delivered' : 'Pending', deliveries: Number(delivery),
      });
    });
  }

  return { ask, snapshot, setControl, queueTicket, modelCalls: () => modelCalls };
}
