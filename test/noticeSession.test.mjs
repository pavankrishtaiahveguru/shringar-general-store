import assert from "node:assert/strict";
import test from "node:test";
import {
  NOTICE_DELAY_MS,
  hasValidPoints,
  markSeen,
  noticeSessionKey,
  shouldShowNotice,
  wasSeen,
} from "../src/lib/noticeSession.mjs";

const makeStorage = () => {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => void data.set(k, v),
  };
};
const notice = { id: "n1", version: 1, title: "T", points: ["One"] };

test("popup waits 5 seconds", () => {
  assert.equal(NOTICE_DELAY_MS, 5000);
});

test("shows once per session, including after refresh (same storage)", () => {
  const storage = makeStorage();
  assert.equal(shouldShowNotice(storage, notice), true);
  markSeen(storage, notice);
  assert.equal(shouldShowNotice(storage, notice), false); // refresh / route change
});

test("a new browser session (fresh storage) shows it again", () => {
  markSeen(makeStorage(), notice);
  assert.equal(shouldShowNotice(makeStorage(), notice), true);
});

test("an updated notice version is eligible again in the same session", () => {
  const storage = makeStorage();
  markSeen(storage, notice);
  assert.notEqual(noticeSessionKey(notice), noticeSessionKey({ ...notice, version: 2 }));
  assert.equal(shouldShowNotice(storage, { ...notice, version: 2 }), true);
});

test("empty, missing or blank notices never show", () => {
  const storage = makeStorage();
  for (const bad of [null, undefined, { ...notice, points: [] }, { ...notice, points: ["  "] }, { ...notice, points: undefined }]) {
    assert.equal(hasValidPoints(bad), false);
    assert.equal(shouldShowNotice(storage, bad), false);
  }
});

test("unavailable sessionStorage never throws", () => {
  const broken = {
    getItem() { throw new Error("denied"); },
    setItem() { throw new Error("denied"); },
  };
  assert.equal(wasSeen(broken, notice), false);
  assert.doesNotThrow(() => markSeen(broken, notice));
});
