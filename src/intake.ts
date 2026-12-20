import { readMail } from './email.ts'
import { appointment } from './workflow.ts'
import type { Creator, Pitch } from './data.ts'

export type Preview = { file: string; pitch?: Pitch; skip?: string }
export const fileLimit = 30
export function historyFor(p: Pitch) {
  return {
    history: [...(p.history ?? []), p.body],
    previousTimes: [
      ...(p.previousTimes ?? p.history?.map(() => '') ?? []),
      p.receivedAt ? appointment(p.receivedAt) : p.time,
    ],
  }
}
export function imported(id: string, known: Pitch[]) {
  return known.find((p) => p.messageId === id || p.previousMessageIds?.includes(id))
}
// Only a direct reply to the latest message from the same creator and contact
// can carry forward local edits, notes, reminders and message references.
export async function prepareFiles(
  files: File[],
  people: Creator[],
  known: Pitch[],
): Promise<Preview[]> {
  if (files.length > fileLimit) throw Error('Select up to ' + fileLimit + ' email files at a time.')
  const results: Preview[] = []
  const seen = new Set<string>()
  const threads = new Set<string>()
  for (const file of files) {
    try {
      if (!/\.eml$/i.test(file.name) || file.size > 500000)
        throw Error('Choose an .eml file under 500 KB.')
      const item = await readMail(await file.arrayBuffer(), people)
      const { messageId, inReplyTo, creator } = item
      if (!messageId || !/^<[^<>\s]+@[^<>\s]+>$/.test(messageId))
        throw Error('Missing or invalid Message-ID. Import individually.')
      if (seen.has(messageId) || imported(messageId, known)) throw Error('Already imported or repeated.')
      if (creator === undefined) throw Error('No unique creator match. Select a creator in New pitch.')
      if (
        !item.subject.trim() ||
        item.subject.length > 180 ||
        !item.body ||
        item.brand.length > 34 ||
        !item.sender.trim() ||
        item.sender.length > 55
      )
        throw Error('Check the message text and headers.')
      const pitch: Pitch = { ...item, creator, id: crypto.randomUUID(), time: 'Now' }
      if (inReplyTo) {
        const parent = known.find((p) => p.messageId === inReplyTo)
        if (!parent || parent.gmail || parent.address !== item.address || parent.creator !== creator)
          throw Error('Cannot match this reply to the latest offer. Check the sender and creator.')
        if (threads.has(parent.id)) throw Error('Review one revision per thread at a time.')
        Object.assign(pitch, historyFor(parent), {
          id: parent.id,
          brand: parent.brand,
          previousMessageIds: [...(parent.previousMessageIds ?? []), inReplyTo],
        })
        threads.add(parent.id)
      }
      seen.add(messageId)
      results.push({ file: file.name, pitch })
    } catch (error) {
      results.push({ file: file.name, skip: (error as Error).message })
    }
  }
  return results
}
