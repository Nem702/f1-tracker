import { test } from "node:test";
import assert from "node:assert/strict";

import { oncePerKey } from "../src/lib/oncePerKey.ts";

/** A fetcher that records its calls and answers from `answers` in turn. */
function recorder<T>(answers: (T | Error)[]) {
  const calls: number[] = [];
  const fetcher = async (key: number): Promise<T> => {
    const answer = answers[calls.length];
    calls.push(key);
    if (answer instanceof Error) throw answer;
    return answer;
  };
  return { calls, fetcher };
}

test("two callers at once share one request", async () => {
  const { calls, fetcher } = recorder(["a"]);
  const get = oncePerKey(fetcher);
  assert.deepEqual(await Promise.all([get(1), get(1)]), ["a", "a"]);
  assert.deepEqual(calls, [1]);
});

test("a later caller gets the kept answer, another key its own", async () => {
  const { calls, fetcher } = recorder(["a", "b"]);
  const get = oncePerKey(fetcher);
  assert.equal(await get(1), "a");
  assert.equal(await get(2), "b");
  assert.equal(await get(1), "a");
  assert.deepEqual(calls, [1, 2]);
});

test("a failed request is tried again", async () => {
  const { calls, fetcher } = recorder<string>([new Error("down"), "a"]);
  const get = oncePerKey(fetcher);
  await assert.rejects(get(1), /down/);
  assert.equal(await get(1), "a");
  assert.deepEqual(calls, [1, 1]);
});

test("an answer not worth keeping is asked for again", async () => {
  const { calls, fetcher } = recorder<string | null>([null, "a", "never"]);
  const get = oncePerKey(fetcher, (value) => value !== null);
  assert.equal(await get(1), null);
  assert.equal(await get(1), "a");
  assert.equal(await get(1), "a");
  assert.deepEqual(calls, [1, 1]);
});
