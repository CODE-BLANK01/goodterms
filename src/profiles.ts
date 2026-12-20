// Static profile details are independent of editable terms in browser storage.
export const profiles: Record<string, { portrait: string; specialty: string; bio: string }> = {
  'Maya Chen': {
    portrait: '/creators/maya-chen.jpg',
    specialty: 'Commuter beauty',
    bio: 'Turns subway commutes into five-minute makeup tutorials.',
  },
  'Cleo Brooks': {
    portrait: '/creators/cleo-brooks.jpg',
    specialty: 'Skin barrier care',
    bio: 'Tests barrier care routines in her mint-green bathroom.',
  },
  'Theo Miles': {
    portrait: '/creators/theo-miles.jpg',
    specialty: 'Alpine running',
    bio: 'Maps mountain runs and tests gear on the trail.',
  },
  'Nina Reyes': {
    portrait: '/creators/nina-reyes.jpg',
    specialty: 'Concert makeup',
    bio: 'Builds graphic eye looks inspired by live music.',
  },
  'Lily Hart': {
    portrait: '/creators/lily-hart.jpg',
    specialty: 'Vintage styling',
    bio: 'Restyles vintage finds from weekend flea markets.',
  },
  'Arjun Rao': {
    portrait: '/creators/arjun-rao.jpg',
    specialty: 'Breathwork',
    bio: 'Teaches breathwork and mobility for desk workers.',
  },
  'Sofia Diaz': {
    portrait: '/creators/sofia-diaz.jpg',
    specialty: 'Coastal travel',
    bio: 'Follows coastal ferry routes with a waterproof camera.',
  },
  'Jordan Cole': {
    portrait: '/creators/jordan-cole.jpg',
    specialty: 'Boxing technique',
    bio: 'Breaks down boxing footwork between rounds.',
  },
  'Ruby Lane': {
    portrait: '/creators/ruby-lane.jpg',
    specialty: 'Punk tailoring',
    bio: 'Pairs punk tailoring with handmade accessories.',
  },
  'Hana Nguyen': {
    portrait: '/creators/hana-nguyen.jpg',
    specialty: 'Nail art',
    bio: 'Swatches pastel nail art and color-matched makeup.',
  },
  'Eli Ross': {
    portrait: '/creators/eli-ross.jpg',
    specialty: 'Travel photography',
    bio: 'Documents overnight trains on 35mm film.',
  },
  'Ava Ellis': {
    portrait: '/creators/ava-ellis.jpg',
    specialty: 'Sunrise yoga',
    bio: 'Hosts slow yoga sessions in the desert at sunrise.',
  },
  'Kai Park': {
    portrait: '/creators/kai-park.jpg',
    specialty: 'DJ & nightlife',
    bio: 'Films late-night DJ sets and city guides.',
  },
  'Isla Reed': {
    portrait: '/creators/isla-reed.jpg',
    specialty: 'Surf skincare',
    bio: 'Reviews sunscreen after cold-water surf sessions.',
  },
  'Leila Noor': {
    portrait: '/creators/leila-noor.jpg',
    specialty: 'Modest fashion',
    bio: 'Explores sculptural draping and monochrome streetwear.',
  },
}

export const profileOf = (name: string) => (Object.hasOwn(profiles, name) ? profiles[name] : undefined)
