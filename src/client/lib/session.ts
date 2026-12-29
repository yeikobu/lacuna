const KEY = 'lacuna-signed-in';

/**
 * Whether this browser was signed in the last time it looked. Only a hint, for what to draw while the answer
 * arrives: the app's shell, or nothing for someone who will see the sign-in page. The session is the cookie.
 */
export function wasSignedIn(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function rememberSignedIn(signedIn: boolean) {
  try {
    if (signedIn) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch {
    // Without storage the page starts blank, as before.
  }
}
