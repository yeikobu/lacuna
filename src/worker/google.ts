// Sign in with Google (OpenID Connect, authorization code flow with PKCE).
//
// The id_token comes straight from Google's token endpoint over TLS, in exchange for our client secret.
// OpenID Connect Core §3.1.3.7 allows trusting TLS in place of checking the token's signature in that
// case; the claims are still checked here: issuer, audience, expiry, nonce and a verified email.

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const ISSUERS = new Set(['https://accounts.google.com', 'accounts.google.com']);

export interface GoogleConfig {
  clientId: string;
  clientSecret: string;
  /** Must match one of the client's "Authorized redirect URIs" exactly. */
  redirectUri: string;
}

export interface GoogleIdentity {
  /** Google's stable account id. */
  sub: string;
  email: string;
  name: string | null;
}

export class GoogleSignInError extends Error {}

export function googleAuthUrl(config: GoogleConfig, params: { state: string; codeChallenge: string; nonce: string }): string {
  const url = new URL(AUTH_URL);
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state: params.state,
    nonce: params.nonce,
    code_challenge: params.codeChallenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  }).toString();
  return url.toString();
}

/** Trades the authorization code for Google's id_token and returns the checked identity. */
export async function exchangeGoogleCode(
  config: GoogleConfig,
  params: { code: string; codeVerifier: string; nonce: string },
  fetchImpl: typeof fetch = fetch,
): Promise<GoogleIdentity> {
  const res = await fetchImpl(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code: params.code,
      code_verifier: params.codeVerifier,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.redirectUri,
    }),
  });
  if (!res.ok) throw new GoogleSignInError(`Google token endpoint answered ${res.status}`);
  const body = (await res.json()) as { id_token?: unknown };
  if (typeof body.id_token !== 'string') throw new GoogleSignInError('No id_token from Google');
  return readIdToken(body.id_token, { clientId: config.clientId, nonce: params.nonce });
}

/** Decodes the id_token's claims and checks them. Throws GoogleSignInError when anything is off. */
export function readIdToken(idToken: string, expected: { clientId: string; nonce: string; now?: number }): GoogleIdentity {
  const payload = idToken.split('.')[1];
  if (!payload) throw new GoogleSignInError('Malformed id_token');
  let claims: Record<string, unknown>;
  try {
    claims = JSON.parse(new TextDecoder().decode(base64UrlDecode(payload)));
  } catch {
    throw new GoogleSignInError('Unreadable id_token');
  }
  const now = (expected.now ?? Date.now()) / 1000;
  const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!ISSUERS.has(String(claims.iss))) throw new GoogleSignInError('Wrong issuer');
  if (!audience.includes(expected.clientId)) throw new GoogleSignInError('Token is for another app');
  if (typeof claims.exp !== 'number' || claims.exp < now) throw new GoogleSignInError('Expired id_token');
  if (claims.nonce !== expected.nonce) throw new GoogleSignInError('Nonce mismatch');
  if (typeof claims.sub !== 'string' || !claims.sub) throw new GoogleSignInError('No account id');
  if (typeof claims.email !== 'string' || claims.email_verified !== true) {
    throw new GoogleSignInError('Email missing or not verified');
  }
  return {
    sub: claims.sub,
    email: claims.email.toLowerCase(),
    name: typeof claims.name === 'string' ? claims.name : null,
  };
}

// ---------------------------------------------------------------------------------------------
// Small crypto helpers shared by the sign-in flow.

export function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function base64UrlDecode(text: string): Uint8Array {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(text.length / 4) * 4, '=');
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

export const randomToken = (bytes = 32) => base64UrlEncode(crypto.getRandomValues(new Uint8Array(bytes)));

export async function pkceChallenge(verifier: string): Promise<string> {
  return base64UrlEncode(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
}
