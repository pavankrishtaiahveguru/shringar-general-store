import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./helpers/jsxHooks.mjs", import.meta.url);

const { createElement } = await import("react");
const { renderToStaticMarkup } = await import("react-dom/server");
const selection = await import("../src/utils/variantSelection.js");
const rows = await import("../src/lib/admin/variantRows.js");
const { default: VariantSelector } = await import(
  "../src/components/product/VariantSelector.jsx"
);
const { default: VariantStockStatus } = await import(
  "../src/components/product/VariantStockStatus.jsx"
);
const { default: VariantImageField } = await import(
  "../src/components/admin/common/VariantImageField.jsx"
);
process.env.NEXT_PUBLIC_API_URL ??= "http://localhost:5050/api";
const { createLocalImagePreview } = await import(
  "../src/lib/admin/imageUpload.js"
);
const { createProductSnapshot } = await import(
  "../src/utils/catalogProduct.js"
);

const variant = (id, size, stock, extra = {}) => ({
  id,
  size,
  variant_name: "Size",
  price: 100,
  sku: `SKU-${id}`,
  available_stock: stock,
  low_stock_threshold: 5,
  image_url: `/img/${id}.png`,
  ...extra,
});

// Every element of a hook-free component's output, for clicking and reading.
function elements(node, found = []) {
  if (Array.isArray(node)) node.forEach((child) => elements(child, found));
  else if (node && typeof node === "object") {
    found.push(node);
    elements(node.props?.children, found);
  }
  return found;
}

test("status follows quantity at zero, one, the threshold and above", () => {
  const status = (stock) =>
    selection.describeStock(variant("a", "A", stock)).status;
  assert.deepEqual(
    [0, 1, 5, 6].map(status),
    ["out_of_stock", "low_stock", "low_stock", "in_stock"],
  );
  assert.equal(
    selection.stockMessage(variant("a", "A", 3)),
    "Low Stock – Only 3 left.",
  );
  assert.equal(
    selection.stockMessage(variant("a", "A", 25), "admin"),
    "In Stock – 25 available",
  );
  assert.equal(
    selection.stockMessage(variant("a", "A", 0), "admin"),
    "Out of Stock – 0 available",
  );
  assert.equal(
    selection.stockMessage(variant("a", "A", 0)),
    "Out of Stock – Currently unavailable.",
  );
});

test("stock status renders the derived message", () => {
  const html = renderToStaticMarkup(
    createElement(VariantStockStatus, { item: variant("a", "A", 2) }),
  );
  assert.match(html, /data-status="low_stock"/);
  assert.match(html, /Only 2 left/);
});

test("image cards show each variant's own image or a placeholder", () => {
  const variants = [
    variant("a", "2-4", 4),
    variant("b", "2-6", 0, { image_url: null }),
  ];
  const html = renderToStaticMarkup(
    createElement(VariantSelector, {
      variants,
      selectedId: "a",
      onSelect() {},
    }),
  );
  assert.equal(html.match(/<img/g).length, 1);
  assert.match(html, /src="\/img\/a\.png"/);
  assert.match(html, />2-4</);
  assert.match(html, /aria-label="2-6, out of stock"/);
});

test("clicking a card selects that variant's ID and marks it pressed", () => {
  const variants = [variant("a", "A", 4), variant("b", "B", 4)];
  const picked = [];
  const buttons = (selectedId) =>
    elements(
      VariantSelector({
        variants,
        selectedId,
        onSelect: (id) => picked.push(id),
      }),
    ).filter((element) => element.type === "button");

  buttons("a")[1].props.onClick();
  assert.deepEqual(picked, ["b"]);
  assert.deepEqual(
    buttons("b").map((button) => button.props["aria-pressed"]),
    [false, true],
  );
});

test("selection drives price, SKU, stock and the cart's variant ID", () => {
  const variants = [
    variant("a", "A", 9),
    variant("b", "B", 2, { price: 150 }),
  ];
  const product = { id: "p", slug: "p", name: "P", price: 100, variants };
  const chosen = selection.findSelectedVariant(variants, "b");
  const snapshot = createProductSnapshot(
    product,
    selection.getVariantValue(chosen),
  );
  assert.equal(snapshot.variantId, "b");
  assert.equal(snapshot.price, 150);
  assert.equal(snapshot.sku, "SKU-b");
  assert.equal(snapshot.stock, 2);
  assert.equal(selection.findSelectedVariant(variants, "gone").id, "a");
  assert.equal(selection.findSelectedVariant([], "a"), null);
});

test("quantity is held between one and the selected variant's stock", () => {
  assert.equal(selection.clampQuantity(9, 3), 3);
  assert.equal(selection.clampQuantity(0, 3), 1);
  assert.equal(selection.clampQuantity("2.7", 3), 2);
  assert.equal(selection.clampQuantity(4, 0), 1);
});

