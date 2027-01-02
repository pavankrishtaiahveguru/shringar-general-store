import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./helpers/jsxHooks.mjs", import.meta.url);

const { createElement } = await import("react");
const { renderToStaticMarkup } = await import("react-dom/server");
const { default: CategoryHero } = await import(
  "../src/components/category/CategoryHero.jsx"
);

const category = { name: "Earrings", eyebrow: "FESTIVE", description: "For every day." };
const banner = (id) => ({
  id,
  image: "/images/hero-bg.png",
  mobileImage: "/images/hero-bg.png",
  eyebrow: `EYEBROW ${id}`,
  title: `Title ${id}`,
  highlight: `Highlight ${id}`,
  description: `Description ${id}`,
});
const render = (banners) =>
  renderToStaticMarkup(createElement(CategoryHero, { category, banners }));
const count = (html, text) => html.split(text).length - 1;

test("the banner keeps all its content, with one heading for screen readers", () => {
  const html = render([banner("a"), banner("b")]);
  for (const text of ["EYEBROW a", "Title a", "Highlight a", "Description a", "SHOP NOW"]) {
    assert.ok(html.includes(text), text);
  }
  assert.equal(count(html, "<h1"), 1);
});

test("several banners get dots and a stop button; one banner gets neither", () => {
  const several = render([banner("a"), banner("b")]);
  assert.match(several, /aria-label="Stop auto-slide"/);
  assert.match(several, /aria-label="Go to slide 2"/);
  assert.doesNotMatch(render([banner("a")]), /auto-slide|Go to slide/);
});

test("a category with no banners still shows its name, text and button", () => {
  const html = render([]);
  for (const text of ["FESTIVE", "Earrings", "For every day.", "SHOP NOW"]) {
    assert.ok(html.includes(text), text);
  }
});
