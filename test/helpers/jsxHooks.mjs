// Lets node:test import the app's .js/.jsx modules: compiles JSX with the SWC
// build that ships with Next.js, resolves "@/", and swaps next/image for <img>.
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const { loadBindings, transform } = require("next/dist/build/swc");
const sourceRoot = new URL("../../src/", import.meta.url);
const IMAGE_STUB =
  "data:text/javascript," +
  encodeURIComponent(
    "export default function Image({fill,unoptimized,...props}){return {$$typeof:Symbol.for('react.transitional.element'),type:'img',key:null,props,ref:null}}",
  );

export async function resolve(specifier, context, nextResolve) {
  if (specifier === "next/image") {
    return { url: IMAGE_STUB, shortCircuit: true };
  }
  let base = null;
  if (specifier.startsWith("@/")) {
    base = new URL(specifier.slice(2), sourceRoot);
  } else if (
    specifier.startsWith(".") &&
    context.parentURL?.startsWith(sourceRoot.href)
  ) {
    base = new URL(specifier, context.parentURL);
  }
  if (base) {
    for (const extension of ["", ".js", ".jsx", ".mjs"]) {
      const path = fileURLToPath(base) + extension;
      if (/\.(js|jsx|mjs)$/.test(path) && existsSync(path)) {
        return { url: pathToFileURL(path).href, shortCircuit: true };
      }
    }
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url.startsWith(sourceRoot.href)) {
    const source = await readFile(fileURLToPath(url), "utf8");
    await loadBindings();
    const { code } = await transform(source, {
      filename: fileURLToPath(url),
      jsc: {
        parser: { syntax: "ecmascript", jsx: true },
        transform: { react: { runtime: "automatic" } },
        target: "es2022",
      },
      module: { type: "es6" },
    });
    return { format: "module", source: code, shortCircuit: true };
  }
  return nextLoad(url, context);
}
