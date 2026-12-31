const sourcePath = '/case-study/';
const diagrams = [
  ['01-system-degradation', 'Service outages and recovery', 'Follow a request through cached answers, the approved-source and office-directory fallbacks, and the practice outbox.'],
  ['02-midflight-revision-sequence', 'Deadline revised mid-answer', 'The second check discards the 15 January draft and returns the 18 January notice, A-FIN-02.'],
  ['03-multicampus-cache-epoch', 'Campus and cache isolation', 'A Finance update invalidates that campus’s Finance cache. Hostel and Campus B retain their own entries.'],
  ['04-roadmap-graduation-gates', 'Pilot and graduation gates', 'Four workweeks establish cited answers. Routing and reminders follow when their pilot criteria are met.'],
];
const benchmarks = [
  ['Cold fee question', '32', '32', '1', '1,035.72 ms'],
  ['Warm fee cache', '640', '32', '0', '9.02 ms'],
  ['AI offline, source only', '640', '32', '0', '3.86 ms'],
  ['Queued burst, five questions', '2,000', '32', '0', '242.39 ms'],
  ['100 requests/s for 60 seconds', '6,000', '5', '0', '3.28 ms'],
];
const weeks = [
  ['Approve sources', 'Assign notice owners and scope campus roles, records and audit logs.'],
  ['Verify answers', 'Validate notice approval, expiry and replacement during an answer.'],
  ['Restore service', 'Pilot one office inbox and verify retry without duplicate deliveries.'],
  ['Test the peak', 'Run 2,000 simultaneous clients with mixed and uncached questions.'],
];
const link = 'font-semibold text-sky-700 dark:text-sky-300 underline underline-offset-4';

export default function CaseStudyEvidence() {
  return (
    <div className="space-y-5">
      <section aria-labelledby="case-flowcharts" className="space-y-2">
        <h3 id="case-flowcharts" className="font-display text-lg font-bold">Architecture flowcharts</h3>
        {diagrams.map(([id, title, summary]) => (
          <details key={id} className="rounded-2xl border border-[var(--border-subtle)] px-4 py-3">
            <summary className="cursor-pointer font-semibold">{title}</summary>
            <p className="my-3 text-sm text-[var(--text-secondary)]">{summary}</p>
            <a href={sourcePath + id + '.svg'} target="_blank" rel="noreferrer" className={link}>
              <img loading="lazy" className="mb-3 w-full rounded-xl" src={sourcePath + id + '.svg'} alt={title + ' flowchart'} />
              Open full-size flowchart
            </a>
          </details>
        ))}
      </section>
      <section aria-labelledby="case-benchmarks" className="space-y-2">
        <h3 id="case-benchmarks" className="font-display text-lg font-bold">Local prototype results</h3>
        <p className="text-sm text-[var(--text-secondary)]">Recorded on Apple M4 with Node and Qwen 3 4B. All 12 scripted checks passed in that prototype. A production test with 2,000 simultaneous clients and novel uncached questions remains a pilot milestone.</p>
        <div className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)]" tabIndex={0} role="region" aria-label="Scrollable prototype results">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <caption className="sr-only">Latency and AI calls measured in the local prototype</caption>
            <thead className="bg-[var(--bg-surface-subtle)]"><tr>
              {['Workload', 'Requests', 'In flight', 'AI calls', 'P95 latency'].map(column => <th className="p-3" key={column} scope="col">{column}</th>)}
            </tr></thead>
            <tbody>{benchmarks.map(([name, ...values]) => (
              <tr className="border-t border-[var(--border-subtle)]" key={name}>
                <th className="p-3 font-medium" scope="row">{name}</th>
                {values.map((value, index) => <td className="p-3 tabular-nums whitespace-nowrap" key={index}>{value}</td>)}
              </tr>
            ))}</tbody>
          </table>
        </div>
      </section>
      <section aria-labelledby="case-plan" className="space-y-3">
        <h3 id="case-plan" className="font-display text-lg font-bold">Four-week pilot</h3>
        <p className="text-sm text-[var(--text-secondary)]">Start with cited answers (4.85/5), then smart routing (2.75/5) and opt-in reminders (2.15/5). Revisit the order after a 50-question pilot comparing net staff time saved.</p>
        <ol className="grid gap-2 sm:grid-cols-2">
          {weeks.map(([title, summary], index) => (
            <li key={title} className="rounded-2xl bg-[var(--bg-surface-subtle)] px-4 py-3 text-sm">
              <strong>Week {index + 1} · {title}</strong><p className="mt-1 text-[var(--text-secondary)]">{summary}</p>
            </li>
          ))}
        </ol>
        <p className="text-sm font-semibold">Pause the pilot immediately if a retired deadline or another campus’s data appears.</p>
        <details className="rounded-2xl border border-[var(--border-subtle)] px-4 py-3 text-sm">
          <summary className="cursor-pointer font-semibold">When routing and reminders are ready</summary>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-[var(--text-secondary)]">
            <li>Routing requires at least 80% coverage of the top 50 intents, at least 95% citation faithfulness, zero policy-decision violations, at least 65% cache hits, a fallback p95 below 200 ms, and two weeks of unresolved-query logs.</li>
            <li>Reminders require at least 88% routing precision, fewer than 12% reassignments, approved opt-in consent and privacy review, and one academic cycle of telemetry.</li>
          </ul>
        </details>
      </section>
    </div>
  );
}
