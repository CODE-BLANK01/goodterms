import { useState, useEffect } from 'react'
import { LoaderCircle, Mail } from 'lucide-react'
import type { Creator, Pitch } from './data.ts'
import { listPitches, saveGmailDraft } from './gmail.ts'
import { configured, authorize, connected, disconnect, gmailCall, loadGoogle } from './google.ts'

export function Mailbox({ people, pick }: { people: Creator[]; pick: (p: Pitch) => void }) {
  const [opened, show] = useState(false),
    [ready, setReady] = useState(false),
    [busy, wait] = useState(false),
    [error, err] = useState(''),
    [items, list] = useState<Pitch[]>([])
  useEffect(() => {
    if (opened && configured)
      loadGoogle()
        .then(() => setReady(true))
        .catch((e) => err(e.message))
  }, [opened])
  async function load() {
    wait(true)
    err('')
    try {
      if (!connected()) await authorize()
      list(await listPitches(gmailCall, people))
    } catch (e) {
      err((e as Error).message)
    } finally {
      wait(false)
    }
  }
  return (
    <>
      <button className="link" type="button" onClick={() => show(!opened)}>
        <Mail />
        Gmail
      </button>
      {opened && (
        <div className="gmail">
          <b>Gmail test inbox</b>
          <p>
            Use a dedicated synthetic account with the GoodTermsDemo label. Google’s read and compose
            permissions cover the whole mailbox and allow sending. This app only reads labeled test
            pitches and creates drafts on request.
          </p>
          {configured ? (
            <button className="link" disabled={!ready || busy} type="button" onClick={load}>
              {busy ? (
                <LoaderCircle className="spin" />
              ) : connected() ? (
                'Refresh pitches'
              ) : (
                'Connect test account'
              )}
            </button>
          ) : (
            <p>
              Set VITE_GOOGLE_CLIENT_ID and restart to enable sign-in. Setup and message format are in
              the README.
            </p>
          )}
          {connected() && (
            <button
              className="link"
              type="button"
              onClick={() => {
                disconnect()
                list([])
                show(false)
              }}
            >
              Disconnect
            </button>
          )}
          {error && <p role="alert">{error}</p>}
          {items.map((item) => (
            <button
              type="button"
              key={item.id}
              onClick={() => {
                pick(item)
                show(false)
              }}
            >
              {item.brand} · {item.subject} · {people[item.creator].name}
            </button>
          ))}
        </div>
      )}
    </>
  )
}
export function GmailSave({ p, value }: { p: Pitch; value: string }) {
  const [error, err] = useState(''),
    [busy, wait] = useState(false),
    [done, saved] = useState(false)
  async function save() {
    wait(true)
    err('')
    try {
      if (!connected()) {
        await loadGoogle()
        await authorize()
      }
      await saveGmailDraft(gmailCall, p, value)
      saved(true)
    } catch (e) {
      err((e as Error).message + ' Check Gmail before trying again.')
    } finally {
      wait(false)
    }
  }
  return (
    <div className="gmail">
      <button className="link" disabled={done || busy} onClick={save}>
        {busy ? <LoaderCircle className="spin" /> : <Mail />}
        {done ? 'Draft created · Continue in Gmail' : 'Create draft in Gmail'}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
