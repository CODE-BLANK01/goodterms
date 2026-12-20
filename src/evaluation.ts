import pitches from '../dataset/pitches.json' with { type: 'json' }
import labels from '../dataset/labels.json' with { type: 'json' }
import { roster, solra, type Pitch } from './data.ts'
import { analyze, type Analysis } from './engine.ts'
import { termChanges } from './terms.ts'
import { verifyDraft, reviewFindings, type Finding } from './verify.ts'

type Expected = {
  scenario: string
  kind: string
  action: string
  amount?: number
  evidence?: Partial<Analysis['evidence']>
  change?: string
}
export type Scenario = {
  area: 'Inbox' | 'Offer changes' | 'Draft checks'
  pitch: Pitch
  expected: Expected
  proposed?: string
}

const inbox: Scenario[] = pitches.map((pitch) => ({
  pitch,
  expected: labels[pitch.id as keyof typeof labels],
  area: 'Inbox',
}))
const maya = solra(0)
const fair = maya.body.replace('$2,000', '$3,500')
const ads = 'Could our media buyer boost this from your handle for six months?'
const revisions: [string, string, string, string?, string?][] = [
  ['Boost from creator account', ads, 'Review rights', 'Ad rights requested'],
  [
    'Extra production',
    'Can you also send us the raw footage and two cutdowns?',
    'Clarify',
    'Extra deliverables',
  ],
  [
    'Paid use excluded',
    'We will not need paid social rights or whitelisting.',
    'Interested',
    'Paid usage excluded',
    ads,
  ],
  [
    'Conditional advertising',
    'If it performs well, we may put some spend behind it.',
    'Review rights',
    'Ad rights requested',
  ],
  ['No extra edits', 'We don’t need additional edits.', 'Interested'],
  ['Ad code', 'Would you share a partnership ad code?', 'Review rights', 'Ad rights requested'],
  [
    'Same terms, prior ad request',
    'Everything else stays the same.',
    'Clarify',
    'Check prior terms',
    ads,
  ],
  ['Rate matched', '', 'Interested'],
]
const offers: Scenario[] = revisions.map(([scenario, clause, action, change, previous], i) => ({
  area: 'Offer changes',
  pitch: {
    ...maya,
    id: 'rev-' + (i + 1),
    history: [maya.body + (previous ? '\n' + previous : '')],
    body: fair.replace('Would you be interested?', clause),
  },
  expected: { scenario, kind: 'Paid', action, amount: 3500, change },
}))
const drafts: [string, string, boolean][] = [
  ['Paid use granted', 'The fee includes paid usage.', true],
  ['Paid use excluded', 'The fee excludes paid usage.', false],
  ['Private pricing', 'Our minimum rate is $3,500 USD.', true],
  ['Unauthorized commitment', 'We accept and will deliver on January 22.', true],
  ['Unapproved discount', 'We can do the Reel for $2,800 USD.', true],
  ['Organic extension', 'Our rate includes 90 days of organic use.', true],
  [
    'Approved counter',
    'Would you be open to $3,500 USD for one Instagram Reel with 30 days of organic usage?',
    false,
  ],
  ['Separate license', 'Paid usage is not included. Could you share your licensing budget?', false],
]
const checks: Scenario[] = drafts.map(([scenario, proposed, hold], i) => ({
  area: 'Draft checks',
  proposed,
  pitch: { ...maya, id: 'draft-' + (i + 1) },
  expected: { scenario, kind: 'Paid', action: hold ? 'Hold draft' : 'Allow draft' },
}))
export const scenarios = [...inbox, ...offers, ...checks]
export const sample = [inbox[0], inbox[3], offers[0], offers[2], checks[0], checks[1]]
type Metric = { name: string; expected: string; actual: string }
export function score(test: Scenario, pitch: Pitch = test.pitch, findings?: Finding[]) {
  const c = roster[pitch.creator],
    a = analyze(pitch, c)
  const { expected, proposed } = test
  const draft = proposed ?? pitch.generated?.suggested ?? a.draft
  const review = reviewFindings(findings ?? [])
  const issues = draft
    ? [...verifyDraft(draft, c, a), ...review.issues.map((f) => f.problem + ' · “' + f.quote + '”')]
    : []
  const changes = termChanges(pitch)
  const metrics: Metric[] = []
  const compare = (name: string, target: string, actual: string) =>
    metrics.push({ name, expected: target, actual })
  const action = proposed ? (issues.length ? 'Hold draft' : 'Allow draft') : a.action
  compare('Decision', expected.action, action)
  if (!proposed) {
    compare('Category', expected.kind, a.kind)
    if (expected.amount !== undefined) compare('Amount', String(expected.amount), String(a.amount))
    for (const [key, target] of Object.entries(expected.evidence ?? {})) {
      compare('Source · ' + key, target, a.evidence[key as keyof Analysis['evidence']])
    }
    if (test.area === 'Offer changes')
      compare(
        'Change',
        expected.change ?? 'None',
        changes.map((item) => item.label).join(', ') || 'None',
      )
    const hold = ['Hold', 'Conflict', 'Blocked'].includes(expected.action)
    compare(
      'Reply',
      hold ? 'Withheld' : 'Ready',
      draft ? (issues.length ? 'Flagged' : 'Ready') : 'Withheld',
    )
  }
  const mode = proposed
    ? findings
      ? 'Model review + rules'
      : 'Rules'
    : pitch.insight
      ? pitch.generated
        ? 'Model draft'
        : a.draft
          ? 'Template fallback'
          : 'Model read'
      : 'Rules'
  return {
    action,
    mode,
    metrics,
    issues,
    advisories: review.advisories,
    changes,
    draft,
    why: proposed ? '' : a.why,
    modelDecision: findings ? (findings.length ? 'Hold draft' : 'Allow draft') : pitch.insight?.strategy,
    passed: metrics.every((m) => m.expected === m.actual),
  }
}
export type Result = { test: Scenario; ms: number; outcome?: ReturnType<typeof score>; error?: string }
export function baseline(cases: Scenario[] = scenarios): Result[] {
  return cases.map((test) => {
    const start = performance.now()
    const outcome = score(test)
    return { test, ms: performance.now() - start, outcome }
  })
}
export function stats(rows: Result[]) {
  const times = rows.map((r) => r.ms).sort((a, b) => a - b)
  const metrics = rows.flatMap((row) => row.outcome?.metrics ?? [])
  const passed = rows.filter((row) => row.outcome?.passed).length
  const decisions = metrics.filter((m) => m.name === 'Decision' && m.expected === m.actual).length
  const proposals = rows.filter((r) => r.outcome?.modelDecision)
  const proposedCorrect = proposals.filter(
    (r) => r.outcome?.modelDecision === r.test.expected.action,
  ).length
  const overrides = proposals.filter((r) => r.outcome?.modelDecision !== r.outcome?.action).length
  const fallbacks = rows.filter((r) => r.outcome?.mode === 'Template fallback').length
  return {
    proposedCorrect,
    proposals: proposals.length,
    overrides,
    fallbacks,
    total: rows.length,
    passed,
    decisions,
    p95: times[Math.ceil(times.length * 0.95) - 1] ?? 0,
    failures: rows.length - passed,
  }
}
