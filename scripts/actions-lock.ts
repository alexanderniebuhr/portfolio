import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const workflowsDir = join(root, ".github", "workflows");
const lockPath = join(root, ".github", "actions-lock.json");

const write = process.argv.includes("--write");
const remote = process.argv.includes("--remote") || write;

const shaPinPattern =
	/^\s*(?:-\s+)?uses:\s+([\w.-]+\/[\w.-]+(?:\/[^\s@]+)?)@([0-9a-f]{40})\s*$/gm;
const unpinnedUsesPattern =
	/^\s*(?:-\s+)?uses:\s+([\w.-]+\/[\w.-]+(?:\/[^\s@]+)?)@(\S+)(?:\s+.*)?$/gm;

interface Pin {
	action: string;
	commit: string;
	workflow: string;
}

interface LockEntry {
	commit: string;
	tag: string;
	repository: { id: number; owner: number };
}

interface Lock {
	version: 1;
	pins: Record<string, LockEntry>;
}

function workflowFiles(): string[] {
	return readdirSync(workflowsDir)
		.filter((name) => name.endsWith(".yml") || name.endsWith(".yaml"))
		.sort();
}

function readPins(): Pin[] {
	const pins: Pin[] = [];
	for (const name of workflowFiles()) {
		const source = readFileSync(join(workflowsDir, name), "utf8");
		for (const match of source.matchAll(shaPinPattern)) {
			const [, action, commit] = match;
			if (action === undefined || commit === undefined) continue;
			pins.push({ action, commit, workflow: name });
		}
	}
	return pins;
}

function gh(...args: string[]): string {
	return execFileSync("gh", ["api", ...args], {
		encoding: "utf8",
		env: process.env,
	}).trim();
}

function resolve(action: string, tag: string): LockEntry {
	const [owner, repo] = action.split("/") as [string, string];
	const commit = gh(`repos/${owner}/${repo}/commits/${tag}`, "--jq", ".sha");
	const info = JSON.parse(
		gh(`repos/${owner}/${repo}`, "--jq", "{id: .id, owner: .owner.id}"),
	) as { id: number; owner: number };
	return { commit, tag, repository: { id: info.id, owner: info.owner } };
}

function loadLock(): Lock {
	if (!existsSync(lockPath)) return { version: 1, pins: {} };
	return JSON.parse(readFileSync(lockPath, "utf8")) as Lock;
}

function key(pin: Pin): string {
	return `${pin.action}@${pin.commit}`;
}

const pins = readPins();
const existingLock = loadLock();
const problems: string[] = [];

if (write) {
	const lock: Lock = { version: 1, pins: {} };
	const uniquePins = new Map<string, Pin>();
	for (const pin of pins) {
		uniquePins.set(key(pin), pin);
	}
	for (const id of [...uniquePins.keys()].sort()) {
		const pin = uniquePins.get(id);
		if (!pin) continue;
		const existing = existingLock.pins[id];
		if (existing === undefined) {
			problems.push(
				`${id} (${pin.workflow}) has no tag entry in .github/actions-lock.json`,
			);
			continue;
		}
		lock.pins[id] = resolve(pin.action, existing.tag);
	}
	if (problems.length > 0) {
		for (const problem of problems) console.error(`✖ ${problem}`);
		process.exit(1);
	}
	writeFileSync(lockPath, `${JSON.stringify(lock, null, "\t")}\n`);
	console.log(
		`Wrote ${Object.keys(lock.pins).length} pins to .github/actions-lock.json`,
	);
} else {
	const seen = new Set<string>();

	for (const name of workflowFiles()) {
		const source = readFileSync(join(workflowsDir, name), "utf8");
		for (const match of source.matchAll(unpinnedUsesPattern)) {
			const [line, action, ref] = match;
			if (!action || !ref) continue;
			if (!/^[0-9a-f]{40}$/.test(ref) || line.includes("#")) {
				problems.push(
					`${action}@${ref} (${name}) must be a bare 40-char SHA pin tracked in .github/actions-lock.json`,
				);
			}
		}
	}

	for (const pin of pins) {
		const id = key(pin);
		seen.add(id);
		const entry = existingLock.pins[id];
		if (entry === undefined) {
			problems.push(
				`${id} (${pin.workflow}) is missing from .github/actions-lock.json`,
			);
			continue;
		}
		if (entry.commit !== pin.commit) {
			problems.push(
				`${id} (${pin.workflow}) does not match commit ${entry.commit} in .github/actions-lock.json`,
			);
		}
		if (!remote) continue;
		const live = resolve(pin.action, entry.tag);
		if (live.commit !== pin.commit) {
			problems.push(
				`${entry.tag} now points to ${live.commit}, but ${pin.workflow} pins ${pin.commit}`,
			);
		}
		if (
			live.repository.id !== entry.repository.id ||
			live.repository.owner !== entry.repository.owner
		) {
			problems.push(
				`${pin.action} repository identity changed since the lock was written`,
			);
		}
	}

	for (const id of Object.keys(existingLock.pins)) {
		if (!seen.has(id)) {
			problems.push(`${id} is in the lock but no workflow pins it`);
		}
	}

	if (problems.length > 0) {
		for (const problem of problems) console.error(`✖ ${problem}`);
		process.exit(1);
	}
	console.log(
		`${pins.length} action pins verified${remote ? " against GitHub" : ""}`,
	);
}
