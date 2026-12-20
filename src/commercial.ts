// The roster quotes in USD. Only infer it from a dollar sign or "dollars"
// if no other currency is named anywhere in the offer.
const currency =
  /[€£¥₹₽₩₱]|\b(?:AUD|CAD|NZD|SGD|HKD|MXN|GBP|EUR|JPY|INR|CNY|BRL|ZAR|CHF|AED|PHP|RMB|dollars? Canadian|euros?|pounds?|rupees?|pesos?|yen|Canadian|Australian|Singapore|New Zealand|Hong Kong)\b|\b(?:CA?|AU?|NZ|HK|S|MX|R)\$/i
const prices =
  /(?:US\$|[$€£]|\b(?:USD|EUR|GBP)\s*)\s*\d[\d,]*(?:\.\d+)?k?\b|\b\d[\d,]*(?:\.\d+)?k?\s*(?:USD|EUR|GBP|(?:US )?dollars?|bucks)\b/gi
export const numberWords =
  /\b(?:hundred|thousand|million|grand|(?:one|two|three|four|five|six|seven|eight|nine|ten|twenty|fifty) (?:bucks|dollars))\b/i
export const nonUSD = (text: string) => currency.test(text)
export const moneyIn = (text: string) => text.match(prices) ?? []
export function amountOf(phrase: string) {
  const digits = phrase.match(/\d[\d,]*(?:\.\d+)?/)?.[0] ?? ''
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(digits)) return 0
  const amount = Number(digits.replaceAll(',', '')) * (/\dk\b/i.test(phrase) ? 1000 : 1)
  return Number.isSafeInteger(Math.round(amount * 100)) ? amount : 0
}
export function offerMoney(text: string, subject = '') {
  const matches = moneyIn(text)
  const budget = matches[0] ?? ''
  const amount = amountOf(budget)
  const usd = !!budget && !nonUSD(subject + ' ' + text)
  const assumedUSD = usd && !/\bUSD\b|US\$|US dollars/i.test(text)
  const remainder = text.replace(prices, ' ').replace(/\b20\d\d-\d\d-\d\d\b/g, ' ')
  const extraMoney =
    /[$€£¥₹]|\b(?:\d{3,}(?:,\d+)?|\d{1,3},\d{3})\b|\b(?:cash|bucks|dollars?|commission|cpm|cpc|revenue|sales|pay per|after approval|earnings|fee waiver|paypal|escrow|withhold\w*|payments?|fees|postage|charge\w*|surcharge|deduct\w*|remittance|gross|profit|invoice|balance|taxes|barter|unpaid|prize|minimum|maximum|cap|subject to|provided that)\b/i
  const residual = remainder
    .replace(calendar, ' ')
    .replace(monthWindow, ' ')
    .replace(/\b\d+\s*[- ]?days?\b/gi, '')
  const ambiguous =
    moneyIn(subject).length > 0 ||
    extraMoney.test(residual) ||
    numberWords.test(remainder) ||
    /\b(?:total budget|across|campaign budget|for all|between|in total|combined|up to|shared budget|per (?:campaign|month)|in product|starting at|approx(?:imately)?|around|roughly|worth|bonus|commission|discount|contingent|depends?|conditional|performance|views?|milestone|threshold|guaranteed reach|only if|if (?:you|it|the post) (?:hit|reach|generate)\w*|unless|net\s*\d+|installments?|deposit|reimburs\w*|deduct\w*|payment|payouts?|per (?:sale|click|impression)|royalt\w*|retainer|payable|purchase|costs?|expenses?|refund\w*|additional fee|service fee|handling|split|in kind|credit|variable|advance|incentives?)\b|\d\s*%|\b\d+(?:\.\d+)?k\b|(?:[-–—]|\bto)\s*\d{3,}\b|\d{3,}\s*[-–—]|\d\s*[-–—]\s*\d|(?:\+|plus|and)\s*(?:a )?(?:\d+|extra|additional)\s*(?:dollars?|bucks|bonus|cash)|\b(?:USD|EUR|GBP)\s*\d+/i.test(
      remainder,
    )
  return {
    budget,
    amount,
    assumedUSD,
    comparable: usd && amount > 0 && matches.length === 1 && !ambiguous,
  }
}

