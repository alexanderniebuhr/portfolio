import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { basename, extname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Lang, parse as parseTreeSitter } from "@ast-grep/napi";
import { parse as parseAstro } from "@astrojs/compiler-rs";
import { createScanner } from "jsonc-parser";
import { parseTOML } from "toml-eslint-parser";
import { Parser as YamlCstParser } from "yaml";

export interface CommentFinding {
	readonly file: string;
	readonly line: number;
	readonly column: number;
	readonly parser: string;
	readonly text: string;
}

const IGNORED_PATH_PREFIXES = [
	".agents/",
	".claude/",
	".git/",
	".astro/",
	".cloudflare/",
	"node_modules/",
	"dist/",
] as const;

const IGNORED_EXACT_FILES = new Set([
	"aube-lock.yaml",
	"mise.lock",
	"public/robots.txt",
]);

function normalizePath(filePath: string): string {
	return filePath.replaceAll("\\", "/").replace(/^\.\//, "");
}

export function isIgnoredFile(filePath: string): boolean {
	const normalized = normalizePath(filePath);
	if (IGNORED_EXACT_FILES.has(normalized)) return true;
	return IGNORED_PATH_PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

function buildLineStarts(source: string): number[] {
	const starts = [0];
	for (let i = 0; i < source.length; i++) {
		if (source.charCodeAt(i) === 10) {
			starts.push(i + 1);
		}
	}
	return starts;
}

function offsetToLineCol(
	lineStarts: readonly number[],
	offset: number,
): { line: number; column: number } {
	let low = 0;
	let high = lineStarts.length - 1;
	while (low <= high) {
		const mid = (low + high) >> 1;
		const start = lineStarts[mid] ?? 0;
		if (start <= offset) {
			low = mid + 1;
		} else {
			high = mid - 1;
		}
	}
	const lineIndex = Math.max(0, high);
	const lineStart = lineStarts[lineIndex] ?? 0;
	return { line: lineIndex + 1, column: offset - lineStart + 1 };
}

function summarizeComment(raw: string): string {
	const singleLine = raw.replace(/\s+/g, " ").trim();
	return singleLine.length > 80 ? `${singleLine.slice(0, 77)}...` : singleLine;
}

function scanTreeSitter(
	file: string,
	source: string,
	lang: Lang,
	parserName: string,
	baseLine = 1,
	baseColumn = 1,
): CommentFinding[] {
	const root = parseTreeSitter(lang, source).root();
	const comments = root.findAll({ rule: { kind: "comment" } });
	return comments.map((node) => {
		const start = node.range().start;
		const line = baseLine + start.line;
		const column =
			start.line === 0 ? baseColumn + start.column : start.column + 1;
		return {
			file,
			line,
			column,
			parser: parserName,
			text: summarizeComment(node.text()),
		};
	});
}

function scanHtmlOrSvg(file: string, source: string): CommentFinding[] {
	const findings = scanTreeSitter(file, source, Lang.Html, "tree-sitter-html");
	const root = parseTreeSitter(Lang.Html, source).root();
	for (const tag of ["script_element", "style_element"] as const) {
		for (const element of root.findAll({ rule: { kind: tag } })) {
			const rawText = element.find({ rule: { kind: "raw_text" } });
			if (!rawText) continue;
			const start = rawText.range().start;
			const lang = tag === "script_element" ? Lang.TypeScript : Lang.Css;
			const parserName =
				tag === "script_element" ? "tree-sitter-ts" : "tree-sitter-css";
			findings.push(
				...scanTreeSitter(
					file,
					rawText.text(),
					lang,
					parserName,
					start.line + 1,
					start.column + 1,
				),
			);
		}
	}
	return findings;
}

interface AstroAstNode {
	type?: string;
	start?: number;
	end?: number;
	value?: string;
	frontmatter?: AstroAstNode | null;
	body?: AstroAstNode[];
	children?: AstroAstNode[];
	openingElement?: {
		name?: { name?: string };
		attributes?: Array<{
			name?: { name?: string };
			value?: { value?: string };
		}>;
		end?: number;
	};
	closingElement?: { start?: number };
}

function isJsonScriptElement(node: AstroAstNode): boolean {
	const attrs = node.openingElement?.attributes ?? [];
	for (const attr of attrs) {
		if (attr.name?.name !== "type") continue;
		const mime = attr.value?.value?.toLowerCase() ?? "";
		if (
			mime === "application/ld+json" ||
			mime === "application/json" ||
			mime === "speculationrules" ||
			mime === "importmap"
		) {
			return true;
		}
	}
	return false;
}

function scanAstro(file: string, source: string): CommentFinding[] {
	const lineStarts = buildLineStarts(source);
	const { ast } = parseAstro(source);
	const findings: CommentFinding[] = [];
	const root = ast as unknown as AstroAstNode;

	if (
		root.frontmatter &&
		typeof root.frontmatter.start === "number" &&
		typeof root.frontmatter.end === "number"
	) {
		const innerStart = root.frontmatter.start + 3;
		const innerEnd = Math.max(innerStart, root.frontmatter.end - 3);
		const pos = offsetToLineCol(lineStarts, innerStart);
		findings.push(
			...scanTreeSitter(
				file,
				source.slice(innerStart, innerEnd),
				Lang.TypeScript,
				"astro+tree-sitter-ts",
				pos.line,
				pos.column,
			),
		);
	}

	function walk(node: AstroAstNode): void {
		if (node.type === "AstroComment" && typeof node.start === "number") {
			const pos = offsetToLineCol(lineStarts, node.start);
			const end = typeof node.end === "number" ? node.end : node.start;
			findings.push({
				file,
				line: pos.line,
				column: pos.column,
				parser: "astro-compiler-rs",
				text: summarizeComment(source.slice(node.start, end)),
			});
			return;
		}

		if (
			node.type === "JSXExpressionContainer" &&
			typeof node.start === "number" &&
			typeof node.end === "number"
		) {
			const innerStart = node.start + 1;
			const innerEnd = Math.max(innerStart, node.end - 1);
			const pos = offsetToLineCol(lineStarts, innerStart);
			findings.push(
				...scanTreeSitter(
					file,
					source.slice(innerStart, innerEnd),
					Lang.Tsx,
					"astro+tree-sitter-tsx",
					pos.line,
					pos.column,
				),
			);
			return;
		}

		if (node.type === "JSXElement") {
			const tagName = node.openingElement?.name?.name;
			const openEnd = node.openingElement?.end;
			const closeStart = node.closingElement?.start;
			if (
				(tagName === "script" || tagName === "style") &&
				typeof openEnd === "number" &&
				typeof closeStart === "number" &&
				closeStart >= openEnd
			) {
				const inner = source.slice(openEnd, closeStart);
				const pos = offsetToLineCol(lineStarts, openEnd);
				if (tagName === "style") {
					findings.push(
						...scanTreeSitter(
							file,
							inner,
							Lang.Css,
							"astro+tree-sitter-css",
							pos.line,
							pos.column,
						),
					);
				} else if (isJsonScriptElement(node)) {
					findings.push(
						...scanJsonc(
							file,
							inner,
							"astro+jsonc-parser",
							pos.line,
							pos.column,
						),
					);
				} else {
					findings.push(
						...scanTreeSitter(
							file,
							inner,
							Lang.TypeScript,
							"astro+tree-sitter-ts",
							pos.line,
							pos.column,
						),
					);
				}
				return;
			}
		}

		for (const child of node.body ?? []) walk(child);
		for (const child of node.children ?? []) walk(child);
	}

	walk(root);
	return findings;
}

const JSONC_LINE_COMMENT_TRIVIA = 12;
const JSONC_BLOCK_COMMENT_TRIVIA = 13;
const JSONC_EOF = 17;

function scanJsonc(
	file: string,
	source: string,
	parserName = "jsonc-parser",
	baseLine = 1,
	baseColumn = 1,
): CommentFinding[] {
	const lineStarts = buildLineStarts(source);
	const scanner = createScanner(source, false);
	const findings: CommentFinding[] = [];
	let token = scanner.scan();
	while (token !== JSONC_EOF) {
		if (
			token === JSONC_LINE_COMMENT_TRIVIA ||
			token === JSONC_BLOCK_COMMENT_TRIVIA
		) {
			const offset = scanner.getTokenOffset();
			const raw = source.slice(offset, offset + scanner.getTokenLength());
			const pos = offsetToLineCol(lineStarts, offset);
			const line = baseLine + pos.line - 1;
			const column = pos.line === 1 ? baseColumn + pos.column - 1 : pos.column;
			findings.push({
				file,
				line,
				column,
				parser: parserName,
				text: summarizeComment(raw),
			});
		}
		token = scanner.scan();
	}
	return findings;
}

function scanYaml(file: string, source: string): CommentFinding[] {
	const lineStarts = buildLineStarts(source);
	const findings: CommentFinding[] = [];
	const seenOffsets = new Set<number>();

	function walk(node: unknown): void {
		if (!node || typeof node !== "object") return;
		if (Array.isArray(node)) {
			for (const item of node) walk(item);
			return;
		}
		const record = node as Record<string, unknown>;
		if (
			record.type === "comment" &&
			typeof record.offset === "number" &&
			typeof record.source === "string"
		) {
			if (!seenOffsets.has(record.offset)) {
				seenOffsets.add(record.offset);
				const pos = offsetToLineCol(lineStarts, record.offset);
				findings.push({
					file,
					line: pos.line,
					column: pos.column,
					parser: "yaml-cst",
					text: summarizeComment(record.source),
				});
			}
			return;
		}
		for (const value of Object.values(record)) {
			if (value && typeof value === "object") {
				walk(value);
			}
		}
	}

	for (const token of new YamlCstParser().parse(source)) {
		walk(token);
	}
	return findings;
}

function scanToml(file: string, source: string): CommentFinding[] {
	const ast = parseTOML(source);
	return ast.comments.map((comment) => ({
		file,
		line: comment.loc.start.line,
		column: comment.loc.start.column + 1,
		parser: "toml-eslint-parser",
		text: summarizeComment(`#${comment.value}`),
	}));
}

function scanPkl(file: string, source: string): CommentFinding[] {
	const lineStarts = buildLineStarts(source);
	const findings: CommentFinding[] = [];
	const len = source.length;
	let i = 0;

	while (i < len) {
		const ch = source[i];
		const next = source[i + 1];

		if (ch === "#") {
			let hashes = 0;
			while (i + hashes < len && source[i + hashes] === "#") hashes++;
			if (source[i + hashes] === '"') {
				const isMultiline = source.slice(i + hashes, i + hashes + 3) === '"""';
				const closing = `${isMultiline ? '"""' : '"'}${"#".repeat(hashes)}`;
				const escapePrefix = `\\${"#".repeat(hashes)}`;
				i += hashes + (isMultiline ? 3 : 1);
				while (i < len) {
					if (source.startsWith(escapePrefix, i)) {
						i += escapePrefix.length + 1;
						continue;
					}
					if (source.startsWith(closing, i)) {
						i += closing.length;
						break;
					}
					i++;
				}
				continue;
			}
			i += hashes;
			continue;
		}

		if (ch === '"') {
			const isMultiline = source.slice(i, i + 3) === '"""';
			const closing = isMultiline ? '"""' : '"';
			i += closing.length;
			while (i < len) {
				if (source[i] === "\\") {
					i += 2;
					continue;
				}
				if (source.startsWith(closing, i)) {
					i += closing.length;
					break;
				}
				i++;
			}
			continue;
		}

		if (ch === "/" && next === "/") {
			const start = i;
			i += 2;
			while (i < len && source[i] !== "\n") i++;
			const pos = offsetToLineCol(lineStarts, start);
			findings.push({
				file,
				line: pos.line,
				column: pos.column,
				parser: "pkl-cst-lexer",
				text: summarizeComment(source.slice(start, i)),
			});
			continue;
		}

		if (ch === "/" && next === "*") {
			const start = i;
			i += 2;
			let depth = 1;
			while (i < len && depth > 0) {
				if (source[i] === "/" && source[i + 1] === "*") {
					depth++;
					i += 2;
				} else if (source[i] === "*" && source[i + 1] === "/") {
					depth--;
					i += 2;
				} else {
					i++;
				}
			}
			const pos = offsetToLineCol(lineStarts, start);
			findings.push({
				file,
				line: pos.line,
				column: pos.column,
				parser: "pkl-cst-lexer",
				text: summarizeComment(source.slice(start, i)),
			});
			continue;
		}

		i++;
	}

	return findings;
}

function scanGitignore(file: string, source: string): CommentFinding[] {
	const findings: CommentFinding[] = [];
	const lines = source.split("\n");
	for (let idx = 0; idx < lines.length; idx++) {
		const line = lines[idx] ?? "";
		if (line.startsWith("#")) {
			findings.push({
				file,
				line: idx + 1,
				column: 1,
				parser: "gitignore-lexer",
				text: summarizeComment(line),
			});
		}
	}
	return findings;
}

export function lintSource(file: string, source: string): CommentFinding[] {
	const normalized = normalizePath(file);
	if (isIgnoredFile(normalized)) return [];

	const base = basename(normalized);
	if (base === ".gitignore") {
		return scanGitignore(normalized, source);
	}

	const ext = extname(normalized).toLowerCase();
	switch (ext) {
		case ".ts":
		case ".mts":
		case ".cts":
			return scanTreeSitter(
				normalized,
				source,
				Lang.TypeScript,
				"tree-sitter-ts",
			);
		case ".tsx":
			return scanTreeSitter(normalized, source, Lang.Tsx, "tree-sitter-tsx");
		case ".js":
		case ".mjs":
		case ".cjs":
		case ".jsx":
			return scanTreeSitter(
				normalized,
				source,
				Lang.JavaScript,
				"tree-sitter-js",
			);
		case ".css":
			return scanTreeSitter(normalized, source, Lang.Css, "tree-sitter-css");
		case ".html":
		case ".svg":
			return scanHtmlOrSvg(normalized, source);
		case ".astro":
			return scanAstro(normalized, source);
		case ".json":
		case ".jsonc":
			return scanJsonc(normalized, source);
		case ".yml":
		case ".yaml":
			return scanYaml(normalized, source);
		case ".toml":
			return scanToml(normalized, source);
		case ".pkl":
			return scanPkl(normalized, source);
		default:
			return [];
	}
}

function listRepoFiles(rootDir: string): string[] {
	const output = execFileSync(
		"git",
		["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
		{
			cwd: rootDir,
			encoding: "utf8",
		},
	);
	return [...new Set(output.split("\0").filter(Boolean))];
}

function main(): void {
	const rootDir = resolve(fileURLToPath(new URL("..", import.meta.url)));
	const cliFiles = process.argv.slice(2);
	const files =
		cliFiles.length > 0
			? cliFiles.map((f) => normalizePath(relative(rootDir, resolve(f))))
			: listRepoFiles(rootDir);

	const checkedFiles = files
		.filter(
			(file) => !isIgnoredFile(file) && existsSync(resolve(rootDir, file)),
		)
		.sort((a, b) => a.localeCompare(b));

	const allFindings: CommentFinding[] = [];
	for (const file of checkedFiles) {
		const source = readFileSync(resolve(rootDir, file), "utf8");
		allFindings.push(...lintSource(file, source));
	}

	allFindings.sort(
		(a, b) =>
			a.file.localeCompare(b.file) || a.line - b.line || a.column - b.column,
	);

	if (allFindings.length > 0) {
		for (const finding of allFindings) {
			console.error(
				`${finding.file}:${finding.line}:${finding.column}  [${finding.parser}]  ${finding.text}`,
			);
		}
		console.error(
			`\n✖ Found ${allFindings.length} comment(s) across ${checkedFiles.length} file(s).`,
		);
		process.exit(1);
	}

	console.log(
		`Checked ${checkedFiles.length} file(s) with native CST parsers. 0 comments found.`,
	);
}

const isEntrypoint =
	process.argv[1] !== undefined &&
	resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isEntrypoint) {
	main();
}
