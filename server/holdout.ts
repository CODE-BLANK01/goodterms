import cases from '../dataset/holdout.json' with { type: 'json' }
import { roster, solra } from '../src/data.ts'
import { analyze } from '../src/engine.ts'

// Run each message independently. Do not pass the expected action to the engine.
const results = cases.map(({ creator, body, action }, index) => {
  const pitch = {
    ...solra(creator),
    id: 'blind-' + (index + 1),
    brand: 'Example',
    subject: 'Creator partnership',
    body,
  }
  const a = analyze(pitch, roster[creator])
  const missedReview = ['Review rights', 'Clarify', 'Conflict', 'Blocked'].includes(action) && !a.review
  return { id: pitch.id, expected: action, actual: a.action, missedReview }
})
console.table(results)
const missed = results.filter((row) => row.missedReview).length
console.log(
  'Separate synthetic pitches, rules only. ' +
    results.filter((row) => row.actual === row.expected).length +
    '/' +
    results.length +
    ' exact actions. ' +
    missed +
    ' missed reviews.',
)
if (missed) process.exitCode = 1
