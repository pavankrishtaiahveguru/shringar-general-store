import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("storefront reel cards render no title or category", () => {
  const source = read("src/components/home/InstagramReels.jsx");
  assert.doesNotMatch(source, /reel\.title|reel\.category/);
  assert.match(source, /FaInstagram/);
  assert.match(source, /FiPlay/);
  assert.match(source, /setPlayingReel\(reel\.id\)/);
});

test("admin reel form has no title or category fields and keeps URL, thumbnail, position, status", () => {
  const source = read("src/app/admin/instagram-reels/page.jsx");
  assert.doesNotMatch(source, /label="Title"|label="Category"/);
  assert.doesNotMatch(source, /form\.title|form\.category|item\.title|item\.category/);
  assert.doesNotMatch(source, /append\("(title|category)"/);
  for (const label of ["Instagram Reel URL", "Thumbnail", "Display Position", "Active"]) {
    assert.ok(source.includes(label), label);
  }
});
