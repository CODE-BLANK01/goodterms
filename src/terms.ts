import type { Pitch } from './data.ts'

export type Risk = { kind: 'advertising' | 'extra' | 'uncertain'; quote: string }
const ads =
  /\b(?:paid (?:social|usage|distribution|ads?|media|promotion|amplification|licensing|use)|whitelisting|ad (?:code|rights|authorization)|amplify (?:this|it|the post)|advertising (?:access|rights)|spark ads?|partnership ad(?:s| code)?|boost(?:ing|ed)?\b|media spend|put (?:a little |a |some )?(?:budget|spend|money) behind|run (?:it|this|the (?:post|content|reel)) (?:as an ad|(?:from|through|via) (?:your|the creator.s) (?:account|handle)))\b/i
const extras =
  /\b(?:untrimmed clips?|unedited (?:clips?|footage)|raw (?:files?|footage|clips?)|(?:alternate|extra|additional|alternative) (?:edits?|versions?|hooks?|cuts?|assets?|files?)|cutdowns?|b.roll|source files?)\b/i
const negative =
  /(?:\bno\b|not |never |n['’]t |without |exclude[sd]? |excluding |pass on |do not need )[^.,;!?]{0,38}$/i
function clauses(body: string) {
  return body
    .split(/(?:[.!?;\n]+|\b(?:but|however|except|although)\b|,\s*(?=(?:we|can|please|could|with)\b))/i)
    .map((s) => s.trim())
    .filter(Boolean)
}
function negated(text: string, match: RegExpMatchArray) {
  const before = text.slice(0, match.index)
  const after = text.slice((match.index ?? 0) + match[0].length)
  return (
    negative.test(before.replace(/no (?:category )?exclusivity/gi, '')) ||
    /^\s*(?:rights?|usage|ads?)?\s*(?:(?:is|are) )?(?:excluded|not (?:required|needed|included))/i.test(
      after,
    )
  )
}
// A quote proves the words were present, not that they convey the proposed risk.
// Explicit base fees, organic windows and excluded rights alone are not an added obligation.
function plainTerms(quote: string) {
  const residue = quote
    .replace(
      /(?:US)?[$£€]\s*[\d,.]+[kK]?|\b(?:USD|GBP|EUR)\s*[\d,.]+|\d+\s*[- ]?days?(?: of)? organic (?:use|usage|rights?)|no (?:category )?exclusivity|non-exclusive/gi,
      ' ',
    )
    .replace(
      /\b(?:we|have|need|request|require|offer|our|can|is|are|a|the|fee|flat|budget|usd|gbp|eur|and|with|for|only|of|includes?|including|available|to|no|organic|use|usage|rights?)\b/gi,
      ' ',
    )
  return !/[\p{L}\d]/u.test(residue)
}
export function signals(p: Pitch) {
  const list = clauses(p.body)
  function scan(pattern: RegExp) {
    const positive: string[] = [],
      denied: string[] = []
    for (const line of list) {
      const match = line.match(pattern)
      if (match) (negated(line, match) ? denied : positive).push(line)
    }
    return { positive: positive[0] || '', denied: denied[0] || '' }
  }
  const paid = scan(ads),
    extra = scan(extras)
  const supported = (kind: Risk['kind'], known: string[] = []) =>
    p.insight?.risks?.find(
      (r) =>
        r.kind === kind &&
        r.quote.trim().length >= 5 &&
        p.body.includes(r.quote) &&
        !known.some((clause) => clause.includes(r.quote.replace(/[.!?]+$/, ''))) &&
        !plainTerms(r.quote),
    )?.quote || ''
  const advertising = paid.positive || (!paid.denied ? supported('advertising') : '')
  const production = extra.positive || (!extra.denied ? supported('extra') : '')
  return {
    paid: advertising,
    excluded: paid.denied,
    extra: production,
    uncertain: supported('uncertain', [advertising, production, paid.denied, extra.denied]),
  }
}
const carry =
  /\b(?:same (?:terms|conditions)|(?:everything else|all other terms|other terms) (?:stays?|remain|is|are) (?:the same|unchanged|as before)|(?:all )?other terms unchanged)\b/i
export const keepsTerms = (p: Pitch) => (p.history?.length ? p.body.match(carry)?.[0] : undefined)

export function termChanges(p: Pitch) {
  const current = signals(p)
  const prior = p.history?.at(-1)
  const old = prior ? signals({ ...p, body: prior, insight: undefined }) : undefined
  const result: { label: string; quote: string }[] = []
  if (current.paid && current.paid !== old?.paid)
    result.push({
      label: old?.paid ? 'Ad terms revised' : old ? 'Ad rights requested' : 'Paid usage requested',
      quote: current.paid,
    })
  if (current.extra && current.extra !== old?.extra)
    result.push({ label: 'Extra deliverables', quote: current.extra })
  if (current.excluded && !current.paid && old?.paid)
    result.push({ label: 'Paid usage excluded', quote: current.excluded })
  const reference = keepsTerms(p)
  if (reference) result.push({ label: 'Check prior terms', quote: reference })
  if (current.uncertain) result.push({ label: 'Clarify this clause', quote: current.uncertain })
  return result
}
