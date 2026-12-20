import type { Creator } from './data.ts'

export function addonCode(bundle: string, people: Creator[], signature: string) {
  if (!people.length) throw Error('Add a creator before setting up the Gmail panel.')
  // Only the terms needed to decide a reply go into the Apps Script project.
  const config = {
    signature,
    people: people.map(({ name, rate, rights, gifts, affiliate, conflict }, id) => ({
      id,
      name,
      rate,
      rights,
      gifts,
      affiliate,
      conflict,
    })),
  }
  return [
    '// Good Terms for Gmail. Fictional test roster. Refresh this snapshot after changing terms.',
    'const GOOD_TERMS = ' + JSON.stringify(config, null, 2) + ';',
    bundle,
    'function onGoodTermsHome() { return GoodTerms.home(GOOD_TERMS); }',
    'function onGoodTermsMessage(e) { return GoodTerms.openMessage(e, GOOD_TERMS); }',
    'function onGoodTermsDraft(e) { return GoodTerms.draft(e, GOOD_TERMS); }',
    '',
  ].join('\n')
}
