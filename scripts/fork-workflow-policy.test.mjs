import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FORBIDDEN_WORKFLOWS = [
  "latest-drift.yml",
  "merge-card.yml",
  "merge-card-comment.yml",
];

// ALLOY: these upstream automation entrypoints are inapplicable in the personal fork.
test("personal fork excludes inapplicable upstream workflows", () => {
  const present = FORBIDDEN_WORKFLOWS.filter((name) => (
    existsSync(join(ROOT, ".github", "workflows", name))
  ));

  assert.deepEqual(
    present,
    [],
    `forbidden personal-fork workflows are present: ${present.join(", ")}`,
  );
});
