import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./helpers/jsxHooks.mjs", import.meta.url);

const { createElement } = await import("react");
const { renderToStaticMarkup } = await import("react-dom/server");
const selection = await import("../src/utils/variantSelection.js");
const rows = await import("../src/lib/admin/variantRows.js");
const availability = await import("../src/utils/productAvailability.js");
const { default: VariantSelector } = await import(
  "../src/components/product/VariantSelector.jsx"
);
const { default: VariantStockStatus } = await import(
  "../src/components/product/VariantStockStatus.jsx"
);
const { default: VariantImageField } = await import(
  "../src/components/admin/common/VariantImageField.jsx"
);
const variantImages = await import("../src/utils/variantImages.js");
const { default: ProductImageGallery } = await import(
  "../src/components/product/ProductImageGallery.jsx"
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
  assert.equal(selection.findSelectedVariant(variants, "gone"), null);
  assert.equal(selection.findSelectedVariant([], "a"), null);
});

test("quantity is held between one and the selected variant's stock", () => {
  assert.equal(selection.clampQuantity(9, 3), 3);
  assert.equal(selection.clampQuantity(0, 3), 1);
  assert.equal(selection.clampQuantity("2.7", 3), 2);
  assert.equal(selection.clampQuantity(4, 0), 1);
});

const row = (rowKey, value, urls = [], extra = {}) => ({
  rowKey,
  value,
  stock: "4",
  reservedStock: 0,
  ...rows.variantImageState({ image_urls: urls }),
  ...extra,
});
const picked = (name) => ({ file: name, preview: `blob:${name}` });
const sources = (target) => target.images.map((image) => image.preview || image.url);

test("gallery edits affect only the addressed row and stop at five", () => {
  let list = [row("r1", "A", ["/a1.png", "/a2.png"]), row("r2", "B")];
  assert.equal(rows.rowImagesChanged(list[0]), false);
  list = rows.addRowImages(list, "r1", [picked("x"), picked("y"), picked("z")]);
  assert.equal(list[0].images.length, 5);
  list = rows.addRowImages(list, "r1", [picked("sixth")]);
  assert.equal(list[0].images.length, 5);
  list = rows.removeRowImage(list, "r1", 1);
  list = rows.addRowImages(list, "r1", [picked("w")]);
  list = rows.moveRowImage(list, "r1", 1, -1);
  list = rows.moveRowImage(list, "r1", 0, -1);
  assert.deepEqual(sources(list[0]), ["blob:x", "/a1.png", "blob:y", "blob:z", "blob:w"]);
  assert.equal(rows.rowImagesChanged(list[0]), true);
  assert.equal(rows.rowImagesChanged(list[1]), false);
});

test("reordering or clearing saved images counts as a change", () => {
  const start = [row("r", "A", ["/1.png", "/2.png"])];
  assert.equal(rows.rowImagesChanged(rows.moveRowImage(start, "r", 0, 1)[0]), true);
  const cleared = rows.removeRowImage(rows.removeRowImage(start, "r", 0), "r", 0);
  assert.equal(rows.rowImagesChanged(cleared[0]), true);
});

test("changed galleries reach the right variant after reorder and delete", async () => {
  // Rows were reordered and one deleted; the server lists them differently.
  const list = [
    row("new-2", "C", [], { images: [picked("C")] }),
    row("new-1", "B", [], { images: [picked("B")] }),
    row("id-a", "A", ["/a.png"], { id: "id-a", images: [] }),
    row("id-d", "D", ["/d.png"], { id: "id-d" }),
  ];
  const savedVariants = [
    { id: "id-a", size: "A" },
    { id: "id-b", size: "B" },
    { id: "old", size: "C", active: false },
    { id: "id-c", size: "C", active: true },
    { id: "id-d", size: "D" },
  ];
  const calls = [];
  const result = await rows.syncVariantImages({
    productId: "p",
    rows: list,
    savedVariants,
    save: async (_product, id, images) => {
      calls.push([id, images.map((image) => image.file)]);
      return { data: { product: { id: "p" } } };
    },
  });
  assert.deepEqual(calls, [
    ["id-c", ["C"]],
    ["id-b", ["B"]],
    ["id-a", []],
  ]);
  assert.deepEqual(result.failed, []);
});

