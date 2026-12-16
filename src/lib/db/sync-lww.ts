/** Last-write-wins: keep the row with the later updatedAt. */
export function pickNewer<T extends { updatedAt: string }>(
  local: T | undefined,
  remote: T,
): T {
  if (!local) return remote;
  return remote.updatedAt >= local.updatedAt ? remote : local;
}
