/** Client-safe UUID for user-created rows (offline-sync friendly). */
export function randomUUID(): string {
  return crypto.randomUUID();
}