test("a failed save stays pending on its own variant only", async () => {
  const list = [
    row("new-1", "A", [], { images: [picked("A")] }),
    row("new-2", "B", [], { images: [picked("B")] }),
  ];
  const { failed } = await rows.syncVariantImages({
    productId: "p",
    rows: list,
    savedVariants: [{ id: "1", size: "A" }, { id: "2", size: "B" }],
    save: async (_product, id) => {
      if (id === "2") throw new Error("nope");
      return { data: { product: {} } };
    },
  });
  const restored = rows.restorePendingImages(
    [row("1", "A", ["/a.png"], { id: "1" }), row("2", "B", [], { id: "2" })],
    failed,
  );
  assert.deepEqual(sources(restored[0]), ["/a.png"]);
  assert.deepEqual(sources(restored[1]), ["blob:B"]);
  assert.equal(rows.rowImagesChanged(restored[1]), true);
});

test("a variant's images are its own list, else its single image, else none", () => {
  const { variantImageUrls } = variantImages;
  assert.deepEqual(variantImageUrls({ image_urls: ["/1", "/2"], image_url: "/1" }), ["/1", "/2"]);
  assert.deepEqual(variantImageUrls({ image_url: "/old" }), ["/old"]);
  assert.deepEqual(variantImageUrls({ image_urls: [], image_url: null }), []);
  assert.deepEqual(variantImageUrls(null), []);
});

const renderGallery = (images) =>
  renderToStaticMarkup(
    createElement(ProductImageGallery, { productName: "P", images }),
  );

test("the gallery shows the selected variant's images, else the product's", () => {
  const { galleryImageUrls } = variantImages;
  const product = ["/p1.png", "/p2.png"];
  const red = { image_urls: ["/r1.png", "/r2.png"] };

  assert.deepEqual(galleryImageUrls(product, red), ["/r1.png", "/r2.png"]);
  assert.deepEqual(galleryImageUrls(product, null), product);
  assert.deepEqual(galleryImageUrls(product, { image_urls: [], image_url: null }), product);
  assert.deepEqual(galleryImageUrls(product, { image_url: "/old.png" }), ["/old.png"]);
  assert.deepEqual(galleryImageUrls([], null), []);
  // The stored lists are left as they were.
  assert.deepEqual(product, ["/p1.png", "/p2.png"]);
});

test("a repeated image URL appears once in either gallery", () => {
  const { galleryImageUrls } = variantImages;
  assert.deepEqual(galleryImageUrls(["/p.png", "/p.png", "", null], null), ["/p.png"]);
  assert.deepEqual(
    galleryImageUrls(["/p.png"], { image_urls: ["/v.png", "/w.png", "/v.png"] }),
    ["/v.png", "/w.png"],
  );
});

const watch = (mainStock, variantStock) => ({
  id: "w",
  slug: "watch",
  name: "Watch",
  sku: "WT002",
  price: 399,
  originalPrice: 580,
  stock: mainStock + variantStock,
  available_stock: mainStock + variantStock,
  product_available_stock: mainStock,
  variants: [
    variant("g", "Gold Design", variantStock, { price: 499, sku: "WT002-GOLD" }),
  ],
});

test("the main product is the first choice, named after the product, with no variant ID", () => {
  const picked = [];
  const props = {
    variants: watch(0, 12).variants,
    selectedId: null,
    basePrice: 399,
    mainOption: { name: "Leopard Oval WATCH", price: 399, available_stock: 0, image_url: "/p1.png" },
    onSelect: (id) => picked.push(id),
  };
  const buttons = elements(VariantSelector(props)).filter((e) => e.type === "button");
  assert.deepEqual(buttons.map((b) => b.props["aria-pressed"]), [true, false]);
  assert.equal(buttons[0].props["aria-label"], "Leopard Oval WATCH, out of stock");
  buttons[1].props.onClick();
  buttons[0].props.onClick();
  assert.deepEqual(picked, ["g", null]);

  const html = renderToStaticMarkup(createElement(VariantSelector, props));
  assert.ok(html.indexOf(">Leopard Oval WATCH<") < html.indexOf(">Gold Design<"));
  assert.doesNotMatch(html, /Main Product/);
  assert.match(html, /399/);
  assert.match(html, /499/);
});

