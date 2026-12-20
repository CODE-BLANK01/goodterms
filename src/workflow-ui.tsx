import { useState } from 'react'
import { ArrowRight, Clock3, LockKeyhole, CalendarClock, StickyNote, Check } from 'lucide-react'
import { appointment, asLocalTime, nextMorning, type Identity } from './workflow.ts'
import type { Creator } from './data.ts'
export function WorkspaceForm({ initial, save }: { initial?: Identity; save: (i: Identity) => void }) {
  const [team, setTeam] = useState(initial?.team ?? '')
  const [signature, setSignature] = useState(initial?.signature ?? '')
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (team.trim() && signature.trim()) save({ team: team.trim(), signature: signature.trim() })
      }}
    >
      <p className="muted">
        {initial
          ? 'New suggestions use this sign-off. Your edits are preserved.'
          : 'Start with a clean inbox and add your first creator. Your sample inbox stays separate.'}
      </p>
      <label>
        Workspace name
        <input
          required
          autoFocus
          placeholder="North Studio"
          maxLength={40}
          value={team}
          onChange={(e) => setTeam(e.target.value)}
        />
      </label>
      <label>
        Sign replies as
        <input
          required
          maxLength={45}
          placeholder="Jamie"
          value={signature}
          onChange={(e) => setSignature(e.target.value)}
        />
      </label>
      <div className="signature-example">
        Best,
        <br />
        {signature.trim() || 'Your name'}
      </div>
      <div className="local-hint">
        <LockKeyhole />
        Saved in this browser. Use fictional data only.
      </div>
      <button className="primary" disabled={!team.trim() || !signature.trim()}>
        {initial ? 'Save settings' : 'Create workspace'}
        <ArrowRight />
      </button>
    </form>
  )
}
export function NewCreator({ people, save }: { people: Creator[]; save: (c: Creator) => void }) {
  const [error, err] = useState('')
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        const field = (k: string) => String(data.get(k) ?? '').trim()
        const name = field('name').replace(/\s+/g, ' ')
        if (!name || !field('niche') || name.includes('|'))
          return err('Enter a creator name and niche without separators.')
        if (people.some((c) => c.name.toLowerCase() === name.toLowerCase()))
          return err('That name is already on the roster. Use a unique creator name.')
        save({
          name,
          niche: field('niche'),
          id: people.length,
          rate: Number(field('rate')),
          rights: Number(field('rights')),
          gifts: data.has('gifts'),
          affiliate: data.has('affiliate'),
        })
      }}
    >
      <span className="muted">Add a fictional creator and the terms you’re approved to quote.</span>
      <label>
        Creator name
        <input name="name" autoFocus required maxLength={50} placeholder="Casey Lin" />
      </label>
      <label>
        Niche
        <input name="niche" required maxLength={40} placeholder="Food & travel" />
      </label>
      <div className="pair">
        <label>
          Reel rate (USD)
          <input name="rate" type="number" required min="1" max="1000000" placeholder="2500" />
        </label>
        <label>
          Organic usage (days)
          <input name="rights" type="number" required min="1" max="365" defaultValue="30" />
        </label>
      </div>
      <label className="check">
        <input type="checkbox" name="gifts" />
        Open to gifting
      </label>
      <label className="check">
        <input type="checkbox" name="affiliate" />
        Open to affiliate partnerships
      </label>
      {error && (
        <div role="alert" className="notice">
          {error}
        </div>
      )}
      <button className="primary">
        Add to roster
        <ArrowRight />
      </button>
    </form>
  )
}
export function Snooze({ name, save }: { name: string; save: (at: number) => void }) {
  const [date, set] = useState('')
  const [error, err] = useState('')
  const now = new Date()
  function confirm(at: number) {
    if (!Number.isFinite(at) || at <= Date.now()) {
      err('Choose a future time.')
      return
    }
    save(at)
  }
  return (
    <form
      className="schedule"
      onSubmit={(e) => {
        e.preventDefault()
        confirm(new Date(date).getTime())
      }}
    >
      <p className="muted">Bring {name} back to the top of your inbox. Nothing will be sent.</p>
      {(
        [
          ['In one hour', new Date(now.getTime() + 3600000)],
          ['Tomorrow morning', nextMorning(now, 1)],
          ['In three days', nextMorning(now, 3)],
        ] as const
      ).map(([label, when]) => (
        <button className="when" key={label} type="button" onClick={() => confirm(when.getTime())}>
          <Clock3 />
          {label}
          <span>{appointment(when.getTime())}</span>
        </button>
      ))}
      <label>
        Choose a local time
        <input
          type="datetime-local"
          min={asLocalTime(now)}
          required
          value={date}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      {error && (
        <p role="alert" className="notice">
          {error}
        </p>
      )}
      <button className="primary">
        <CalendarClock />
        Set reminder
      </button>
    </form>
  )
}
export function Note({ value, save }: { value: string; save: (value: string) => boolean }) {
  const [opened, edit] = useState(false)
  const [draft, set] = useState(value)
  return (
    <section className="thread-note">
      <button
        onClick={() => {
          set(value)
          edit(!opened)
        }}
        aria-expanded={opened}
      >
        <StickyNote />
        <b>Private note</b>
        <span>{opened ? 'Cancel' : value ? 'Edit' : '+ Add'}</span>
      </button>
      {opened ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (save(draft.trim())) edit(false)
          }}
        >
          <textarea
            autoFocus
            aria-label="Private note"
            rows={3}
            value={draft}
            maxLength={1200}
            onChange={(e) => set(e.target.value)}
            placeholder="What should you check before replying?"
          />
          <small>Local only. Excluded from AI and replies.</small>
          <button className="primary" disabled={draft.trim() === value}>
            <Check />
            {draft.trim() ? 'Save note' : 'Remove note'}
          </button>
        </form>
      ) : (
        value && <p>{value}</p>
      )}
    </section>
  )
}
