import { profileOf } from './profiles.ts'
import { historyFor } from './intake.ts'
import { Mailbox } from './mailbox.tsx'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  X,
  ArrowUpRight,
  Plus,
  ChevronRight,
  LoaderCircle,
  AlertTriangle,
  Sparkles,
  ArrowRight,
} from 'lucide-react'
import { Avatar, Cover } from './identity.tsx'
import { readMail } from './email.ts'
import { analyzeLive, useModel } from './ai.ts'
import { usd, campaignProduct, rateGaps, type Row } from './engine.ts'
import { solra, type Creator, type Pitch } from './data.ts'

export function Modal({
  close,
  title,
  children,
  wide = false,
}: {
  close: () => void
  title: string
  children: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      className={wide ? 'wide' : ''}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
      aria-label={title}
    >
      <div className="modalbody">
        <div className="line heading">
          <h2>{title}</h2>
          <button aria-label="Close" className="icon" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Profile({ creator, update }: { creator: Creator; update: (c: Creator) => void }) {
  const [c, set] = useState(creator)
  const profile = profileOf(c.name)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        update(c)
      }}
    >
      <div className="person creator-profile">
        <Avatar name={c.name} size={100} />
        <div>
          <h3>{c.name}</h3>
          <span>
            {c.niche}
            {profile && ' · ' + profile.specialty}
          </span>
          {profile && <p>{profile.bio}</p>}
        </div>
      </div>
      <div className="pair">
        <label>
          Reel rate (USD)
          <input
            type="number"
            required
            min="1"
            max="1000000"
            value={c.rate || ''}
            onChange={(e) => set({ ...c, rate: +e.target.value })}
          />
        </label>
        <label>
          Organic usage (days)
          <input
            type="number"
            required
            min="1"
            max="365"
            value={c.rights || ''}
            onChange={(e) => set({ ...c, rights: +e.target.value })}
          />
        </label>
      </div>
      <label className="check">
        <input type="checkbox" checked={c.gifts} onChange={() => set({ ...c, gifts: !c.gifts })} />
        Open to gifting
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={c.affiliate}
          onChange={() => set({ ...c, affiliate: !c.affiliate })}
        />
        Open to affiliate partnerships
      </label>
      {c.conflict && <p className="notice">{c.conflict}</p>}
      <p className="muted">Updating terms recalculates suggestions. Your edits stay intact.</p>
      <button className="primary">
        Save terms <ArrowRight />
      </button>
    </form>
  )
}
export function ImportPitch({
  people,
  original,
  sample = false,
  batch,
  onSubmit,
}: {
  people: Creator[]
  original?: Pitch
  sample?: boolean
  batch?: (files: File[]) => void
  onSubmit: (p: Pitch, fallback?: string) => void
}) {
  const [matched, match] = useState(true)
  const [p, set] = useState<Pitch>(
    original
      ? {
          ...original,
          ...historyFor(original),
          insight: undefined,
          generated: undefined,
        }
      : {
          id: crypto.randomUUID(),
          brand: '',
          creator: 0,
          sender: '',
          subject: '',
          body: '',
          time: 'Now',
        },
  )
  const file = useRef<HTMLInputElement>(null)
  const request = useRef<AbortController | null>(null)
  useEffect(() => {
    return () => {
      request.current?.abort()
    }
  }, [])
  const [phase, step] = useState('Reading pitch…')
  const [seconds, elapsed] = useState(0)
  const info = useModel()
  const [busy, wait] = useState(false),
    [enabled, toggle] = useState<boolean>(),
    [error, err] = useState('')
  const localOnly = info.provider === 'OpenRouter' && !!(p.gmail || p.messageId || p.address)
  const ai =
    !localOnly &&
    (enabled ??
      (info.ready &&
        info.provider === 'Ollama' &&
        ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)))
  useEffect(() => {
    if (!busy) return
    const start = performance.now()
    const timer = window.setInterval(() => elapsed(Math.floor((performance.now() - start) / 1000)), 1000)
    return () => clearInterval(timer)
  }, [busy])
  const load = () => {
    match(true)
    err('')
    const example = solra(0)
    set({
      ...example,
      id: crypto.randomUUID(),
      time: 'Now',
      brand: 'Sola',
      subject: 'March launch partnership',
      body: example.body
        .replace('Hi Maya', () => 'Hi ' + people[0].name.split(' ')[0])
        .replaceAll('Solra', 'Sola')
        .replaceAll('January', 'March')
        .replace('$2,000', '$2,750'),
    })
  }
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault()
        if (![p.brand, p.subject, p.sender, p.body].every((v) => v.trim()))
          return err('Fill in the blank fields.')
        wait(true)
        err('')
        elapsed(0)
        step('Reading pitch…')
        const { signal } = (request.current = new AbortController())
        try {
          const raw: Pitch = {
            ...p,
            insight: undefined,
            generated: undefined,
            sourceModel: undefined,
            modelWarning: undefined,
            latency: undefined,
            receivedAt: Date.now(),
            time: 'Now',
          }
          const pitch = ai
            ? await analyzeLive(raw, people[p.creator], info, step, signal).catch((e: Error) => ({
                ...raw,
                modelWarning: e.message,
              }))
            : raw
          if (!signal.aborted) onSubmit(pitch, ai && !pitch.insight ? info.provider : undefined)
        } catch (e) {
          err((e as Error).message)
        } finally {
          wait(false)
        }
      }}
    >
      <div className="line">
        <span className="muted">
          {original
            ? 'Enter the full revised offer. Earlier messages stay in this thread.'
            : 'Use fictional messages only.'}
        </span>
        {!original && (
          <button type="button" className="link" onClick={load}>
            Load example
          </button>
        )}
      </div>
      <fieldset disabled={busy}>
        {!original && (
          <>
            <input
              hidden
              ref={file}
              type="file"
              multiple
              accept=".eml,message/rfc822"
              onChange={async (e) => {
                const files = Array.from(e.target.files ?? [])
                if (files.length > 1 && batch) return batch(files)
                const selected = files[0]
                if (!selected) return
                if (selected.size > 500000) {
                  err('Use a file under 500 KB.')
                  return
                }
                err('')
                try {
                  const metadata = await readMail(await selected.arrayBuffer(), people)
                  if (metadata.inReplyTo && batch) return batch(files)
                  set({
                    ...p,
                    gmail: undefined,
                    id: crypto.randomUUID(),
                    ...metadata,
                    creator: metadata.creator ?? p.creator,
                  })
                  match(metadata.creator != null)
                  if (metadata.creator == null)
                    err('Recipient not matched. Select the correct creator before analyzing.')
                } catch (error) {
                  err((error as Error).message)
                }
                e.target.value = ''
              }}
            />
            <button type="button" className="link" onClick={() => file.current?.click()}>
              Import .eml
            </button>
            <Mailbox
              people={people}
              pick={(item) => {
                err('')
                match(true)
                set({ ...item, recipientName: people[item.creator].name })
              }}
            />
            {!p.gmail && (
              <small className="import-hint">
                Drop .eml files in the inbox or choose several to import together.
              </small>
            )}
            {p.gmail && (
              <div className="notice">
                Gmail test pitch ·{' '}
                <button
                  type="button"
                  className="link"
                  onClick={() => set({ ...p, gmail: undefined, id: crypto.randomUUID() })}
                >
                  Detach and edit locally
                </button>
              </div>
            )}
            <fieldset disabled={!!p.gmail}>
              <div className="pair">
                <label>
                  Brand
                  <input
                    required
                    maxLength={34}
                    value={p.brand}
                    onChange={(e) => set({ ...p, brand: e.target.value })}
                  />
                </label>
                <label>
                  Sender name
                  <input
                    required
                    maxLength={55}
                    value={p.sender}
                    onChange={(e) => set({ ...p, sender: e.target.value })}
                  />
                </label>
              </div>
              <label>
                Creator
                <select
                  required
                  value={matched ? p.creator : ''}
                  onChange={(e) => {
                    set({ ...p, creator: +e.target.value })
                    match(true)
                    err('')
                  }}
                >
                  <option value="" disabled>
                    Select creator
                  </option>
                  {people.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Subject
                <input
                  maxLength={180}
                  required
                  value={p.subject}
                  onChange={(e) => set({ ...p, subject: e.target.value })}
                />
              </label>
            </fieldset>
          </>
        )}
        <label>
          Email text
          <textarea
            readOnly={!!p.gmail}
            minLength={3}
            required
            maxLength={5000}
            rows={original ? 10 : 6}
            value={p.body}
            onChange={(e) => set({ ...p, body: e.target.value })}
          />
        </label>
        {sample && original && /\$[\d,]+ USD/.test(p.body) && (
          <button
            className="link"
            type="button"
            onClick={() =>
              set({ ...p, body: p.body.replace(/\$[\d,]+ USD/, usd(people[p.creator].rate) + ' USD') })
            }
          >
            Match {people[p.creator].name.split(' ')[0]}’s rate · {usd(people[p.creator].rate)}
          </button>
        )}
        {sample && original && !p.body.includes('boost this from your handle') && (
          <button
            type="button"
            className="add-clause"
            onClick={() =>
              set({
                ...p,
                body: p.body.replace(
                  /(\n\nBest,|$)/,
                  ' Could our media buyer boost this from your handle for six months?$1',
                ),
              })
            }
          >
            + Add a request to boost the post
          </button>
        )}
        {localOnly ? (
          <p className="muted">Imported mail uses local rules.</p>
        ) : (
          info.provider !== 'Offline' && (
            <label className="check">
              <input type="checkbox" checked={ai} disabled={!info.ready} onChange={() => toggle(!ai)} />
              Use {info.provider} <small>{info.ready ? info.model : 'Set a server API key'}</small>
            </label>
          )
        )}
        {ai && info.provider === 'OpenRouter' && (
          <p className="muted">
            Shares the subject, message, previous offer and proposed reply with OpenRouter and its model
            provider. Use fictional data only. Free providers may retain data for training.
          </p>
        )}
        {error && (
          <p role="alert" className="notice">
            {error}
          </p>
        )}
        <button className="primary">
          {busy ? (
            <>
              <LoaderCircle className="spin" />
              {phase} {seconds}s
            </>
          ) : (
            <>
              <Sparkles />
              Analyze pitch
            </>
          )}
        </button>
      </fieldset>
    </form>
  )
}
export function Compare({
  group,
  open,
  currentId,
}: {
  group: Row[]
  open: (id: string) => void
  currentId?: string
}) {
  const [only, toggle] = useState(false)
  const { counters, total } = rateGaps(group)
  const product = campaignProduct(group[0].p)
  const date = group[0].a.evidence.date
  const unusual = group.filter((r) => r.a.review)
  const exceptions = group.filter((r) => r.a.action === 'Review rights')
  const organic = group.filter(
    (r) => r.a.action !== 'Review rights' && /organic/i.test(r.a.evidence.usage),
  )
  return (
    <>
      <div className="comparison-context">
        <strong>{group.length} separate emails, one campaign</strong>
        <span>
          These offers from {group[0].p.brand} share{' '}
          {product ? 'the same product (“' + product + '”)' : 'the same brief'}
          {date ? ' and posting date (' + date + ')' : ''}. Choose a creator to read their email.
        </span>
      </div>
      <div className="line summary">
        <span>
          {group.length} creators · {counters.length} {counters.length === 1 ? 'counter' : 'counters'} ·{' '}
          {unusual.length} for review
        </span>
        {unusual.length > 0 && (
          <button className="link" onClick={() => toggle(!only)}>
            {only ? 'Show all' : 'Only exceptions'}
          </button>
        )}
      </div>
      {counters.length > 0 && (
        <details className="rate-gaps">
          <summary>
            <strong>{usd(total)}</strong>
            <span>
              below approved rates across {counters.length} {counters.length === 1 ? 'offer' : 'offers'}
            </span>
            <ChevronRight />
          </summary>
          <p>Individual USD offers eligible for a counter. This is a pricing gap, not booked revenue.</p>
          {counters.map((item) => (
            <button key={item.id} onClick={() => open(item.id)}>
              <b>{item.name}</b>
              <span>
                {usd(item.offer)} → {usd(item.rate)}
              </span>
              <strong>+{usd(item.cents / 100)}</strong>
              <ChevronRight size={14} />
            </button>
          ))}
        </details>
      )}
      {exceptions.length === 1 && organic.length > 0 && (
        <button className="notice anomaly" onClick={() => open(exceptions[0].p.id)}>
          <AlertTriangle />
          <span>
            <b>Usage differs for {exceptions[0].c.name}.</b> The brand requests “
            {exceptions[0].a.evidence.usage}” while {organic.length} other offers specify organic use.
          </span>
          <ChevronRight />
        </button>
      )}
      <div className="table">
        <div className="labels">
          <span>Sent to</span>
          <span>Offer</span>
          <span>Rate</span>
          <span>Usage</span>
          <span>Decision</span>
        </div>
        {(only ? unusual : group)
          .slice()
          .sort((x, y) => Number(y.a.review) - Number(x.a.review))
          .map(({ c, p, a }) => (
            <button
              key={p.id}
              aria-current={currentId === p.id ? 'true' : undefined}
              onClick={() => open(p.id)}
            >
              <span>
                <Avatar name={c.name} size={30} />
                <div>
                  {c.name}
                  {currentId === p.id && <small>Viewing</small>}
                </div>
              </span>
              <span>{a.evidence.budget || '—'}</span>
              <span>{usd(c.rate)}</span>
              <span>{a.evidence.usage || 'Unknown'}</span>
              <b className={a.review ? 'warn' : ''}>
                {a.action}
                <ChevronRight size={14} />
              </b>
            </button>
          ))}
      </div>
    </>
  )
}
export function Collection({
  roster,
  add,
  groups,
  profile,
  show,
  open,
}: {
  roster?: Creator[]
  add: () => void
  groups: Row[][]
  profile: (id: number) => void
  show: (id: string) => void
  open: (id: string) => void
}) {
  const [query, set] = useState('')
  const match = (v: string) => v.toLowerCase().includes(query.toLowerCase())
  const members = roster?.filter((c) =>
    match([c.name, c.niche, profileOf(c.name)?.specialty, profileOf(c.name)?.bio].join(' ')),
  )
  const campaigns = groups.filter((g) => match(g[0].p.brand + ' ' + g[0].p.subject))
  return (
    <main className="collection">
      <div className="line">
        <h1>
          {roster ? 'Roster' : 'Campaigns'}
          <em>.</em>
        </h1>
        <div className="actions collection-tools">
          <input
            type="search"
            placeholder={roster ? 'Find creators' : 'Find campaigns'}
            value={query}
            onChange={(e) => set(e.target.value)}
          />
          {roster && (
            <button className="primary" onClick={add} aria-label="Add creator">
              <Plus />
              <span>Add creator</span>
            </button>
          )}
        </div>
      </div>
      <div className={roster ? 'cards members' : 'cards'}>
        {members
          ? members.map((c) => (
              <button key={c.id} onClick={() => profile(c.id)}>
                <Avatar name={c.name} size={88} />
                <div>
                  <h3>{c.name}</h3>
                  <p>{profileOf(c.name)?.specialty ?? c.niche}</p>
                  <b>{usd(c.rate)} / Reel</b>
                </div>
                <ArrowUpRight />
              </button>
            ))
          : campaigns.map((g) => (
              <button
                key={g[0].a.group}
                onClick={() => (g.length > 1 ? show(g[0].p.id) : open(g[0].p.id))}
              >
                <Cover name={g[0].p.brand} />
                <div className="info">
                  <h3>{g[0].p.subject}</h3>
                  <p>
                    {g.length} {g.length === 1 ? 'email' : 'separate emails'} ·{' '}
                    {g.filter((r) => r.a.review).length} for review
                  </p>
                  <ArrowUpRight />
                </div>
              </button>
            ))}
        {!(members ?? campaigns).length && (
          <p>
            {query
              ? 'No matches found.'
              : roster
                ? 'Add a creator to get started.'
                : 'Campaigns appear here as pitches arrive.'}
          </p>
        )}
      </div>
    </main>
  )
}