const row = (rowKey, value, extra = {}) => ({
  rowKey,
  value,
  stock: "4",
  reservedStock: 0,
  ...rows.variantImageState(),
  ...extra,
});

test("select, replace, discard and remove affect only the addressed row", () => {
  let list = [row("r1", "A", { imageUrl: "/a.png" }), row("r2", "B")];
  list = rows.selectRowImage(list, "r1", "file-1", "blob:1");
  list = rows.selectRowImage(list, "r1", "file-2", "blob:2");
  assert.equal(rows.rowPreviewUrl(list[0]), "blob:2");
  assert.equal(rows.rowPreviewUrl(list[1]), null);

  list = rows.removeRowImage(list, "r1");
  assert.equal(rows.rowPreviewUrl(list[0]), "/a.png");
  list = rows.removeRowImage(list, "r1");
  assert.equal(rows.rowPreviewUrl(list[0]), null);
  assert.equal(list[0].imageRemoved, true);
  assert.equal(list[1].imageRemoved, false);
});

test("pending images reach the right variant after reorder and delete", async () => {
  // Rows were reordered and one deleted; the server lists them differently.
  const list = [
    row("new-2", "C", { imageFile: "file-C" }),
    row("new-1", "B", { imageFile: "file-B" }),
    row("id-a", "A", { id: "id-a", imageRemoved: true }),
  ];
  const savedVariants = [
    { id: "id-a", size: "A" },
    { id: "id-b", size: "B" },
    { id: "old", size: "C", active: false },
    { id: "id-c", size: "C", active: true },
  ];
  const calls = [];
  const result = await rows.syncVariantImages({
    productId: "p",
    rows: list,
    savedVariants,
    upload: async (_product, id, file) => {
      calls.push([id, file]);
      return { data: { product: { id: "p" } } };
    },
    remove: async (_product, id) => {
      calls.push([id, "remove"]);
      return { data: { product: { id: "p" } } };
    },
  });
  assert.deepEqual(calls, [
    ["id-c", "file-C"],
    ["id-b", "file-B"],
    ["id-a", "remove"],
  ]);
  assert.deepEqual(result.failed, []);
});

test("a failed upload stays pending on its own variant only", async () => {
  const list = [
    row("new-1", "A", { imageFile: "file-A", imagePreview: "blob:a" }),
    row("new-2", "B", { imageFile: "file-B", imagePreview: "blob:b" }),
  ];
  const { failed } = await rows.syncVariantImages({
    productId: "p",
    rows: list,
    savedVariants: [{ id: "1", size: "A" }, { id: "2", size: "B" }],
    upload: async (_product, id) => {
      if (id === "2") throw new Error("nope");
      return { data: { product: {} } };
    },
  });
  const restored = rows.restorePendingImages(
    [row("1", "A", { id: "1" }), row("2", "B", { id: "2" })],
    failed,
  );
  assert.equal(restored[0].imageFile, null);
  assert.equal(restored[1].imageFile, "file-B");
});

test("admin stock preview subtracts reservations and follows edits", () => {
  const item = rows.rowStockItem(row("r", "A", { stock: "7", reservedStock: 3 }));
  assert.equal(selection.stockMessage(item, "admin"), "Low Stock – Only 4 left");
  assert.equal(rows.rowStockItem(row("r", "A", { stock: "" })), null);
  assert.equal(rows.rowStockItem(row("r", "A", { stock: "-1" })), null);
});

test("admin image field previews, selects and offers removal", () => {
  const empty = renderToStaticMarkup(
    createElement(VariantImageField, { label: "Image 1", previewUrl: null }),
  );
  assert.doesNotMatch(empty, /<img|Remove image/);

  const selected = [];
  const tree = elements(
    VariantImageField({
      label: "Image 1",
      previewUrl: "/a.png",
      onSelect: (file) => selected.push(file),
      onRemove: () => selected.push("removed"),
    }),
  );
  const input = tree.find((element) => element.type === "input");
  input.props.onChange({ currentTarget: { files: ["file"], value: "x" } });
  tree.find((element) => element.type === "button").props.onClick();
  assert.deepEqual(selected, ["file", "removed"]);
});

test("unsupported and oversized files are rejected before upload", () => {
  assert.equal(typeof createLocalImagePreview, "function");
  assert.throws(
    () => createLocalImagePreview({ name: "a.gif", type: "image/gif", size: 1 }),
    /JPG, PNG or WebP/,
  );
  assert.throws(
    () =>
      createLocalImagePreview({
        name: "a.png",
        type: "image/png",
        size: 5 * 1024 * 1024 + 1,
      }),
    /5 MB/,
  );
});
