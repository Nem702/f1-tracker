// One request per key, however many callers ask for it.

/** Wraps a fetcher so each key is fetched once and shared: callers asking
 *  while it's in flight, or any time later, get the same promise. An answer
 *  that isn't worth keeping (a failure, or one `keep` turns down) is dropped,
 *  so the next caller tries again. */
export function oncePerKey<T>(
  fetcher: (key: number) => Promise<T>,
  keep: (value: T) => boolean = () => true,
): (key: number) => Promise<T> {
  const requests = new Map<number, Promise<T>>();
  return (key) => {
    const known = requests.get(key);
    if (known) return known;
    const request = fetcher(key);
    requests.set(key, request);
    request.then(
      (value) => {
        if (!keep(value)) requests.delete(key);
      },
      () => requests.delete(key),
    );
    return request;
  };
}
