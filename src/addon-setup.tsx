import { useState } from 'react'
import {
  Check,
  Copy,
  ExternalLink,
  FileCode2,
  ShieldCheck,
  ShieldAlert,
  ChevronDown,
  ArrowRight,
  Mail,
} from 'lucide-react'
import { Avatar, Brand } from './identity.tsx'
import { solra, type Creator, type Pitch } from './data.ts'
import { addonCode } from './addon-files.ts'
import { panelFor, panelIssues, recentOffers, type SeenOffer } from './gmail-panel.ts'
import bundle from 'virtual:good-terms-gmail'
import manifest from '../gmail-addon/appsscript.json?raw'
import './addon.css'

function CopyFile({ name, source }: { name: string; source: string }) {
  const [state, set] = useState<'ready' | 'copied' | 'manual'>('ready')
  async function copy() {
    try {
      await navigator.clipboard.writeText(source)
      set('copied')
      setTimeout(() => set('ready'), 2200)
    } catch {
      set('manual')
    }
  }
  return (
    <div className="addon-file">
      <button type="button" onClick={copy} aria-label={'Copy ' + name}>
        <FileCode2 />
        <b>{name}</b>
        <span>
          {state === 'copied' ? (
            <>
              <Check />
              Copied
            </>
          ) : (
            <>
              <Copy />
              Copy
            </>
          )}
        </span>
      </button>
      {state === 'manual' && (
        <textarea
          aria-label={name + ' source'}
          autoFocus
          onFocus={(e) => e.target.select()}
          readOnly
          value={source}
        />
      )}
    </div>
  )
}
function Preview({
  pitch,
  person,
  panel,
  summary,
}: {
  pitch: Pitch
  person: Creator
  panel: ReturnType<typeof panelFor>
  summary: string
}) {
  const [text, edit] = useState(panel.draft)
  const issues = panelIssues(pitch, person, text)
  const [draft, show] = useState(false)
  return (
    <div className="panel-mock">
      <div className="line panel-top">
        <span>
          <img width="23" height="23" src="/icon.svg" alt="" />
          Good Terms
        </span>
        <small>Preview</small>
      </div>
      <div className="panel-content">
        {draft ? (
          <div className="panel-composer">
            <h3>
              <Mail />
              Reply draft preview
            </h3>
            <p>
              {pitch.sender} · {pitch.brand}
            </p>
            <p>{text}</p>
            <small>No Gmail draft was created.</small>
            <button className="link" onClick={() => show(false)}>
              Back to review
            </button>
          </div>
        ) : (
          <>
            <div className="person">
              <Avatar name={person.name} size={38} />
              <div>
                <strong>{person.name}</strong>
                <span>{panel.terms}</span>
              </div>
            </div>
            <div className={'panel-decision ' + (panel.review ? 'attention' : '')}>
              <b>
                {panel.review ? <ShieldAlert /> : <ShieldCheck />}
                {panel.title}
              </b>
              <p>{panel.why}</p>
            </div>
            {summary && (
              <div className="recent-campaign">
                <small>Campaign · opened in preview</small>
                <b>{summary}</b>
              </div>
            )}
            {panel.draft ? (
              <>
                <label>
                  Suggested reply
                  <textarea
                    value={text}
                    maxLength={5000}
                    onChange={(e) => edit(e.target.value)}
                    rows={7}
                  />
                </label>
                {issues.length > 0 && <p className="notice">{issues[0]}</p>}
                <button className="primary" onClick={() => show(true)} disabled={!!issues.length}>
                  Preview reply draft
                  <ArrowRight />
                </button>
              </>
            ) : (
              <p className="muted">Reply on hold. Review this message manually.</p>
            )}
            <details>
              <summary>
                Deal brief <ChevronDown size={14} />
              </summary>
              {panel.facts.map(([key, value]) => (
                <div className="rate" key={key}>
                  <span>{key}</span>
                  <b>{value || 'Not stated'}</b>
                </div>
              ))}
            </details>
          </>
        )}
      </div>
    </div>
  )
}

export function AddonSetup({
  people,
  signature,
  pitches,
  selected,
}: {
  people: Creator[]
  signature: string
  pitches: Pitch[]
  selected?: string
}) {
  const [index, pick] = useState(() =>
    Math.max(
      0,
      pitches.findIndex((p) => p.id === selected),
    ),
  )
  const example = solra(0)
  const pitch = pitches[index] ?? {
    ...example,
    body: example.body.replace('Hi Maya', () => 'Hi ' + people[0].name.split(' ')[0]),
  }
  const person = people[pitch.creator]
  const panel = panelFor(pitch, person, signature)
  const [seen, record] = useState<Record<string, SeenOffer[]>>({})
  const [openedAt, stamp] = useState(Date.now)
  const recent = recentOffers(seen[panel.campaign] ?? [], panel, person.id, openedAt)
  function choose(i: number) {
    if (panel.campaign) record({ ...seen, [panel.campaign]: recent.offers })
    stamp(Date.now())
    pick(i)
  }
  return (
    <div className="addon-setup">
      <div className="addon-guide">
        <div className="addon-intro">
          <h3>Review pitches inside Gmail</h3>
          <p className="muted">
            Try a reply here, then install the Google Workspace add-on in a dedicated test account. The
            preview uses the same pricing and safety rules.
          </p>
          {pitches.length > 0 && (
            <label>
              Preview a pitch
              <select value={index} onChange={(e) => choose(Number(e.target.value))}>
                {pitches.map((p, i) => (
                  <option key={p.id} value={i}>
                    {p.brand} · {people[p.creator].name} · {p.subject}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <ol>
          <li>
            <b>
              Open{' '}
              <a
                href="https://script.google.com/home/projects/create"
                target="_blank"
                rel="noopener noreferrer"
              >
                Apps Script <ExternalLink size={14} />
              </a>
            </b>
            <p>Create a project named Good Terms. In Project Settings, show the manifest file.</p>
          </li>
          <li>
            <b>Replace both files and save</b>
            <p>
              Code.gs includes the terms for {people.length}{' '}
              {people.length === 1 ? 'creator' : 'creators'} and the sign-off “{signature}”. Copy it
              again when these change. Inbox messages and private notes stay out.
            </p>
            <CopyFile name="Code.gs" source={addonCode(bundle, people, signature)} />
            <CopyFile name="appsscript.json" source={manifest.trim()} />
          </li>
          <li>
            <b>Choose Deploy → Test deployments → Install</b>
            <p>
              Refresh Gmail and open Good Terms beside a fictional message labeled{' '}
              <strong>GoodTermsDemo</strong>.
            </p>
            <details className="addon-example">
              <summary>
                <Brand name={pitch.brand} size={22} /> Test message format <ChevronDown size={14} />
              </summary>
              <b>Subject</b>
              <p>
                [Good Terms] {pitch.brand} | {pitch.sender} | {person.name} | {pitch.subject}
              </p>
              <b>Body</b>
              <p>{pitch.body}</p>
            </details>
          </li>
        </ol>
        <small className="addon-privacy">
          Google grants temporary thread access and compose permission, which can allow sending. Good
          Terms only creates a draft on request. No external model calls.
        </small>
      </div>
      <Preview key={pitch.id} pitch={pitch} person={person} panel={panel} summary={recent.summary} />
    </div>
  )
}
