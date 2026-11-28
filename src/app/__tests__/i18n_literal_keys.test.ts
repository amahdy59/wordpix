import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { expect, it } from "vitest";
import en from "../../i18n/en.json";
import ar from "../../i18n/ar.json";
import { lookup } from "../context/I18nContext";

it("resolves every literal interface translation key in both locales", () => {
  const missing: string[] = [];
  for (const file of readdirSync("src", { recursive: true, encoding: "utf8" })) {
    if (!/\.[tj]sx?$/.test(file) || /(?:__tests__|generated|\.test\.)/.test(file)) continue;
    const filename = path.join("src", file);
    const source = ts.createSourceFile(
      filename,
      readFileSync(filename, "utf8"),
      ts.ScriptTarget.Latest,
      true
    );
    const visit = (node: ts.Node) => {
      if (
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        node.expression.text === "t" &&
        node.arguments[0] &&
        ts.isStringLiteralLike(node.arguments[0])
      ) {
        const key = node.arguments[0].text;
        for (const [locale, bundle] of [
          ["en", en],
          ["ar", ar],
        ] as const) {
          if (!lookup(bundle, key)) missing.push(`${filename}: ${locale}:${key}`);
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  expect(missing).toEqual([]);
});
