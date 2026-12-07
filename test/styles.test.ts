import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { Lang, parse } from "@ast-grep/napi";

const WCAG_1_4_4_MAX_FLUID_RATIO = 2.5;

function parseRem(value: string): number | null {
	const match = value.trim().match(/^(-?\d+(?:\.\d+)?)rem$/);
	return match?.[1] ? Number.parseFloat(match[1]) : null;
}

describe("fluid typography WCAG 1.4.4 invariant", () => {
	it("bounds every typography clamp() in global.css to max <= 2.5x min", () => {
		const css = readFileSync("src/styles/global.css", "utf8");
		const root = parse(Lang.Css, css).root();
		const declarations = root.findAll({ rule: { kind: "declaration" } });

		const checked: string[] = [];

		for (const decl of declarations) {
			const prop = decl.child(0)?.text().trim() ?? "";
			const isTypographyProp =
				prop === "font-size" || prop.startsWith("--text-");
			if (!isTypographyProp) continue;

			const valueText = decl.text().slice(decl.text().indexOf(":") + 1);
			const clampMatch = valueText.match(/clamp\(([^,]+),([^,]+),([^)]+)\)/);
			if (!clampMatch?.[1] || !clampMatch[3]) continue;

			const minRem = parseRem(clampMatch[1]);
			const maxRem = parseRem(clampMatch[3]);
			assert.notEqual(
				minRem,
				null,
				`${prop} clamp() minimum must use rem units`,
			);
			assert.notEqual(
				maxRem,
				null,
				`${prop} clamp() maximum must use rem units`,
			);
			if (minRem === null || maxRem === null) continue;

			const ratio = maxRem / minRem;
			assert.ok(
				ratio <= WCAG_1_4_4_MAX_FLUID_RATIO,
				`${prop} clamp(${minRem}rem, ..., ${maxRem}rem) ratio ${ratio.toFixed(2)} exceeds WCAG 1.4.4 limit ${WCAG_1_4_4_MAX_FLUID_RATIO}`,
			);
			checked.push(prop);
		}

		assert.ok(
			checked.length >= 5,
			`expected at least 5 fluid typography clamp() declarations, found ${checked.length}`,
		);
	});
});
