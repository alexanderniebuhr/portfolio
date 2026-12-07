import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isIgnoredFile, lintSource } from "../scripts/lint-comments.ts";

describe("CST comment linter", () => {
	it("detects TypeScript line and block comments while ignoring URLs and strings", () => {
		const src = [
			'const url = "https://example.com/a//b/*c*/";',
			"const re = /https:\\/\\/example\\.com/;",
			"const a = 1; // trailing",
			"/* block */",
		].join("\n");
		const findings = lintSource("src/example.ts", src);
		assert.equal(findings.length, 2);
		assert.equal(findings[0]?.line, 3);
		assert.equal(findings[0]?.parser, "tree-sitter-ts");
		assert.equal(findings[1]?.line, 4);
	});

	it("detects CSS comments while ignoring hex colors and string URLs", () => {
		const src = [
			":root { --bg: #fafaf8; background: url('https://a.test/x'); }",
			"/* bad comment */",
		].join("\n");
		const findings = lintSource("src/styles/app.css", src);
		assert.equal(findings.length, 1);
		assert.equal(findings[0]?.line, 2);
		assert.equal(findings[0]?.parser, "tree-sitter-css");
	});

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

	it("detects TOML comments while ignoring # inside strings", () => {
		const src = [
			'label = "# not a comment"',
			'tool = "1.0.0" # inline',
			"# standalone",
		].join("\n");
		const findings = lintSource("mise.toml", src);
		assert.equal(findings.length, 2);
		assert.deepEqual(
			findings.map((f) => f.line),
			[2, 3],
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

	it("detects gitignore comments while ignoring escaped hashes", () => {
		const src = ["# comment", "\\#not-a-comment", "foo#bar"].join("\n");
		const findings = lintSource(".gitignore", src);
		assert.equal(findings.length, 1);
		assert.equal(findings[0]?.line, 1);
	});

	it("exempts vendored skills, generated lockfiles, and public/robots.txt", () => {
		assert.equal(isIgnoredFile("public/robots.txt"), true);
		assert.equal(isIgnoredFile("mise.lock"), true);
		assert.equal(isIgnoredFile("aube-lock.yaml"), true);
		assert.equal(isIgnoredFile(".agents/skills/foo.md"), true);
		assert.equal(isIgnoredFile("src/lib/pdf.ts"), false);
	});
});
