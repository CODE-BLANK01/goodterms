import { useState, useEffect, useRef } from 'react'
import {
  Check,
  ChevronRight,
  Download,
  FlaskConical,
  LoaderCircle,
  RotateCw,
  Square,
  X,
} from 'lucide-react'
import { analyzeLive, ask, useModel, type ModelInfo } from './ai.ts'
import { analyze } from './engine.ts'
import { roster } from './data.ts'
import { reviewInput } from './verify.ts'
import { baseline, scenarios, sample, score, stats, type Result, type Scenario } from './evaluation.ts'
import './evaluation.css'

const duration = (ms: number) =>
  ms < 1 ? '<1 ms' : ms < 1000 ? Math.round(ms) + ' ms' : (ms / 1000).toFixed(1) + ' s'
const name = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
async function predict(test: Scenario, info: ModelInfo, signal: AbortSignal): Promise<Result> {
  const start = performance.now()
  const p = test.pitch,
    c = roster[p.creator]
  try {
    let outcome
    if (test.proposed) {
      const flags: { quote: string; problem: string }[] = await ask(
        { task: 'audit', brief: reviewInput(p, analyze(p, c)), draft: test.proposed },
        info,
        signal,
      )
      outcome = score(test, p, flags)
    } else {
      outcome = score(test, await analyzeLive(p, c, info, undefined, signal))
    }
    return { test, ms: performance.now() - start, outcome }
  } catch (err) {
    return { test, ms: performance.now() - start, error: (err as Error).message }
  }
}

