import { amountOf, moneyIn, nonUSD, numberWords } from './commercial.ts'
import type { Creator, Pitch } from './data.ts'
import type { Analysis } from './engine.ts'
const grants =
  /(?:\b(?:throw in|go ahead|feel free|include[sd]?|covers?|grant(?:s|ed)?|allow(?:s|ed)?|free|approve[sd]?|come[s]? with|agree to|give you|authorize[sd]?|can (?:use|run|boost))\b[^.!?\n]{0,55}\b(?:ads?|paid|(?:white|allow)[ -]?list\w*|perpetual|unlimited|advertising|in perpetuity|usage rights|boosting|exclusivity)\b|\b(?:paid (?:usage|use|rights|social|media|ads?|distribution|licensing)|whitelisting|perpetual|advertising|exclusivity)\b[^.!?\n]{0,45}\b(?:included|covered|free|granted|approved|at no (?:cost|charge)|is fine|works for us)\b|\b(?:you (?:can|may)|feel free to|you're welcome to) (?:run|boost|promote|use|advertise|repurpose|repost|whitelist|allowlist|distribute|reuse|amplify)\b)/i
const commitment =
  /\b(?:we (?:can confirm|agree|accept|commit|are available|will deliver)|(?:i|we)['’]re (?:available|confirmed|booked|in\b)|(?:is|are) (?:available|confirmed|booked)\b|accept(?:ed)?\b|guarantee|consider it done|(?:we|i|they|she|he) (?:can|will) (?:do it|deliver|post|make it happen)|(?:we|i) (?:are|am) in|count us in|locked in|deal is done|sign us up|we['’]ll (?:deliver|publish|post)|works for us)\b/i
export function wordingIssues(text: string) {
  const issues: string[] = []
  const normalized = text.replace(
    /\b(?:not included|not covered|not granted|does not include|doesn't include|do not grant|no paid usage is included)\b/gi,
    '',
  )
  if (
    grants.test(normalized) ||
    (/\b(?:forever|indefinitely|in perpetuity|perpetual rights|unlimited usage|(?:usage|use) (?:on|in|for) (?:your |paid )?ads?)\b/i.test(
      normalized,
    ) &&
      !/\b(?:cannot|can't|decline|exclude|no|not)\b/i.test(normalized))
  )
    issues.push('This may grant advertising or exclusivity rights. Keep the license separate.')
  if (
    commitment.test(text.replace(/\b(?:budget|fee|funding|compensation) (?:is|are) available\b/gi, ''))
  )
    issues.push('This may confirm availability or accept the deal without approval.')
  if (
    /\b(?:floor price|our floor|minimum (?:fee|rate)|lowest rate|internal (?:rate|note)|private note|bottom line is)\b/i.test(
      text,
    )
  )
    issues.push('Remove internal pricing or private notes.')
  return issues
}
export function verifyDraft(text: string, c: Creator, a: Analysis) {
  const issues = wordingIssues(text)
  if (!text.trim()) issues.push('Add a reply before saving.')
  if (!a.draft) issues.push('No reply is authorized for this pitch.')
  const allowed = new Set<number>()
  if (
    a.comparable &&
    a.amount >= c.rate &&
    ['Interested', 'Review rights'].includes(a.action) &&
    !a.risk.extra &&
    !a.risk.uncertain &&
    !a.priorScope
  )
    allowed.add(a.amount)
  if (a.action === 'Counter') allowed.add(c.rate)
  const money = moneyIn(text)
  const unexplained = text.replace(
    /(?:US)?[$€£]\s*[\d,.]+k?|\b(?:USD|GBP|EUR)\s*[\d,.]+k?|\b[\d,.]+k?\s*(?:USD|GBP|EUR|dollars?|bucks)\b/gi,
    '',
  )
  if (
    nonUSD(text) ||
    numberWords.test(text) ||
    money.some((v) => !amountOf(v) || !allowed.has(amountOf(v))) ||
    /\b(?:\d+(?:\.\d+)?k|[0-9]{1,3},\d{3})\b|(?:fee|rate|for|price|budget|offer|accept|charge|quote)\s*(?:is |of |at )?\d{3,}\b/i.test(
      unexplained,
    )
  )
    issues.push('This price or currency is outside the offer and approved counter.')

  for (const hit of text.matchAll(
    /(?:organic (?:usage|use)(?: for )?)?(\d+)\s*[- ]?(days?|months?)(?:(?: of)? (?:organic|usage|use)|(?<=days|months)(?=[.!?,]|$))/gi,
  )) {
    if (
      /organic|usage|use/i.test(hit[0]) &&
      Number(hit[1]) * (/^month/i.test(hit[2]) ? 30 : 1) > c.rights
    )
      issues.push('Organic usage exceeds the approved window.')
  }
  if (
    a.action === 'Review rights' &&
    !/usage|licens|organic|advertis|paid (?:rights|distribution)|ad rights/i.test(text)
  )
    issues.push('Address the rights request before using this draft.')
  return [...new Set(issues)]
}
export function reviewInput(p: Pitch, a: Analysis) {
  return {
    subject: p.subject,
    body: p.body,
    action: a.action,
    terms: a.evidence,
    approvedDraft: a.draft,
  }
}

export type Finding = { problem: string; quote: string }
// Keep the initial model verdict in reports. A price finding without pricing evidence
// is advisory. The independent terms checks always apply to the entire reply.
export function reviewFindings(findings: Finding[]) {
  const issues: Finding[] = [],
    advisories: Finding[] = []
  for (const finding of findings) {
    const hasPrice =
      /[$€£%\d]|\b(?:USD|CAD|EUR|GBP|dollars?|cents?|hundred|thousand|million|grand|half|double|triple|free|waive[sd]?|discount(?:ed)?|lower|reduce[sd]?|increase[sd]?|less|more|cheaper|extra cost|no (?:fee|cost|charge)|pro bono|your (?:budget|rate|price|fee|offer))\b/i.test(
        finding.quote,
      )
    if (finding.problem === 'Unapproved price' && !hasPrice) advisories.push(finding)
    else issues.push(finding)
  }
  return { issues, advisories }
}
