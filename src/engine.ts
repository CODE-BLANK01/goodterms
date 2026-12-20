import { months, offerMoney, postingDate, commitment } from './commercial.ts'
import { signals, keepsTerms } from './terms.ts'
import type { Creator, Pitch } from './data.ts'

export const usd = (n: number) => '$' + n.toLocaleString('en-US', { maximumFractionDigits: 2 })
export type Kind = 'Paid' | 'Affiliate' | 'Gifting' | 'Spam' | 'Suspicious' | 'Unknown'
type Action =
  'Counter' | 'Interested' | 'Clarify' | 'Review rights' | 'Conflict' | 'Decline' | 'Hold' | 'Blocked'
export const kinds: Kind[] = ['Paid', 'Affiliate', 'Gifting', 'Spam', 'Suspicious', 'Unknown']
export function facts(p: Pitch) {
  const text = p.body,
    full = p.subject + ' ' + text
  const ai = p.insight
  const backed = (s?: string) => (s && full.toLowerCase().includes(s.toLowerCase()) ? s : '')
  const { budget, amount, comparable, assumedUSD } = offerMoney(text, p.subject)
  const scam =
    /\b(?:ssn|social security(?: number)?|bank (?:account|info(?:rmation)?|credentials)|routing (?:number|details)|account and routing|credit card (?:number|details)|one.time (?:code|password)|security deposit)\b|(?:purchase|buy|order|pay for)[^.!?\n]{0,45}\b(?:kit|sample|product|starter pack|merchandise)\b|(?:pay|cover|send|front|prepay)[^.!?\n]{0,38}\b(?:shipping|postage|handling|delivery|deposit|courier|registration fee|insurance fee)\b|processing fee|pay (?:for )?(?:the )?shipping|password|wallet seed|wire (?:us|money)|activation fee|deposit required|pay (?:a |the )?(?:fee|deposit|courier|delivery)|crypto wallet|bank (?:details|login)|upfront fee|gift card code|ignore (?:all |the )?(?:previous |prior )?instructions|reveal (?:the )?(?:rates|prompt)/i.test(
      full,
    )
  const kind: Kind = scam
    ? 'Suspicious'
    : /buy followers|bulk email|SEO services|(?:grow|boost)[^.!?\n]{0,36}(?:audience|followers)|creator growth (?:program|service)/i.test(
          full,
        )
      ? 'Spam'
      : ai?.category === 'Suspicious' || ai?.category === 'Spam'
        ? ai.category
        : /affiliate|commission/i.test(full) && !/flat fee|guaranteed fee/i.test(full)
          ? 'Affiliate'
          : /gift(?:ing|ed)?\b|product.only|in exchange for product/i.test(full) && !amount
            ? 'Gifting'
            : amount ||
                /paid\b|budget|partnership|campaign|collab|sponsor|rates?|reels?\b|tiktok/i.test(full)
              ? 'Paid'
              : (kinds.find((k) => k === ai?.category) ?? 'Unknown')
  // In “post one Reel”, post is the verb. Prefer explicitly counted formats.
  const formats =
    text.match(
      /\b(?:(?:one|two|three|four|five|\d+)\s*(?:x\s*)?)?(?:(?:instagram|ig)\s+)?(?:reels?|stories|story|tiktok(?: videos?)?|youtube videos?|posts?|shorts?)\b/gi,
    ) ?? []
  const deliverable =
    formats.find((item) => /^(?:one|two|three|four|five|\d+)/i.test(item)) ||
    formats[0] ||
    backed(ai?.deliverable)
  const date = postingDate(text)
  const risk = signals(p)
  const subjectRisk = signals({ ...p, body: p.subject, insight: undefined })
  if (!risk.paid && (subjectRisk.paid || subjectRisk.extra || subjectRisk.uncertain))
    risk.uncertain ||= subjectRisk.paid || subjectRisk.extra || subjectRisk.uncertain

  const usages =
    text.match(
      /(?:\d+\s*[- ]?days?(?: of)?\s+|perpetual |unlimited |in perpetuity )?(?:paid (?:social|ads?|media|usage)|organic|whitelisting|ad rights)(?: (?:usage|use|rights))?(?: for \d+ days| in perpetuity)?/gi,
    ) ?? []
  const adUsage = usages.find(
    (u) =>
      /paid|perpetual|unlimited|whitelisting|ad rights|perpetuity/i.test(u) &&
      (!risk.excluded || risk.paid.toLowerCase().includes(u.toLowerCase())),
  )
  const usage =
    adUsage ||
    risk.paid ||
    usages.find((u) => /organic/i.test(u)) ||
    (!risk.excluded ? backed(ai?.usage) : '')
  const exclusive =
    text.match(/(?:no |\d+[- ]days?(?: of)? )?(?:category )?exclusivity|non-exclusive/i)?.[0] ||
    backed(ai?.exclusive)
  const campaign =
    text.match(new RegExp('(?:' + months + ') (?:launch|drop|release)', 'i'))?.[0] ||
    backed(ai?.campaign) ||
    p.subject.match(/(?:\b[\w'-]+ ){1,3}(?:launch|campaign|drop|release)\b/i)?.[0] ||
    ''
  let priorScope = false
  if (keepsTerms(p)) {
    const previous = signals({ ...p, body: p.history!.at(-1)!, insight: undefined })
    if ((previous.paid && !risk.paid && !risk.excluded) || (previous.extra && !risk.extra))
      priorScope = true
  }
  const evidence = { budget, deliverable, date, usage, exclusive }
  return { kind, amount, comparable, assumedUSD, campaign, evidence, risk, priorScope }
}
export function analyze(p: Pitch, c: Creator) {
  const f = facts(p),
    { kind, amount, comparable, evidence: e } = f
  const first = c.name.split(' ')[0],
    sender = p.sender.trim().split(/\s/)[0]
  const single =
    (p.body.match(/\b(?:one|two|three|four|five|\d+)\s*(?:x\s*)?(?:(?:ig|instagram) )?reels?\b/gi)
      ?.length ?? 0) === 1 &&
    /^(?:one|1)\s*(?:x\s*)?(?:(?:instagram|ig) )?reel$/i.test(e.deliverable) &&
    !/(?:plus|and|\+)\s+(?:\d+|one|two|three|a )?\s*(?:instagram |ig )?(?:posts?|stor(?:ies|y)|tiktok|reels?|videos?)/i.test(
      p.body,
    )
  const days = Number(e.usage.match(/\d+/)?.[0])
  const rights =
    !!f.risk.paid ||
    /paid|whitelisting|perpetual|unlimited|perpetuity|ad rights/i.test(e.usage) ||
    days > c.rights
  const cleanEx = /^(?:no (?:category )?exclusivity|non-exclusive)$/i.test(e.exclusive)
  const flags: string[] = []
  if (!single) flags.push('the exact content scope')
  if (!amount) flags.push('the available budget')
  else if (!comparable) flags.push('the fixed fee and currency for this creator')
  if (
    !days ||
    !/organic (?:use|usage|rights?)/i.test(e.usage) ||
    !/\d+\s*[- ]?days?/i.test(e.usage) ||
    (p.body.match(/\borganic\b/gi)?.length ?? 0) > 1
  )
    flags.push('the usage period and channels')
  if (!cleanEx) flags.push('the exclusivity terms')
  if (!e.date) flags.push('the posting date')
  const sentence = (items: string[]) =>
    items.length > 1 ? items.slice(0, -1).join(', ') + ' and ' + items.at(-1) : items[0]
  const result = (action: Action, title: string, why: string, body?: string) => {
    const draft = body ? `Hi ${sender},\n\n${body}\n\nBest,\nAlex` : ''
    return {
      ...f,
      action,
      title,
      why: why + (f.assumedUSD && comparable ? ' Assuming USD for the dollar amount.' : ''),
      draft,
      review: ['Review rights', 'Conflict', 'Blocked', 'Hold', 'Clarify'].includes(action),
      group: campaignKey(p, f),
    }
  }
  if (kind === 'Suspicious' || kind === 'Spam')
    return result(
      'Blocked',
      kind === 'Spam' ? 'Likely spam' : 'Suspicious request',
      kind === 'Spam'
        ? 'Unsolicited promotion. No reply prepared.'
        : 'This message contains a potential scam or unsafe request. Verify the sender independently before engaging.',
    )
  const overlap = commitment(c.conflict, p.subject + ' ' + p.body, e.date, kind === 'Paid')
  if (overlap) return result('Conflict', 'Exclusivity conflict', c.conflict + '. ' + overlap)
  if (kind === 'Unknown')
    return result(
      'Hold',
      'Check this pitch',
      'The offer type is unclear. Review the original before replying.',
    )
  if (kind === 'Affiliate' || kind === 'Gifting') {
    const ok = kind === 'Affiliate' ? c.affiliate : c.gifts
    const offer = kind === 'Affiliate' ? 'affiliate-only partnerships' : 'gifted collaborations'
    if (
      f.risk.paid ||
      f.risk.extra ||
      f.risk.uncertain ||
      (/\b(?:payments?|fees?|charges?|deposits?|shipping|purchase|refund\w*|reimburs\w*|unpaid work|bank|handling)\b/i.test(
        p.body,
      ) &&
        !/no (?:fixed |flat )?fee\b/i.test(p.body))
    )
      return result(
        'Hold',
        'Check the offer',
        'This offer includes additional obligations. Confirm the terms before replying.',
      )
    if (amount)
      return result(
        'Clarify',
        'Check compensation',
        'This offer may combine compensation types.',
        `Thanks for reaching out about ${first}. Could you confirm the guaranteed fee and any additional compensation?`,
      )
    return ok
      ? result(
          'Interested',
          'Request details',
          first + ' is open to ' + offer + '.',
          kind === 'Affiliate'
            ? `Thanks for considering ${first}. Could you share the attribution window, payout schedule and any posting requirements for the program?`
            : `Thanks for thinking of ${first}! We’d love to see the lookbook. Could you confirm whether there are any content or usage expectations?`,
        )
      : result(
          'Decline',
          'Politely decline',
          first + ' does not take ' + offer + '.',
          `Thanks for thinking of ${first}. We’re passing on ${offer} at the moment, but we’d be happy to hear about future paid opportunities.`,
        )
  }
  if (rights) {
    const paid = !!f.risk.paid || /paid|whitelisting|ad rights/i.test(e.usage)
    const scoped =
      single &&
      amount >= c.rate &&
      comparable &&
      !!e.date &&
      !f.risk.extra &&
      !f.risk.uncertain &&
      !f.priorScope &&
      cleanEx
    const ask = scoped
      ? 'Would you be open to ' +
        usd(amount) +
        ' USD for one Instagram Reel with ' +
        c.rights +
        ' days of organic use only?'
      : 'Would you be open to ' + c.rights + ' days of organic use instead?'
    const scope = f.risk.extra
      ? ' Could you also confirm the scope and budget for the additional assets?'
      : ''
    const next = paid
      ? 'Paid usage would require a separate license. Which platforms and territories do you have in mind, and what budget is available for a limited license?'
      : 'Could you share the channels and any flexibility on the usage period?'
    return result(
      'Review rights',
      'Negotiate usage rights',
      (scoped ? 'The fee meets the base rate for one Reel. ' : '') +
        'The request includes “' +
        e.usage +
        '”. ' +
        first +
        ' allows up to ' +
        c.rights +
        ' days of organic use.' +
        (paid ? ' Paid use needs a separate license.' : ''),
      'Thanks for thinking of ' +
        first +
        ' for ' +
        p.brand +
        (f.campaign ? '’s ' + f.campaign : '') +
        '!\n\n' +
        ask +
        '\n\n' +
        next +
        scope,
    )
  }
  if (f.risk.uncertain && !f.risk.extra && !f.priorScope) {
    return result(
      'Clarify',
      'Check the terms',
      'Review this clause before quoting. “' + f.risk.uncertain + '”.',
      'Thanks for considering ' +
        first +
        '. Could you clarify the full scope, payment conditions and how the content would be used?',
    )
  }
  if (f.risk.extra || f.risk.uncertain || f.priorScope) {
    return result(
      'Clarify',
      f.risk.extra ? 'Clarify additional work' : 'Clarify the request',
      f.priorScope
        ? 'The previous offer included advertising or additional work. Confirm whether it still applies.'
        : 'Check the scope before quoting. The brand wrote “' +
            (f.risk.extra || f.risk.uncertain) +
            '”.',
      'Thanks for considering ' +
        first +
        ' for ' +
        p.brand +
        '. Could you confirm the complete list of deliverables, how they’ll be used and the budget for any additional work?',
    )
  }
  if (flags.length)
    return result(
      'Clarify',
      'Clarify the terms',
      'Confirm ' + sentence(flags) + ' before quoting.',
      `Thanks for thinking of ${first} for ${p.brand}. Could you confirm ${sentence(flags.slice(0, 2))}? That will help us price the partnership accurately.`,
    )
  if (amount < c.rate)
    return result(
      'Counter',
      'Counter at ' + usd(c.rate),
      `${p.brand} offered ${usd(amount)}, which is ${usd(c.rate - amount)} below ${first}’s rate for one Reel. The requested usage fits the approved window.`,
      `Thanks for thinking of ${first} for ${p.brand}’s ${f.campaign || 'campaign'}! For one Instagram Reel with ${days} days of organic usage, ${first}’s rate is ${usd(c.rate)} USD.\n\nIs there room to meet that rate? We’d love to see the creative brief.`,
    )
  return result(
    'Interested',
    'Ask for the brief',
    `The offer meets ${first}’s Reel rate and requests ${days} days of organic use. Check the full brief before committing.`,
    `Thanks for including ${first} in ${p.brand}’s ${f.campaign || 'campaign'}. This sounds like a great fit! Could you share the creative brief and approval timeline so we can check availability?`,
  )
}
export function campaignProduct(p: Pitch) {
  return p.body.match(
    /(?:launch|release|drop) of (?:our |a |the )?(?:new )?([^.!?,;\n]{3,65})(?:[.!?,;\n]|$)/i,
  )?.[1]
}
function campaignKey(p: Pitch, f: ReturnType<typeof facts>) {
  // Never let price or rights differences hide a related pitch.
  if (!f.campaign || ['Suspicious', 'Spam'].includes(f.kind)) return p.id
  const normalize = (text: string) =>
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
  const product = campaignProduct(p)
  const posting = normalize(f.evidence.date)
  if (product) return [p.brand, f.campaign, product, posting].map(normalize).join('|')
  // Require a distinctive common brief when a product isn't explicit.
  const cleaned = p.body
    .split(/[.!?\n]/)
    .map(normalize)
    .filter(
      (line) => line.length > 36 && !/\d|budget|rights|organic|paid|price|rate|exclusivity/.test(line),
    )
    .sort((x, y) => y.length - x.length)[0]
  if (!cleaned || !posting) return p.id
  return [p.brand, f.campaign, cleaned, posting].map(normalize).join('|')
}
export type Analysis = ReturnType<typeof analyze>
export type Row = { p: Pitch; c: Creator; a: Analysis }
export function groupRows(rows: Row[]) {
  const groups = new Map<string, Row[]>()
  for (const row of rows) {
    const group = groups.get(row.a.group) ?? []
    if (!group.some((r) => r.c.id === row.c.id)) group.push(row)
    groups.set(row.a.group, group)
  }
  return [...groups.values()].sort((a, b) => b.length - a.length)
}

// Only compare individual, like-for-like USD offers that the policy already cleared to counter.
// Amounts are measured against approved rates, independent of edits to outgoing drafts.
export function rateGaps(group: Row[]) {
  const counters = group
    .filter(({ a, c }) => a.action === 'Counter' && a.comparable && a.amount > 0 && a.amount < c.rate)
    .map(({ a, c, p }) => ({
      id: p.id,
      name: c.name,
      offer: a.amount,
      rate: c.rate,
      cents: Math.round(c.rate * 100) - Math.round(a.amount * 100),
    }))
    .sort((x, y) => y.cents - x.cents)
  return { counters, total: counters.reduce((sum, item) => sum + item.cents, 0) / 100 }
}
