/* One at a time, for the two paths that create an account.

   The instance cap is a check followed by an insert, and between them the event loop serves other
   requests: two people pressing "create account" in the same tick both read 19 of 20 and both
   insert, and the instance ends up over the cap. This makes those two paths run one after another
   inside the process. It is not the whole guard: the count is read again inside the transaction
   that does the insert, so a second process on the same database cannot slip through either.

   Everything else in the server stays concurrent; only the small function passed in is serialised. */
export function createMutex() {
  let tail = Promise.resolve();
  return function run(fn) {
    const result = tail.then(fn, fn);
    /* the chain must not carry a rejection forward, or one failed signup would poison every later one */
    tail = result.then(() => {}, () => {});
    return result;
  };
}