test("a long product name is clamped visually but kept in full for assistive tech", () => {
  const name = "Antique Gold Finish Temple Jewellery Bridal Necklace Set With Earrings";
  const [first] = elements(
    VariantSelector({
      variants: watch(3, 12).variants,
      selectedId: null,
      mainOption: { name, price: 399, available_stock: 3 },
      onSelect: () => {},
    }),
  ).filter((e) => e.type === "button");
  assert.equal(first.props["aria-label"], name);
  assert.equal(first.props.title, name);
  const label = elements(first).find((e) => e.props.children === name);
  assert.match(label.props.className, /line-clamp-3/);
  assert.match(label.props.className, /break-words/);
});

test("the cart takes the main product's own price, SKU and stock", () => {
  const main = createProductSnapshot(watch(3, 12), null);
  assert.deepEqual(
    [main.variantId, main.price, main.sku, main.stock, main.originalPrice],
    [null, 399, "WT002", 3, 580],
  );
  const gold = createProductSnapshot(watch(3, 12), "Gold Design");
  assert.deepEqual(
    [gold.variantId, gold.price, gold.sku, gold.stock],
    ["g", 499, "WT002-GOLD", 12],
  );
  assert.equal(gold.originalPrice, null, "not the main product's MRP");
  assert.equal(createProductSnapshot(watch(0, 12), null).stock, 0);
  assert.equal(createProductSnapshot(watch(5, 0), null).stock, 5);
});

test("a listing is sold out only when the main product and every variant are", () => {
  const status = (main, extra) => availability.getProductStockStatus(watch(main, extra));
  assert.equal(status(0, 0), "out_of_stock");
  assert.equal(status(0, 12), null);
  assert.equal(status(12, 0), null);
  assert.equal(availability.getProductAvailableStock(watch(3, 12)), 15);
});

test("the gallery renders every combined image and handles none", () => {
  const html = renderGallery(["/p1.png", "/p2.png", "/v1.png", "/v2.png"]);
  assert.match(html, /1 \/ 4/);
  assert.equal(html.match(/aria-label="View product image \d"/g).length, 4);
  assert.doesNotMatch(renderGallery(["/p1.png"]), /Next product image/);
  assert.match(renderGallery([]), /Image not available/);
});

test("admin stock preview subtracts reservations and follows edits", () => {
  const item = rows.rowStockItem(row("r", "A", [], { stock: "7", reservedStock: 3 }));
  assert.equal(selection.stockMessage(item, "admin"), "Low Stock – Only 4 left");
  assert.equal(rows.rowStockItem(row("r", "A", [], { stock: "" })), null);
  assert.equal(rows.rowStockItem(row("r", "A", [], { stock: "-1" })), null);
});

test("admin image field counts, reorders, removes and locks at five", () => {
  const field = (count, events = []) =>
    VariantImageField({
      label: "Images 1",
      images: Array.from({ length: count }, (_, i) => ({ url: `/${i}.png` })),
      onSelect: (files) => events.push(["select", files]),
      onRemove: (i) => events.push(["remove", i]),
      onMove: (i, offset) => events.push(["move", i, offset]),
    });
  const input = (tree) => elements(tree).find((element) => element.type === "input");

  assert.match(renderToStaticMarkup(field(3)), /3\/5 images/);
  assert.equal(input(field(4)).props.disabled, false);
  assert.equal(input(field(5)).props.disabled, true);

  const events = [];
  const tree = field(2, events);
  input(tree).props.onChange({ currentTarget: { files: ["f"], value: "x" } });
  const buttons = elements(tree).filter((element) => element.type === "button");
  assert.deepEqual(
    buttons.map((button) => Boolean(button.props.disabled)),
    [true, false, false, false, false, true],
  );
  buttons[2].props.onClick();
  buttons[4].props.onClick();
  assert.deepEqual(events, [["select", ["f"]], ["move", 0, 1], ["remove", 1]]);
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
