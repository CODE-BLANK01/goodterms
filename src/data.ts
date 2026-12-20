import type { GmailSource } from './gmail.ts'
export type Creator = {
  id: number
  name: string
  niche: string
  rate: number
  gifts: boolean
  affiliate: boolean
  rights: number
  conflict?: string
}
const people: [string, string, number][] = [
  ['Maya Chen', 'Beauty & lifestyle', 3500],
  ['Cleo Brooks', 'Skincare', 1900],
  ['Theo Miles', 'Travel & fitness', 2000],
  ['Nina Reyes', 'Beauty', 1800],
  ['Lily Hart', 'Fashion', 3200],
  ['Arjun Rao', 'Wellness', 1600],
  ['Sofia Diaz', 'Travel', 1850],
  ['Jordan Cole', 'Fitness', 2000],
  ['Ruby Lane', 'Fashion', 2900],
  ['Hana Nguyen', 'Beauty', 1700],
  ['Eli Ross', 'Travel', 2500],
  ['Ava Ellis', 'Wellness', 1750],
  ['Kai Park', 'Lifestyle', 1500],
  ['Isla Reed', 'Skincare', 2000],
  ['Leila Noor', 'Fashion', 1900],
]
export const roster: Creator[] = people.map(([name, niche, rate], id) => ({
  id,
  name,
  niche,
  rate,
  gifts: [3, 4, 6, 7, 8, 13].includes(id),
  affiliate: [3, 9, 10, 11].includes(id),
  rights: 30,
  conflict: id === 2 ? 'Skincare exclusivity through January 31, 2027' : undefined,
}))

export type Pitch = {
  id: string
  creator: number
  brand: string
  sender: string
  subject: string
  body: string
  time: string
  receivedAt?: number
  previousTimes?: string[]
  gmail?: GmailSource
  recipientName?: string
  latency?: number
  address?: string
  messageId?: string
  inReplyTo?: string
  previousMessageIds?: string[]
  history?: string[]
  sourceModel?: string
  modelWarning?: string
  generated?: { base: string; suggested: string }
  insight?: Insight
}
export type Insight = {
  risks?: import('./terms.ts').Risk[]
  strategy?: string
  category: string
  budget: string
  deliverable: string
  date: string
  usage: string
  exclusive: string
  campaign: string
  reason: string
}
export function solra(creator: number): Pitch {
  const first = roster[creator].name.split(' ')[0]
  return {
    id: 'solra-' + creator,
    creator,
    brand: 'Solra',
    sender: 'Sam Parker',
    subject:
      creator === 0
        ? 'January launch partnership'
        : [
            'Solra × ' + first + ' — January launch',
            'January launch collaboration',
            'January launch · Creator invite',
          ][creator % 3],
    time:
      creator === 0
        ? '10:42 AM'
        : creator === 1
          ? '10:24 AM'
          : creator === 2
            ? '10:03 AM'
            : '8:' + String(59 - creator * 3).padStart(2, '0') + ' AM',
    body: `Hi ${first},

We’d love to partner with you for Solra’s January launch of our new daily sunscreen. We’re looking for one Instagram Reel to go live on January 22.

Our budget is $2,000 USD, with ${creator === 1 ? 'perpetual paid social rights' : '30 days of organic usage'} and no exclusivity. Would you be interested?

Best,
Sam`,
  }
}
const other = (
  id: string,
  brand: string,
  creator: number,
  sender: string,
  subject: string,
  time: string,
  body: string,
): Pitch => ({
  id,
  brand,
  creator,
  sender,
  subject,
  time,
  body:
    'Hi ' + roster[creator].name.split(' ')[0] + ',\n\n' + body + '\n\nThanks,\n' + sender.split(' ')[0],
})
export const examples = [
  other(
    'forma',
    'Forma',
    4,
    'Liv Stone',
    'Studio collection gifting',
    '10:38 AM',
    'We’d love to gift you the new Forma studio collection. No posting required. Can we send over the lookbook?',
  ),
  other(
    'arc',
    'Arc Studio',
    7,
    'Jules Bell',
    'Spring running series',
    '10:31 AM',
    'We’re planning the Spring running series and love your training diaries. Would you be up for one Instagram Reel on March 5? Our budget is $3,000 USD for 30 days of organic use with no exclusivity.',
  ),
  other(
    'muse',
    'Muse',
    9,
    'Kim Silva',
    'Muse affiliate program',
    '10:18 AM',
    'We’d love to invite you to the Muse affiliate program with a 15% commission on sales. Would you be interested in learning more?',
  ),
  other(
    'field',
    'Fieldwork',
    6,
    'Alex Woods',
    'Weekend away with Fieldwork',
    '9:56 AM',
    'We’re casting for a weekend travel campaign. Could you share your rates for two TikTok videos to go live on February 12? We’d love to explore paid usage.',
  ),
  other(
    'nova',
    'Nova Labs',
    12,
    'Alex Day',
    'Creator sponsorship invitation',
    '9:41 AM',
    'You have been selected for a $6,000 USD sponsorship! Pay a refundable processing fee today to unlock your payout.',
  ),
  other(
    'rove',
    'Rove',
    3,
    'Alex Luna',
    'The coastal edit',
    '9:30 AM',
    'We’d love you to join the coastal edit. Our budget is $2,500 USD for one Instagram Reel on February 20, 30 days of organic usage and no exclusivity.',
  ),
  other(
    'sale',
    'Upstart',
    5,
    'Kim Stone',
    'Grow your following today',
    '9:18 AM',
    'Buy followers now and get 50% off. Unsubscribe below.',
  ),
]
export const seed = [
  solra(0),
  examples[0],
  examples[1],
  solra(1),
  examples[2],
  solra(2),
  ...examples.slice(3),
  ...roster.slice(3).map((p) => solra(p.id)),
]
