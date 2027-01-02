import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./helpers/jsxHooks.mjs", import.meta.url);

const { createElement } = await import("react");
const { renderToStaticMarkup } = await import("react-dom/server");
const { default: TableThumbnail } = await import(
  "../src/components/admin/common/TableThumbnail.jsx"
);

const render = (src) => renderToStaticMarkup(createElement(TableThumbnail, { src }));

test("shows the image in the same box the products table uses", () => {
  const html = render("/uploads/products/a.png");
  assert.match(html, /<img[^>]*src="\/uploads\/products\/a\.png"/);
  assert.match(html, /relative block h-12 w-12 overflow-hidden bg-\[#F5EBDD\]/);
  assert.match(html, /object-cover/);
});

test("shows a neutral placeholder when there is no image", () => {
  for (const src of [null, undefined, ""]) {
    const html = render(src);
    assert.doesNotMatch(html, /<img/);
    assert.match(html, /<svg[^>]*aria-hidden="true"/);
  }
});
