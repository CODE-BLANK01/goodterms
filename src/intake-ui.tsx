import { useEffect, useState } from 'react'
import { Inbox, ArrowRight, FileWarning } from 'lucide-react'
import { prepareFiles, type Preview } from './intake.ts'
import { Avatar } from './identity.tsx'
import { analyze, groupRows } from './engine.ts'
import type { Creator, Pitch } from './data.ts'

export function DropMail({ active, open }: { active: boolean; open: (files: File[]) => void }) {
  const [over, show] = useState(false)
  useEffect(() => {
    function hovering(event: DragEvent) {
      if (!event.dataTransfer?.types.includes('Files')) return
      event.preventDefault()
      event.dataTransfer.dropEffect = active ? 'copy' : 'none'
      show(active)
    }
    function leave(event: DragEvent) {
      if (!event.relatedTarget) show(false)
    }
    function drop(event: DragEvent) {
      show(false)
      if (!event.dataTransfer?.files.length) return
      event.preventDefault()
      if (active) open(Array.from(event.dataTransfer.files))
    }
    window.addEventListener('dragover', hovering)
    window.addEventListener('dragleave', leave)
    window.addEventListener('drop', drop)
    return () => {
      window.removeEventListener('dragover', hovering)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('drop', drop)
    }
  }, [active, open])
  return active && over ? (
    <div className="drop-mail">
      <Inbox />
      <h2>Drop .eml files to review</h2>
      <span>Fictional messages only</span>
    </div>
  ) : null
}

export function Intake({
  files,
  people,
  known,
  accept,
  close,
}: {
  files: File[]
  people: Creator[]
  known: Pitch[]
  accept: (items: Pitch[]) => boolean
  close: () => void
}) {
  const [items, set] = useState<Preview[]>()
  const [error, warn] = useState('')
  useEffect(() => {
    let active = true
    prepareFiles(files, people, known)
      .then((preview) => {
        if (active) set(preview)
      })
      .catch((e) => {
        if (active) warn(e.message)
      })
    return () => {
      active = false
    }
  }, [files, people, known])
  if (!items) return <p role="status">{error || 'Matching messages to your roster…'}</p>
  const rows = items.flatMap(({ pitch: p }) =>
    p ? [{ p, c: people[p.creator], a: analyze(p, people[p.creator]) }] : [],
  )
  const skipped = items.filter((item) => item.skip)
  const groups = groupRows(rows).filter((g) => g.length > 1)
  return (
    <div className="import-preview">
      <p className="muted">
        Check recipients before importing. Local rules analyze fictional messages in your browser.
        Nothing is sent.
      </p>
      {groups.map((g) => (
        <div className="intake-group" key={g[0].a.group}>
          <strong>
            {g[0].p.brand} · {g[0].a.campaign}
          </strong>
          <span>{g.length} creators</span>
        </div>
      ))}
      <div className="intake-list">
        {rows.map(({ p, a, c }) => (
          <details key={p.id}>
            <summary>
              <Avatar name={c.name} size={32} />
              <span>
                <strong>{c.name}</strong>
                <small>
                  {p.history ? 'Revised offer · ' : ''}
                  {p.subject}
                </small>
              </span>
              <b className={a.review ? 'warn' : ''}>{a.action}</b>
            </summary>
            <p>{p.body}</p>
          </details>
        ))}
        {skipped.map(({ file, skip }, i) => (
          <div className="skipped" key={i}>
            <FileWarning />
            <span>
              <strong>{file}</strong>
              <small>{skip}</small>
            </span>
          </div>
        ))}
      </div>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      <div className="line">
        <span className="muted">
          {skipped.length ? skipped.length + ' skipped' : 'All recipients matched'}
        </span>
        {rows.length ? (
          <button
            className="primary"
            onClick={() => {
              if (!accept(rows.map((r) => r.p)))
                warn('Could not save this import. Check local storage and try again.')
            }}
          >
            Import {rows.length} {rows.length === 1 ? 'message' : 'messages'}
            <ArrowRight />
          </button>
        ) : (
          <button className="link" onClick={close}>
            Back to inbox
          </button>
        )}
      </div>
    </div>
  )
}
