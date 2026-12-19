import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getPlayableVideoUrl, getReelPageUrl } from "../src/lib/reelUrls.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("storefront reel cards render no title or category", () => {
  const source = read("src/components/home/InstagramReels.jsx");
  assert.doesNotMatch(source, /reel\.title|reel\.category/);
  assert.match(source, /FaInstagram/);
  assert.match(source, /FiPlay/);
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

const component = () => read("src/components/home/InstagramReels.jsx");
const between = (source, from, to) => source.slice(source.indexOf(from), source.indexOf(to));

test("Instagram URLs are validated and stripped of tracking parameters", () => {
  assert.equal(
    getReelPageUrl("https://www.instagram.com/reel/DgX0XhjtB2e/?igsh=abc&utm_source=qr"),
    "https://www.instagram.com/reel/DgX0XhjtB2e/",
  );
  assert.equal(getReelPageUrl("https://instagram.com/reels/DgX0XhjtB2e"), "https://www.instagram.com/reel/DgX0XhjtB2e/");
  assert.equal(getReelPageUrl("https://www.instagram.com/p/DgX0XhjtB2e/"), "https://www.instagram.com/p/DgX0XhjtB2e/");
  for (const bad of [
    "http://www.instagram.com/reel/DgX0XhjtB2e/",
    "https://instagram.com.evil.test/reel/DgX0XhjtB2e/",
    "https://www.instagram.com/shringar.general_store.kmr",
    "javascript:alert(1)",
    "",
    null,
  ]) {
    assert.equal(getReelPageUrl(bad), null, String(bad));
  }
});

test("video sources: upload paths and https, http only on localhost, never Instagram", () => {
  const path = "/uploads/instagram-reels/a-1/b-2.mp4";
  assert.equal(getPlayableVideoUrl(path, "https://api.example.com"), `https://api.example.com${path}`);
  assert.equal(getPlayableVideoUrl(path), path);
  assert.equal(getPlayableVideoUrl("https://cdn.example.com/a.webm"), "https://cdn.example.com/a.webm");
  assert.equal(getPlayableVideoUrl("http://localhost:5050/a.mp4"), "http://localhost:5050/a.mp4");
  for (const bad of [
    "http://cdn.example.com/a.mp4",
    "https://www.instagram.com/reel/DgX0XhjtB2e/",
    "https://scontent.cdninstagram.com/a.mp4",
    "/uploads/instagram-reels/../secret.mp4",
    "data:video/mp4;base64,AAAA",
    "not a url",
    null,
  ]) {
    assert.equal(getPlayableVideoUrl(bad, "https://api.example.com"), null, String(bad));
  }
});

test("playback is HTML5 video from video_url; only the centre card plays", () => {
  const source = component();
  assert.doesNotMatch(source, /<iframe|\/embed\//);
  assert.match(source, /<video/);
  assert.match(source, /getPlayableVideoUrl\(reel\.video_url, API_ORIGIN\)/);
  for (const attr of ["muted={muted}", "loop", "playsInline", 'preload={isCenter ? "auto" : "metadata"}']) {
    assert.ok(source.includes(attr), attr);
  }
  assert.match(source, /if \(index !== active\) \{\s+video\.pause\(\);/);
  assert.match(source, /video\.play\(\)\?\.catch/);
});

test("centre click opens Instagram, side click selects, drag is ignored, no URL toggles playback", () => {
  const handler = between(component(), "const handleClick", "const hasAction");
  const run = new Function(
    "shouldBlockClick", "isCenter", "onSelect", "pageUrl", "videoUrl", "onTogglePlay", "window",
    `${handler}; handleClick();`,
  );
  const click = ({ blocked = false, isCenter = true, pageUrl = "https://www.instagram.com/reel/ABCDE/", videoUrl = "v" }) => {
    const calls = [];
    run(
      () => blocked, isCenter, () => calls.push("select"), pageUrl, videoUrl,
      () => calls.push("toggle"), { open: (...args) => calls.push(args.join(" ")) },
    );
    return calls;
  };
  assert.deepEqual(click({}), ["https://www.instagram.com/reel/ABCDE/ _blank noopener,noreferrer"]);
  assert.deepEqual(click({ isCenter: false }), ["select"]);
  assert.deepEqual(click({ blocked: true }), []);
  assert.deepEqual(click({ pageUrl: null }), ["toggle"]);
  assert.deepEqual(click({ pageUrl: null, videoUrl: null }), []);
});

test("play/pause and mute are separate controls that never navigate", () => {
  const source = component();
  const controls = between(source, "{isCenter && videoUrl && (", "export default function");
  assert.match(controls, /onClick=\{onTogglePlay\}/);
  assert.match(controls, /onClick=\{onToggleMute\}/);
  assert.doesNotMatch(controls, /window\.open|handleClick/);
  assert.match(source, /Watch on Instagram/);
  assert.match(source, /Video unavailable here/);
});

test("admin form requires a video on create, keeps it on edit and normalizes the URL", () => {
  const admin = read("src/app/admin/instagram-reels/page.jsx");
  assert.match(admin, /!form\.id && !videoFile/);
  assert.match(admin, /if \(videoFile\) payload\.append\("video", videoFile\)/);
  assert.match(admin, /payload\.append\("reel_url", reelUrl\)/);
  assert.match(admin, /MAX_VIDEO_MB = 25/);
  assert.match(admin, /Thumbnail \(optional/);
  assert.match(read("src/lib/apiClient.js"), /"video_url"/);
});
