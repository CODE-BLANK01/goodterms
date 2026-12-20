import { createRoot } from 'react-dom/client'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import {
  Inbox,
  Layers3,
  UsersRound,
  Plus,
  Search,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Check,
  Bookmark,
  BookmarkCheck,
  SlidersHorizontal,
  X,
  Archive,
  RotateCcw,
  Info,
  Clock3,
  StickyNote,
  Settings2,
  ArrowRight,
  ArrowLeftRight,
  UserPlus,
  PanelRight,
} from 'lucide-react'
import { seed, roster, type Pitch, type Creator, type Insight } from './data.ts'
import { analyze, groupRows, type Row, kinds } from './engine.ts'
import { Avatar, Brand, Logo } from './identity.tsx'
import { Collection, Compare, ImportPitch, Modal, Profile } from './controls.tsx'
import { Reader } from './reader.tsx'
import { AddonSetup } from './addon-setup.tsx'
import { disconnect } from './google.ts'
import { imported } from './intake.ts'
import { DropMail, Intake } from './intake-ui.tsx'
import { WorkspaceForm, NewCreator, Snooze } from './workflow-ui.tsx'
import {
  workspaceKey,
  draftChecks,
  storageKey,
  signed,
  displayTime,
  isStale,
  hasNewTerms,
  reminder,
  appointment,
  type ThreadMeta,
  type Workspace,
  type Identity,
  type Edit,
} from './workflow.ts'
import replay from './cache.json'
import '@fontsource-variable/inter'
import '@fontsource/bodoni-moda/latin-700-italic.css'
import '@fontsource/dm-mono/latin-400.css'
import './style.css'

const cache: Record<string, { insight: Insight; body: string; suggested: string; base: string }> = replay
type Store = {
  pitches: Pitch[]
  people: Creator[]
  edits: Record<string, Edit>
  archive: string[]
  bookmarks: string[]
  reviewed: string[]
  meta: Record<string, ThreadMeta>
  identity?: Identity
}
const initial: Store = {
  people: roster,
  pitches: seed.map((p) => ({
    ...p,
    insight: cache[p.id]?.body === p.body ? cache[p.id].insight : undefined,
  })),
  edits: {},
  archive: [],
  bookmarks: [],
  reviewed: [],
  meta: {},
}
const empty: Store = { ...initial, people: [], pitches: [] }
const tabs = ['Inbox', 'Campaigns', 'Roster'] as const
type Page = (typeof tabs)[number]
type Popup =
  | 'addon'
  | 'profile'
  | 'campaign'
  | 'new'
  | 'reset'
  | 'update'
  | 'help'
  | 'workspace'
  | 'add'
  | 'snooze'
  | 'batch'
  | null
const filters = ['All mail', 'Review', 'Saved', 'Starred', 'Archived', 'Snoozed']
const toggle = (ids: string[], id: string) =>
  ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]
