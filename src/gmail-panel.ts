import type { Creator, Pitch } from './data.ts'
import { analyze, usd } from './engine.ts'
import { verifyDraft } from './verify.ts'
import { signed } from './workflow.ts'

// One explicit test-message format for both Gmail integrations.
export function testSubject(subject: string, people: Creator[]) {
  const parts = subject.match(
    /^\[Good Terms\] ([^|\r\n]{1,34}) \| ([^|\r\n]{1,55}) \| ([^|\r\n]{1,50}) \| (.{1,180})$/,
  )
  if (!parts || parts.slice(1).some((v) => v.trim() !== v || !v)) return
  const creator = people.find((c) => c.name === parts[3])
  if (!creator) return
  return { brand: parts[1], sender: parts[2], creator: creator.id, subject: parts[4] }
}

export function panelFor(pitch: Pitch, person: Creator, signature: string) {
  // The native add-on only receives message text. Ignore replay metadata in the preview as well.
  const data = analyze({ ...pitch, insight: undefined }, person)
  const e = data.evidence
  return {
    person: person.name,
    kind: data.kind,
    title: data.title,
    why: data.why,
    review: data.review,
    draft: signed(data.draft, signature),
    terms: usd(person.rate) + ' / Reel · ' + person.rights + ' days organic',
    facts: [
      ['Budget', e.budget],
      ['Deliverables', e.deliverable],
      ['Go live', e.date],
      ['Usage', e.usage],
      ['Exclusivity', e.exclusive],
    ],
    campaign: data.group === pitch.id ? '' : data.group,
    gap: data.action === 'Counter' ? Math.round((person.rate - data.amount) * 100) : 0,
  }
}
export type SeenOffer = { id: number; review: boolean; gap: number; at: number }
export function recentOffers(
  previous: SeenOffer[],
  panel: ReturnType<typeof panelFor>,
  id: number,
  now: number,
) {
  const offers = previous.filter((o) => o.id !== id && o.at > now - 6 * 60 * 60 * 1000)
  offers.push({ id, review: panel.review, gap: panel.gap, at: now })
  const reviews = offers.filter((o) => o.review).length
  const gap = offers.reduce((sum, o) => sum + o.gap, 0)
  return {
    offers,
    summary:
      offers.length < 2
        ? ''
        : offers.length +
          ' creators · ' +
          reviews +
          ' for review' +
          (gap ? ' · ' + usd(gap / 100) + ' below rates' : ''),
  }
}

export function panelIssues(pitch: Pitch, person: Creator, value: string) {
  return verifyDraft(value, person, analyze({ ...pitch, insight: undefined }, person))
}
