import type { Pitch, Creator } from './data.ts'
const fictional =
  /^[a-z0-9._+-]+@(?:[a-z0-9-]+\.)*(?:example\.(?:org|com|net)|[a-z0-9-]+\.(?:example|test|invalid))$/i
export async function readMail(bytes: ArrayBuffer, people: Creator[]) {
  if (bytes.byteLength > 500000) throw Error('Please use a synthetic message under 500 KB.')
  const { default: PostalMime } = await import('postal-mime')
  const mail = await PostalMime.parse(bytes)
  const address = mail.from?.address
  if (!address || !fictional.test(address))
    throw Error('Use a fictional sender at a test domain such as solra.example.')
  const recipient = mail.to?.[0]?.address?.split('@')[0].toLowerCase()
  const candidates = people.filter((c) => c.name.toLowerCase().replaceAll(' ', '.') === recipient)
  const creator = mail.to?.length === 1 && candidates.length === 1 ? candidates[0] : undefined
  const brand = address.split('@')[1].split('.')[0]
  if (!mail.text || mail.text.length > 5000)
    throw Error('Use an email with up to 5,000 characters of text.')
  return {
    sender: mail.from?.name || address.split('@')[0],
    brand: brand.charAt(0).toUpperCase() + brand.slice(1),
    creator: creator?.id,
    subject: mail.subject || '',
    body: mail.text.trim(),
    address,
    messageId: mail.messageId,
    inReplyTo: mail.inReplyTo,
  }
}
const encode = (s: string) =>
  btoa(Array.from(new TextEncoder().encode(s), (n) => String.fromCharCode(n)).join(''))
export function asDraft(p: Pitch, value: string) {
  const headers = [
    'X-Unsent: 1',
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
  ]
  if (p.address && fictional.test(p.address)) headers.push('To: ' + p.address)
  const valid = (id: string) => /^<[^<>\s]+@[^<>\s]+>$/.test(id)
  if (p.messageId && valid(p.messageId)) {
    const refs = [...(p.previousMessageIds ?? []).filter(valid), p.messageId]
    headers.push('In-Reply-To: ' + p.messageId, 'References: ' + refs.join('\r\n '))
  }
  const title = 'Re: ' + p.subject.replace(/[\r\n]/g, ' ').replace(/^(?:re:\s*)+/i, '')
  const encoded = Array.from(title).reduce<string[]>(
    (a, char) => {
      if (encode(a.at(-1)! + char).length > 60) a.push('')
      a[a.length - 1] += char
      return a
    },
    [''],
  )
  headers.push('Subject: ' + encoded.map((s) => '=?UTF-8?B?' + encode(s) + '?=').join('\r\n '))
  return (
    headers.join('\r\n') +
    '\r\n\r\n' +
    encode(value)
      .match(/.{1,76}/g)
      ?.join('\r\n') +
    '\r\n'
  )
}
export function downloadDraft(p: Pitch, value: string) {
  const url = URL.createObjectURL(new Blob([asDraft(p, value)], { type: 'message/rfc822' }))
  const link = document.createElement('a')
  link.href = url
  link.download = p.brand + ' reply.eml'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
