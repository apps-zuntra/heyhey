/** The claim page only knows a hint like "a***@example.com". Typing a clearly different address is caught before an account is created. */
export function emailMatchesHint(email: string, hint: string): boolean {
  const typed = email.trim().toLowerCase();
  const at = hint.indexOf('@');
  if (at < 0 || !typed.includes('@')) return false;
  const [first] = hint.toLowerCase();
  return typed[0] === first && typed.slice(typed.lastIndexOf('@')) === hint.slice(at).toLowerCase();
}
