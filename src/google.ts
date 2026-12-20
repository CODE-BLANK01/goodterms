type Result = { access_token: string; expires_in: number; scope: string; error?: string }
type Auth = {
  initTokenClient: (config: {
    client_id: string
    scope: string
    callback: (r: Result) => void
    error_callback: () => void
  }) => { requestAccessToken: () => void }
}
const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
const scopes = ['gmail.readonly', 'gmail.compose'].map((s) => 'https://www.googleapis.com/auth/' + s)
let token = '',
  expires = 0
export const configured = Boolean(clientId)
export const connected = () => !!token && Date.now() < expires
export function disconnect() {
  token = ''
  expires = 0
}
const oauth = () =>
  (window as Window & { google?: { accounts: { oauth2: Auth } } }).google?.accounts.oauth2
export async function loadGoogle() {
  if (oauth()) return
  return new Promise<void>((resolve, reject) => {
    const tag = document.createElement('script')
    tag.src = 'https://accounts.google.com/gsi/client'
    tag.onload = () => resolve()
    tag.onerror = () => reject(Error('Google sign-in is unavailable.'))
    document.head.append(tag)
  })
}
export function authorize() {
  return new Promise<void>((resolve, reject) => {
    const fail = () => reject(Error('Gmail connection canceled or missing permissions.'))
    const api = oauth()
    if (!api || !configured) return fail()
    api
      .initTokenClient({
        client_id: clientId,
        scope: scopes.join(' '),
        callback: (r) => {
          if (!r.access_token || !scopes.every((s) => r.scope.split(' ').includes(s))) return fail()
          token = r.access_token
          expires = Date.now() + (Number(r.expires_in) - 30) * 1000
          resolve()
        },
        error_callback: fail,
      })
      .requestAccessToken()
  })
}
export async function gmailCall(path: string, payload?: object) {
  if (!connected()) throw Error('Connect the test mailbox again.')
  if (
    !/^(messages\?[^/]+|messages\/[a-zA-Z0-9_-]+\?format=raw|threads\/[a-zA-Z0-9_-]+\?format=minimal|drafts)$/.test(
      path,
    ) ||
    (payload && path !== 'drafts')
  )
    throw Error('Unsupported Gmail action.')
  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/' + path, {
    method: payload ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: payload ? JSON.stringify(payload) : undefined,
    signal: AbortSignal.timeout(18000),
  })
  if (response.status === 401) disconnect()
  if (!response.ok)
    throw Error('Gmail could not complete this action. Check access and the original thread.')
  return response.json()
}
