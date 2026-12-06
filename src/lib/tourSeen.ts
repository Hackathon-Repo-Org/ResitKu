// FEAT-032 / TASK-059 · "seen" flag for the first-run tour, per user.
// Keyed by user id in localStorage; demo users get a fresh uid per demo,
// so they see the tour on every new demo start. No database change.
export function tourWasSeen(userId: string): boolean {
  return localStorage.getItem(`resitku:tour-seen:${userId}`) === '1';
}

export function dismissTour(userId: string): void {
  localStorage.setItem(`resitku:tour-seen:${userId}`, '1');
}
