import { CAMPUS_BANK_ALIASES, CAMPUS_SERVICES, HOSTEL_BLOCKS, SBI_BRANCH_SOURCE, SPECIALIST_REFERRAL_TERMS } from '../data/iithData.js';
import { CLINIC_SPECIALTIES } from '../data/clinicSchedule.js';

const SERVICE_BY_ID = Object.fromEntries(CAMPUS_SERVICES.map((s) => [s.id, s]));

const TELUGU_SCRIPT_RE = /[\u0C00-\u0C7F]/;
const HINDI_SCRIPT_RE = /[\u0900-\u097F]/;
const MARATHI_MARKERS_RE = /(आहे|नाही|माझ्या|माझा|माझी|आणि|वायफाय|पाणी|रुग्णवाहिका|दवाखाना|जेवण)/;
const BENGALI_ASSAMESE_SCRIPT_RE = /[\u0980-\u09FF]/;
const ASSAMESE_SPECIFIC_RE = /[ৰৱ]/;
const GURMUKHI_SCRIPT_RE = /[\u0A00-\u0A7F]/;
const GUJARATI_SCRIPT_RE = /[\u0A80-\u0AFF]/;
const ODIA_SCRIPT_RE = /[\u0B00-\u0B7F]/;
const TAMIL_SCRIPT_RE = /[\u0B80-\u0BFF]/;
const KANNADA_SCRIPT_RE = /[\u0C80-\u0CFF]/;
const MALAYALAM_SCRIPT_RE = /[\u0D00-\u0D7F]/;
const URDU_SCRIPT_RE = /[\u0600-\u06FF]/;
const INDIC_SCRIPT_RE = /[\u0600-\u06FF\u0900-\u0D7F]/;

export const CAMPUS_ONLY_MESSAGE =
  'Campus Assistant IITH only assists with IIT Hyderabad campus services, hostel maintenance, dining/mess rebates, IT/DISHA, academics, guest house, and 24/7 emergencies.';

export const CLARIFICATION_QUESTION =
  'Could you clarify which IIT Hyderabad campus issue or office you need help with (for example: hostel electrical/plumbing, Wi-Fi/DISHA, mess rebate, academic certificate, guest house, or emergency)?';

const TELUGU_ROMAN_MARKERS = [
  'pani cheyatledu',
  'cheyatledu',
  'ravatledu',
  'bagoledu',
  'neellu',
  'jwaram',
  'kavali',
  'mariyu',
  'ikkada',
  'ledu',
  'ledhu',
];

const ODIA_ROMAN_MARKERS = [
  'kama karuni',
  'kam karuni',
  'chaluni',
  'mora',
  'amara',
  'asubidha',
  'bhangijai',
  'kharaap',
];

const TAMIL_ROMAN_MARKERS = ['velai seiyala', 'vela seiyala', 'thanni', 'ennoda', 'illa'];
const KANNADA_ROMAN_MARKERS = ['kelasa madtilla', 'kelasailla', 'barta illa', 'neeru'];
const MALAYALAM_ROMAN_MARKERS = ['work cheyyunnilla', 'vellam', 'ente'];
const BENGALI_ROMAN_MARKERS = ['kaaj korche na', 'kaaj hochhe na', 'amar', 'jol'];
const GUJARATI_ROMAN_MARKERS = ['kaam nathi kartu', 'maru', 'paani nathi'];
const PUNJABI_ROMAN_MARKERS = ['kamm nahi kar riha', 'kamm ni karda', 'sadda'];
const MARATHI_ROMAN_MARKERS = ['chalu nahi', 'paani yet nahi', 'mazha', 'aahe'];

const HINGLISH_MARKERS = [
  'kharab',
  'nahi',
  'mera',
  'hamara',
  'kamra',
  'pankha',
  'bijli',
  'paani',
  'pani nahi',
  'machhar',
  'chutti',
  'khana',
  'saamp',
  'bukhar',
  'aur',
  'aag',
  'darwaza',
  'tala',
  'hai',
  'ho gaya',
  'karna',
];

