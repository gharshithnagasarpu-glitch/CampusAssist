import { scrollCampusTo } from '../lib/campusScroll';
import { useEffect, useRef, useState } from 'react';
import { BookOpenCheck, FlaskConical } from 'lucide-react';
import { CASE_QUESTIONS, CASE_STAGES, createCaseStudy } from '../lib/caseStudy';
import CaseStudyEvidence from './CaseStudyEvidence';

const field = 'mt-1 block w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-2.5 text-sm font-medium';
const button = 'cursor-pointer rounded-xl px-3 py-2 text-sm font-semibold disabled:cursor-default disabled:opacity-50';
const secondary = button + ' border border-[var(--border-subtle)] hover:bg-[var(--bg-surface-subtle)]';
const primary = button + ' bg-sky-700 text-white hover:bg-sky-800 dark:bg-sky-300 dark:text-sky-950 dark:hover:bg-sky-200';

function browserStudy() {
  let storage;
  try { storage = window.localStorage; } catch { /* private storage may be disabled */ }
  return createCaseStudy({ storage, locks: navigator.locks });
}

export default function NoticeDemo() {
  const [study] = useState(browserStudy);
  const [panel, setPanel] = useState('practice');
  const [campus, setCampus] = useState('A');
  const [topic, setTopic] = useState('fees');
  const [controls, setControls] = useState(() => study.snapshot('A'));
  const [result, setResult] = useState(null);
  const [activity, setActivity] = useState('');
  const [busy, setBusy] = useState(false);
  const generation = useRef(0);
  const section = useRef(null);
  const ticket = controls.tickets.find(item => item.topic === topic);

  useEffect(() => {
    function openLinkedSection() {
      if (window.location.hash !== '#case-study' || !section.current) return;
      section.current.open = true;
      scrollCampusTo(section.current, { immediate: true });
    }
    openLinkedSection();
    window.addEventListener('hashchange', openLinkedSection);
    return () => window.removeEventListener('hashchange', openLinkedSection);
  }, []);

  useEffect(() => {
    const sync = () => {
      generation.current++;
      setControls(study.snapshot(campus));
      setResult(null);
    };
    // Another tab can update the practice settings while this one is open.
    function onStorage(event) {
      if (event.key === 'campus-assistant.case-study.v1' || event.key === null) sync();
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [campus, study]);

  async function run(operation) {
    setBusy(true);
    setActivity('');
    try {
      await operation();
    } catch {
      setActivity('The practice action failed. Please try again.');
    } finally {
      setControls(study.snapshot(campus));
      setBusy(false);
    }
  }

  async function ask() {
    const version = generation.current;
    setResult(null);
    const answer = await study.ask(campus, CASE_QUESTIONS[topic]);
    if (version === generation.current) setResult(answer);
  }

  async function reviseDuringAnswer() {
    const version = generation.current;
    setResult(null);
    await study.setControl('A', 'register', true);
    await study.setControl('A', 'ai', true);
    await study.setControl('A', 'stage', 'extended');
    await study.setControl('A', 'stage', 'original');
    const pending = study.ask('A', CASE_QUESTIONS.fees);
    await study.setControl('A', 'stage', 'extended');
    const answer = await pending;
    if (version === generation.current) setResult(answer);
  }

  async function burst() {
    const version = generation.current;
    setResult(null);
    await study.setControl('A', 'register', true);
    await study.setControl('A', 'ai', true);
    await study.setControl('A', 'stage', 'extended');
    await study.setControl('A', 'stage', 'original');
    const before = study.modelCalls();
    const [answer] = await Promise.all(Array.from({ length: 32 }, () => study.ask('A', CASE_QUESTIONS.fees)));
    if (version !== generation.current) return;
    setResult(answer);
    const calls = study.modelCalls() - before;
    setActivity('32 simultaneous practice requests shared ' + calls + (calls === 1 ? ' answer job.' : ' answer jobs.'));
  }

  function update(key, value) {
    setControls(current => ({ ...current, [key]: value }));
    if (key !== 'delivery') setResult(null);
    return run(() => study.setControl(campus, key, value));
  }

  return (
    <details ref={section} id="case-study" className="mt-4 scroll-mt-28 border-t border-[var(--border-subtle)] pt-4">
      <summary className="cursor-pointer rounded-xl py-2 font-semibold">CampusAssist case study</summary>
      <div className="mt-2 space-y-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Case study views">
          {[[FlaskConical, 'practice', 'Practice scenarios'], [BookOpenCheck, 'evidence', 'Architecture & evidence']].map(([Icon, id, label]) => (
            <button key={id} type="button" aria-pressed={panel === id} onClick={() => setPanel(id)}
              className={(panel === id ? primary : secondary) + ' inline-flex items-center gap-2'}>
              <Icon className="size-4" aria-hidden="true" />{label}
            </button>
          ))}
        </div>
        {panel === 'evidence' ? <CaseStudyEvidence /> : (
          <div className="space-y-4">
            <p className="text-sm text-[var(--text-secondary)]">
              Campuses A and B use fictional notices. Practice requests are saved on this browser and delivered to a simulated office.
            </p>
            <fieldset disabled={busy} className="space-y-4">
              <legend className="sr-only">Practice scenario controls</legend>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-sm font-semibold">
                <label><span id="case-campus-label">Campus</span>
                  <select className={field} aria-labelledby="case-campus-label" value={campus} onChange={event => {
                    const next = event.target.value;
                    setCampus(next); setControls(study.snapshot(next)); setResult(null); setActivity('');
                  }}>
                    <option value="A">Campus A</option><option value="B">Campus B</option>
                  </select>
                </label>
                <label className="lg:col-span-2">Student question
                  <select className={field} aria-labelledby="case-question-label" value={topic} onChange={event => {
                    setTopic(event.target.value); setResult(null); setActivity('');
                  }}>
                    {Object.entries(CASE_QUESTIONS).map(([id, question]) => <option key={id} value={id}>{question}</option>)}
                  </select>
                </label>
                {campus === 'A' && topic === 'fees' && (
                  <label><span id="case-notice-label">Fee notice</span>
                    <select className={field} aria-labelledby="case-notice-label" value={controls.stage} onChange={event => update('stage', event.target.value)}>
                      {Object.entries(CASE_STAGES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                    </select>
                  </label>
                )}
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                {[['ai', 'Answer service offline'], ['register', 'Notice register offline'], ['delivery', 'Office delivery offline']].map(([id, label]) => (
                  <label className="inline-flex items-center gap-2" key={id}>
                    <input type="checkbox" className="size-4 accent-sky-600" checked={!controls[id]} onChange={event => update(id, !event.target.checked)} />{label}
                  </label>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={primary} onClick={() => run(ask)}>Run question</button>
                {campus === 'A' && topic === 'fees' && <>
                  <button type="button" className={secondary} onClick={() => run(reviseDuringAnswer)}>Revise during answer</button>
                  <button type="button" className={secondary} onClick={() => run(burst)}>Run 32 together</button>
                </>}
              </div>
            </fieldset>
            <div aria-live="polite" aria-busy={busy} className="space-y-3 text-sm">
              {activity && <p role="status">{activity}</p>}
              {result && (
                <article className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-4 space-y-2">
                  <h3 className="text-base font-bold">{result.title}</h3>
                  <p>{result.message}</p>
                  <p className="text-[var(--text-secondary)]">Campus {campus} · {result.office}{result.tier && ' · ' + result.tier}</p>
                  {result.revisionDiscarded && <p className="font-semibold">The revision changed during generation. The original draft was discarded.</p>}
                  {result.documents.map(document => (
                    <details key={document.id} className="border-t border-[var(--border-subtle)] pt-2">
                      <summary className="cursor-pointer font-semibold">{document.id} · {document.title}</summary>
                      <p className="mt-1">{document.excerpt}</p>
                      <p className="mt-1 text-[var(--text-secondary)]">Published {document.published}{document.replaces && ' · Replaces ' + document.replaces}</p>
                    </details>
                  ))}
                  {result.kind === 'refer' && !ticket && (
                    <button type="button" disabled={busy} className={secondary}
                      onClick={() => run(() => study.queueTicket(campus, topic, result))}>Queue practice request</button>
                  )}
                </article>
              )}
              {controls.tickets.length > 0 && (
                <details open className="rounded-2xl border border-[var(--border-subtle)] p-4">
                  <summary className="cursor-pointer font-semibold">Campus {campus} practice requests</summary>
                  <ul className="mt-2 space-y-2">
                    {controls.tickets.map(item => (
                      <li key={item.id} className="border-t border-[var(--border-subtle)] pt-2">
                        <p className="font-semibold">{item.office} · {item.status}</p>
                        <p className="text-[var(--text-secondary)]">{item.id} · {item.deliveries === 1 ? '1 delivery' : 'Waiting for office recovery'}</p>
                        {item.sources.length > 0 && <p className="text-[var(--text-secondary)]">Sources {item.sources.join(', ')}</p>}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          </div>
        )}
      </div>
    </details>
  );
}
