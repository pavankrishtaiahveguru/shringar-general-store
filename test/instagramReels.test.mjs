import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("storefront reel cards render no title or category", () => {
  const source = read("src/components/home/InstagramReels.jsx");
  assert.doesNotMatch(source, /reel\.title|reel\.category/);
  assert.match(source, /FaInstagram/);
  assert.match(source, /FiPlay/);
  assert.match(source, /InlinePlayer/);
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

test("3D carousel: heading, CTA, controls, drag guard and reduced-motion handling", () => {
  const source = read("src/components/home/InstagramReels.jsx");
  assert.match(source, /Discover Us on Instagram/);
  assert.match(source, /Visit Our Instagram/);
  assert.match(source, /Previous reel/);
  assert.match(source, /Next reel/);
  assert.match(source, /rounded-\[6px\]/);
  assert.match(source, /perspective/);
  assert.match(source, /blockClickUntil/);
  assert.match(source, /IntersectionObserver/);
  assert.match(source, /useReducedMotionPreference/);
  assert.match(source, /<Image/);
});

test("reels without a thumbnail fall back to the Instagram embed cover; thumbnail is optional in admin", () => {
  const card = read("src/components/home/InstagramReels.jsx");
  assert.match(card, /\/embed\//);
  assert.match(card, /<iframe/);
  assert.match(card, /Play this reel here/);
  const admin = read("src/app/admin/instagram-reels/page.jsx");
  assert.doesNotMatch(admin, /Thumbnail image is required/);
  assert.match(admin, /Thumbnail \(optional/);
});

test("inline playback: no modal or navigation, one player, safe sandboxed embed, fallback", () => {
  const source = read("src/components/home/InstagramReels.jsx");
  assert.doesNotMatch(source, /createPortal|role="dialog"|ReelModal/);
  assert.match(source, /isPlaying=\{isPlayingActive && index === active\}/);
  assert.match(source, /setPlayingId\(null\)/);
  assert.match(source, /\|\| isPlayingActive\) \{/);
  assert.match(source, /sandbox="allow-scripts allow-same-origin allow-presentation"/);
  assert.doesNotMatch(source, /allow-popups/);
  assert.match(source, /url\.protocol !== "https:"/);
  assert.match(source, /INSTAGRAM_HOSTS/);
  assert.match(source, /can&apos;t be played here/);
  assert.match(source, /Open on Instagram/);
  assert.match(source, /Stop reel/);
  assert.match(source, /\{!isPlaying && \(/);
});