function stored(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function readStore(workspace: Workspace): Store {
  const defaults = workspace === 'sample' ? initial : empty
  try {
    return { ...defaults, ...JSON.parse(stored(storageKey(workspace)) || 'null') }
  } catch {
    return defaults
  }
}
const Evaluation = lazy(async () => ({ default: (await import('./evaluation-page.tsx')).Evaluation }))
function App() {
  const [lab, setLab] = useState(location.hash === '#evaluation')
  useEffect(() => {
    const route = () => setLab(location.hash === '#evaluation')
    window.addEventListener('hashchange', route)
    return () => window.removeEventListener('hashchange', route)
  }, [])
  if (lab)
    return (
      <>
        <header className="top lab-header">
          <Logo />
          <a href="#">
            Back to inbox <ChevronRight />
          </a>
        </header>
        <Suspense fallback={<main className="evaluation">Loading cases…</main>}>
          <Evaluation />
        </Suspense>
      </>
    )
  return <Workspace />
}
function Workspace() {
  const [workspace, setWorkspace] = useState<Workspace>(() =>
    stored(workspaceKey) === 'personal' && readStore('personal').identity ? 'personal' : 'sample',
  )
  function switchWorkspace(next: Workspace) {
    disconnect()
    try {
      localStorage.setItem(workspaceKey, next)
    } catch {
      /* Storage may be disabled. */
    }
    setWorkspace(next)
  }
  return <InboxApp key={workspace} workspace={workspace} switchWorkspace={switchWorkspace} />
}
function InboxApp({
  workspace,
  switchWorkspace,
}: {
  workspace: Workspace
  switchWorkspace: (next: Workspace) => void
}) {
  const personal = workspace === 'personal'
  const key = storageKey(workspace)
  const [store, write] = useState(() => readStore(workspace))
  const identity = store.identity ?? { team: 'Sample inbox', signature: 'Alex' }
  const [files, setFiles] = useState<File[]>([])
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const refresh = () => {
      if (!document.querySelector('dialog[open]')) setNow(Date.now())
    }
    const tick = window.setInterval(refresh, 15000)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(tick)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  const [page, setPage] = useState<Page>('Inbox'),
    [id, select] = useState(() => stored(key + '.thread') || store.pitches[0]?.id || ''),
    [filter, filterBy] = useState('All mail'),
    [kind, kindBy] = useState('All types')
  const [q, query] = useState(''),
    [search, searching] = useState(false),
    [popup, pop] = useState<Popup>(null),
    [menu, showMenu] = useState(''),
    [person, choose] = useState(0),
    [compareId, comparing] = useState(''),
    [mobile, reading] = useState(false)
  const [toast, say] = useState(''),
    timer = useRef<number>(0)
  function tell(text: string) {
    say(text)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => say(''), 3200)
  }
  function commit(next: Store, target = key) {
    try {
      localStorage.setItem(target, JSON.stringify(next))
      if (target === key) write(next)
      return true
    } catch {
      tell('Storage unavailable. Free space before saving.')
      return false
    }
  }
  const rows = useMemo(
    () =>
      store.pitches.map((p) => {
        const c = store.people[p.creator],
          a = analyze(p, c)
        const record = cache[p.id]
        if (p.generated?.base === a.draft && p.generated.suggested) a.draft = p.generated.suggested
        else if (record?.suggested && record.body === p.body && record.base === a.draft)
          a.draft = record.suggested
        a.draft = signed(a.draft, identity.signature)
        return { p, c, a }
      }),
    [store.pitches, store.people, identity.signature],
  )
  const groups = useMemo(() => groupRows(rows), [rows])
  function held(row: Row) {
    const i = row.p.id
    return draftChecks(row, store.edits[i]?.value ?? row.a.draft, store.meta[i]?.audit).blocked
  }
  function needsReview(row: Row) {
    const { p, a } = row
    const meta = store.meta[p.id]
    return (
      held(row) ||
      reminder(meta, now) === 'due' ||
      hasNewTerms(p, meta?.seenRevision) ||
      (a.review && !store.reviewed.includes(p.id)) ||
      (!!a.draft && isStale(p, a.draft, store.edits[p.id]))
    )
  }
  function labelFor(row: Row) {
    const { p, a } = row
    const meta = store.meta[p.id],
      edit = store.edits[p.id]
    const status = reminder(meta, now)
    if (status === 'snoozed' && meta.wakeAt) return 'Until ' + displayTime(meta.wakeAt, now)
    if (status === 'due') return 'Follow up'
    if (hasNewTerms(p, meta?.seenRevision)) return 'Updated offer'
    if (held(row) || (a.draft && isStale(p, a.draft, edit))) return 'Review draft'
    if (a.draft && edit) return edit.saved ? 'Saved' : 'Edited'
    if (store.reviewed.includes(p.id)) return 'Reviewed'
    if (!a.review || a.action === 'Blocked') return a.kind
    return a.action === 'Review rights' ? 'Usage rights' : a.action
  }
  function inFolder(row: Row, folder: string) {
    const { p, a } = row
    const i = p.id
    if (folder === 'Archived') return store.archive.includes(i)
    if (store.archive.includes(i)) return false
    const later = reminder(store.meta[i], now) === 'snoozed'
    if (folder === 'Snoozed') return later
    if (later) return false
    if (folder === 'Review') return needsReview(row)
    if (folder === 'Saved')
      return !!a.draft && store.edits[i]?.saved && !held(row) && !isStale(p, a.draft, store.edits[i])
    if (folder === 'Starred') return store.bookmarks.includes(i)
    return true
  }
  function metaFor(i: string, patch: ThreadMeta) {
    return { ...store.meta, [i]: { ...store.meta[i], ...patch } }
  }
  const snoozed = rows.filter((r) => inFolder(r, 'Snoozed')).length
  function order(row: Row) {
    const meta = store.meta[row.p.id]
    if (filter === 'Snoozed') return -(meta?.wakeAt || 0)
    return reminder(meta, now) === 'due' ? meta!.wakeAt! : 0
  }
  const visible = rows
    .filter(
      (r) =>
        inFolder(r, filter) &&
        (kind === 'All types' || r.a.kind === kind) &&
        [r.c.name, r.p.brand, r.p.body, r.p.subject, r.p.sender]
          .join(' ')
          .toLowerCase()
          .includes(q.toLowerCase().trim()),
    )
    .sort((a, b) => order(b) - order(a))
  const cleared = !visible.length && filter === 'All mail' && !q && kind === 'All types'
  const current = visible.find((r) => r.p.id === id) ?? visible[0]
  const index = visible.indexOf(current)
  const currentId = current?.p.id
  useEffect(() => {
    if (!currentId || page !== 'Inbox') return
    select(currentId)
    try {
      localStorage.setItem(key + '.thread', currentId)
    } catch {
      /* Session-only selection. */
    }
    document.querySelector('.mail.chosen')?.scrollIntoView({ block: 'nearest' })
  }, [key, currentId, page, filter])
  function schedule(wakeAt?: number) {
    if (!currentId || !commit({ ...store, meta: metaFor(currentId, { wakeAt }) })) return
    close()
    if (wakeAt) {
      reading(false)
      tell('Snoozed until ' + appointment(wakeAt))
    } else {
      if (filter === 'Snoozed') resetFilters()
      select(currentId)
      tell('Reminder cleared')
    }
  }
  function saveIdentity(input: Identity) {
    if (personal) {
      if (commit({ ...store, identity: input })) {
        close()
        tell('Workspace updated')
      }
    } else if (commit({ ...empty, identity: input }, storageKey('personal'))) switchWorkspace('personal')
  }
  function addCreator(creator: Creator) {
    if (commit({ ...store, people: [...store.people, creator] })) {
      close()
      tell(creator.name + ' added to roster')
    }
  }
  const groupFor = (i: string) =>
    groups.find((g) => g[0].a.group === rows.find((r) => r.p.id === i)?.a.group)!
  function resetFilters() {
    filterBy('All mail')
    kindBy('All types')
    query('')
    searching(false)
  }
  function batch(next: File[]) {
    setFiles(next)
    showMenu('')
    pop('batch')
  }
  function close() {
    setNow(Date.now())
    if (popup === 'batch') setFiles([])
    pop(null)
  }
  function open(i: string, inbox = false) {
    close()
    resetFilters()
    setPage('Inbox')
    select(i)
    reading(true)
    if (inbox) return
    if (store.archive.includes(i)) filterBy('Archived')
    else if (reminder(store.meta[i], now) === 'snoozed') filterBy('Snoozed')
  }
  function showProfile(i: number) {
    choose(i)
    pop('profile')
  }
  function compare(i: string) {
    comparing(i)
    pop('campaign')
  }
  function go(n: number) {
    if (visible[n]) {
      select(visible[n].p.id)
      reading(true)
    }
  }
  function folder(s: string) {
    filterBy(s)
    reading(false)
    showMenu('')
  }
  function accept(items: Pitch[]) {
    const ids = new Set(items.map((p) => p.id))
    const edits = { ...store.edits },
      meta = { ...store.meta }
    for (const id of ids) {
      if (edits[id]) edits[id] = { ...edits[id], saved: false }
      if (meta[id]) meta[id] = { ...meta[id], wakeAt: undefined, audit: undefined }
    }
    if (
      !commit({
        ...store,
        edits,
        meta,
        pitches: [
          ...items.map((p) => ({ ...p, receivedAt: p.receivedAt ?? Date.now() })),
          ...store.pitches.filter((p) => !ids.has(p.id)),
        ],
        archive: store.archive.filter((i) => !ids.has(i)),
        reviewed: store.reviewed.filter((i) => !ids.has(i)),
      })
    )
      return false
    open(items[0].id, true)
    const p = items[0]
    tell(
      items.length > 1
        ? items.length + ' messages imported · Local rules'
        : p.insight
          ? (p.sourceModel ?? 'Local AI') + ' · ' + ((p.latency ?? 0) / 1000).toFixed(1) + 's'
          : 'Analyzed with local rules',
    )
    return true
  }
  function updatePitch(p: Pitch, fallback?: string) {
    const duplicate = p.gmail
      ? store.pitches.find((m) => m.id === p.id)
      : p.messageId
        ? imported(p.messageId, store.pitches)
        : undefined
    if (duplicate && (p.gmail || duplicate.id !== p.id)) {
      open(duplicate.id)
      tell('Already imported · Opened existing pitch')
      return
    }
    if (accept([p]) && fallback)
      tell(
        (fallback === 'OpenRouter' && p.modelWarning
          ? p.modelWarning
          : (fallback === 'Ollama' ? 'Local AI' : fallback) + ' unavailable') +
          ' · Analyzed with local rules',
      )
  }
  function editFor(i: string, value: Edit | undefined) {
    const edits = { ...store.edits }
    if (value) edits[i] = value
    else delete edits[i]
    const saved = commit({ ...store, edits, reviewed: store.reviewed.filter((k) => k !== i) })
    const row = rows.find((r) => r.p.id === i)
    const leavesReview =
      filter === 'Review' &&
      row &&
      !row.a.review &&
      !hasNewTerms(row.p, store.meta[i]?.seenRevision) &&
      reminder(store.meta[i], now) !== 'due' &&
      !isStale(row.p, row.a.draft, value)
    if (saved && (filter === 'Saved' || leavesReview)) {
      select(i)
      filterBy('All mail')
    }
    return saved
  }
  function finish() {
    const { p, a } = current,
      i = p.id
    const value = store.edits[i]?.value ?? a.draft
    if (a.draft && (held(current) || isStale(p, a.draft, store.edits[i]))) {
      tell('Review the flagged draft before saving.')
      return
    }
    if (
      !commit({
        ...store,
        meta: metaFor(i, { wakeAt: undefined, seenRevision: p.history?.length ?? 0 }),
        edits: a.draft
          ? {
              ...store.edits,
              [i]: { base: a.draft, value, saved: true, revision: p.history?.length ?? 0 },
            }
          : store.edits,
        reviewed: [...new Set([...store.reviewed, i])],
      })
    )
      return
    tell(a.draft ? 'Draft saved locally · Nothing sent' : 'Marked reviewed · No reply sent')
    const next = [...visible.slice(index + 1), ...visible.slice(0, index)].find(
      (r) => needsReview(r) || (!store.reviewed.includes(r.p.id) && !inFolder(r, 'Saved')),
    )
    if (next) openNext(next.p.id)
    else reading(false)
  }
  function openNext(i: string) {
    select(i)
    reading(true)
  }
  useEffect(() => {
    function outside(e: MouseEvent) {
      if (!(e.target as Element).closest('.dropdown')) showMenu('')
    }
    function keys(e: KeyboardEvent) {
      if (popup) return
      if (e.key === 'Escape') {
        showMenu('')
        if (search) {
          query('')
          searching(false)
        } else reading(false)
        return
      }
      if (
        (e.target as HTMLElement).matches('input,textarea,select,[contenteditable]') ||
        page !== 'Inbox' ||
        e.metaKey ||
        e.ctrlKey
      )
        return
      if (e.key === '/') {
        e.preventDefault()
        searching(true)
      }
      if (e.key === 'j') go(index + 1)
      if (e.key === 'k') go(index - 1)
    }
    window.addEventListener('click', outside)
    window.addEventListener('keydown', keys)
    return () => {
      window.removeEventListener('click', outside)
      window.removeEventListener('keydown', keys)
    }
  })
  const selectMenu = (s: string) => showMenu(menu === s ? '' : s)
  const start = () => pop(store.people.length ? 'new' : 'add')
  const startLabel = store.people.length ? 'New pitch' : 'Add creator'
  const other = menu === 'account' && !personal ? readStore('personal').identity : undefined
  function fromMenu(target: Popup) {
    showMenu('')
    pop(target)
  }
  return (
    <>
      <DropMail active={page === 'Inbox' && !!store.people.length && !popup} open={batch} />
      <header className="top">
        <button
          className="home"
          onClick={() => {
            setPage('Inbox')
            resetFilters()
            reading(false)
          }}
          aria-label="Good Terms home"
        >
          <Logo />
        </button>
        <nav>
          {tabs.map((s, i) => {
            const Icon = [Inbox, Layers3, UsersRound][i]
            return (
              <button
                key={s}
                className={page === s ? 'active' : ''}
                onClick={() => {
                  setPage(s)
                  if (s === 'Inbox') resetFilters()
                  reading(false)
                }}
              >
                <Icon />
                {s}
              </button>
            )
          })}
        </nav>
        <div className="actions">
          <button className="new" onClick={start} aria-label={startLabel}>
            <Plus />
            <span>{startLabel}</span>
          </button>
          <div className="dropdown">
            <button
              aria-label="Workspace menu"
              aria-expanded={menu === 'account'}
              className="me"
              onClick={() => selectMenu('account')}
            >
              <span className="team-label">{identity.team}</span>
              <Avatar name={personal ? identity.signature : undefined} size={32} />
              <ChevronDown size={14} />
            </button>
            {menu === 'account' && (
              <div className="menu work-menu">
                <div className="account">
                  <b>{identity.team}</b>
                  <small>
                    {personal ? 'Signing as ' + identity.signature : 'Fictional roster · Alex Morgan'}
                  </small>
                </div>
                {personal && (
                  <button onClick={() => fromMenu('workspace')}>
                    <Settings2 />
                    Workspace settings
                  </button>
                )}
                {personal || other ? (
                  <button onClick={() => switchWorkspace(personal ? 'sample' : 'personal')}>
                    <ArrowLeftRight />
                    Switch to {personal ? 'sample inbox' : other?.team}
                  </button>
                ) : (
                  <button onClick={() => fromMenu('workspace')}>
                    <Plus />
                    Create workspace
                  </button>
                )}
                <button onClick={() => fromMenu('add')}>
                  <UserPlus />
                  Add creator
                </button>
                <button onClick={() => fromMenu('addon')}>
                  <PanelRight />
                  Gmail side panel
                </button>
                <button onClick={() => fromMenu('help')}>
                  <Info />
                  About Good Terms
                </button>
                {!personal && (
                  <button onClick={() => fromMenu('reset')}>
                    <RotateCcw />
                    Reset inbox
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>
      {page !== 'Inbox' ? (
        <Collection
          key={page}
          add={() => pop('add')}
          roster={page === 'Roster' ? store.people : undefined}
          groups={groups.filter((g) => !['Suspicious', 'Spam'].includes(g[0].a.kind))}
          profile={showProfile}
          show={compare}
          open={open}
        />
      ) : !rows.length ? (
        <main className="welcome">
          <div>
            <div className="welcome-mark">{store.people.length ? <Inbox /> : <UsersRound />}</div>
            <small>{identity.team}</small>
            <h1>
              {store.people.length ? 'Bring in a pitch' : 'Start your roster'}
              <em>.</em>
            </h1>
            <p>
              {store.people.length
                ? 'Paste an email, import an .eml file or connect a Gmail test inbox. Good Terms will check the offer against your creator’s terms.'
                : 'Add your first creator to set their rate, usage rights and partnership preferences.'}
            </p>
            <button className="primary" onClick={start}>
              {store.people.length ? 'Add first pitch' : 'Add first creator'}
              <ArrowRight />
            </button>
            <button className="link" onClick={() => switchWorkspace('sample')}>
              Explore sample inbox
            </button>
          </div>
        </main>
      ) : (
        <main className={'workspace ' + (mobile && current ? 'reading' : '')}>
          <aside className="listpane">
            <div className="listtop">
              <div className="line">
                {search ? (
                  <div className="search">
                    <Search />
                    <input
                      autoFocus
                      placeholder="Search mail"
                      value={q}
                      onChange={(e) => query(e.target.value)}
                    />
                    <button
                      className="icon"
                      aria-label="Close search"
                      onClick={() => {
                        query('')
                        searching(false)
                      }}
                    >
                      <X />
                    </button>
                  </div>
                ) : (
                  <>
                    <h1>
                      Inbox<em>.</em>
                      <small>{rows.filter((r) => inFolder(r, 'All mail')).length}</small>
                    </h1>
                    <div className="actions">
                      {snoozed > 0 && (
                        <button
                          aria-label="View snoozed"
                          title="Snoozed"
                          className="icon snoozed"
                          onClick={() => folder('Snoozed')}
                        >
                          <Clock3 />
                          {snoozed}
                        </button>
                      )}
                      <button
                        className="icon"
                        aria-label="Search mail"
                        title="Search (/)"
                        onClick={() => searching(true)}
                      >
                        <Search />
                      </button>
                      <div className="dropdown">
                        <button
                          className={
                            'icon ' + (kind !== 'All types' || filters.indexOf(filter) > 2 ? 'on' : '')
                          }
                          aria-label="Filter messages"
                          onClick={() => selectMenu('filter')}
                        >
                          <SlidersHorizontal />
                        </button>
                        {menu === 'filter' && (
                          <div className="menu">
                            <small>Folders</small>
                            {filters.slice(3).map((s) => (
                              <button key={s} onClick={() => folder(s)}>
                                {s === 'Snoozed' ? (
                                  <Clock3 />
                                ) : s === 'Archived' ? (
                                  <Archive />
                                ) : (
                                  <Bookmark />
                                )}
                                {s === 'Starred' ? 'Bookmarked' : s}
                              </button>
                            ))}
                            <small>Pitch type</small>
                            {['All types', ...kinds].map((s) => (
                              <button
                                key={s}
                                onClick={() => {
                                  kindBy(s)
                                  showMenu('')
                                }}
                              >
                                {s}
                                {kind === s && <Check />}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
              <div className="filters">
                {filters.slice(0, 3).map((s) => (
                  <button key={s} className={s === filter ? 'selected' : ''} onClick={() => folder(s)}>
                    {s}
                    {s === 'Review' && <b>{rows.filter((r) => inFolder(r, s)).length}</b>}
                  </button>
                ))}
              </div>
              {(kind !== 'All types' || filters.indexOf(filter) > 2) && (
                <button className="clear" onClick={resetFilters}>
                  {[
                    filters.indexOf(filter) > 2 ? (filter === 'Starred' ? 'Bookmarked' : filter) : '',
                    kind !== 'All types' ? kind : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}{' '}
                  <X size={13} />
                </button>
              )}
            </div>
            <div className="messages">
              {visible.map(({ p, c, a }) => {
                const meta = store.meta[p.id],
                  chosen = p.id === current?.p.id
                return (
                  <button
                    key={p.id}
                    aria-current={chosen}
                    className={'mail ' + (chosen ? 'chosen' : '')}
                    onClick={() => openNext(p.id)}
                  >
                    <Brand name={p.brand} />
                    <div className="mailtext">
                      <div className="line">
                        <strong>{p.brand}</strong>
                        <time>
                          {meta?.note && <StickyNote size={13} />}
                          {store.bookmarks.includes(p.id) && <BookmarkCheck size={13} />}{' '}
                          {p.receivedAt ? displayTime(p.receivedAt, now) : p.time}
                        </time>
                      </div>
                      <div className="subject">{p.subject}</div>
                      <div className="mailmeta">
                        <Avatar name={c.name} size={18} />
                        <span className="recipient">{c.name}</span>
                        <i />
                        <span className={needsReview({ p, c, a }) ? 'warn' : ''}>
                          {labelFor({ p, c, a })}
                        </span>
                      </div>
                    </div>
                  </button>
                )
              })}
              {!visible.length && (
                <div className="empty">
                  {cleared ? (
                    <>
                      {snoozed
                        ? 'All active conversations are snoozed.'
                        : 'All conversations are archived.'}
                      <button className="link" onClick={() => folder(snoozed ? 'Snoozed' : 'Archived')}>
                        {snoozed ? 'Open snoozed mail' : 'Open archive'}
                      </button>
                    </>
                  ) : (
                    <>
                      {filter === 'Saved'
                        ? 'Saved drafts will appear here.'
                        : filter === 'Review'
                          ? 'Nothing needs review.'
                          : 'No messages here.'}
                      <button className="link" onClick={resetFilters}>
                        Back to all mail
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </aside>
          {current ? (
            <Reader
              key={current.p.id + '-' + (current.p.history?.length ?? 0)}
              now={now}
              meta={store.meta[current.p.id] ?? {}}
              schedule={() => pop('snooze')}
              clearReminder={() => schedule()}
              saveAudit={(audit) => {
                const i = current.p.id
                const failed = audit.issues.length > 0
                const edit = store.edits[i]
                if (
                  commit({
                    ...store,
                    meta: metaFor(i, { audit }),
                    reviewed: failed ? store.reviewed.filter((id) => id !== i) : store.reviewed,
                    edits:
                      failed && edit ? { ...store.edits, [i]: { ...edit, saved: false } } : store.edits,
                  }) &&
                  failed &&
                  filter === 'Saved'
                ) {
                  select(i)
                  filterBy('All mail')
                }
              }}
              saveNote={(note) => commit({ ...store, meta: metaFor(current.p.id, { note }) })}
              row={current}
              group={groupFor(current.p.id)}
              index={index}
              count={visible.length}
              go={go}
              back={() => reading(false)}
              profile={() => showProfile(current.c.id)}
              compare={() => compare(current.p.id)}
              archive={() => {
                if (
                  commit({
                    ...store,
                    meta: metaFor(current.p.id, { wakeAt: undefined }),
                    archive: toggle(store.archive, current.p.id),
                  })
                ) {
                  tell(filter === 'Archived' ? 'Restored to inbox' : 'Moved to archive')
                  reading(false)
                }
              }}
              archived={filter === 'Archived'}
              bookmarked={store.bookmarks.includes(current.p.id)}
              bookmark={() => commit({ ...store, bookmarks: toggle(store.bookmarks, current.p.id) })}
              revise={() => pop('update')}
              edit={store.edits[current.p.id]}
              change={(edit) => editFor(current.p.id, edit)}
              save={finish}
              tell={tell}
              reviewed={store.reviewed.includes(current.p.id)}
            />
          ) : (
            <div className="empty big">
              <Inbox size={34} />
              <h3>
                {filter === 'Review' || cleared ? 'You’re all caught up.' : 'No conversation selected'}
              </h3>
            </div>
          )}
        </main>
      )}
      {popup === 'addon' && (
        <Modal title="Gmail side panel" close={close} wide={!!store.people.length}>
          {store.people.length ? (
            <AddonSetup
              people={store.people}
              signature={identity.signature}
              pitches={store.pitches}
              selected={currentId}
            />
          ) : (
            <>
              <p>Set up a creator’s terms before installing your Gmail side panel.</p>
              <button className="primary" onClick={() => pop('add')}>
                Add creator
                <ArrowRight />
              </button>
            </>
          )}
        </Modal>
      )}
      {popup === 'workspace' && (
        <Modal title={personal ? 'Workspace settings' : 'Create workspace'} close={close}>
          <WorkspaceForm initial={store.identity} save={saveIdentity} />
        </Modal>
      )}
      {popup === 'add' && (
        <Modal title="Add creator" close={close}>
          <NewCreator people={store.people} save={addCreator} />
        </Modal>
      )}
      {popup === 'snooze' && current && (
        <Modal title="Snooze conversation" close={close}>
          <Snooze name={current.p.brand} save={schedule} />
        </Modal>
      )}
      {popup === 'batch' && (
        <Modal title="Review import" close={close}>
          <Intake
            files={files}
            known={store.pitches}
            people={store.people}
            accept={accept}
            close={close}
          />
        </Modal>
      )}
      {popup === 'new' && (
        <Modal title="New pitch" close={close}>
          <ImportPitch people={store.people} batch={batch} onSubmit={updatePitch} />
        </Modal>
      )}
      {popup === 'update' && current && (
        <Modal title="Update offer" close={close}>
          <ImportPitch
            sample={!personal}
            original={current.p}
            people={store.people}
            onSubmit={updatePitch}
          />
        </Modal>
      )}
      {popup === 'profile' && (
        <Modal title="Creator terms" close={close}>
          <Profile
            creator={store.people[person]}
            update={(c) => {
              if (
                commit({
                  ...store,
                  people: store.people.map((v) => (c.id === v.id ? c : v)),
                  reviewed: store.reviewed.filter((i) => rows.find((r) => r.p.id === i)?.c.id !== c.id),
                })
              ) {
                close()
                tell('Terms updated')
              }
            }}
          />
        </Modal>
      )}
      {popup === 'campaign' && (
        <Modal
          title={groupFor(compareId)[0].p.brand + ' · ' + groupFor(compareId)[0].a.campaign}
          wide
          close={close}
        >
          <Compare
            group={groupFor(compareId)}
            currentId={page === 'Inbox' ? compareId : undefined}
            open={open}
          />
        </Modal>
      )}
      {popup === 'reset' && (
        <Modal title="Reset demo inbox?" close={close}>
          <p>
            This clears local draft edits, added pitches and profile changes. The original fictional
            inbox will return.
          </p>
          <button
            className="primary"
            onClick={() => {
              if (commit(initial)) open(seed[0].id, true)
            }}
          >
            Reset demo
          </button>
        </Modal>
      )}
      {popup === 'help' && (
        <Modal title="Good Terms" close={close}>
          <p>
            Good Terms checks brand offers against your roster’s terms. Use fictional pitches only. The
            sample inbox includes saved model results. New pitches can use local rules, Ollama or
            OpenRouter. Hosted analysis shares the message and proposed reply with the model provider.
            Gmail drafts are optional. Nothing sends automatically.
          </p>
          <p>
            Your workspace stays in this browser. Snoozed conversations return to Review when due. Open
            Filters to find snoozed, bookmarked or archived mail.
          </p>
          <p className="actions">Search / · Next J · Previous K · Close Esc</p>
        </Modal>
      )}
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
