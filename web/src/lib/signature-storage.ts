// The email signature is kept on this computer only. It is added under each draft in the browser,
// so it never reaches the server or the AI.
// Read with useSyncExternalStore: the server and the first browser render both see "no signature".
const SIGNATURE_KEY = 'daftar.signature';

export function readSignature(): string | null {
  return window.localStorage.getItem(SIGNATURE_KEY);
}

export function rememberSignature(text: string): void {
  try {
    window.localStorage.setItem(SIGNATURE_KEY, text);
  } catch {
    // Private browsing can refuse storage. The draft still works; only the memory is lost.
  }
}

/** Another tab changed the signature. */
export function subscribeSignature(onChange: () => void): () => void {
  window.addEventListener('storage', onChange);
  return () => window.removeEventListener('storage', onChange);
}