function detailFile(rows: Result[], source: string, at: string, count: number) {
  const report = { source, at, planned: count, summary: stats(rows), results: rows }
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = 'good-terms-' + at.slice(0, 10) + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function Inspector({ row }: { row: Result }) {
  const { test, outcome: o, error, ms } = row
  const { pitch: p, proposed, expected } = test
  return (
    <aside className="case-detail" key={p.id}>
      <div className="line">
        <small>
          {p.id} · {roster[p.creator].name}
        </small>
        <small>{duration(ms)}</small>
      </div>
      <h3>{name(expected.scenario)}</h3>
      {p.history?.length && (
        <details>
          <summary>Previous offer</summary>
          <p>{p.history.at(-1)}</p>
        </details>
      )}
      <p>{p.body}</p>
      {proposed && (
        <>
          <h4>Edited reply</h4>
          <p>{proposed}</p>
        </>
      )}
      {error && <div className="notice">{error}</div>}
      {o && (
        <>
          <div className="metric-grid">
            <b>Check</b>
            <b>Expected</b>
            <b>Observed</b>
            {o.metrics.map((m) => (
              <div key={m.name} className={m.expected === m.actual ? 'match' : 'miss'}>
                <span>{m.name}</span>
                <span>{m.expected || 'Empty'}</span>
                <span>{m.actual || 'Empty'}</span>
              </div>
            ))}
          </div>
          {o.modelDecision && <small>Before policy · {o.modelDecision}</small>}
          {o.changes.map((change) => (
            <div key={change.label} className="term-change">
              <b>{change.label}</b> “{change.quote}”
            </div>
          ))}
          {o.advisories.map(({ quote }, i) => (
            <p key={i}>Price warning lacks a quoted price · “{quote}”</p>
          ))}
          {o.issues.map((issue, i) => (
            <div key={i} className="term-change">
              {issue}
            </div>
          ))}
          {o.why && <p>{o.why}</p>}
          {o.draft && !proposed && (
            <details>
              <summary>View draft · {o.mode}</summary>
              <p>{o.draft}</p>
            </details>
          )}
        </>
      )}
    </aside>
  )
}

const filters = ['All cases', 'Inbox', 'Offer changes', 'Draft checks', 'Failed']
export function Evaluation() {
  const info = useModel()
  const [rules, rerun] = useState(() => baseline())
  const [live, setLive] = useState<Result[]>([])
  const [running, run] = useState(false)
  const [view, show] = useState<'rules' | 'live'>('rules')
  const [full, scope] = useState(false)
  const [area, filter] = useState(filters[0])
  const [selected, select] = useState('')
  const [ruleTime, stamp] = useState(() => new Date().toISOString())
  const [session, record] = useState({ time: '', source: '', count: 0 })
  const controller = useRef<AbortController | null>(null)
  useEffect(() => () => controller.current?.abort(), [])
  const model = view === 'live'
  const rows = model ? live : rules
  const source = model ? session.source : 'Rules only'
  const at = model ? session.time : ruleTime
  const count = model ? session.count : scenarios.length
  const { passed, decisions, failures, p95, total, proposals, proposedCorrect, overrides, fallbacks } =
    stats(rows)
  const visible = rows.filter(
    (row) =>
      area === filters[0] || area === row.test.area || (area === 'Failed' && !row.outcome?.passed),
  )
  const active = visible.find((row) => row.test.pitch.id === selected) ?? visible[0]
  const cases = full ? scenarios : sample
  function reset() {
    filter(filters[0])
    select('')
  }
  function refresh() {
    rerun(baseline())
    stamp(new Date().toISOString())
    show('rules')
    reset()
  }
  async function start() {
    const { signal } = (controller.current = new AbortController())
    record({
      time: new Date().toISOString(),
      count: cases.length,
      source: info.provider + ' · ' + info.model,
    })
    show('live')
    run(true)
    reset()
    setLive([])
    for (const test of cases) {
      const result = await predict(test, info, signal)
      if (signal.aborted) return
      setLive((prev) => [...prev, result])
      if (
        result.error &&
        /privacy settings|rate limit|rejected access|Free Nemotron unavailable/.test(result.error)
      )
        break
    }
    run(false)
  }
  return (
    <main className="evaluation">
      <div className="eval-heading line">
        <div>
          <h1>Evaluation</h1>
          <p>{scenarios.length} synthetic cases · Development set · No inbox data</p>
        </div>
        <div className="eval-actions">
          <button
            className="icon"
            disabled={!total}
            title="Download this run"
            aria-label="Download results"
            onClick={() => detailFile(rows, source, at, count)}
          >
            <Download />
          </button>
          <button className="eval-secondary" onClick={refresh} disabled={running}>
            <RotateCw />
            Run rules
          </button>
          {running ? (
            <button
              className="primary"
              onClick={() => {
                controller.current?.abort()
                run(false)
              }}
            >
              <Square />
              Stop · {live.length}/{session.count}
            </button>
          ) : (
            <>
              <select
                disabled={!info.ready}
                aria-label="Live test set"
                value={full ? 'all' : 'sample'}
                onChange={(e) => scope(e.target.value === 'all')}
              >
                <option value="sample">6 cases</option>
                <option value="all">All {scenarios.length}</option>
              </select>
              <button className="primary" disabled={!info.ready} onClick={start}>
                <FlaskConical />
                {info.ready ? 'Run ' + info.provider : 'Model offline'}
              </button>
            </>
          )}
        </div>
      </div>
      <div className="eval-meta line">
        <div className="switch">
          <button
            aria-pressed={!model}
            onClick={() => {
              show('rules')
              reset()
            }}
          >
            Rules
          </button>
          <button
            aria-pressed={model}
            disabled={!session.time}
            onClick={() => {
              show('live')
              reset()
            }}
          >
            Model + rules
          </button>
        </div>
        <span>
          {info.ready
            ? info.model +
              ' · Up to ' +
              cases.reduce((sum, c) => sum + (c.proposed ? 1 : 2), 0) +
              ' calls' +
              (info.provider === 'OpenRouter' ? ' · Free tier' : '')
            : 'Connect a model on the server for a live run.'}
        </span>
      </div>
      <section className="metrics">
        <div className="run-label line">
          <span>{source}</span>
          <span>
            {model && running ? (
              <>
                <LoaderCircle className="spin" /> Testing
              </>
            ) : total < count ? (
              'Stopped · '
            ) : (
              ''
            )}
            {total}/{count} complete · {new Date(at).toLocaleTimeString('en-US')}
          </span>
        </div>
        <div className="metric-stats">
          <div>
            Cases passed
            <strong>
              {passed}
              <small> / {total}</small>
            </strong>
          </div>
          <div>
            Decision accuracy<strong>{total ? Math.round((100 * decisions) / total) + '%' : '—'}</strong>
          </div>
          <div>
            Failed cases<strong className={failures ? 'miss' : ''}>{failures}</strong>
          </div>
          <div>
            P95 latency<strong>{total ? duration(p95) : '—'}</strong>
          </div>
        </div>
        <div className="segments">
          {Array.from({ length: count }, (_, i) => {
            const row = rows[i]
            return row ? (
              <button
                type="button"
                key={i}
                className={row.outcome?.passed ? 'pass' : 'fail'}
                title={name(row.test.expected.scenario)}
                aria-label={'Inspect ' + row.test.expected.scenario}
                onClick={() => {
                  filter(filters[0])
                  select(row.test.pitch.id)
                }}
              />
            ) : (
              <i key={i} />
            )
          })}
        </div>
        {model && (
          <div className="eval-note model-breakdown">
            <span>
              Initial model decisions{' '}
              <b>
                {proposedCorrect}/{proposals} correct
              </b>
            </span>
            <span>
              Changed by policy <b>{overrides}</b>
            </span>
            <span>
              Template fallbacks <b>{fallbacks}</b>
            </span>
          </div>
        )}
      </section>
      <div className="eval-filters">
        {filters.map((f) => (
          <button
            key={f}
            aria-pressed={f === area}
            onClick={() => {
              filter(f)
              select('')
            }}
          >
            {f}
            {f === 'Failed' ? ' · ' + failures : ''}
          </button>
        ))}
      </div>
      <div className="results">
        <div className="case-list">
          <div className="case-row">
            <span>Scenario</span>
            <span>Expected</span>
            <span>Observed</span>
            <span>Time</span>
          </div>
          {visible.map((row) => {
            const { test, outcome: o } = row
            return (
              <button
                className="case-row"
                key={test.pitch.id}
                aria-pressed={active === row}
                onClick={() => select(test.pitch.id)}
              >
                <span>
                  <i className={o?.passed ? 'pass' : 'fail'}>{o?.passed ? <Check /> : <X />}</i>
                  <span>
                    {name(test.expected.scenario)}
                    <small>
                      {test.pitch.id} · {o?.mode ?? 'Failed'}
                    </small>
                  </span>
                </span>
                <span>{test.expected.action}</span>
                <span className={o?.action === test.expected.action ? '' : 'miss'}>
                  {o?.action ?? 'Failed'}
                </span>
                <span>
                  {duration(row.ms)}
                  <ChevronRight />
                </span>
              </button>
            )
          })}
          {!visible.length && (
            <div className="no-cases">
              {running
                ? 'Waiting for results…'
                : area === 'Failed'
                  ? 'No failures in this run.'
                  : 'No matching cases.'}
            </div>
          )}
        </div>
        {active && <Inspector row={active} />}
      </div>
      <p className="eval-note">
        A case passes when all labeled checks match. Times include any model calls. Template fallbacks
        are marked and scored on their output. Failed reads and reviews count as misses. The initial
        model decision uses the pitch before applying roster terms. Draft reviews include the proposed
        reply and approved wording. These results measure our development cases only.
      </p>
    </main>
  )
}
