// Bundled for Apps Script V8. The host supplies GmailApp and CardService.
import { testSubject, panelFor, panelIssues, recentOffers } from '../src/gmail-panel.ts'

const instructions =
  'Open a fictional email labeled GoodTermsDemo with the subject [Good Terms] Brand | Sender | Creator | Subject.'
const refresh = 'Reopen the latest test message and review the draft in Gmail.'
const escapeText = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const paragraph = (value) => CardService.newTextParagraph().setText(escapeText(value))
function card(title, subtitle) {
  return CardService.newCardBuilder().setHeader(
    CardService.newCardHeader().setTitle(escapeText(title)).setSubtitle(escapeText(subtitle)),
  )
}
function info(title, detail) {
  return card('Good Terms', title)
    .addSection(CardService.newCardSection().addWidget(paragraph(detail)))
    .build()
}
export function home(config) {
  return info(
    config.people.length + ' creators · Signing as ' + config.signature,
    instructions + ' Only you can open a draft. Nothing sends automatically.',
  )
}

function address(raw) {
  const value = String(raw || '').trim()
  const match = value.match(/^(?:[^<>,;\r\n]*<([\w.+-]+@[\w.-]+\.[a-z]+)>|([\w.+-]+@[\w.-]+\.[a-z]+))$/i)
  return match ? (match[1] || match[2]).toLowerCase() : ''
}
function fingerprint(data) {
  const bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    JSON.stringify(data),
    Utilities.Charset.UTF_8,
  )
  return Utilities.base64EncodeWebSafe(bytes)
}
function inspect(event, config) {
  const gmail = event.gmail
  if (!gmail || !gmail.messageId || !gmail.accessToken) return { error: instructions }
  GmailApp.setCurrentMessageAccessToken(gmail.accessToken)
  const message = GmailApp.getMessageById(gmail.messageId)
  if (!message || message.getId() !== gmail.messageId) return { error: refresh }
  const fields = testSubject(message.getSubject(), config.people)
  if (!fields) return { error: instructions }
  const thread = message.getThread()
  if (!thread.getLabels().some((label) => label.getName() === 'GoodTermsDemo'))
    return { error: instructions }
  const messages = thread.getMessages()
  if (
    !messages.length ||
    messages[messages.length - 1].getId() !== gmail.messageId ||
    messages.some((m) => m.isDraft())
  )
    return { error: 'A newer message or draft is in this thread. Continue in Gmail.' }
  const from = address(message.getFrom())
  const replyTo = message.getReplyTo()
  if (!from || (replyTo && address(replyTo) !== from))
    return { error: 'Check the sender and Reply-To in Gmail before replying.' }
  const body = message.getPlainBody().trim()
  if (!body || body.length > 5000)
    return { error: 'Use a fictional message with 1 to 5,000 characters.' }
  const pitch = { ...fields, id: gmail.messageId, body, time: '' }
  const person = config.people[fields.creator]
  const panel = panelFor(pitch, person, config.signature)
  const revision = fingerprint([pitch, from, person, config.signature, panel.draft])
  return { message, from, pitch, panel, revision }
}

function campaignSummary(result, config) {
  const { pitch, panel } = result
  if (!panel.campaign) return ''
  // A best-effort, per-user aggregate. Never cache message contents or drafts.
  try {
    const cache = CacheService.getUserCache()
    const key = 'seen:' + fingerprint([panel.campaign, config.people])
    const recent = recentOffers(JSON.parse(cache.get(key) || '[]'), panel, pitch.creator, Date.now())
    cache.put(key, JSON.stringify(recent.offers), 21600)
    return recent.summary
  } catch {
    return ''
  }
}

export function openMessage(event, config) {
  try {
    const result = inspect(event, config)
    if (result.error) return info('No draft prepared', result.error)
    const { pitch, panel, revision, from } = result
    const view = card(panel.person, pitch.brand + ' · ' + panel.kind)
    const decision = CardService.newCardSection()
      .addWidget(
        CardService.newDecoratedText()
          .setTopLabel(escapeText(panel.terms))
          .setText('<b>' + escapeText(panel.title) + '</b>')
          .setWrapText(true),
      )
      .addWidget(paragraph(panel.why))
    const summary = campaignSummary(result, config)
    if (summary)
      decision.addWidget(
        CardService.newDecoratedText()
          .setTopLabel('Campaign · opened in the last 6 hours')
          .setText(escapeText(summary))
          .setWrapText(true),
      )
    view.addSection(decision)
    if (panel.draft) {
      const action = CardService.newAction()
        .setFunctionName('onGoodTermsDraft')
        .setParameters({ revision })
      const compose = CardService.newTextButton()
        .setText('Open reply draft')
        .setTextButtonStyle(CardService.TextButtonStyle.FILLED)
        .setBackgroundColor('#cf0027')
        .setComposeAction(action, CardService.ComposedEmailType.REPLY_AS_DRAFT)
      view.addSection(
        CardService.newCardSection()
          .addWidget(
            CardService.newTextInput()
              .setFieldName('reply')
              .setTitle('Suggested reply')
              .setMultiline(true)
              .setValue(panel.draft),
          )
          .addWidget(paragraph('To ' + from + ' · Review in Gmail before sending.'))
          .addWidget(compose),
      )
    } else
      view.addSection(
        CardService.newCardSection().addWidget(
          paragraph('Reply on hold. Review this message manually.'),
        ),
      )
    const brief = CardService.newCardSection().setHeader('Deal brief')
    for (const [label, value] of panel.facts)
      brief.addWidget(
        CardService.newDecoratedText()
          .setTopLabel(label)
          .setText(escapeText(value || 'Not stated'))
          .setWrapText(true),
      )
    return view.addSection(brief).build()
  } catch {
    return info(
      'Unable to read this test pitch',
      'Check the add-on permissions and test label, then reopen the message.',
    )
  }
}

export function draft(event, config) {
  const input = event.commonEventObject
  const text = input?.formInputs?.reply?.stringInputs?.value?.[0]
  if (typeof text !== 'string' || !text.trim() || text.length > 5000)
    throw Error('Enter a reply of up to 5,000 characters.')
  const lock = LockService.getUserLock()
  if (!lock.tryLock(1500)) throw Error('A draft is already being prepared.')
  try {
    const result = inspect(event, config)
    if (result.error || !result.panel.draft || input.parameters?.revision !== result.revision)
      throw Error(refresh)
    const issues = panelIssues(result.pitch, config.people[result.pitch.creator], text)
    if (issues.length) throw Error(issues[0])
    const key = 'draft:' + result.revision
    const cache = CacheService.getUserCache()
    if (cache.get(key)) throw Error('Check Gmail for the previous draft.')
    // Avoid a second write after an uncertain response or a repeated click.
    cache.put(key, 'pending', 90)
    const reply = result.message.createDraftReply(text.trim())
    return CardService.newComposeActionResponseBuilder().setGmailDraft(reply).build()
  } finally {
    lock.releaseLock()
  }
}
