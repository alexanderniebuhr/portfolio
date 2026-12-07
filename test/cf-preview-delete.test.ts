import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	CF_ERR_PREVIEW_NOT_FOUND,
	classifyPreviewDelete,
} from "../scripts/cf-preview-delete.ts";

describe("classifyPreviewDelete", () => {
	it("treats exit code 0 as deleted", () => {
		assert.deepEqual(classifyPreviewDelete(0, ""), { status: "deleted" });
	});

	it("treats Cloudflare error 10025 as not_found", () => {
		const stderr = `API error ${CF_ERR_PREVIEW_NOT_FOUND}: Preview not found\n`;
		assert.deepEqual(classifyPreviewDelete(1, stderr), { status: "not_found" });
	});

	it("propagates non-zero exit codes for unrelated errors", () => {
		assert.deepEqual(
			classifyPreviewDelete(2, "API error [10000]: Authentication error\n"),
			{ status: "error", exitCode: 2 },
		);
		assert.deepEqual(classifyPreviewDelete(null, "signal terminated"), {
			status: "error",
			exitCode: 1,
		});
	});
});
