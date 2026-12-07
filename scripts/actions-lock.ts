// Keeps the SHA pins in .github/workflows/*.yml accompanied by a lock that
// records which tag each SHA resolved to, and verifies in CI that the tag has
// not moved upstream. Workflows keep the full SHA as the runtime pin.
//
//   node scripts/actions-lock.ts            offline: lock matches the workflows
//   node scripts/actions-lock.ts --remote   also re-resolve each tag with gh
//   node scripts/actions-lock.ts --write    rewrite the lock (needs gh auth)

import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const workflowsDir = join(root, ".github", "workflows");
const lockPath = join(root, ".github", "actions-lock.json");

const write = process.argv.includes("--write");
const remote = process.argv.includes("--remote") || write;

const pinPattern =
	/^\s*(?:-\s+)?uses:\s+([\w.-]+\/[\w.-]+(?:\/[^\s@]+)?)@([0-9a-f]{40})\s+#\s*(\S+)\s*$/gm;
const bareShaPattern =
	/^\s*(?:-\s+)?uses:\s+([\w.-]+\/[\w.-]+(?:\/[^\s@]+)?)@([0-9a-f]{40})\s*$/gm;

interface Pin {
	action: string;
	commit: string;
	tag: string;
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
		for (const match of source.matchAll(pinPattern)) {
			const [, action, commit, tag] = match;
			if (action === undefined || commit === undefined || tag === undefined)
				continue;
			pins.push({ action, commit, tag, workflow: name });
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
const problems: string[] = [];

if (write) {
	const lock: Lock = { version: 1, pins: {} };
	for (const pin of pins.sort((a, b) => key(a).localeCompare(key(b)))) {
		lock.pins[key(pin)] = resolve(pin.action, pin.tag);
	}
	writeFileSync(lockPath, `${JSON.stringify(lock, null, "\t")}\n`);
	console.log(
		`Wrote ${Object.keys(lock.pins).length} pins to .github/actions-lock.json`,
	);
} else {
	const lock = loadLock();
	const seen = new Set<string>();

	for (const name of workflowFiles()) {
		const source = readFileSync(join(workflowsDir, name), "utf8");
		for (const match of source.matchAll(bareShaPattern)) {
			const [, action, commit] = match;
			problems.push(`${action}@${commit} (${name}) needs a # vX.Y.Z comment`);
		}
	}

	for (const pin of pins) {
		const id = key(pin);
		seen.add(id);
		const entry = lock.pins[id];
		if (entry === undefined) {
			problems.push(
				`${id} (${pin.workflow}) is missing from .github/actions-lock.json`,
			);
			continue;
		}
		if (entry.tag !== pin.tag) {
			problems.push(
				`${id} is tagged ${pin.tag} in ${pin.workflow} but ${entry.tag} in the lock`,
			);
		}
		if (!remote) continue;
		const live = resolve(pin.action, entry.tag);
		if (live.commit !== pin.commit) {
			problems.push(
				`${pin.tag} now points to ${live.commit}, but ${pin.workflow} pins ${pin.commit}`,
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

	for (const id of Object.keys(lock.pins)) {
		if (!seen.has(id))
			problems.push(`${id} is in the lock but no workflow pins it`);
	}

	if (problems.length > 0) {
		for (const problem of problems) console.error(`✖ ${problem}`);
		process.exit(1);
	}
	console.log(
		`${pins.length} action pins verified${remote ? " against GitHub" : ""}`,
	);
}
