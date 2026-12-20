import { GmailSave } from './mailbox.tsx'
import { downloadDraft } from './email.ts'
import { useLayoutEffect, useRef, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Bookmark,
  Archive,
  ArchiveRestore,
  Ellipsis,
  ArrowLeft,
  Sparkles,
  Copy,
  Check,
  ArrowRight,
  TrendingUp,
  Info,
  ShieldAlert,
  ShieldCheck,
  CalendarDays,
  ScrollText,
  Layers,
  Wallet,
  Copyright,
  WandSparkles,
  LoaderCircle,
  RotateCcw,
  ArrowUpRight,
  Mail,
  PanelRight,
  History,
  Clock3,
  ArrowDownRight,
  FilePenLine,
  Download,
} from 'lucide-react'
import { usd, type Row, type Analysis } from './engine.ts'
import { Avatar, Brand, Cover } from './identity.tsx'
import { ask, useModel } from './ai.ts'
import { reviewInput, verifyDraft, reviewFindings } from './verify.ts'
import { termChanges } from './terms.ts'
import { analyze } from './engine.ts'
import { Modal } from './controls.tsx'
import { Note } from './workflow-ui.tsx'
import {
  reminder,
  displayTime,
  appointment,
  isStale,
  changes,
  type Edit,
  type ThreadMeta,
  type Audit,
  draftChecks,
} from './workflow.ts'
type Props = {
  saveAudit: (result: Audit) => void
  meta: ThreadMeta
  now: number
  schedule: () => void
  clearReminder: () => void
  saveNote: (note: string) => boolean
  row: Row
  group: Row[]
  index: number
  count: number
  go: (i: number) => void
  back: () => void
  profile: () => void
  compare: () => void
  archive: () => void
  archived: boolean
  bookmarked: boolean
  bookmark: () => void
  revise: () => void
  edit?: Edit
  change: (edit?: Edit) => void
  save: () => void
  tell: (v: string) => void
  reviewed: boolean
}
type Fact = keyof Analysis['evidence']
const terms: [Fact, string, typeof Wallet][] = [
  ['budget', 'Budget', Wallet],
  ['deliverable', 'Deliverables', Layers],
  ['date', 'Go live', CalendarDays],
  ['usage', 'Usage rights', Copyright],
  ['exclusive', 'Exclusivity', ScrollText],
]
function pretty(field: Fact, v: string) {
  if (!v) return 'Not stated'
  if (field === 'exclusive' && /^no |non-exclusive/i.test(v)) return 'None'
  if (field === 'deliverable') return v.replace(/^one /i, '1 ').replace(/^two /i, '2 ')
  if (field === 'usage')
    return v.replace(' of organic usage', ' organic').replace(' of organic use', ' organic')
  return v
}
export function Reader(props: Props) {
  const {
    row: { p, c, a },
    group,
    meta,
    now,
    schedule,
    clearReminder,
    saveNote,
    index,
    count,
    go,
    back,
    profile,
    compare,
    archive,
    archived,
    bookmarked,
    bookmark,
    revise,
    edit,
    change,
    save,
    tell,
    reviewed,
  } = props
  const [why, explain] = useState(false),
    [more, menu] = useState(false),
    [refine, styles] = useState(false),
    [busy, wait] = useState(false),
    [history, past] = useState(false),
    [details, expand] = useState(false),
    [fact, highlight] = useState<Fact>(),
    [suggestion, review] = useState(''),
    [copied, copy] = useState(false)
  const value = edit?.value ?? a.draft
  const info = useModel()
  const modelEnabled =
    info.ready && !(info.provider === 'OpenRouter' && (p.gmail || p.messageId || p.address))
  const { audit, issues, blocked } = draftChecks(props.row, value, meta.audit)
  const [checking, checkingNow] = useState(false)
  const saveAudit = useRef(props.saveAudit)
  const pending = useRef<AbortController | null>(null)
  useLayoutEffect(() => {
    saveAudit.current = props.saveAudit
  })
  useLayoutEffect(() => {
    checkingNow(false)
    wait(false)
    return () => pending.current?.abort()
  }, [value, a.draft])
  async function check() {
    checkingNow(true)
    const { signal } = (pending.current = new AbortController())
    try {
      const findings = await ask(
        { task: 'audit', brief: reviewInput(p, analyze(p, c)), draft: value },
        info,
        signal,
      )
      if (!signal.aborted)
        saveAudit.current({
          ...reviewFindings(findings),
          source: info.provider + ' · ' + info.model,
          value,
          base: a.draft,
        })
    } catch (error) {
      if (!signal.aborted) tell((error as Error).message)
    } finally {
      if (!signal.aborted) checkingNow(false)
    }
  }
  const stale = isStale(p, a.draft, edit)
  const locked = blocked || checking || stale
  const revision = p.history?.length ?? 0
  const status = reminder(meta, now)
  const updatedTerms = termChanges(p)
  const diff = changes(p).filter(
    (item) => item.label !== 'Usage' || !updatedTerms.some((t) => t.quote === item.current),
  )
  const field = useRef<HTMLTextAreaElement>(null)
  const text = useRef<HTMLDivElement>(null)
  const source = fact ? a.evidence[fact] : '',
    offset = source ? p.body.toLowerCase().indexOf(source.toLowerCase()) : -1
  useLayoutEffect(() => {
    const node = field.current
    if (!node) return
    function fit() {
      if (node) {
        node.style.height = '0'
        node.style.height = node.scrollHeight + 1 + 'px'
      }
    }
    fit()
    void document.fonts.ready.then(fit)
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [value, a.draft])
  async function improve(style: string) {
    styles(false)
    wait(true)
    const { signal } = (pending.current = new AbortController())
    try {
      const next = await ask({ task: 'write', draft: value, style }, info, signal)
      if (signal.aborted) return
      const invalid = verifyDraft(next, c, a)
      if (invalid.length) tell(invalid[0])
      else review(next)
    } catch (e) {
      if (!signal.aborted) tell((e as Error).message)
    } finally {
      if (!signal.aborted) wait(false)
    }
  }
  const outliers = group.filter((r) => r.a.action === 'Review rights')
  function leaveBrief(open: () => void) {
    expand(false)
    open()
  }
  const brief = (
    <>
      <section className="campaign">
        <Cover name={p.brand} />
        {group.length > 1 ? (
          <button className="compare" onClick={() => leaveBrief(compare)}>
            <span className="campaign-recipients">
              <span className="faces">
                {group
                  .filter((r) => r.c.id !== c.id)
                  .slice(0, 3)
                  .map((r) => (
                    <Avatar key={r.c.id} name={r.c.name} size={25} />
                  ))}
              </span>
              <b>
                {group.length - 1} other creator{group.length === 2 ? '' : 's'}
              </b>
            </span>
            <span className="campaign-context">
              {p.brand} emailed {group.length === 2 ? 'this creator' : 'each of them'} separately about
              the same campaign.
            </span>
            <span>
              Compare all {group.length} offers <ArrowUpRight size={14} />
            </span>
          </button>
        ) : (
          <div className="solo">Single pitch · {p.brand}</div>
        )}
        {group.length > 1 && outliers.length > 0 && (
          <button className="outlier" onClick={() => leaveBrief(compare)}>
            <span />
            {outliers.length === 1
              ? 'Check ' + outliers[0].c.name.split(' ')[0] + '’s usage rights'
              : 'Check usage rights on ' + outliers.length + ' offers'}
            <ChevronRight size={14} />
          </button>
        )}
      </section>
      <section className="facts">
        <h3>Deal brief</h3>
        {terms.map(([f, name, Icon]) => (
          <button
            key={f}
            disabled={!a.evidence[f]}
            title={a.evidence[f] ? 'Show in original email' : 'Not stated'}
            className={fact === f ? 'lit' : ''}
            onClick={() => {
              highlight(f === fact ? undefined : f)
              expand(false)
              text.current?.scrollIntoView({ block: 'nearest' })
            }}
          >
            <Icon />
            <span>{name}</span>
            <b>
              {pretty(f, a.evidence[f])}
              {f === 'budget' && a.assumedUSD && a.comparable && (
                <small className="currency-note">USD assumed</small>
              )}
            </b>
          </button>
        ))}
      </section>
      <section className="creator">
        <h3>Creator</h3>
        <button className="person" onClick={() => leaveBrief(profile)}>
          <Avatar name={c.name} size={41} />
          <div>
            <strong>{c.name}</strong>
            <span>{c.niche}</span>
          </div>
          <ChevronRight />
        </button>
        <div className="rate">
          <span>Reel rate</span>
          <b>{usd(c.rate)}</b>
        </div>
        <div className="rate">
          <span>Organic usage</span>
          <b>{c.rights} days</b>
        </div>
        {c.conflict && <div className="notice">{c.conflict}</div>}
      </section>
      <Note value={meta.note ?? ''} save={saveNote} />
      {!p.gmail && (
        <button className="link revise" onClick={() => leaveBrief(revise)}>
          <FilePenLine /> Update offer
        </button>
      )}
    </>
  )
  return (
    <>
      <article
        className="thread"
        onClick={(e) => {
          if (!(e.target as Element).closest('.dropdown')) {
            menu(false)
            styles(false)
          }
        }}
      >
        <div className="toolbar">
          <div className="actions">
            <button className="icon mobileback" aria-label="Back to inbox" onClick={back}>
              <ArrowLeft />
            </button>
            <span
              className={'badge ' + (a.kind === 'Paid' ? 'green' : a.kind === 'Suspicious' ? 'red' : '')}
            >
              <i />
              {a.kind === 'Paid' ? 'Paid partnership' : a.kind}
            </span>
          </div>
          <div className="actions">
            <button className="icon mobilebrief" aria-label="Deal brief" onClick={() => expand(true)}>
              <PanelRight />
            </button>
            {!archived && (
              <button
                className={'icon ' + (status ? 'on' : '')}
                aria-label={status === 'snoozed' ? 'Unsnooze' : 'Snooze'}
                title={status === 'snoozed' ? 'Unsnooze' : 'Snooze'}
                onClick={status === 'snoozed' ? clearReminder : schedule}
              >
                <Clock3 />
              </button>
            )}
            <button
              className="icon"
              onClick={bookmark}
              aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark'}
              title="Bookmark"
            >
              <Bookmark fill={bookmarked ? 'currentColor' : 'none'} />
            </button>
            <button
              className="icon archive"
              aria-label={archived ? 'Restore' : 'Archive'}
              title={archived ? 'Restore' : 'Archive'}
              onClick={archive}
            >
              {archived ? <ArchiveRestore /> : <Archive />}
            </button>
            <span className="divide" />
            <small>
              {index + 1} of {count}
            </small>
            <button
              className="icon"
              disabled={!index}
              aria-label="Previous email"
              onClick={() => go(index - 1)}
            >
              <ChevronLeft />
            </button>
            <button
              className="icon"
              disabled={index === count - 1}
              aria-label="Next email"
              onClick={() => go(index + 1)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
        {meta.wakeAt && (
          <div className="reminder">
            <Clock3 />
            <div>
              <b>{status === 'due' ? 'Follow up' : 'Snoozed until'}</b> {appointment(meta.wakeAt)}
            </div>
            <button className="link" onClick={clearReminder}>
              {status === 'due' ? 'Dismiss' : 'Return to inbox'}
            </button>
          </div>
        )}
        <h2 className="title">{p.subject}</h2>
        {group.length > 1 && (
          <button className="mobilegroup link" onClick={compare}>
            {group.length} separate emails · Compare offers <ArrowUpRight />
          </button>
        )}
        <div className="sender line">
          <Brand name={p.brand} size={42} />
          <div className="from">
            <strong>{p.sender}</strong> <span>at {p.brand}</span>
            <button onClick={profile}>
              To <b>{c.name}</b> <ChevronDown size={13} />
            </button>
          </div>
          <time title={p.receivedAt ? appointment(p.receivedAt) : undefined}>
            {p.receivedAt ? displayTime(p.receivedAt, now) : p.time}
          </time>
          <div className="dropdown">
            <button className="icon" aria-label="Message options" onClick={() => menu(!more)}>
              <Ellipsis />
            </button>
            {more && (
              <div className="menu">
                {!p.gmail && (
                  <button
                    onClick={() => {
                      menu(false)
                      revise()
                    }}
                  >
                    <FilePenLine />
                    Update offer
                  </button>
                )}
                {a.draft && !locked && (
                  <button
                    onClick={() => {
                      menu(false)
                      downloadDraft(p, value)
                    }}
                  >
                    <Download />
                    Export draft (.eml)
                  </button>
                )}
                <button onClick={archive}>
                  <Archive />
                  {archived ? 'Restore' : 'Archive'}
                </button>
                <button
                  onClick={() => {
                    menu(false)
                    explain(true)
                  }}
                >
                  <Info />
                  Decision details
                </button>
              </div>
            )}
          </div>
        </div>
        {!!revision && (
          <div className="offer-diff">
            <button className="history" onClick={() => past(!history)} aria-expanded={history}>
              <History />
              <strong>Offer updated</strong>
              <span>
                {history ? 'Hide history' : 'View history'} ({revision})
              </span>
              <ChevronDown className={history ? 'up' : ''} />
            </button>
            {diff.map((item) => (
              <div className="change" key={item.label}>
                <span>{item.label}</span>
                <del>{item.old}</del>
                <ArrowRight size={14} />
                <b>{item.current}</b>
              </div>
            ))}
            {updatedTerms.map(({ label, quote }) => (
              <div key={label} className="term-change">
                <b>{label}</b> “{quote}”
              </div>
            ))}
            {history &&
              p.history?.map((item, i) => (
                <div className="prior" key={i}>
                  <b>Offer {i + 1}</b> <time>{p.previousTimes?.[i]}</time>
                  <p>{item}</p>
                </div>
              ))}
          </div>
        )}
        <div ref={text} className="bodycopy">
          {p.body.split(/\n\n+/).map((para, i) => {
            const start = offset >= 0 ? para.toLowerCase().indexOf(source.toLowerCase()) : -1
            return (
              <div key={i} style={{ whiteSpace: 'pre-wrap' }}>
                {start >= 0 ? (
                  <>
                    {para.slice(0, start)}
                    <mark>{para.slice(start, start + source.length)}</mark>
                    {para.slice(start + source.length)}
                  </>
                ) : (
                  para
                )}
              </div>
            )
          })}
        </div>
        <section className="draft">
          <div className="drafttop line">
            <h3>
              <Sparkles className="star" />
              {a.draft ? 'Suggested reply' : 'Review required'}
            </h3>
            {a.draft && (
              <div className="actions">
                <div className="dropdown">
                  <button
                    className="refine"
                    onClick={() => styles(!refine)}
                    disabled={busy || locked || !modelEnabled}
                  >
                    {busy ? (
                      <>
                        <LoaderCircle className="spin" />
                        Refining
                      </>
                    ) : (
                      <>
                        <WandSparkles />
                        Refine
                        <ChevronDown />
                      </>
                    )}
                  </button>
                  {refine && (
                    <div className="menu">
                      <small>
                        {info.provider === 'OpenRouter' ? 'Share draft with OpenRouter' : info.provider}
                      </small>
                      {['warmer', 'more concise', 'more formal'].map((t, i) => (
                        <button key={t} onClick={() => improve(t)}>
                          {['Make warmer', 'Shorten', 'More formal'][i]}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  className="icon"
                  disabled={locked}
                  aria-label="Copy reply"
                  title="Copy reply"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(value)
                      copy(true)
                      tell('Reply copied')
                      setTimeout(() => copy(false), 1800)
                    } catch {
                      field.current?.select()
                      tell('Select and copy this draft')
                    }
                  }}
                >
                  {copied ? <Check /> : <Copy />}
                </button>
              </div>
            )}
          </div>
          <button
            className={'decision ' + (a.review ? 'attention' : '')}
            onClick={() => explain(!why)}
            aria-expanded={why}
          >
            {a.action === 'Counter' ? <TrendingUp /> : a.review ? <ShieldAlert /> : <Mail />}
            <b>{a.title}</b>
            <span>
              Why? <ChevronDown className={why ? 'up' : ''} />
            </span>
          </button>
          {why && (
            <div className="why">
              {a.why}
              {!revision &&
                updatedTerms.map(({ label, quote }) => (
                  <div key={label} className="term-change">
                    <b>{label}</b> “{quote}”
                  </div>
                ))}
              {p.insight?.strategy && (
                <small>
                  Model suggestion · {p.insight.strategy} &nbsp; After policy · {a.action}
                </small>
              )}
              {p.insight && (
                <small>
                  {p.latency
                    ? (p.sourceModel ?? 'Local AI') + ' · ' + (p.latency / 1000).toFixed(1) + 's'
                    : 'Model replay'}{' '}
                  + policy checks{p.latency && !p.generated && a.draft ? ' · Template reply' : ''}
                </small>
              )}
              {!p.insight && (
                <small>Local policy checks {p.modelWarning && ' · ' + p.modelWarning}</small>
              )}
            </div>
          )}
          {!a.draft && !why && <p>{a.why}</p>}
          {stale && (
            <div className="notice">
              This draft needs review. Your previous text is preserved.{' '}
              {a.draft && (
                <button className="link" onClick={() => review(a.draft)}>
                  Compare suggestion
                </button>
              )}
            </div>
          )}
          {a.draft && (
            <textarea
              ref={field}
              className="reply"
              aria-label="Edit suggested reply"
              value={value}
              onChange={(e) =>
                change({
                  value: e.target.value,
                  base: edit?.base ?? a.draft,
                  revision: edit ? (edit.revision ?? 0) : revision,
                  saved: false,
                })
              }
            />
          )}
          {a.draft && !stale && (
            <section className={'draft-checks' + (blocked ? ' notice' : '')} aria-live="polite">
              <div className="line">
                <span title="Checks prices, usage rights, commitments and internal pricing language">
                  {checking ? (
                    <LoaderCircle className="spin" />
                  ) : blocked ? (
                    <ShieldAlert />
                  ) : (
                    <ShieldCheck />
                  )}
                  {checking
                    ? 'Reviewing draft with ' + info.provider + '…'
                    : blocked
                      ? 'Review before saving'
                      : audit
                        ? (audit.advisories?.length ? 'Review note · ' : 'No issues flagged · ') +
                          audit.source.split(' · ')[0]
                        : 'No issues flagged by rules'}
                </span>
                {modelEnabled && !issues.length && !audit && !checking && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={check}
                    title={'Checks the email and draft with ' + info.model}
                  >
                    Review with {info.provider}
                  </button>
                )}
              </div>
              {issues.map((issue) => (
                <div key={issue}>{issue}</div>
              ))}
              {audit?.advisories?.map(({ quote }, i) => (
                <div key={i}>
                  The model questioned pricing, but this line contains no clear price. “{quote}”
                </div>
              ))}
              {audit?.issues.map(({ quote, problem }, i) => (
                <div key={i}>
                  {problem} · “{quote}”
                </div>
              ))}
            </section>
          )}
          {p.gmail && a.draft && !locked && <GmailSave p={p} value={value} />}
          <div className="draftbottom line">
            {a.draft ? (
              <div className="actions">
                {edit ? (
                  <>
                    <button
                      className="icon"
                      title="Restore suggestion"
                      aria-label="Restore suggestion"
                      onClick={() => review(a.draft)}
                    >
                      <RotateCcw />
                    </button>
                    <small>
                      {stale ? 'Previous draft' : edit.saved && !blocked ? 'Saved' : 'Edited'}
                    </small>
                  </>
                ) : (
                  <>
                    <ArrowDownRight />
                    <span>
                      Reply to {p.sender.split(' ')[0]} for {c.name.split(' ')[0]}
                    </span>
                  </>
                )}
              </div>
            ) : (
              <span>{reviewed ? 'Reviewed' : 'No reply drafted'}</span>
            )}
            <button
              className="primary"
              disabled={busy || (!stale && locked)}
              onClick={() => (stale && a.draft ? review(a.draft) : save())}
            >
              {a.draft ? (stale ? 'Review changes' : 'Save & next') : 'Mark reviewed'}
              <ArrowRight />
            </button>
          </div>
        </section>
      </article>
      <aside className="brief">{brief}</aside>
      {details && (
        <Modal close={() => expand(false)} title="Pitch details">
          {brief}
        </Modal>
      )}
      {suggestion && (
        <Modal close={() => review('')} title="Review suggestion">
          <p className="old">{value}</p>
          <p className="bodycopy">{suggestion}</p>
          <div className="line">
            <button
              className="link"
              onClick={() => {
                if (stale) change({ value, base: a.draft, revision, saved: false })
                review('')
              }}
            >
              Keep mine
            </button>
            <button
              className="primary"
              onClick={() => {
                if (suggestion === a.draft) change()
                else change({ base: a.draft, value: suggestion, revision, saved: false })
                review('')
              }}
            >
              Use suggestion
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