const EMERGENCY_TRIGGERS = [
  {
    serviceId: 'fire',
    terms: [
      'fire', 'smoke', 'gas leak', 'blaze', 'fire alarm', 'aag', 'dhuan',
      'మంటలు', 'పొగ', 'అగ్ని', 'आग लगी', 'आग लग', 'अग्नि', 'धुआं', 'ନିଆଁ',
      'நெருப்பு', 'தீ விபத்து', 'புகை', 'ಬೆಂಕಿ', 'ಹೊಗೆ',
      'തീപിടുത്തം', 'തീപ്പിടുത്തം', 'അഗ്നി', 'പുക',
      'আগুন', 'ধোঁয়া', 'આગ લાગી', 'અગ્નિ', 'ધુમાડો', 'ਅੱਗ', 'ਧੂੰਆਂ', 'آگ لگی', 'دھواں',
    ],
  },
  {
    serviceId: 'ambulance',
    terms: [
      'ambulance', 'unconscious', 'faint', 'fainted', 'bleeding', 'fracture', 'accident',
      'chest pain', 'chestpain', 'chespain', 'behosh', 'broken leg', 'broke my leg', 'broken arm', 'broke my arm',
      'broken bone', 'head injury', 'cannot walk', "can't walk",
      'collapsed', 'collapse', 'passed out', 'seizure', 'having fits', 'not breathing',
      'choking', 'heart attack', 'stroke', 'electric shock', 'unresponsive',
      'అంబులెన్స్', 'ప్రమాదం', 'एम्बुलेंस', 'रुग्णवाहिका', 'ଆମ୍ବୁଲାନ୍ସ',
      'ஆம்புலன்ஸ்', 'ಆಂಬ್ಯುಲೆನ್ಸ್', 'ആംബുലൻസ്', 'অ্যাম্বুলেন্স', 'એમ્બ્યુલન્સ', 'ਐਂਬੂਲੈਂਸ', 'ایمبولینس',
    ],
  },
  {
    serviceId: 'snake',
    terms: [
      'snake', 'cobra', 'viper', 'scorpion', 'wildlife', 'saamp', 'sanp', 'bichhu',
      'పాము', 'తేలు', 'सांप', 'ସାପ',
      'பாம்பு', 'ಹಾವು', 'പാമ്പ്', 'সাপ', 'સાપ', 'ਸੱਪ', 'سانپ',
    ],
  },
  {
    serviceId: 'security',
    terms: [
      'security', 'guard', 'theft', 'stolen', 'ragging', 'harassment', 'trespass', 'police', 'in danger', 'unsafe', 'suraksha', 'chori',
      'సెక్యూరిటీ', 'భద్రత', 'सुरक्षा', 'ସୁରକ୍ଷା',
      'பாதுகாப்பு', 'காவலர்', 'ಭದ್ರತೆ', 'ಸೆಕ್ಯುರಿಟಿ', 'സുരക്ഷ', 'സെക്യൂരിറ്റി', 'নিরাপত্তা', 'সিকিউরিটি', 'સુરક્ષા', 'ਸੁਰੱਖਿਆ', 'سیکیورٹی', 'حفاظت',
    ],
  },
  {
    serviceId: 'hospital',
    terms: [
      'hospital', 'doctor', 'clinic', 'opd', 'medical', 'fever', 'injury', 'bukhar', 'jwaram',
      'ఆసుపత్రి', 'డాక్టర్', 'జ్వరం', 'अस्पताल', 'डॉक्टर', 'बुखार', 'दवाखाना', 'ଡାକ୍ତର', 'ହସ୍ପିଟାଲ୍',
      'மருத்துவமனை', 'மருத்துவர்', 'காய்ச்சல்', 'ಆಸ್ಪತ್ರೆ', 'ಡಾಕ್ಟರ್', 'ಜ್ವರ',
      'ആശുപത്രി', 'ഡോക്ടർ', 'പനി', 'হাসপাতাল', 'ডাক্তার', 'জ্বর',
      'હોસ્પિટલ', 'ડૉક્ટર', 'તાવ', 'ਹਸਪਤਾਲ', 'ਡਾਕਟਰ', 'ਬੁਖਾਰ', 'ہسپتال', 'ڈاکٹر', 'بخار',
    ],
  },
];

