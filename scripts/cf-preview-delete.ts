import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const CF_ERR_PREVIEW_NOT_FOUND = 10025;

type CfErrorOutput = { error?: { errors?: { code: number }[] } };

export type PreviewDeleteOutcome =
	| { status: "deleted" }
	| { status: "not_found" }
	| { status: "error"; exitCode: number };

function hasCfErrorCode(stderr: string, code: number): boolean {
	const lastLine = stderr.trimEnd().split("\n").at(-1) ?? "";
	try {
		const { error }: CfErrorOutput = JSON.parse(lastLine);
		return error?.errors?.some((entry) => entry.code === code) ?? false;
	} catch {
		return false;
	}
}

export function classifyPreviewDelete(
	exitCode: number | null,
	stderr: string,
): PreviewDeleteOutcome {
	if (exitCode === 0) {
		return { status: "deleted" };
	}
	if (hasCfErrorCode(stderr, CF_ERR_PREVIEW_NOT_FOUND)) {
		return { status: "not_found" };
	}
	return { status: "error", exitCode: exitCode ?? 1 };
}

function main(): void {
	const [previewName, workerName] = process.argv.slice(2);
	if (!previewName || !workerName) {
		console.error(
			"Usage: node scripts/cf-preview-delete.ts <preview-name> <worker-name>",
		);
		process.exit(1);
	}

	const result = spawnSync(
		"cf",
		["previews", "delete", previewName, "--worker", workerName, "--force"],
		{ encoding: "utf8" },
	);

	if (result.error) {
		console.error(result.error.message);
		process.exit(1);
	}

	const stderr = result.stderr ?? "";
	const outcome = classifyPreviewDelete(result.status, stderr);

	if (outcome.status === "deleted") {
		console.log(`Deleted preview ${previewName}.`);
		return;
	}

	if (stderr.length > 0) {
		process.stderr.write(stderr);
	}

	if (outcome.status === "not_found") {
		console.log(
			`::notice title=Preview not found::Preview ${previewName} does not exist, so there is nothing to delete.`,
		);
		return;
	}

	process.exit(outcome.exitCode);
}

const isEntrypoint =
	process.argv[1] !== undefined &&
	resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isEntrypoint) {
	main();
}
