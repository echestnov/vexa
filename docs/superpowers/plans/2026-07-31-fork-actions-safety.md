# Personal-Fork GitHub Actions Safety Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the inapplicable `latest-drift` and merge-card workflow entrypoints from `echestnov/vexa`, prevent their accidental return, and require interactive user reauthorization before the local GitHub credential can add or update workflow files.

**Architecture:** One narrow repository test owns the three forbidden workflow paths, while GitHub OAuth scope independently owns workflow-write authority. Because the existing merge-card cannot be satisfied honestly in a single-actor personal fork, the reviewed gate-green correction is bootstrap-pushed once to personal `main`; the separate SBOM PR is then refreshed, checked, and merged normally.

**Tech Stack:** Node.js built-in test runner, Git, GitHub CLI 2.92+, GitHub REST API, GitHub Actions, PowerShell, WSL2 Ubuntu.

## Global Constraints

- Work only in `F:\vexa\.superpowers\sdd\worktrees\fork-actions-safety-20260731` until the final cleanup task.
- `origin` must resolve exactly to `https://github.com/echestnov/vexa.git`; `upstream` must resolve exactly to `https://github.com/Vexa-ai/vexa.git`.
- Never write to `Vexa-ai/vexa`; every GitHub mutation explicitly targets `echestnov/vexa`.
- Delete exactly `.github/workflows/latest-drift.yml`, `.github/workflows/merge-card.yml`, and `.github/workflows/merge-card-comment.yml`.
- Do not edit or delete `gates`, `docs-current`, `pr-value`, `pr-welcome`, release workflows, `scripts/merge-card-gate.mjs`, its tests, ADR 0030, or Delivery documentation.
- Do not fabricate `state: value-signed`, use `--admin`, or bypass any Git hook with `--no-verify`.
- The one direct update to personal `main` must be a fast-forward whose diff contains no SBOM or application files.
- Preserve ordinary `repo`, `read:org`, and `gist` scopes; remove only `workflow`, after the repository and registration changes are complete.
- Keep the global destination policy and repository pre-push gate unchanged.
- Mark the downstream test comment and customization documentation with `ALLOY:`.
- Do not add a changelog fragment: this is personal-fork CI policy with no Vexa runtime effect.
- Apply DRY and SOLID proportionately: one test owns the repository invariant, credential scope owns authorization, and no hook or destination logic is duplicated.
- Use Expected -> Actual -> Verdict for verification. A running check is not green.
- Run complete static discovery and `node scripts/gates.mjs all` in Linux against the exact tracked bootstrap candidate.
- Commit messages, PR text, and source comments contain no AI-assistance attribution.
- Stop on an unexpected repository, unrelated diff, non-fast-forward bootstrap, failed gate, current-head `merge-card` run after bootstrap, or unexpected credential scope.

---

### Task 1: Separate the safety branch and implement the repository invariant

**Files:**
- Create: `scripts/fork-workflow-policy.test.mjs`.
- Delete: `.github/workflows/latest-drift.yml`.
- Delete: `.github/workflows/merge-card.yml`.
- Delete: `.github/workflows/merge-card-comment.yml`.
- Modify: `docs/ALLOY-CUSTOMIZATIONS.md:18`.

**Interfaces:**
- Consumes: the reviewed design/plan commits and current `origin/main` at `2a771916900184a5cd2f4aa1085dea601fb93b1f`.
- Produces: a clean safety branch based directly on `origin/main`, with one Node test asserting that all three forbidden entrypoints are absent.

- [ ] **Step 1: Verify repository, PR #3, and clean worktree**

Run:

```powershell
$originUrl = git remote get-url origin
$upstreamUrl = git remote get-url upstream
if ($originUrl -ne 'https://github.com/echestnov/vexa.git') { throw "Unexpected origin: $originUrl" }
if ($upstreamUrl -ne 'https://github.com/Vexa-ai/vexa.git') { throw "Unexpected upstream: $upstreamUrl" }
if (git status --porcelain) { throw 'Safety worktree is not clean' }

git fetch origin --prune
$remoteMain = git rev-parse origin/main
if ($remoteMain -ne '2a771916900184a5cd2f4aa1085dea601fb93b1f') {
  throw "origin/main moved unexpectedly: $remoteMain"
}

$pr = gh api repos/echestnov/vexa/pulls/3 | ConvertFrom-Json
if ($pr.state -ne 'open') { throw "PR #3 is not open: $($pr.state)" }
if ($pr.head.sha -ne '59d30e36bb70a79087050e556d325ca871fb5346') {
  throw "Unexpected PR #3 head: $($pr.head.sha)"
}
```

Expected: exact personal/upstream remotes, clean worktree, unchanged remote base, and open PR #3
at the known SBOM SHA.

- [ ] **Step 2: Rebase only the safety documentation off the SBOM commit**

Run:

```powershell
git rebase --onto origin/main 59d30e36bb70a79087050e556d325ca871fb5346
git status --short --branch
git diff --name-status origin/main...HEAD
```

Expected: rebase succeeds and the branch diff contains only:

```text
A	docs/superpowers/plans/2026-07-31-fork-actions-safety.md
A	docs/superpowers/specs/2026-07-31-fork-actions-safety-design.md
```

No `scripts/sbom.*` path may appear.

- [ ] **Step 3: Write the failing repository-policy test**

Create `scripts/fork-workflow-policy.test.mjs`:

```javascript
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
```

The realistic mutation this catches is an upstream merge restoring one or more forbidden
workflow files.

- [ ] **Step 4: Verify deterministic RED**

Run:

```powershell
node --test scripts/fork-workflow-policy.test.mjs
```

Expected: one failing test whose assertion lists exactly:

```text
latest-drift.yml
merge-card.yml
merge-card-comment.yml
```

The test must fail because the real files exist, not because of a syntax or import error.

- [ ] **Step 5: Delete exactly the three workflow entrypoints**

Delete all three files with `apply_patch`, then run:

```powershell
git diff --name-status -- .github/workflows
```

Expected exactly:

```text
D	.github/workflows/latest-drift.yml
D	.github/workflows/merge-card-comment.yml
D	.github/workflows/merge-card.yml
```

- [ ] **Step 6: Verify focused GREEN**

Run:

```powershell
node --test scripts/fork-workflow-policy.test.mjs
```

Expected: `1` passed and `0` failed.

- [ ] **Step 7: Document the personal-fork CI boundary**

Insert immediately before `## Configuration registry` in `docs/ALLOY-CUSTOMIZATIONS.md`:

```markdown
## Personal-fork CI boundary

<!-- ALLOY: downstream repository automation policy; this is not a Vexa runtime switch. -->

- **Scope:** `echestnov/vexa` does not carry `latest-drift`, `merge-card`, or
  `merge-card-comment`. The fork neither controls `vexaai/vexa-lite:latest` nor has a distinct
  non-author human who can honestly provide the upstream value-signoff.
- **Repository invariant:** `scripts/fork-workflow-policy.test.mjs` fails if an upstream merge
  restores any of those three workflow entrypoints. Other workflows remain unchanged.
- **GitHub state:** their historical registrations are disabled after the deletions reach
  personal `main`; historical run records remain visible.
- **Credential boundary:** the local GitHub CLI credential keeps ordinary repository access but
  does not retain `workflow` scope. Adding or updating `.github/workflows/**` therefore requires
  deliberate interactive user reauthorization.
- **Rollback:** the user may run
  `gh auth refresh --hostname github.com --scopes workflow`, restore only the reviewed workflow
  entrypoint, update the invariant in the same change, and explicitly enable that registration.
```

- [ ] **Step 8: Run focused checks and commit**

Run:

```powershell
node --test scripts/fork-workflow-policy.test.mjs
node scripts/gates.mjs readme
git diff --check
git diff --name-status -- .github/workflows
git status --short

git add -- `
  .github/workflows/latest-drift.yml `
  .github/workflows/merge-card.yml `
  .github/workflows/merge-card-comment.yml `
  scripts/fork-workflow-policy.test.mjs `
  docs/ALLOY-CUSTOMIZATIONS.md
git diff --cached --check
git diff --cached --name-status
git commit -m "ci: remove inapplicable personal-fork workflows"
```

Expected: focused test and `gate:readme` pass; exactly five implementation paths are staged; the
commit succeeds without attribution trailers.

### Task 2: Prove and review the exact bootstrap candidate

**Files:**
- Modify: none.

**Interfaces:**
- Consumes: the committed Task 1 candidate.
- Produces: exact-SHA Windows focused, Linux static, full-gate, and diff evidence suitable for
  the one direct personal-main bootstrap.

- [ ] **Step 1: Freeze candidate identity and scope**

Run:

```powershell
$candidateSha = git rev-parse HEAD
git status --short --branch
git diff --name-status origin/main...HEAD
git diff --name-status origin/main...HEAD -- .github/workflows
git diff --name-status origin/main...HEAD -- scripts/sbom.mjs scripts/sbom.test.mjs
```

Expected: clean worktree; bootstrap branch includes only design/plan, customization docs, policy
test, and three workflow deletions. The SBOM-specific diff emits no output. Record
`$candidateSha`.

- [ ] **Step 2: Run focused policy test on Windows**

Run:

```powershell
node --test scripts/fork-workflow-policy.test.mjs
```

Expected: `1` passed, `0` failed.

- [ ] **Step 3: Run complete static discovery in Linux**

Run:

```powershell
wsl.exe -d Ubuntu -- bash -lc 'set -euo pipefail
cd /mnt/f/vexa/.superpowers/sdd/worktrees/fork-actions-safety-20260731
export GIT_DIR=/mnt/f/vexa/.git/worktrees/fork-actions-safety-20260731
export GIT_WORK_TREE="$PWD"
timeout 1200s node --test scripts/*.test.mjs release/*.test.mjs'
```

Expected: exit `0`, every discovered test passes, and no mutation probe remains. A linked-worktree
path error is a failure, not an acceptable partial result.

- [ ] **Step 4: Run the full Linux gate**

Run:

```powershell
wsl.exe -d Ubuntu -- bash -lc 'set -euo pipefail
cd /mnt/f/vexa/.superpowers/sdd/worktrees/fork-actions-safety-20260731
export GIT_DIR=/mnt/f/vexa/.git/worktrees/fork-actions-safety-20260731
export GIT_WORK_TREE="$PWD"
timeout 1800s node scripts/gates.mjs all'
```

Expected: exit `0` and every gate group is terminal green. Record the exact group count and
duration.

- [ ] **Step 5: Reconfirm immutable candidate**

Run:

```powershell
$verifiedSha = git rev-parse HEAD
if (git status --porcelain) { throw 'Verification left the worktree dirty' }

$workflowDiff = @(git diff --name-status origin/main...HEAD -- .github/workflows)
$expected = @(
  "D`t.github/workflows/latest-drift.yml",
  "D`t.github/workflows/merge-card-comment.yml",
  "D`t.github/workflows/merge-card.yml"
)
if (Compare-Object $workflowDiff $expected) { throw "Unexpected workflow diff: $workflowDiff" }
```

Expected: `$verifiedSha` is the same SHA recorded at Task 2 start, the tree is clean, and the
workflow diff exactly matches the three deletions.

### Task 3: Bootstrap the reviewed correction into personal main

**Files:**
- Modify: remote `echestnov/vexa` default branch only.

**Interfaces:**
- Consumes: Task 2 gate-green `$candidateSha`.
- Produces: a fast-forward `origin/main` at that exact SHA with no forbidden workflow entrypoint.

- [ ] **Step 1: Reconfirm transaction preconditions**

Run:

```powershell
$candidateSha = git rev-parse HEAD
$originMain = git rev-parse origin/main
if ($originMain -ne '2a771916900184a5cd2f4aa1085dea601fb93b1f') {
  throw "origin/main moved before bootstrap: $originMain"
}
git merge-base --is-ancestor origin/main HEAD
if ($LASTEXITCODE -ne 0) { throw 'Bootstrap is not a fast-forward' }

$sbomDiff = git diff --name-only origin/main...HEAD -- scripts/sbom.mjs scripts/sbom.test.mjs
if ($sbomDiff) { throw "Bootstrap contains SBOM paths: $sbomDiff" }
```

Expected: unchanged base, fast-forward ancestry, and no SBOM diff.

- [ ] **Step 2: Push the exact candidate directly to personal main**

Run:

```powershell
git push origin HEAD:refs/heads/main
```

Expected:

- global policy reports `ALLOW: GitHub owner 'echestnov'`;
- repository pre-push reports all `14` fast checks green;
- push is a fast-forward from `2a771916` to `$candidateSha`;
- no branch is pushed to upstream.

- [ ] **Step 3: Read back remote main and forbidden paths**

Run:

```powershell
$candidateSha = git rev-parse HEAD
git fetch origin --prune
$remoteSha = git rev-parse origin/main
if ($remoteSha -ne $candidateSha) { throw "Remote main mismatch: $remoteSha" }

$forbidden = git ls-tree -r --name-only origin/main -- `
  .github/workflows/latest-drift.yml `
  .github/workflows/merge-card.yml `
  .github/workflows/merge-card-comment.yml
if ($forbidden) { throw "Forbidden paths remain on remote main: $forbidden" }
```

Expected: exact SHA match and no forbidden path.

### Task 4: Refresh, verify, and merge SBOM PR #3

**Files:**
- Modify via rebase only: existing SBOM patch in `scripts/sbom.mjs` and `scripts/sbom.test.mjs`.

**Interfaces:**
- Consumes: bootstrap-updated `origin/main`, existing remote SBOM head
  `59d30e36bb70a79087050e556d325ca871fb5346`, and open PR #3.
- Produces: a new SBOM head based on bootstrap main, terminal-green checks without merge-card, and
  merged PR #3.

- [ ] **Step 1: Create the local SBOM branch and rebase its one patch**

Run:

```powershell
git fetch origin --prune
git switch --force-create agent/fix-lite-sbom-inheritance-20260730 `
  origin/agent/fix-lite-sbom-inheritance-20260730
git rebase --onto origin/main 2a771916900184a5cd2f4aa1085dea601fb93b1f

$sbomHead = git rev-parse HEAD
if ($sbomHead -eq '59d30e36bb70a79087050e556d325ca871fb5346') {
  throw 'SBOM head was not rebased'
}
git diff --name-status origin/main...HEAD
```

Expected: exactly `scripts/sbom.mjs` and `scripts/sbom.test.mjs` are modified.

- [ ] **Step 2: Re-run focused SBOM evidence**

Run:

```powershell
node --test scripts/sbom.test.mjs
git diff --check origin/main...HEAD
```

Expected: `3/3` tests pass and diff check emits no output.

- [ ] **Step 3: Force-with-lease only the known remote feature head**

Run:

```powershell
git push `
  --force-with-lease=refs/heads/agent/fix-lite-sbom-inheritance-20260730:59d30e36bb70a79087050e556d325ca871fb5346 `
  -u origin agent/fix-lite-sbom-inheritance-20260730
```

Expected: destination policy allows only `echestnov`; pre-push 14/14 passes; PR #3 head updates to
`$sbomHead`.

- [ ] **Step 4: Verify current-head checks omit merge-card**

Run:

```powershell
gh pr checks 3 --repo echestnov/vexa --watch --fail-fast --interval 10
$checks = gh pr checks 3 --repo echestnov/vexa "--json=name,state,bucket,link" |
  ConvertFrom-Json
if ($checks.name -contains 'merge-card') {
  throw 'Refreshed PR still has a current-head merge-card check'
}
$bad = @($checks | Where-Object { $_.bucket -notin @('pass', 'skipping') })
if ($bad) { throw "Non-green PR checks: $($bad.name -join ', ')" }
```

Expected: watcher exits `0`; no current-head check is named `merge-card`; all remaining checks are
pass or intentional skip.

- [ ] **Step 5: Merge the exact refreshed SBOM head**

Run:

```powershell
$sbomHead = git rev-parse HEAD
gh pr merge 3 `
  --repo echestnov/vexa `
  --merge `
  --match-head-commit $sbomHead
git fetch origin --prune
git merge-base --is-ancestor $sbomHead origin/main
git push origin --delete agent/fix-lite-sbom-inheritance-20260730
```

Expected: PR #3 is merged, the remote SBOM feature branch is deleted, and the ancestry check exits
`0`.

### Task 5: Disable historical registrations and remove workflow scope

**Files:**
- Modify: no repository files.

**Interfaces:**
- Consumes: merged personal main without the three entrypoints.
- Produces: three disabled historical registrations and a local GitHub CLI credential without
  `workflow`, while ordinary `repo` access remains.

- [ ] **Step 1: Validate and disable exactly the three registrations**

Run:

```powershell
$targets = @{
  '322833841' = '.github/workflows/latest-drift.yml'
  '322558840' = '.github/workflows/merge-card.yml'
  '322558845' = '.github/workflows/merge-card-comment.yml'
}

$allBefore = (gh api 'repos/echestnov/vexa/actions/workflows?per_page=100' |
  ConvertFrom-Json).workflows
$otherStates = @{}
foreach ($item in $allBefore) {
  if (-not $targets.ContainsKey([string]$item.id)) {
    $otherStates[[string]$item.id] = $item.state
  }
}

foreach ($id in $targets.Keys) {
  $workflow = gh api "repos/echestnov/vexa/actions/workflows/$id" | ConvertFrom-Json
  if ($workflow.path -ne $targets[$id]) {
    throw "Workflow $id points to unexpected path: $($workflow.path)"
  }
  if ($workflow.state -eq 'active') {
    gh api --method PUT "repos/echestnov/vexa/actions/workflows/$id/disable"
    if ($LASTEXITCODE -ne 0) { throw "Failed to disable workflow $id" }
  }
  $after = gh api "repos/echestnov/vexa/actions/workflows/$id" | ConvertFrom-Json
  if ($after.state -ne 'disabled_manually') {
    throw "Workflow $id has unexpected state: $($after.state)"
  }
}

$allAfter = (gh api 'repos/echestnov/vexa/actions/workflows?per_page=100' |
  ConvertFrom-Json).workflows
foreach ($item in $allAfter) {
  $id = [string]$item.id
  if ($targets.ContainsKey($id)) { continue }
  if (-not $otherStates.ContainsKey($id)) { throw "Unexpected new workflow ID: $id" }
  if ($otherStates[$id] -ne $item.state) {
    throw "Unrelated workflow $id changed from $($otherStates[$id]) to $($item.state)"
  }
}
```

Expected: only the three validated registrations become `disabled_manually`; unrelated workflow
states remain unchanged.

- [ ] **Step 2: Remove workflow scope through the user-present flow**

Run:

```powershell
gh auth refresh --hostname github.com --remove-scopes workflow --clipboard
```

Expected: GitHub CLI presents a one-time device code and waits. The user completes the browser
authorization; no agent automates that approval.

- [ ] **Step 3: Verify remaining scopes and ordinary Git access**

Run:

```powershell
$auth = gh auth status --hostname github.com 2>&1 | Out-String
$auth
if ($auth -match "'workflow'") { throw 'workflow scope remains' }
foreach ($scope in @("'repo'", "'read:org'", "'gist'")) {
  if ($auth -notmatch [regex]::Escape($scope)) { throw "Missing scope: $scope" }
}

git ls-remote origin refs/heads/main
git fetch origin
git push --dry-run origin refs/remotes/origin/main:refs/heads/main
```

Expected: account remains `echestnov`; `workflow` is absent; `repo`, `read:org`, and `gist`
remain; ordinary Git authentication succeeds without a new write.

### Task 6: Synchronize local main and remove completed task branches

**Files:**
- Remove after verification: session worktree
  `F:\vexa\.superpowers\sdd\worktrees\fork-actions-safety-20260731`.
- Delete after worktree removal: local safety and SBOM task branches.

**Interfaces:**
- Consumes: bootstrap main, merged PR #3, clean task worktree, and constrained credential.
- Produces: clean local `main` exactly matching `origin/main`, no task branches/remotes/PRs, and a
  final evidence audit.

- [ ] **Step 1: Reconcile the clean local main with merged remote main**

Run:

```powershell
git -C F:\vexa fetch origin --prune
git -C F:\vexa rebase origin/main
$localMain = git -C F:\vexa rev-parse main
$remoteMain = git -C F:\vexa rev-parse origin/main
if ($localMain -ne $remoteMain) { throw 'Local main does not equal origin/main' }
git -C F:\vexa status --short --branch
```

Expected: Git recognizes the old local SBOM patch as already applied by merged PR #3, local main
ends exactly at `origin/main`, and the primary checkout remains clean.

- [ ] **Step 2: Verify remote task closure**

Run:

```powershell
git -C F:\vexa ls-remote --heads origin `
  agent/fix-lite-sbom-inheritance-20260730 `
  agent/fork-actions-safety-20260731

$pr = gh api repos/echestnov/vexa/pulls/3 | ConvertFrom-Json
if (-not $pr.merged_at) { throw 'PR #3 is not merged' }
gh pr list --repo echestnov/vexa --state open
```

Expected: neither task branch exists remotely, PR #3 is merged, and no open PR from this work
remains.

- [ ] **Step 3: Remove only this session's clean worktree and branches**

From `F:\vexa`, verify:

```powershell
git -C F:\vexa\.superpowers\sdd\worktrees\fork-actions-safety-20260731 status --porcelain
```

Expected: no output. Then run:

```powershell
git -C F:\vexa worktree remove -- F:\vexa\.superpowers\sdd\worktrees\fork-actions-safety-20260731
git -C F:\vexa branch -d agent/fix-lite-sbom-inheritance-20260730
git -C F:\vexa branch -d agent/fork-actions-safety-20260731
git -C F:\vexa worktree prune
```

Expected: only this session worktree and its fully integrated task branches are removed. Do not
touch `F:\vexa\.worktrees\alloy-lite-runtime-provenance`.

- [ ] **Step 4: Run final repository and GitHub audit**

Run:

```powershell
git -C F:\vexa status --short --branch
git -C F:\vexa worktree list --porcelain
git -C F:\vexa branch -vv
git -C F:\vexa branch -r
gh auth status --hostname github.com
gh pr list --repo echestnov/vexa --state open
gh run list --repo echestnov/vexa --limit 20
```

Expected -> Actual -> Verdict must explicitly report:

- local `main` equals `origin/main` and is clean;
- PR #3 is merged and both task branches are absent remotely;
- all three forbidden workflow files are absent from remote `main`;
- all three historical registrations are `disabled_manually`;
- `workflow` scope is absent while ordinary `repo` remains;
- the refreshed PR checks are terminal green and omit `merge-card`;
- historical failed `merge-card` run on the old PR head remains immutable history, not active work;
- the pre-existing provenance worktree is reported separately and left untouched.