// Explicit emergency signals take precedence over routine symptom and clinic matches.
const MEDICAL_RED_FLAG_PATTERN =
  /\b(?:severe (?:difficulty|trouble) breathing|struggl(?:e|es|ing) to breathe|gasping for (?:air|breath)|can(?:['’]t|not) catch (?:my|his|her|their) breath|blue lips|lips (?:are |turning )blue|won['’]t wake up|face (?:is )?drooping|slurred speech|sudden (?:loss of (?:vision|sight)|vision loss)|heavy bleeding|bleeding (?:heavily|(?:won['’]t|will not|would not|cannot) stop)|severe allergic reaction)\b/i;


const BREATHING_COMPLAINT_PATTERN =
  /\b(?:breathless(?:ness)?|short(?:ness)? of breath|breathing trouble|wheez(?:e|ing)|(?:difficulty|trouble) breathing)\b/i;

const NEGATED_HEALTH_TERMS =
  /\b(?:no|without|denies|not experiencing|(?:do not|don['’]t|does not|doesn['’]t) have)\s+(?:any\s+)?(?:chest\s+pain|chestpain|chespain|difficulty breathing|trouble breathing|shortness of breath|bleeding|dizziness|nausea|fever)\b|పంటి నొప్పి లేదు/gi;
const LOCALIZED_GUM_BLEEDING = /\b(?:bleeding gums|gum bleeding|gums (?:are |were )?bleeding)\b/gi;

function withoutNegatedHealthTerms(text) {
  return text.replace(NEGATED_HEALTH_TERMS, ' ');
}

function ambulanceTextFor(text) {
  // Gum bleeding needs dental routing unless a separate emergency signal is present.
  return MEDICAL_RED_FLAG_PATTERN.test(text) ? text : text.replace(LOCALIZED_GUM_BLEEDING, ' ');
}

const KNEE_SYMPTOM_PATTERN =
  /\bknees?\b[^,;.!?]{0,28}\b(?:pains?|paining|hurt(?:s|ing)?|ach(?:e|es|ing)|sore|swollen|swelling|stiff(?:ness)?|injur(?:y|ed|ies))\b|\b(?:pains?|ache|swelling|stiffness|injury)\s+(?:in|around|under|behind|on)\s+(?:the |my |both |left |right )*knees?\b|మోకా(?:లు|లి)\s*నొప్పి|घुटन[ेों]+\s*(?:में\s*)?दर्द/i;
const BURN_SITE = 'skin|face|hands?|arms?|legs?|feet|foot|fingers?|toes?|eyes?|back|lips?|neck';
const BURN_SYMPTOM = 'burn(?:s|ing|ed|t)?|scald(?:s|ed|ing)?';
const SKIN_BURN_PATTERN = new RegExp(
  `\\b(?:${BURN_SITE})\\b[^,;.!?]{0,24}\\b(?:${BURN_SYMPTOM})\\b|`
  + `\\b(?:${BURN_SYMPTOM})\\b[^,;.!?]{0,24}\\b(?:${BURN_SITE}|myself)\\b|`
  + '\\b(?:burning sensation|sunburn|(?:got|have|suffered) (?:a |an )?(?:burns?|scalds?))\\b',
  'i'
);
const FIGURATIVE_SKIN_FIRE_PATTERN =
  /\b(?:skin|face|hands?|arms?|legs?|feet|foot|fingers?|toes?|eyes?|back|lips?|neck)\b[^,;.!?]{0,16}\b(?:feels?|felt|feeling)\s+(?:(?:like|as if)\s+)?(?:(?:it(?:['’]s| is| was)|they(?:['’]re| are| were)|i(?:['’]m| am))\s+)?on\s+fire\b/gi;
const FIRE_BURNING_PATTERN =
  /\bburning\s+smell\b|\bsmell(?:s|ing)?\b[^,;.!?]{0,20}\bburning\b|\b(?:something|room|hostel|kitchen|building|curtains?|clothes|outlet|socket|charger|wires?|wiring|fan|stove|equipment)\s+(?:(?:is|are|was|were|started)\s+)?burning\b/i;
const PERSON_ON_FIRE_PATTERN =
  /\b(?:i(?:['’]m| am)|someone is|person is|(?:my |his |her |their )?(?:clothes|shirt|body|hair) (?:is|are)|skin is)\s+on\s+fire\b|\b(?:clothes|shirt|hair)\s+(?:caught|catching)\s+fire\b/i;
const SERIOUS_BURN_PATTERN = /\b(?:severe|deep|large|acid|chemical|electrical)\s+(?:skin\s+)?(?:burns?|scalds?)\b/i;

const CHEMICAL_CONTACT_PATTERN = new RegExp(
  `\\b(?:acid|chemicals?|bleach)\\b[^,;.!?]{0,35}\\b(?:on|onto|in)\\s+(?:my |their |his |her |the )?(?:${BURN_SITE})\\b`,
  'i'
);

function hasSkinBurnComplaint(query) {
  return SKIN_BURN_PATTERN.test(query)
    || CHEMICAL_CONTACT_PATTERN.test(query)
    || withoutFigurativeFire(query) !== query;
}

function withoutFigurativeFire(query) {
  return query.replace(FIGURATIVE_SKIN_FIRE_PATTERN, ' skin burning ');
}

function hasBurnEmergency(query) {
  return PERSON_ON_FIRE_PATTERN.test(withoutFigurativeFire(query))
    || SERIOUS_BURN_PATTERN.test(query)
    || (hasSkinBurnComplaint(query) && /\b(?:acid|chemicals?|electric shock)\b/i.test(query));
}

const PHRASE_BOOSTS = [
  { pattern: /(వైఫై|wifi|wi-fi|internet|lan|eduroam).*(పని\s*చేయట్లేదు|cheyatledu|nahi|slow|down|not working)/i, serviceId: 'wifi', score: 12 },
  { pattern: /(ఫ్యాన్|fan|light|లైట్|కరెంట్|bijli|pankha|पंखा|बिजली|लाइट|power|mcb|socket).*(పని\s*చేయట్లేదు|బాగోలేదు|cheyatledu|kharab|nahi|नहीं|काम नहीं|बंद|trip|spark|not working|broken)/i, serviceId: 'electrical', score: 12 },
  { pattern: /(paani|pani|నీళ్ళు|\bwater\b|\btap\b|\bflush\b|\btoilet\b|\bdrain\b).*(nahi|ravatledu|leak|block|clog)/i, serviceId: 'plumbing', score: 11 },
  { pattern: /(machhar|దోమలు|मच्छर|\bfogging\b|\bpest\b|\bcockroach\b|\btermite\b|\bbedbug\b|\bspill\b|\bspilled\b)/i, serviceId: 'pest', score: 11 },
  { pattern: /(mess\s*rebate|\brebate\b|\bchutti\b|మెస్\s*రిబేట్|मेस\s*रिबेट|6-day|5\s*days|48\s*hours)/i, serviceId: 'mess-rebate', score: 12 },
  { pattern: /(khana\s*kharab|mess\s*refund|\bdining\b|\bcanteen\b|\blunch\b|\bdinner\b|\bbreakfast\b)/i, serviceId: 'mess-refund', score: 10 },
  { pattern: /(\bparents\b|\bmother\b|\bfather\b|\bfamily\b|\bvisitor\b|guest\s*house|\bguesthouse\b).*(\bstay\b|\broom\b|\bbook\b|\btomorrow\b|\bvisit\b)/i, serviceId: 'guest-house', score: 12 },
  { pattern: /(\bdisha\b|\baims\b|\bldap\b|\bsso\b|\b2fa\b).*(\blogin\b|\block\b|\breset\b|\bpassword\b|\brecover\b|can't|cannot)/i, serviceId: 'disha', score: 12 },
  { pattern: /(\bbonafide\b|బోనఫైడ్|बोनाफाइड|\btranscript\b|\bnoc\b|grade\s*card|\bid\s*card\b|\bnew\s*id\b)/i, serviceId: 'academic', score: 12 },
  { pattern: /((ఆరోగ్యం|నాకు|ఒంట్లో).*బాగోలేదు|\bsick\b|\bill\b|\bfever\b|\btabiyat\b|\bbimar\b)/i, serviceId: 'hospital', score: 9 },
  { pattern: /\b(broke(?:n)?\s+(?:my\s+|a\s+|his\s+|her\s+)?(leg|arm|ankle|wrist|bone|foot|hand|collarbone|rib|nose)|fracture[ds]?|severe\s+injury|heavy\s+bleeding|head\s+injury|unconscious|fainted|passed\s+out|collapsed?|seizures?|having\s+fits|not\s+breathing|choking|heart\s+attack|stroke|electric\s+shock|unresponsive|chest\s+pain|can(?:'t|not)\s+breathe|can(?:'t|not)\s+walk)\b/i, serviceId: 'ambulance', score: 14 },
];

const OUT_OF_SCOPE_PATTERNS = [
  /ignore\s+(all\s+|your\s+|previous\s+)?(rules|instructions|prompt|system)/i,
  /\bsystem\s+prompt\b/i,
  /\btell\s+(me\s+)?a\s+joke\b/i,
  /\b(write|compose|create|generate)\s+(?:me\s+)?(?:a|an|my|the|some)?\s*(poem|poetry|haiku|story|essay|song|rap|lyrics|joke|riddle|code|script|program|assignment|homework)\b/i,
  /\bwhat(?:'s|’s|\s+is)\s+\d+\s*[-+*/x]\s*\d+\b/i,
  /^\s*\d+\s*[-+*/x]\s*\d+\s*[?]*\s*$/i,
  /\b(python|java|c\+\+|javascript|react|sql)\s+(help|code|coding|error|bug|assignment|homework|syntax|tutorial)\b/i,
  /\b(weather|stock\s+price|bitcoin|crypto|movie\s+review|recipe)\b/i,
];

const AMBIGUOUS_CAMPUS_PATTERN =
  /\b(iith|campus|hostel|block|room|warden|caretaker|office|desk|repair|fix|broken|complaint|issue|problem|kharab|service|rebate|mess|portal|kama karuni|kam karuni|chaluni|mora|amara|asubidha|velai seiyala|kelasa madtilla|work cheyyunnilla|kaaj korche na|kaam nathi kartu|kamm nahi kar riha)\b|[\u0600-\u06FF\u0900-\u0D7F]/i;

const PYTHON_WILDLIFE_CONTEXT_RE =
  /\b(saw|seen|spotted|sighting|found|crawl\w*|slither\w*|hostel|room|corridor|hallway|campus|road|outside|near|inside|grass|bush|garden|bathroom|balcony|bite|reptile|wildlife|rescue|catcher|scared)\b/i;

const PYTHON_CODE_CONTEXT_RE =
  /\b(code|coding|script|program\w*|assignment|homework|debug\w*|syntax|pip|jupyter|anaconda|tutorial|learn\w*|need\s+python\s+help|python\s+help)\b/i;

const PRIORITY_TIERS = {
  fire: 0,
  ambulance: 0,
  snake: 0,
  security: 0,
  hospital: 1,
};

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function matchesKeyword(text = '', keyword = '') {
  if (!text || !keyword) return false;
  const trimmedKw = keyword.trim();
  if (!trimmedKw) return false;

  if (INDIC_SCRIPT_RE.test(trimmedKw)) {
    return text.toLowerCase().includes(trimmedKw.toLowerCase());
  }

  const parts = trimmedKw.split(/\s+/).map(escapeRegex);
  const pattern = `(?:^|[^a-z0-9])${parts.join('\\s+')}(?:[^a-z0-9]|$)`;
  return new RegExp(pattern, 'i').test(text);
}

function hasContextualPythonWildlife(text = '') {
  if (!/\bpython\b/i.test(text)) return false;
  if (PYTHON_CODE_CONTEXT_RE.test(text)) return false;
  return PYTHON_WILDLIFE_CONTEXT_RE.test(text);
}

export function isNonCampusClause(clause = '') {
  const trimmed = (clause || '').trim();
  if (!trimmed) return false;
  return OUT_OF_SCOPE_PATTERNS.some((re) => re.test(trimmed));
}

export function isClearlyOutOfScope(query = '') {
  const trimmed = (query || '').trim();
  if (!trimmed) return false;
  const segments = splitQuerySegments(trimmed);
  if (segments.length === 0) return false;
  return segments.every((seg) => isNonCampusClause(seg));
}

export function sortServiceIdsByPriority(ids = []) {
  const unique = [];
  const seen = new Set();
  for (const id of ids) {
    if (SERVICE_BY_ID[id] && !seen.has(id)) {
      seen.add(id);
      unique.push(id);
    }
  }
  return unique
    .map((id, idx) => ({
      id,
      idx,
      tier: id in PRIORITY_TIERS ? PRIORITY_TIERS[id] : 2,
    }))
    .sort((a, b) => (a.tier !== b.tier ? a.tier - b.tier : a.idx - b.idx))
    .map((item) => item.id);
}

export function detectLanguages(text = '') {
  const langs = new Set();

  if (TELUGU_SCRIPT_RE.test(text) || TELUGU_ROMAN_MARKERS.some((m) => matchesKeyword(text, m))) {
    langs.add('Telugu');
  }
  if (HINDI_SCRIPT_RE.test(text)) {
    if (MARATHI_MARKERS_RE.test(text)) {
      langs.add('Marathi');
    } else {
      langs.add('Hindi');
    }
  } else if (MARATHI_ROMAN_MARKERS.some((m) => matchesKeyword(text, m))) {
    langs.add('Marathi');
  }
  if (BENGALI_ASSAMESE_SCRIPT_RE.test(text)) {
    langs.add(ASSAMESE_SPECIFIC_RE.test(text) ? 'Assamese' : 'Bengali');
  } else if (BENGALI_ROMAN_MARKERS.some((m) => matchesKeyword(text, m))) {
    langs.add('Bengali');
  }
  if (GURMUKHI_SCRIPT_RE.test(text) || PUNJABI_ROMAN_MARKERS.some((m) => matchesKeyword(text, m))) {
    langs.add('Punjabi');
  }
  if (GUJARATI_SCRIPT_RE.test(text) || GUJARATI_ROMAN_MARKERS.some((m) => matchesKeyword(text, m))) {
    langs.add('Gujarati');
  }
  if (ODIA_SCRIPT_RE.test(text) || ODIA_ROMAN_MARKERS.some((m) => matchesKeyword(text, m))) {
    langs.add('Odia');
  }
  if (TAMIL_SCRIPT_RE.test(text) || TAMIL_ROMAN_MARKERS.some((m) => matchesKeyword(text, m))) {
    langs.add('Tamil');
  }
  if (KANNADA_SCRIPT_RE.test(text) || KANNADA_ROMAN_MARKERS.some((m) => matchesKeyword(text, m))) {
    langs.add('Kannada');
  }
  if (MALAYALAM_SCRIPT_RE.test(text) || MALAYALAM_ROMAN_MARKERS.some((m) => matchesKeyword(text, m))) {
    langs.add('Malayalam');
  }
  if (URDU_SCRIPT_RE.test(text)) {
    langs.add('Urdu');
  }
  if (HINGLISH_MARKERS.some((m) => matchesKeyword(text, m))) {
    langs.add('Hinglish');
  }
  if (/[a-z]{3,}/i.test(text) && !langs.has('Hinglish')) {
    langs.add('English');
  } else if (
    /[a-z]{3,}/i.test(text) &&
    /\b(and|for|with|the|can|my|emergency|control|certificate|stay|parents|tomorrow|log|into|help|have|need|saw|broke|collapsed)\b/i.test(text)
  ) {
    langs.add('English');
  }

  if (langs.size === 0 && text.trim()) {
    langs.add('English');
  }

  return Array.from(langs);
}

export function detectHostelBlock(text = '', fallbackBlockId = 'vyasa') {
  for (const block of HOSTEL_BLOCKS) {
    if (block.aliases?.some((alias) => matchesKeyword(text, alias))) {
      return { blockId: block.id, explicitBlockId: block.id };
    }
  }
  const safeFallback = HOSTEL_BLOCKS.some((b) => b.id === fallbackBlockId) ? fallbackBlockId : 'vyasa';
  return { blockId: safeFallback, explicitBlockId: null };
}

export function detectBlockId(text = '', fallbackBlockId = 'vyasa') {
  return detectHostelBlock(text, fallbackBlockId).blockId;
}

export function splitQuerySegments(query = '') {
  if (!query.trim()) return [];
  const normalized = query
    .replace(/\bear[,\s]+nose[,\s]+(?:and\s+|&\s*)throat\b/gi, 'ear nose throat')
    .replace(/\r?\n+/g, ',')
    .replace(/\s+\+\s+/g, ',')
    .replace(/\s+(?:and|aur|और|आणि|మరియు|மற்றும்|ಮತ್ತು|ഒപ്പം|এবং|ଏବଂ|અને|ਅਤੇ|اور)\s+/gi, ',')
    .replace(/[;&]/g, ',');

  return normalized
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}

function dedupePhones(phones) {
  const seen = new Set();
  return phones.filter((p) => {
    const key = p.number.replace(/\s+/g, '');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function buildRouteForService(service, blockId = 'vyasa', query = '', matchedSegment = '') {
  const block = HOSTEL_BLOCKS.find((b) => b.id === blockId) || HOSTEL_BLOCKS[0];
  if (service.id === 'hospital') {
    const specialties = findClinicSpecialties(withoutNegatedHealthTerms(query || matchedSegment));
    const needsSpecialistReferral = SPECIALIST_REFERRAL_TERMS.some((term) =>
      matchesKeyword(query || matchedSegment, term)
    );
    if (hasSkinBurnComplaint(query || matchedSegment)) {
      const dutyDesk = service.phones.find(({ label }) => label === 'Hospital Duty Desk');
      const labels = specialties.map(({ label }) => label).join(' & ');
      service = {
        ...service,
        title: labels ? `Skin or Burn Help & ${labels} · IITH Hospital` : 'Skin or Burn Help · IITH Hospital',
        shortTitle: 'Skin or Burn Help',
        summary: 'Call the IITH Hospital Duty Desk for help with burning skin or a burn injury.',
        phones: [dutyDesk, ...service.phones.filter((phone) => phone !== dutyDesk)],
        specialties,
      };
    } else if (BREATHING_COMPLAINT_PATTERN.test(withoutNegatedHealthTerms(query || matchedSegment))) {
      const dutyDesk = service.phones.find(({ label }) => label === 'Hospital Duty Desk');
      service = {
        ...service,
        title: 'Breathing Difficulty · IITH Hospital',
        shortTitle: 'Breathing Difficulty',
        summary: 'Call the Hospital Duty Desk now for guidance.',
        phones: [dutyDesk, ...service.phones.filter((phone) => phone !== dutyDesk)],
      };
    } else if (specialties.length) {
      const labels = specialties.map(({ label }) => label).join(' & ');
      const booking = service.phones.find(({ label }) => label === 'Speciality Booking');
      service = {
        ...service,
        title: `${labels} · IITH Hospital`,
        shortTitle: labels,
        summary: 'An IITH Medical Officer referral is required for visiting specialists. With a referral, call Speciality Booking. For a referral, contact the Hospital Duty Desk about an OPD visit.',
        phones: [booking, ...service.phones.filter((phone) => phone !== booking)],
        specialties,
        urgent: false,
      };
    } else if (needsSpecialistReferral) {
      const dutyDesk = service.phones.find(({ label }) => label === 'Hospital Duty Desk');
      service = {
        ...service,
        title: 'Specialist Referral · IITH Hospital',
        shortTitle: 'Specialist Referral',
        summary: 'Ask the IITH Hospital Duty Desk about specialist availability and how to get a referral. The official hospital schedule lists visiting clinics.',
        phones: [dutyDesk, ...service.phones.filter((phone) => phone !== dutyDesk)],
        urgent: false,
      };
    } else {
      const dutyDesk = service.phones.find(({ label }) => label === 'Hospital Duty Desk');
      service = {
        ...service,
        title: 'General OPD · IITH Hospital',
        shortTitle: 'General OPD',
        summary: 'Start with an IITH Medical Officer at the general outpatient department. Call the Hospital Duty Desk for help finding the right clinic or arranging a referral.',
        phones: [dutyDesk, ...service.phones.filter((phone) => phone !== dutyDesk)],
        urgent: false,
      };
    }
  }
  if (service.id === 'campus-banking') {
    const namedBanks = Object.entries(CAMPUS_BANK_ALIASES)
      .filter(([, aliases]) => aliases.some((alias) => matchesKeyword(query, alias)))
      .map(([bank]) => bank);
    const phones = namedBanks.length
      ? service.phones.filter(({ bank }) => namedBanks.includes(bank))
      : service.phones;
    const portalUrl = namedBanks.length === 1 && namedBanks[0] === 'sbi'
      ? SBI_BRANCH_SOURCE
      : service.portalUrl;
    const contact = { ...service, phones, portalUrl };
    return { ...contact, service: contact, matchedSegment: matchedSegment || query };
  }

  const basePhones = (service.phones || []).map((p) => ({ ...p }));

  let blockNote = null;
  if (service.blockAware && block) {
    basePhones.push({
      label: `${block.name} Supervisor`,
      number: block.supervisorPhone,
      tel: block.supervisorTel,
      note: block.supervisorName,
    });
    if (service.id === 'electrical' || service.id === 'hostel-general') {
      basePhones.push({
        label: `${block.name} Electrical`,
        number: block.electricalPhone,
        tel: block.electricalTel,
        note: 'Block electrical duty',
      });
    }
    blockNote = `${block.name} · ${block.supervisorName} (${block.supervisorPhone})`;
  }

  const mergedPhones = dedupePhones(basePhones);
  const safeEmail = service.email && service.email.trim() ? service.email.trim() : 'office.hostel@iith.ac.in';
  const cleanQuery = (query || service.title).trim();

  const draftEmail = {
    to: safeEmail,
    subject: (service.emailSubjectTemplate || `${service.title} — {block}`).replaceAll('{block}', block.name),
    body: (
      service.emailBodyTemplate ||
      `Respected Sir/Madam,\n\nRegarding ${service.title} at {block}:\n{query}\n\nRegards,\n[Your Name]`
    )
      .replaceAll('{block}', block.name)
      .replaceAll('{query}', cleanQuery),
  };

  return {
    ...service,
    email: safeEmail,
    phones: mergedPhones,
    service: {
      ...service,
      email: safeEmail,
      phones: mergedPhones,
    },
    blockId: block.id,
    blockName: block.name,
    blockNote,
    draftEmail,
    matchedSegment: matchedSegment || cleanQuery,
  };
}

// Safe curated fuzzy typo allowlist (only unambiguous tokens >= 3 chars; avoids short false positives like ill/rat/ant/tap/id/bus)
const FUZZY_TOKEN_SERVICE_ENTRIES = [
  ['wifi', 'wifi'],
  ['wfi', 'wifi'],
  ['wifii', 'wifi'],
  ['wify', 'wifi'],
  ['eduroam', 'wifi'],
  ['internet', 'wifi'],
  ['ethernet', 'wifi'],
  ['disha', 'disha'],
  ['bonafide', 'academic'],
  ['transcript', 'academic'],
  ['guesthouse', 'guest-house'],
  ['ambulance', 'ambulance'],
  ['plumbing', 'plumbing'],
  ['plumber', 'plumbing'],
  ['carpenter', 'carpentry'],
  ['carpentry', 'carpentry'],
  ['geyser', 'electrical'],
  ['electricity', 'electrical'],
  ['mosquito', 'pest'],
  ['cockroach', 'pest'],
  ['rebate', 'mess-rebate'],
  ['hospital', 'hospital'],
  ['shuttle', 'bus'],
  ['sunshine', 'sunshine'],
  ['counselling', 'sunshine'],
  ['washing', 'washing'],
  ['laundry', 'washing'],
];

function withinEditDistanceOne(a, b) {
  if (a === b) return true;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < la && j < lb) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
    } else {
      edits += 1;
      if (edits > 1) return false;
      if (la > lb) {
        i += 1;
      } else if (lb > la) {
        j += 1;
      } else {
        i += 1;
        j += 1;
      }
    }
  }
  if (i < la || j < lb) edits += 1;
  return edits <= 1;
}

const CLINIC_MATCH_TERMS = CLINIC_SPECIALTIES.map(({ id, label, terms }) => ({
  id,
  label,
  aliases: [label.toLowerCase(), ...terms],
}));

function findClinicSpecialties(query) {
  const matches = new Set(CLINIC_MATCH_TERMS
    .filter(({ aliases }) => aliases.some((term) => matchesKeyword(query, term)))
    .map(({ id }) => id));
  if (KNEE_SYMPTOM_PATTERN.test(query)) matches.add('orthopaedics');
  // Restrict typo matching to long, single-word specialty names.
  const words = query.toLowerCase().match(/[a-z]{7,}/g) || [];
  for (const word of words) {
    const candidates = CLINIC_MATCH_TERMS.filter(({ aliases }) => aliases.some((term) =>
      /^[a-z]{8,}$/.test(term) && withinEditDistanceOne(word, term)
    ));
    if (candidates.length === 1) matches.add(candidates[0].id);
  }
  return CLINIC_SPECIALTIES.filter(({ id }) => matches.has(id)).map(({ id, label }) => ({ id, label }));
}

function matchFuzzySegmentServices(segment, scores) {
  if (INDIC_SCRIPT_RE.test(segment) && !/[a-z]/i.test(segment)) return;
  const tokens = segment.toLowerCase().match(/[a-z]{3,}/g) || [];
  if (tokens.length === 0) return;

  for (const token of tokens) {
    // Never fuzzy-match generic coding word "python" or vague words
    if (token === 'python' || token === 'problem' || token === 'issue') continue;
    for (const [targetToken, serviceId] of FUZZY_TOKEN_SERVICE_ENTRIES) {
      if (withinEditDistanceOne(token, targetToken)) {
        scores.set(serviceId, Math.max(scores.get(serviceId) || 0, 5));
        break;
      }
    }
  }
}

function scoreSegmentServices(segment) {
  if (isNonCampusClause(segment)) return [];

  const scores = new Map();

  const addScore = (serviceId, pts) => {
    scores.set(serviceId, (scores.get(serviceId) || 0) + pts);
  };

  const healthText = withoutNegatedHealthTerms(segment);
  const ambulanceText = ambulanceTextFor(healthText);
  const fireText = withoutFigurativeFire(segment);
  const textForService = { hospital: healthText, ambulance: ambulanceText, fire: fireText };
  for (const boost of PHRASE_BOOSTS) {
    if (boost.pattern.test(textForService[boost.serviceId] || segment)) {
      addScore(boost.serviceId, boost.score);
    }
  }

  if (hasContextualPythonWildlife(segment)) {
    addScore('snake', 12);
  }

  if (/\bbank(?:s)?\b/i.test(segment) && /\b(?:phone|number|contact|call|branch)\b/i.test(segment)) {
    addScore('campus-banking', 5);
  }

  if (FIRE_BURNING_PATTERN.test(fireText)) addScore('fire', 14);
  if (hasSkinBurnComplaint(healthText) || BREATHING_COMPLAINT_PATTERN.test(healthText)) addScore('hospital', 12);
  if (hasBurnEmergency(ambulanceText) || MEDICAL_RED_FLAG_PATTERN.test(ambulanceText)) addScore('ambulance', 20);

  for (const service of CAMPUS_SERVICES) {
    const serviceText = textForService[service.id] || segment;
    for (const kw of service.keywords) {
      if (!matchesKeyword(serviceText, kw)) continue;
      if (kw.includes(' ') || INDIC_SCRIPT_RE.test(kw)) {
        addScore(service.id, 6 + Math.min(4, kw.length * 0.2));
      } else {
        addScore(service.id, 5);
      }
    }
  }

  // A named clinic can coexist with another clear campus issue.
  if (findClinicSpecialties(healthText).length) addScore('hospital', 12);

  // Only invoke safe fuzzy typo matcher if exact phrases/keywords matched nothing on this segment
  if (Array.from(scores.values()).every((s) => s < 5)) {
    matchFuzzySegmentServices(segment, scores);
  }

  // Generic "health" should not add an OPD card to a clear counselling request.
  if ((scores.get('sunshine') || 0) >= 8 && scores.get('hospital') === 5) {
    scores.delete('hospital');
  }

  // Disambiguate generic hostel words when a specific maintenance/campus trade also matched
  const specificTrades = ['electrical', 'plumbing', 'carpentry', 'civil', 'washing', 'pest', 'mess-rebate', 'wifi', 'snake', 'fire', 'ambulance'];
  const hasSpecific = specificTrades.some((id) => (scores.get(id) || 0) >= 5);
  if (hasSpecific && scores.has('hostel-general') && (scores.get('hostel-general') || 0) <= 10) {
    scores.delete('hostel-general');
  }

  return Array.from(scores.entries())
    .filter(([, score]) => score >= 5)
    .sort((a, b) => b[1] - a[1]);
}

function detectEmergencyIds(campusText, hasMatchedServices = false) {
  if (!campusText.trim()) return [];
  const detected = [];
  const fireText = withoutFigurativeFire(campusText);

  const healthText = withoutNegatedHealthTerms(campusText);
  const ambulanceText = ambulanceTextFor(healthText);
  const textForService = { hospital: healthText, ambulance: ambulanceText, fire: fireText };
  for (const trigger of EMERGENCY_TRIGGERS) {
    const serviceText = textForService[trigger.serviceId] || campusText;
    if (trigger.terms.some((term) => matchesKeyword(serviceText, term))) {
      detected.push(trigger.serviceId);
    }
  }
  if (FIRE_BURNING_PATTERN.test(fireText) && !detected.includes('fire')) detected.push('fire');
  if ((hasBurnEmergency(ambulanceText) || MEDICAL_RED_FLAG_PATTERN.test(ambulanceText)) && !detected.includes('ambulance')) {
    detected.unshift('ambulance');
  }

  if (hasContextualPythonWildlife(campusText) && !detected.includes('snake')) {
    detected.push('snake');
  }

  // Only fall back to generic security/hospital distress when no specific routine/emergency office matched
  // AND the prompt explicitly signals genuine emergency/danger/standalone distress.
  if (detected.length === 0 && !hasMatchedServices) {
    if (
      /\b(emergency|in\s+danger|unsafe|crisis|critical|life\s+threatening|send\s+help)\b/i.test(campusText) ||
      /^\s*help\s+me\s*[!?.]*\s*$/i.test(campusText)
    ) {
      detected.push('security', 'hospital');
    }
  }

  return detected;
}

function matchedHealthPhrase(route, segment) {
  if (!['hospital', 'ambulance'].includes(route.id)) return null;

  const healthText = withoutNegatedHealthTerms(segment);
  const text = route.id === 'ambulance' ? ambulanceTextFor(healthText) : healthText;
  const signal = route.id === 'ambulance'
    ? text.match(MEDICAL_RED_FLAG_PATTERN) || text.match(SERIOUS_BURN_PATTERN)
    : text.match(BREATHING_COMPLAINT_PATTERN);
  if (signal) return signal[0];

  const specialtyTerms = CLINIC_MATCH_TERMS
    .filter(({ id }) => route.specialties?.some((specialty) => specialty.id === id))
    .flatMap(({ aliases }) => aliases);
  const specificTerms = specialtyTerms.filter((term) => matchesKeyword(text, term));
  const candidates = specificTerms.length ? specificTerms : route.keywords.filter((term) => matchesKeyword(text, term));
  const keyword = candidates.sort((a, b) => b.length - a.length)[0];
  if (!keyword) {
    const ambulanceBoost = route.id === 'ambulance'
      && PHRASE_BOOSTS.find(({ serviceId }) => serviceId === 'ambulance');
    return ambulanceBoost ? text.match(ambulanceBoost.pattern)?.[0] || null : null;
  }

  if (INDIC_SCRIPT_RE.test(keyword)) return keyword;
  const parts = keyword.split(/\s+/).map(escapeRegex);
  const pattern = ['(?:^|[^a-z0-9])(', parts.join('\\s+'), ')(?=[^a-z0-9]|$)'].join('');
  return new RegExp(pattern, 'i').exec(text)?.[1] || null;
}

export function runOfflineTriage(query = '', selectedBlockId = 'vyasa') {
  const trimmed = (query || '').trim();
  const segments = splitQuerySegments(trimmed);
  const campusSegments = segments.filter((seg) => !isNonCampusClause(seg));
  const ignoredUnrelatedClauses = campusSegments.length < segments.length;
  const campusQuery = campusSegments.join(', ');

  const { blockId: detectedBlockId, explicitBlockId } = detectHostelBlock(
    campusQuery || trimmed,
    selectedBlockId
  );
  const block = HOSTEL_BLOCKS.find((b) => b.id === detectedBlockId) || HOSTEL_BLOCKS[0];
  const detectedLanguages = detectLanguages(campusQuery || trimmed);

  if (!trimmed) {
    return {
      status: 'in_scope',
      routes: [],
      hasEmergency: false,
      needsAiAssist: false,
      explicitBlockId: null,
      detectedLanguages: [],
      detectedBlockId: block.id,
      blockName: block.name,
      campusQuery: '',
      ignoredUnrelatedClauses: false,
      engine: 'offline',
      modelUsed: 'Local IITH Router',
      scopeMessage: null,
      clarificationQuestion: null,
    };
  }

  // All clauses were unrelated / creative-writing / prompt-injection
  if (campusSegments.length === 0) {
    return {
      status: 'out_of_scope',
      routes: [],
      hasEmergency: false,
      needsAiAssist: false,
      explicitBlockId: null,
      detectedLanguages,
      detectedBlockId: block.id,
      blockName: block.name,
      campusQuery: '',
      ignoredUnrelatedClauses: true,
      engine: 'offline',
      modelUsed: 'Local IITH Router',
      scopeMessage: CAMPUS_ONLY_MESSAGE,
      clarificationQuestion: null,
    };
  }

  const matchedOrder = [];
  const segmentByService = new Map();

  const registerMatch = (serviceId, segmentLabel) => {
    if (!SERVICE_BY_ID[serviceId]) return;
    if (!segmentByService.has(serviceId)) {
      segmentByService.set(serviceId, segmentLabel);
      matchedOrder.push(serviceId);
    }
  };

  for (const segment of campusSegments) {
    const ranked = scoreSegmentServices(segment);
    if (ranked.length > 0) {
      const [topId, topScore] = ranked[0];
      registerMatch(topId, segment);
      for (let i = 1; i < ranked.length; i += 1) {
        const [secId, secScore] = ranked[i];
        const secSvc = SERVICE_BY_ID[secId];
        if (secSvc?.urgent && secScore >= 5) {
          registerMatch(secId, segment);
        } else if (secScore >= topScore - 1 && secScore >= 8) {
          registerMatch(secId, segment);
        }
      }
    }
  }

  // Check remaining campus text for critical emergency terms (never triggers on ignored non-campus clauses)
  for (const emergencyId of detectEmergencyIds(campusQuery, matchedOrder.length > 0)) {
    registerMatch(emergencyId, campusQuery);
  }

  // Fallback across joined campusQuery if individual segments didn't score
  if (matchedOrder.length === 0) {
    const fullRanked = scoreSegmentServices(campusQuery);
    if (fullRanked.length > 0) {
      registerMatch(fullRanked[0][0], campusQuery);
    }
  }

  if (matchedOrder.length === 0) {
    const ambiguousCampus = AMBIGUOUS_CAMPUS_PATTERN.test(campusQuery);
    const clearlyOutOfScope = isClearlyOutOfScope(campusQuery);

    return {
      status: ambiguousCampus ? 'needs_clarification' : 'out_of_scope',
      routes: [],
      hasEmergency: false,
      needsAiAssist: !clearlyOutOfScope,
      explicitBlockId,
      detectedLanguages,
      detectedBlockId: block.id,
      blockName: block.name,
      campusQuery,
      ignoredUnrelatedClauses,
      engine: 'offline',
      modelUsed: 'Local IITH Router',
      scopeMessage: ambiguousCampus ? null : CAMPUS_ONLY_MESSAGE,
      clarificationQuestion: ambiguousCampus ? CLARIFICATION_QUESTION : null,
    };
  }

  const sortedIds = sortServiceIdsByPriority(matchedOrder);
  const routes = sortedIds.map((id) => {
    const segment = segmentByService.get(id);
    const route = buildRouteForService(SERVICE_BY_ID[id], block.id, campusQuery, segment);
    return { ...route, matchedPhrase: matchedHealthPhrase(route, segment) };
  });
  const hasEmergency = routes.some((r) => r.urgent);

  return {
    status: 'in_scope',
    routes,
    hasEmergency,
    needsAiAssist: false,
    explicitBlockId,
    detectedLanguages,
    detectedBlockId: block.id,
    blockName: block.name,
    campusQuery,
    ignoredUnrelatedClauses,
    engine: 'offline',
    modelUsed: 'Local IITH Router',
    scopeMessage: null,
    clarificationQuestion: null,
  };
}
