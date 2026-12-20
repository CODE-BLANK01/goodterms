import { createRoot } from 'react-dom/client'
import { useEffect, useMemo, useRef, useState } from 'react'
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
} from 'lucide-react'
import { seed, roster, type Pitch, type Creator, type Insight } from './data.ts'
import { analyze, groupRows, type Row, kinds } from './engine.ts'
import { Avatar, Brand, Logo } from './identity.tsx'
import { Collection, Compare, ImportPitch, Modal, Profile } from './controls.tsx'
import { Reader } from './reader.tsx'
import replay from './cache.json'
import '@fontsource-variable/inter'
import '@fontsource/bodoni-moda/latin-700-italic.css'
import '@fontsource/dm-mono/latin-400.css'
import './style.css'

const cache: Record<string, { insight: Insight; body: string; suggested: string; base: string }> = replay
// Keep the original storage key so the rename preserves local drafts and preferences.
const key = 'first-reply.inbox.v1'
export type Edit = { value: string; base: string; saved: boolean }
type Store = {
  pitches: Pitch[]
  people: Creator[]
  edits: Record<string, Edit>
  archive: string[]
  bookmarks: string[]
  reviewed: string[]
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
}
const tabs = ['Inbox', 'Campaigns', 'Roster'] as const
type Page = (typeof tabs)[number]
type Popup = 'profile' | 'campaign' | 'new' | 'reset' | 'update' | 'help' | null
const filters = ['All mail', 'Review', 'Saved', 'Starred', 'Archived']
const toggle = (ids: string[], id: string) =>
  ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]
