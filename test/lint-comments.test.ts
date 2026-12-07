import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { lintSource } from "../scripts/lint-comments.ts";

describe("CST comment linter", () => {
	it("detects comments across all Astro sections (frontmatter, HTML, JSX, script, style, JSON script)", () => {
		const src = [
			"---",
			"// frontmatter comment",
			'const url = "https://astro.build";',
			"---",
			"<!-- html comment -->",
			"<div>{/* jsx comment */}</div>",
			'<script type="application/ld+json">{ /* json comment */ }</script>',
			"<script>// script comment</script>",
			"<style>/* style comment */</style>",
		].join("\n");
		const findings = lintSource("src/pages/demo.astro", src);
		assert.equal(findings.length, 6);
		assert.deepEqual(
			findings.map((f) => f.line),
			[2, 5, 6, 7, 8, 9],
		);
	});

	it("detects YAML CST comments while ignoring # inside quoted strings and block scalars", () => {
		const src = [
			'color: "#fafaf8"',
			"script: |",
			'  echo "# inside scalar"',
			"key: value # inline comment",
			"# full line comment",
		].join("\n");
		const findings = lintSource(".github/workflows/test.yml", src);
		assert.equal(findings.length, 2);
		assert.deepEqual(
			findings.map((f) => f.line),
			[4, 5],
		);
	});

	it("detects JSONC comments while ignoring globs and URLs inside strings", () => {
		const src = [
			"{",
			'  "includes": ["**/*.astro"],',
			'  "url": "https://example.com",',
			"  // jsonc line",
			"  /* jsonc block */",
			'  "ok": true',
			"}",
		].join("\n");
		const findings = lintSource("biome.jsonc", src);
		assert.equal(findings.length, 2);
		assert.deepEqual(
			findings.map((f) => f.line),
			[4, 5],
		);
	});

	it("detects Pkl line, doc, and nested block comments while ignoring globs and custom strings", () => {
		const src = [
			'amends "package://example.com/hk@1.0.0#/Config.pkl"',
			'glob = List("**/*.ts")',
			'raw = #"// not a comment /* nope */"#',
			"/// doc comment",
			"// line comment",
			"/* outer /* nested */ still block */",
		].join("\n");
		const findings = lintSource("hk.pkl", src);
		assert.equal(findings.length, 3);
		assert.deepEqual(
			findings.map((f) => f.line),
			[4, 5, 6],
		);
	});
});
