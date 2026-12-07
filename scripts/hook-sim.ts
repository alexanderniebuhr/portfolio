// Simulates the pre-commit hook against the index only.
//
//   node scripts/hook-sim.ts
//
// `hk run pre-commit` stashes unstaged changes. A check step that rewrites a
// tracked file while it is stashed cannot be restored, so this stages nothing
// and uses --staged, which reads the index instead. It also fails when the hook
// modified tracked files, the read-only invariant required by hk.pkl.

import { spawnSync } from "node:child_process";

function git(args: string[]): string {
	const result = spawnSync("git", args, { encoding: "utf8" });
	if (result.status !== 0) {
		process.stderr.write(result.stderr);
		process.exit(result.status ?? 1);
	}
	return result.stdout;
}

function list(output: string): string[] {
	return output.split("\0").filter(Boolean);
}

const staged = list(git(["diff", "--cached", "--name-only", "-z"]));
if (staged.length === 0) {
	console.error(
		"Nothing is staged. Stage exactly the files the commit will contain.",
	);
	process.exit(1);
}

const notInCommit = [
	...list(git(["diff", "--name-only", "-z"])),
	...list(git(["ls-files", "--others", "--exclude-standard", "-z"])),
];

console.log(`Simulating pre-commit for ${staged.length} staged file(s):`);
for (const file of staged) console.log(`  ${file}`);

if (notInCommit.length > 0) {
	console.warn("\nNot staged, so invisible to this run:");
	for (const file of notInCommit) console.warn(`  ${file}`);
}

const statusBefore = git(["status", "--porcelain=v1", "-z"]);
const hook = spawnSync(
	"mise",
	["exec", "--", "hk", "run", "pre-commit", "--staged"],
	{ stdio: "inherit" },
);
const statusAfter = git(["status", "--porcelain=v1", "-z"]);

if (hook.error) {
	console.error(hook.error.message);
	process.exit(1);
}

if (statusBefore !== statusAfter) {
	console.error(
		"\nThe hook modified tracked files. Hook checks must be read-only:",
	);
	console.error(git(["status", "--short"]));
	process.exit(1);
}

process.exit(hook.status ?? 1);
