import type { Creator, Pitch } from './data.ts'

export type GmailSource = { message: string; thread: string }
type Message = { id: string; threadId: string; raw?: string; labelIds?: string[] }
type Link = (path: string, payload?: object) => Promise<any>
const safeId = (id: string) => {
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw Error('Invalid message identifier.')
  return id
}
const query = 'label:GoodTermsDemo subject:"Good Terms" -in:drafts -in:sent'
const decode = (data: string) =>
  Uint8Array.from(atob(data.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))
const encode = (s: string) =>
  btoa(Array.from(new TextEncoder().encode(s), (n) => String.fromCharCode(n)).join(''))
const formatError = 'Expected [Good Terms] Brand | Sender | Creator | Subject'
export async function listPitches(call: Link, people: Creator[]) {
  const page: { messages?: Message[] } = await call(
    'messages?maxResults=10&q=' + encodeURIComponent(query),
  )
  const pitches: Pitch[] = []
  for (const { id } of page.messages ?? []) {
    const item = await readOne(call, id)
    const parts = item.mail.subject?.match(/^\[Good Terms\] ([^|]+) \| ([^|]+) \| ([^|]+) \| (.+)$/)
    const creator = people.find((c) => c.name === parts?.[3])
    if (
      !parts ||
      !creator ||
      !item.mail.text?.trim() ||
      item.mail.text.length > 5000 ||
      parts[4].length > 180
    )
      continue
    pitches.push({
      id: 'gmail-' + id,
      gmail: { message: id, thread: item.thread },
      brand: parts[1],
      sender: parts[2],
      creator: creator.id,
      subject: parts[4],
      body: item.mail.text.trim(),
      time: 'Now',
    })
  }
  if (!pitches.length) throw Error('No matching demo messages. ' + formatError)
  return pitches
}
async function readOne(call: Link, id: string) {
  const message: Message = await call('messages/' + safeId(id) + '?format=raw')
  if (!message.raw || message.raw.length > 750000 || message.id !== id)
    throw Error('Unexpected or oversized Gmail test message.')
  const { default: PostalMime } = await import('postal-mime')
  return { thread: message.threadId, mail: await PostalMime.parse(decode(message.raw)) }
}
export async function saveGmailDraft(call: Link, p: Pitch, value: string) {
  const source = p.gmail
  if (!source || !value.trim()) throw Error('Missing Gmail source or draft.')
  const { messages }: { messages: Message[] } = await call(
    'threads/' + safeId(source.thread) + '?format=minimal',
  )
  if (
    !messages?.length ||
    messages.some((m) => m.labelIds?.includes('DRAFT')) ||
    messages.at(-1)?.id !== source.message
  )
    throw Error('A draft or newer message may exist. Review this thread in Gmail.')
  const { mail, thread } = await readOne(call, source.message)
  const address = mail.from?.address
  const expected =
    (mail.subject?.match(/^\[(?:First Reply|Desk Fifteen)\] /)?.[0] ?? '[Good Terms] ') +
    p.brand +
    ' | ' +
    p.sender +
    ' | ' +
    p.recipientName +
    ' | ' +
    p.subject
  if (thread !== source.thread || mail.subject !== expected || mail.text?.trim() !== p.body)
    throw Error('The test pitch has changed. Check Gmail first.')
  if (
    !address ||
    !/^[\w.+-]+@[\w.-]+\.[a-z]+$/i.test(address) ||
    (mail.replyTo?.length && mail.replyTo[0].address !== address) ||
    !mail.messageId ||
    !/^<[^\s<>]+@[^\s<>]+>$/.test(mail.messageId)
  )
    throw Error('Check the recipient and reply headers manually in Gmail.')
  const references =
    mail.headers.find((h) => h.key === 'references')?.value.match(/<[^\s<>]+@[^\s<>]+>/g) ?? []
  const lines = [
    'To: ' + address,
    'Subject: =?UTF-8?B?' + encode(expected) + '?=',
    'In-Reply-To: ' + mail.messageId,
    'References: ' + [...references, mail.messageId].join(' '),
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    encode(value)
      .match(/.{1,76}/g)!
      .join('\r\n'),
    '',
  ]
  const raw = encode(lines.join('\r\n')).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
  // Never retry an uncertain write. Gmail owns further editing.
  const result = await call('drafts', { message: { threadId: thread, raw } })
  if (!result.id || result.message?.threadId !== thread)
    throw Error('Could not confirm the draft. Check Gmail before retrying.')
  return result.id as string
}
