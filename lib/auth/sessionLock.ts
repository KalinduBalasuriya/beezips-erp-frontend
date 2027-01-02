const LOCK_NAME = "beezips-refresh";

/* where Web Locks is missing (old browsers, plain http other than localhost)
   tasks still queue, but only within this tab */
let tail: Promise<unknown> = Promise.resolve();

/**
 * Runs `task` while no other tab, nor this one, is refreshing or ending the
 * session. Read the refresh token inside `task`, never before: another tab may
 * have replaced it during the wait, and the API treats a second use of an old
 * one as theft. Not reentrant: a task that calls this again waits forever.
 */
export async function withSessionLock<T>(task: () => Promise<T>): Promise<T> {
  if (navigator.locks) return await navigator.locks.request(LOCK_NAME, task);
  const run = tail.then(task, task);
  tail = run;
  return run;
}