export const months =
  'Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?'
const calendar = new RegExp(
  '\\b(?:(?:' +
    months +
    ')\\.? +[0-9]{1,2}(?:st|nd|rd|th)?(?:,? 20[0-9]{2})?|\\d{1,2}\\/\\d{1,2}(?:\\/(?:20)?\\d{2})?|20\\d\\d-\\d\\d-\\d\\d)\\b',
  'gi',
)
// A month can rule out an earlier commitment but cannot supply an exact posting date.
const monthWindow = new RegExp(
  '\\b(?:go[- ]live(?: date)?|post(?:ing)?|publish(?:ing)?)[: ]+(?:in |on )?(?:(?:early|mid|late)[- ])?(' +
    months +
    ') +(20\\d\\d)\\b',
  'gi',
)
function earliestPosting(body: string) {
  if (body.match(calendar)) return
  const windows = [...body.matchAll(monthWindow)]
  if (windows.length !== 1) return
  return parts(windows[0][1] + ' 1, ' + windows[0][2])
}
function parts(value: string) {
  const iso = value.match(/^(20\d\d)-(\d\d)-(\d\d)$/)
  const [a, b, y] = value.match(/\d+/g) ?? []
  const numeric = value.includes('/')
  const month = iso
    ? +iso[2]
    : numeric
      ? Number(a)
      : 1 +
        'jan feb mar apr may jun jul aug sep oct nov dec'
          .split(' ')
          .indexOf(value.slice(0, 3).toLowerCase())
  const day = Number(iso ? iso[3] : numeric ? b : a)
  const year = Number(iso ? iso[1] : numeric ? y : b) || 0
  const stamp = new Date(Date.UTC(year || 2000, month - 1, day))
  if (!day || stamp.getUTCDate() !== day || stamp.getUTCMonth() + 1 !== month) return
  return { month, day, year: year && year < 100 ? year + 2000 : year }
}
export function postingDate(body: string) {
  const text = body.replace(
    /\b(?:reply|respond|let us know|confirm|drafts? due|payment due) (?:by|before|on) [^.,;!?\n]+/gi,
    '',
  )
  const values = text.match(calendar) ?? []
  if (text.match(monthWindow) || values.length !== 1 || !parts(values[0])) return ''
  return values[0]
}
const categories: Record<string, RegExp> = {
  skincare:
    /\b(?:skin\s*care|skin|sun(?:screen|block| care)|spf\d*|serums?|moisturi[sz]\w*|(?:face|facial|eye|night|day|hydrating|body|anti-aging|anti-ageing) (?:creams?|wash|oil|masks?|balm|lotion)|cleansers?|retinol|toners?|acne|exfoliat\w*|dermatolog\w*)\b/i,
  fitness: /\b(?:fitness|workout|gym|exercise|training|sportswear)\b/i,
  footwear: /\b(?:footwear|shoes?|sneakers?|boots?|sandals?)\b/i,
  beverages: /\b(?:beverages?|drinks?|coffee|soda|tea|juice)\b/i,
}
export function commitment(conflict: string | undefined, body: string, date: string, paid: boolean) {
  if (!conflict) return ''
  const parsed = conflict.match(/^(.+?) exclusivity (?:through|until) (.+)$/i)
  if (!parsed) return 'Check the existing commitment before replying.'
  const end = parsed[2].match(calendar)?.[0] === parsed[2] ? parts(parsed[2]) : undefined
  const start = date ? parts(date) : earliestPosting(body)
  // Without an explicit year the overlap cannot be ruled out.
  if (end?.year && start?.year) {
    const key = (year: number, month: number, day: number) => year * 10000 + month * 100 + day
    if (key(start.year, start.month, start.day) > key(end.year, end.month, end.day)) return ''
  }
  const category = parsed[1].toLowerCase()
  const matching = categories[category]
  if (!Object.hasOwn(categories, category))
    return 'Check this offer against the creator’s ' + category + ' commitment.'
  if (matching.test(body))
    return 'This ' + category + ' pitch may overlap. Confirm availability before replying.'
  if (paid && !Object.values(categories).some((pattern) => pattern.test(body)))
    return 'The product category is unclear. Check the existing commitment before replying.'
  return ''
}
