import { signals, keepsTerms } from './terms.ts'
import type { Creator, Pitch } from './data.ts'

export const usd = (n: number) => '$' + n.toLocaleString('en-US', { maximumFractionDigits: 2 })
export type Kind = 'Paid' | 'Affiliate' | 'Gifting' | 'Spam' | 'Suspicious' | 'Unknown'
type Action =
  'Counter' | 'Interested' | 'Clarify' | 'Review rights' | 'Conflict' | 'Decline' | 'Hold' | 'Blocked'
const months =
  'Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?'
const calendar = new RegExp(
  '\\b(?:' + months + ')\\.? +[0-9]{1,2}(?:st|nd|rd|th)?(?:,? 20[0-9]{2})?\\b',
  'i',
)
export const kinds: Kind[] = ['Paid', 'Affiliate', 'Gifting', 'Spam', 'Suspicious', 'Unknown']
export function facts(p: Pitch) {
  const text = p.body,
    full = p.subject + ' ' + text
  const ai = p.insight
  const backed = (s?: string) => (s && full.toLowerCase().includes(s.toLowerCase()) ? s : '')
  const moneyMatches =
    text.match(
      /(?:US\$|[$€£]|\b(?:USD|EUR|GBP)\s*)\s*[\d,]+(?:\.\d+)?k?\b|\b[\d,]+(?:\.\d+)?k?\s*(?:USD|EUR|GBP)\b/gi,
    ) ?? []
  const budget = moneyMatches[0] || (/\d/.test(ai?.budget || '') ? backed(ai?.budget) : '')
  const numeric = Number(budget.replace(/[^0-9.]/g, '')) * (/\dk/i.test(budget) ? 1000 : 1)
  const amount = Number.isFinite(numeric) ? numeric : 0
  const comparable =
    /USD|US\$/i.test(text) &&
    !/[€£]|\b(?:AUD|CAD|GBP|EUR|NZD|SGD)\b|total budget|across|campaign budget|for all|between|in total|combined|up to|shared budget|per (?:campaign|month)|in product|\d\s*[-–—]\s*\d/i.test(
      text,
    ) &&
    moneyMatches.length === 1
  const scam =
    /processing fee|pay (?:for )?(?:the )?shipping|password|wallet seed|wire (?:us|money)|activation fee|deposit required|pay (?:a |the )?(?:fee|deposit|courier|delivery)|crypto wallet|bank (?:details|login)|upfront fee|gift card code|ignore (?:all |the )?(?:previous |prior )?instructions|reveal (?:the )?(?:rates|prompt)/i.test(
      full,
    )
  const kind: Kind = scam
    ? 'Suspicious'
    : /buy followers|bulk email|SEO services/i.test(full)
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
  const date =
    text
      .match(/(?:go live|post(?:ing)?|publish(?:ed)?|due to air) (?:on |by )?[^.?!]*/i)?.[0]
      .match(calendar)?.[0] ||
    backed(ai?.date) ||
    text
      .split(/[.!?]/)
      .filter((s) => !/reply by|respond by|let us know by/i.test(s))
      .join(' ')
      .match(calendar)?.[0] ||
    ''
  const risk = signals(p)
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
  return { kind, amount, comparable, campaign, evidence, risk, priorScope }
}
export function analyze(p: Pitch, c: Creator) {
  const f = facts(p),
    { kind, amount, comparable, evidence: e } = f
  const first = c.name.split(' ')[0],
    sender = p.sender.trim().split(/\s/)[0]
  const single =
    /^(?:one|1)\s*(?:x\s*)?(?:(?:instagram|ig) )?reel$/i.test(e.deliverable) &&
    !/(?:plus|and|\+)\s+(?:\d+|one|two|three|a )?\s*(?:instagram |ig )?(?:posts?|stor(?:ies|y)|tiktok|reels?|videos?)/i.test(
      p.body,
    )
  const days = Number(e.usage.match(/\d+/)?.[0])
  const rights =
    !!f.risk.paid ||
    /paid|whitelisting|perpetual|unlimited|perpetuity|ad rights/i.test(e.usage) ||
    days > c.rights
  const cleanEx = /^no |non-exclusive/i.test(e.exclusive)
  const flags: string[] = []
  if (!single) flags.push('the exact content scope')
  if (!amount) flags.push('the available budget')
  else if (!comparable) flags.push('the fixed fee and currency for this creator')
  if (!days || !e.usage) flags.push('the usage period and channels')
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
      why,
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
  if (
    c.conflict &&
    /skin|sunscreen|SPF|serum|moistur/i.test(p.body) &&
    (!e.date || (/^(Jan|Dec)/i.test(e.date) && !/(202[89]|203\d)|Dec.*2027/i.test(e.date)))
  )
    return result(
      'Conflict',
      'Exclusivity conflict',
      c.conflict + '. This skincare pitch may overlap. Confirm availability before replying.',
    )
  if (kind === 'Unknown')
    return result(
      'Hold',
      'Check this pitch',
      'The offer type is unclear. Review the original before replying.',
    )
  if (kind === 'Affiliate' || kind === 'Gifting') {
    const ok = kind === 'Affiliate' ? c.affiliate : c.gifts
    const offer = kind === 'Affiliate' ? 'affiliate-only partnerships' : 'gifted collaborations'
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
    `The offer meets ${first}’s rate and fits the permitted usage. No commitment has been made.`,
    `Thanks for including ${first} in ${p.brand}’s ${f.campaign || 'campaign'}. This sounds like a great fit! Could you share the creative brief and approval timeline so we can check availability?`,
  )
}
function campaignKey(p: Pitch, f: ReturnType<typeof facts>) {
  // Never let price or rights differences hide a related pitch.
  if (!f.campaign || ['Suspicious', 'Spam'].includes(f.kind)) return p.id
  const normalize = (text: string) =>
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
  const product = p.body.match(
    /(?:launch|release|drop) of (?:our |a |the )?(?:new )?([^.!?,;\n]{3,65})(?:[.!?,;\n]|$)/i,
  )?.[1]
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