const readStore = (): Store => {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') ?? initial
  } catch {
    return initial
  }
}
function App() {
  const [store, write] = useState(readStore)
  const [page, setPage] = useState<Page>('Inbox'),
    [id, select] = useState(seed[0].id),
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
  function commit(next: Store) {
    try {
      localStorage.setItem(key, JSON.stringify(next))
      write(next)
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
        return { p, c, a }
      }),
    [store.pitches, store.people],
  )
  const groups = useMemo(() => groupRows(rows), [rows])
  function inFolder({ p, a }: Row, folder: string) {
    const i = p.id
    if (folder === 'Archived') return store.archive.includes(i)
    if (store.archive.includes(i)) return false
    if (folder === 'Review') return a.review && !store.reviewed.includes(i)
    if (folder === 'Saved') return !!a.draft && store.edits[i]?.saved && store.edits[i].base === a.draft
    if (folder === 'Starred') return store.bookmarks.includes(i)
    return true
  }
  const visible = rows.filter(
    (r) =>
      inFolder(r, filter) &&
      (kind === 'All types' || r.a.kind === kind) &&
      [r.c.name, r.p.brand, r.p.body, r.p.subject, r.p.sender]
        .join(' ')
        .toLowerCase()
        .includes(q.toLowerCase().trim()),
  )
  const current = visible.find((r) => r.p.id === id) ?? visible[0]
  const index = visible.indexOf(current)
  const groupFor = (i: string) =>
    groups.find((g) => g[0].a.group === rows.find((r) => r.p.id === i)?.a.group)!
  function resetFilters() {
    filterBy('All mail')
    kindBy('All types')
    query('')
    searching(false)
  }
  function close() {
    pop(null)
  }
  function open(i: string) {
    close()
    resetFilters()
    setPage('Inbox')
    select(i)
    reading(true)
    if (store.archive.includes(i)) filterBy('Archived')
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
  function updatePitch(p: Pitch) {
    const duplicate = store.pitches.find(
      (m) => (p.gmail && m.id === p.id) || (p.messageId && m.messageId === p.messageId && m.id !== p.id),
    )
    if (duplicate) {
      open(duplicate.id)
      tell('Already imported · Opened existing pitch')
      return
    }
    if (
      !commit({
        ...store,
        edits: store.edits[p.id]
          ? { ...store.edits, [p.id]: { ...store.edits[p.id], saved: false } }
          : store.edits,
        pitches: [p, ...store.pitches.filter((v) => v.id !== p.id)],
        reviewed: store.reviewed.filter((k) => k !== p.id),
      })
    )
      return
    open(p.id)
    tell(
      p.insight
        ? 'Local AI · ' + ((p.latency ?? 0) / 1000).toFixed(1) + 's'
        : 'Analyzed with local rules',
    )
  }
  function editFor(i: string, value: Edit | undefined) {
    const edits = { ...store.edits }
    if (value) edits[i] = value
    else delete edits[i]
    return commit({ ...store, edits })
  }
  function finish() {
    const { p, a } = current,
      i = p.id
    const value = store.edits[i]?.value ?? a.draft
    if (a.draft && !value.trim()) {
      tell('Add a reply before saving.')
      return
    }
    if (
      !commit({
        ...store,
        edits: a.draft ? { ...store.edits, [i]: { base: a.draft, value, saved: true } } : store.edits,
        reviewed: [...new Set([...store.reviewed, i])],
      })
    )
      return
    tell(a.draft ? 'Draft saved locally · Nothing sent' : 'Marked reviewed · No reply sent')
    const next = [...visible.slice(index + 1), ...visible.slice(0, index)].find(
      (r) => !store.reviewed.includes(r.p.id) && !store.edits[r.p.id]?.saved,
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
  return (
    <>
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
          <button className="new" onClick={() => pop('new')} aria-label="New pitch">
            <Plus />
            <span>New pitch</span>
          </button>
          <div className="dropdown">
            <button aria-label="Demo settings" className="me" onClick={() => selectMenu('account')}>
              <Avatar id={15} size={32} />
              <ChevronDown size={14} />
            </button>
            {menu === 'account' && (
              <div className="menu">
                <div className="account">
                  <b>Alex Morgan</b>
                  <small>OVO · Demo workspace</small>
                </div>
                <button
                  onClick={() => {
                    pop('help')
                    showMenu('')
                  }}
                >
                  <Info />
                  About this demo
                </button>
                <button
                  onClick={() => {
                    pop('reset')
                    showMenu('')
                  }}
                >
                  <RotateCcw />
                  Reset inbox
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
      {page !== 'Inbox' ? (
        <Collection
          roster={page === 'Roster' ? store.people : undefined}
          groups={groups.filter((g) => !['Suspicious', 'Spam'].includes(g[0].a.kind))}
          profile={showProfile}
          show={compare}
          open={open}
        />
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
                            {filters.slice(3).map((s, i) => (
                              <button key={s} onClick={() => folder(s)}>
                                {i ? <Archive /> : <Bookmark />}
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
                const changed = store.edits[p.id],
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
                          {store.bookmarks.includes(p.id) && <BookmarkCheck size={13} />} {p.time}
                        </time>
                      </div>
                      <div className="subject">{p.subject}</div>
                      <div className="mailmeta">
                        <Avatar id={c.id} size={18} />
                        {c.name}
                        <i />{' '}
                        <span className={a.review && !store.reviewed.includes(p.id) ? 'warn' : ''}>
                          {changed?.saved && changed.base === a.draft
                            ? 'Saved'
                            : store.reviewed.includes(p.id)
                              ? 'Reviewed'
                              : changed
                                ? 'Edited'
                                : a.review
                                  ? a.action === 'Review rights'
                                    ? 'Usage rights'
                                    : a.action === 'Blocked'
                                      ? a.kind
                                      : a.action
                                  : a.kind}
                        </span>
                      </div>
                    </div>
                  </button>
                )
              })}
              {!visible.length && (
                <div className="empty">
                  {filter === 'Saved' ? 'Saved drafts will appear here.' : 'No messages here.'}
                  <button className="link" onClick={resetFilters}>
                    Back to all mail
                  </button>
                </div>
              )}
            </div>
          </aside>
          {current ? (
            <Reader
              key={current.p.id}
              row={current}
              group={groupFor(current.p.id)}
              index={index}
              count={visible.length}
              go={go}
              back={() => reading(false)}
              profile={() => showProfile(current.c.id)}
              compare={() => compare(current.p.id)}
              archive={() => {
                if (commit({ ...store, archive: toggle(store.archive, current.p.id) })) {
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
              <h3>{filter === 'Review' ? 'You’re all caught up.' : 'No conversation selected'}</h3>
            </div>
          )}
        </main>
      )}
      {popup === 'new' && (
        <Modal title="New pitch" close={close}>
          <ImportPitch people={store.people} onSubmit={updatePitch} />
        </Modal>
      )}
      {popup === 'update' && (
        <Modal title="Update offer" close={close}>
          <ImportPitch original={current.p} people={store.people} onSubmit={updatePitch} />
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
          <Compare group={groupFor(compareId)} open={open} />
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
              if (commit(initial)) open(seed[0].id)
            }}
          >
            Reset demo
          </button>
        </Modal>
      )}
      {popup === 'help' && (
        <Modal title="Good Terms" close={close}>
          <p>
            Every deal starts on good terms. This fictional OVO Hack 48 inbox uses saved model results
            and policy checks. New pitches and refinements can use Ollama live. Gmail drafts are
            optional. Nothing sends automatically.
          </p>
          <p>
            Drafts and profile changes stay in this browser. Use the bookmark and archive folders under
            Filters.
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
