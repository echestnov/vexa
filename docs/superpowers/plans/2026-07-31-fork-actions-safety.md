# Personal-Fork GitHub Actions Safety Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the irrelevant `latest-drift` schedule from `echestnov/vexa`, prevent its accidental repository reintroduction, and require interactive user reauthorization before the local GitHub credential can add or update workflow files.

**Architecture:** A narrow repository test owns the invariant that `.github/workflows/latest-drift.yml` is absent, while the GitHub OAuth credential separately owns workflow-write authorization. The repository change is published and merged first; the historical workflow registration is disabled and `workflow` scope is removed only after the default branch is verified.

**Tech Stack:** Node.js built-in test runner, Git, GitHub CLI 2.92+, GitHub REST API, GitHub Actions, PowerShell, WSL2 Ubuntu.

## Global Constraints

- Work only in `F:\vexa\.superpowers\sdd\worktrees\fork-actions-safety-20260731` on branch `agent/fork-actions-safety-20260731` until the final cleanup task.
- `origin` must resolve exactly to `https://github.com/echestnov/vexa.git`; `upstream` must resolve exactly to `https://github.com/Vexa-ai/vexa.git`.
- Never push, open a PR, merge, or change settings in `Vexa-ai/vexa`; every GitHub write explicitly targets `echestnov/vexa`.
- Preserve ordinary `repo`, `read:org`, and `gist` scopes; remove only `workflow`, and only after the workflow deletion is merged into the personal default branch.
- Delete only `.github/workflows/latest-drift.yml`; do not edit, disable, or delete any unrelated workflow.
- Do not add a repository ruleset as the primary boundary: the human and local agent use the same
  GitHub actor, so credential scope is the independent authorization control.
- Keep the existing global destination policy and repository pre-push gate unchanged; never use `--no-verify`.
- Mark the downstream test comment and customization documentation with `ALLOY:`.
- Do not add a changelog fragment: this is personal-fork CI policy with no Vexa user-facing runtime effect.
- Apply DRY and SOLID proportionately: one test owns the repository invariant, credentials own authorization, and no destination or hook logic is duplicated.
- Use Expected -> Actual -> Verdict for every verification. An exit code, check run, or workflow state is not green until its terminal output is read.
- Run the complete gate in Linux against the exact tracked candidate. Windows linked-worktree mutation results are diagnostic only.
- Commit messages and PR descriptions must contain no AI-assistance attribution.
- Stop immediately on an unexpected target repository, unrelated diff, failed gate, non-fast-forward base update, or credential-scope result.

---

### Task 1: Land the already-published SBOM fix as a separate PR

**Files:**
- Modify: none in the safety worktree.
- Existing remote branch: `origin/agent/fix-lite-sbom-inheritance-20260730`.
- Existing commit: `59d30e36bb70a79087050e556d325ca871fb5346`.

**Interfaces:**
- Consumes: the already-pushed SBOM commit and its focused `scripts/sbom.test.mjs` regression.
- Produces: `origin/main` containing `59d30e36`, so the safety PR contains no unrelated SBOM diff.

- [ ] **Step 1: Verify the destination, exact branch SHA, and isolated diff**

Run from the safety worktree:

```powershell
$originUrl = git remote get-url origin
$upstreamUrl = git remote get-url upstream
if ($originUrl -ne 'https://github.com/echestnov/vexa.git') { throw "Unexpected origin: $originUrl" }
if ($upstreamUrl -ne 'https://github.com/Vexa-ai/vexa.git') { throw "Unexpected upstream: $upstreamUrl" }

git fetch origin --prune
$sbomSha = git rev-parse origin/agent/fix-lite-sbom-inheritance-20260730
if ($sbomSha -ne '59d30e36bb70a79087050e556d325ca871fb5346') {
  throw "Unexpected SBOM branch SHA: $sbomSha"
}
git diff --name-status origin/main...origin/agent/fix-lite-sbom-inheritance-20260730
```

Expected: the URLs match exactly, the SHA is `59d30e36bb70a79087050e556d325ca871fb5346`,
and the diff contains only:

```text
M	scripts/sbom.mjs
M	scripts/sbom.test.mjs
```

If any other path appears, stop before creating a PR.

- [ ] **Step 2: Re-run the focused SBOM regression**

Run:

```powershell
node --test scripts/sbom.test.mjs
```

Expected: `3` tests pass, `0` fail. This worktree contains the exact SBOM commit as an ancestor,
so the focused result applies to the published branch SHA.

- [ ] **Step 3: Confirm there is no existing SBOM PR**

Use the GitHub app `list_pull_requests` with:

```text
owner: echestnov
repo: vexa
state: all
head: echestnov:agent/fix-lite-sbom-inheritance-20260730
base: main
```

Expected: no open or merged PR for this head branch. If one exists, reuse it and do not create a
duplicate.

- [ ] **Step 4: Create the ready SBOM PR in the personal repository**

Use the GitHub app `create_pull_request` with:

```text
owner: echestnov
repo: vexa
base: main
head: agent/fix-lite-sbom-inheritance-20260730
draft: false
maintainer_can_modify: true
title: fix(sbom): inventory inherited Lite apt packages
body:
  The Lite SPDX generator now inventories apt packages inherited by the final
  image instead of considering only the final Dockerfile stage.

  This keeps the SBOM aligned with the actual shipped Lite image while
  excluding packages used only in builder stages.

  Validation:
  - node --test scripts/sbom.test.mjs — 3/3 passed
  - repository pre-push gate — 14/14 passed on the published SHA
```

Expected: a non-draft PR whose URL starts with `https://github.com/echestnov/vexa/pull/`. Record
its number as `$sbomPrNumber`.

- [ ] **Step 5: Wait for terminal SBOM PR checks**

Run:

```powershell
$sbomPulls = gh api `
  'repos/echestnov/vexa/pulls?state=open&base=main&head=echestnov%3Aagent%2Ffix-lite-sbom-inheritance-20260730' |
  ConvertFrom-Json
if ($sbomPulls.Count -ne 1) { throw "Expected one open SBOM PR, found $($sbomPulls.Count)" }
$sbomPrNumber = [int]$sbomPulls[0].number
gh pr checks $sbomPrNumber --repo echestnov/vexa --watch --fail-fast --interval 10
```

Expected: exit `0` and every required check is terminal green. On a failure, stop and use
`github:gh-fix-ci`; do not merge with `--admin`.

- [ ] **Step 6: Merge without rewriting the existing commit**

Run:

```powershell
$sbomPulls = gh api `
  'repos/echestnov/vexa/pulls?state=open&base=main&head=echestnov%3Aagent%2Ffix-lite-sbom-inheritance-20260730' |
  ConvertFrom-Json
if ($sbomPulls.Count -ne 1) { throw "Expected one open SBOM PR, found $($sbomPulls.Count)" }
$sbomPrNumber = [int]$sbomPulls[0].number
gh pr merge $sbomPrNumber `
  --repo echestnov/vexa `
  --merge `
  --delete-branch `
  --match-head-commit 59d30e36bb70a79087050e556d325ca871fb5346
git fetch origin --prune
git merge-base --is-ancestor 59d30e36bb70a79087050e556d325ca871fb5346 origin/main
```

Expected: merge succeeds, the remote feature branch is deleted, and the final ancestry command
exits `0`.

- [ ] **Step 7: Fast-forward local main and rebase the safety branch**

Run:

```powershell
git -C F:\vexa merge --ff-only origin/main
git rebase origin/main
git status --short --branch
git diff --name-status origin/main...HEAD
```

Expected: local `main` fast-forwards, the rebase replays only the design commit, the safety
worktree is clean, and the remaining branch diff contains only:

```text
A	docs/superpowers/specs/2026-07-31-fork-actions-safety-design.md
A	docs/superpowers/plans/2026-07-31-fork-actions-safety.md
```

### Task 2: Implement the repository invariant with TDD

**Files:**
- Create: `scripts/fork-workflow-policy.test.mjs`.
- Delete: `.github/workflows/latest-drift.yml`.
- Modify: `docs/ALLOY-CUSTOMIZATIONS.md:18`.

**Interfaces:**
- Consumes: repository root resolved from `import.meta.url`.
- Produces: one Node test asserting the personal fork's forbidden workflow path does not exist.
- Produces: a documented downstream CI boundary with credential rollback instructions.

- [ ] **Step 1: Write the failing repository-policy test**

Create `scripts/fork-workflow-policy.test.mjs`:

```javascript
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LATEST_DRIFT_WORKFLOW = join(
  ROOT,
  ".github",
  "workflows",
  "latest-drift.yml",
);

// ALLOY: this personal fork does not own the upstream vexa-lite:latest publication.
test("personal fork does not schedule upstream latest-image drift checks", () => {
  assert.equal(
    existsSync(LATEST_DRIFT_WORKFLOW),
    false,
    ".github/workflows/latest-drift.yml must remain absent in echestnov/vexa",
  );
});
```

- [ ] **Step 2: Run the test and verify deterministic RED**

Run:

```powershell
node --test scripts/fork-workflow-policy.test.mjs
```

Expected: exactly one failing test; the assertion reports that
`.github/workflows/latest-drift.yml must remain absent in echestnov/vexa`. The existing workflow
file is the cause. Do not rerun unchanged.

- [ ] **Step 3: Delete only the irrelevant workflow**

Delete `.github/workflows/latest-drift.yml` with `apply_patch`. Then run:

```powershell
git status --short
git diff --name-status -- .github/workflows
```

Expected: the workflow diff is exactly:

```text
D	.github/workflows/latest-drift.yml
```

No other workflow path may be modified.

- [ ] **Step 4: Run the focused test and verify GREEN**

Run:

```powershell
node --test scripts/fork-workflow-policy.test.mjs
```

Expected: `1` test passes and `0` fail.

- [ ] **Step 5: Document the personal-fork CI boundary**

Insert the following section immediately before `## Configuration registry` in
`docs/ALLOY-CUSTOMIZATIONS.md`:

```markdown
## Personal-fork CI boundary

<!-- ALLOY: downstream repository automation policy; this is not a Vexa runtime switch. -->

- **Scope:** `echestnov/vexa` does not carry `.github/workflows/latest-drift.yml` because this
  personal fork neither publishes nor controls `vexaai/vexa-lite:latest`.
- **Repository invariant:** `scripts/fork-workflow-policy.test.mjs` fails if an upstream merge
  reintroduces that workflow path. Other GitHub Actions workflows remain unchanged.
- **GitHub state:** the historical `latest-drift` workflow registration is disabled after the
  deletion reaches the default branch; historical run records are retained.
- **Credential boundary:** the local GitHub CLI credential keeps ordinary repository access but
  does not retain `workflow` scope. Adding or updating `.github/workflows/**` therefore requires
  deliberate interactive user reauthorization.
- **Rollback:** the user may run
  `gh auth refresh --hostname github.com --scopes workflow`, restore the reviewed workflow from
  the intended upstream revision, update the invariant in the same change, and explicitly enable
  the workflow registration.
```

- [ ] **Step 6: Verify the focused boundary and documentation**

Run:

```powershell
node --test scripts/fork-workflow-policy.test.mjs
node scripts/gates.mjs readme
git diff --check
git diff --name-status -- .github/workflows
git status --short
```

Expected:

- focused test: `1` passed, `0` failed;
- `gate:readme`: pass;
- `git diff --check`: no output;
- workflow diff: only `D .github/workflows/latest-drift.yml`;
- status: only the new test, deleted workflow, and modified customization registry.

- [ ] **Step 7: Commit only the implementation boundary**

Run:

```powershell
git add -- `
  .github/workflows/latest-drift.yml `
  scripts/fork-workflow-policy.test.mjs `
  docs/ALLOY-CUSTOMIZATIONS.md
git diff --cached --check
git diff --cached --name-status
git commit -m "ci: remove personal-fork latest drift schedule"
```

Expected: exactly three named paths are staged and the commit succeeds without attribution
trailers.

### Task 3: Prove the exact candidate in Linux

**Files:**
- Modify: none.

**Interfaces:**
- Consumes: the clean, committed safety candidate.
- Produces: focused, static-suite, full-gate, and exact workflow-diff evidence for the PR.

- [ ] **Step 1: Freeze the candidate identity and clean state**

Run:

```powershell
$candidateSha = git rev-parse HEAD
git status --short --branch
git diff --name-status origin/main...HEAD
```

Expected: the worktree is clean. The branch diff contains the design, plan, test, customization
documentation, and deletion of `latest-drift.yml`, plus no other application or workflow change.
Record `$candidateSha`.

- [ ] **Step 2: Run the focused policy test on Windows**

Run:

```powershell
node --test scripts/fork-workflow-policy.test.mjs
```

Expected: `1` passed, `0` failed.

- [ ] **Step 3: Run the complete static test discovery in Linux**

Run:

```powershell
wsl.exe -d Ubuntu -- bash -lc 'set -euo pipefail
cd /mnt/f/vexa/.superpowers/sdd/worktrees/fork-actions-safety-20260731
export GIT_DIR=/mnt/f/vexa/.git/worktrees/fork-actions-safety-20260731
export GIT_WORK_TREE="$PWD"
timeout 1200s node --test scripts/*.test.mjs release/*.test.mjs'
```

Expected: exit `0`, all discovered tests pass, and no mutation probe remains in the worktree.
If a linked-worktree path error appears, stop and diagnose the Linux Git routing rather than
accepting a partial test count.

- [ ] **Step 4: Run the full repository gate in Linux**

Run:

```powershell
wsl.exe -d Ubuntu -- bash -lc 'set -euo pipefail
cd /mnt/f/vexa/.superpowers/sdd/worktrees/fork-actions-safety-20260731
export GIT_DIR=/mnt/f/vexa/.git/worktrees/fork-actions-safety-20260731
export GIT_WORK_TREE="$PWD"
timeout 1800s node scripts/gates.mjs all'
```

Expected: exit `0` and every gate group is terminal green. Record the exact passed group count and
duration from the output. Do not publish on failure or timeout.

- [ ] **Step 5: Verify the committed workflow surface and clean tree**

Run:

```powershell
$forbidden = git ls-tree -r --name-only HEAD -- .github/workflows/latest-drift.yml
if ($forbidden) { throw "Forbidden workflow remains in HEAD: $forbidden" }

$workflowDiff = git diff --name-status origin/main...HEAD -- .github/workflows
if ($workflowDiff -ne "D`t.github/workflows/latest-drift.yml") {
  throw "Unexpected workflow diff: $workflowDiff"
}

git diff --check origin/main...HEAD
git status --short --branch
```

Expected: the forbidden path is absent, the only workflow change is its deletion, diff check emits
no output, and the worktree is clean at `$candidateSha`.

### Task 4: Publish, review, and merge the safety PR

**Files:**
- Modify: none.

**Interfaces:**
- Consumes: the exact gate-green `$candidateSha` and the existing destination/pre-push policies.
- Produces: a merged PR in `echestnov/vexa` and a deleted remote safety branch.

- [ ] **Step 1: Reconfirm auth, destination, branch, and scope**

Run:

```powershell
gh --version
gh auth status --hostname github.com
$originUrl = git remote get-url origin
$branch = git branch --show-current
if ($originUrl -ne 'https://github.com/echestnov/vexa.git') { throw "Unexpected origin: $originUrl" }
if ($branch -ne 'agent/fork-actions-safety-20260731') { throw "Unexpected branch: $branch" }
```

Expected: active account `echestnov`; scopes still include `repo` and `workflow` at this
transactional stage; origin and branch match exactly.

- [ ] **Step 2: Push through both policy layers**

Run:

```powershell
$candidateSha = git rev-parse HEAD
git push -u origin agent/fork-actions-safety-20260731
```

Expected:

- global publish policy reports `ALLOW: GitHub owner 'echestnov'`;
- repository pre-push reports all `14` fast static gates green;
- remote tracking branch is created at `$candidateSha`.

Verify:

```powershell
$localSha = git rev-parse HEAD
$remoteSha = git ls-remote origin refs/heads/agent/fork-actions-safety-20260731 |
  ForEach-Object { ($_ -split "`t")[0] }
if ($localSha -ne $remoteSha) { throw "Local/remote SHA mismatch" }
```

- [ ] **Step 3: Create a ready PR explicitly in the personal repository**

Use the GitHub app `create_pull_request` with:

```text
owner: echestnov
repo: vexa
base: main
head: agent/fork-actions-safety-20260731
draft: false
maintainer_can_modify: true
title: ci: enforce personal-fork workflow boundary
body:
  The personal fork no longer schedules latest-drift against the upstream-owned
  vexaai/vexa-lite:latest image.

  The change deletes only that workflow, adds a deterministic regression against
  accidental reintroduction, and documents the downstream repository and
  credential boundary. Other Actions workflows and Vexa runtime behavior are
  unchanged.

  Validation:
  - node --test scripts/fork-workflow-policy.test.mjs
  - node --test scripts/*.test.mjs release/*.test.mjs in WSL2 Ubuntu
  - node scripts/gates.mjs all in WSL2 Ubuntu
  - repository pre-push gate: 14/14

  After merge, the historical workflow registration will be disabled and the
  local GitHub CLI credential's workflow scope will be removed.
```

Expected: a ready PR whose URL starts with `https://github.com/echestnov/vexa/pull/`. Record its
number as `$safetyPrNumber`.

- [ ] **Step 4: Inspect the remote PR diff before merge**

Resolve the PR number with:

```powershell
$safetyPulls = gh api `
  'repos/echestnov/vexa/pulls?state=open&base=main&head=echestnov%3Aagent%2Ffork-actions-safety-20260731' |
  ConvertFrom-Json
if ($safetyPulls.Count -ne 1) { throw "Expected one open safety PR, found $($safetyPulls.Count)" }
$safetyPrNumber = [int]$safetyPulls[0].number
```

Then use the GitHub app `get_pull_request_files` for that exact `$safetyPrNumber`.

Expected paths:

```text
.github/workflows/latest-drift.yml
docs/ALLOY-CUSTOMIZATIONS.md
docs/superpowers/plans/2026-07-31-fork-actions-safety.md
docs/superpowers/specs/2026-07-31-fork-actions-safety-design.md
scripts/fork-workflow-policy.test.mjs
```

No SBOM file or unrelated workflow may appear. If the file set differs, stop.

- [ ] **Step 5: Wait for terminal PR checks**

Run:

```powershell
$safetyPulls = gh api `
  'repos/echestnov/vexa/pulls?state=open&base=main&head=echestnov%3Aagent%2Ffork-actions-safety-20260731' |
  ConvertFrom-Json
if ($safetyPulls.Count -ne 1) { throw "Expected one open safety PR, found $($safetyPulls.Count)" }
$safetyPrNumber = [int]$safetyPulls[0].number
gh pr checks $safetyPrNumber --repo echestnov/vexa --watch --fail-fast --interval 10
```

Expected: exit `0` and all required checks terminal green. On failure, stop and use
`github:gh-fix-ci`; never bypass with `--admin`.

- [ ] **Step 6: Merge the exact reviewed SHA**

Run:

```powershell
$candidateSha = git rev-parse HEAD
$safetyPulls = gh api `
  'repos/echestnov/vexa/pulls?state=open&base=main&head=echestnov%3Aagent%2Ffork-actions-safety-20260731' |
  ConvertFrom-Json
if ($safetyPulls.Count -ne 1) { throw "Expected one open safety PR, found $($safetyPulls.Count)" }
$safetyPrNumber = [int]$safetyPulls[0].number
gh pr merge $safetyPrNumber `
  --repo echestnov/vexa `
  --merge `
  --delete-branch `
  --match-head-commit $candidateSha
git fetch origin --prune
git merge-base --is-ancestor $candidateSha origin/main
```

Expected: merge succeeds, remote safety branch is deleted, and the ancestry check exits `0`.

### Task 5: Disable the historical registration and remove workflow scope

**Files:**
- Modify: none.

**Interfaces:**
- Consumes: merged default branch without the workflow file.
- Produces: disabled workflow registration `322833841` and a local GitHub CLI credential without
  `workflow` scope but with ordinary `repo` access.

- [ ] **Step 1: Prove the default branch does not contain the workflow**

Run:

```powershell
gh api --silent 'repos/echestnov/vexa/contents/.github/workflows/latest-drift.yml?ref=main' 2>$null
if ($LASTEXITCODE -eq 0) {
  throw 'latest-drift.yml still exists on echestnov/vexa main'
}

git fetch origin
$remoteForbidden = git ls-tree -r --name-only origin/main -- .github/workflows/latest-drift.yml
if ($remoteForbidden) { throw "Forbidden remote path remains: $remoteForbidden" }
```

Expected: the remote default branch returns GitHub not found, Git reports no path, and no
credential change has occurred yet.

- [ ] **Step 2: Validate and disable only workflow registration `322833841`**

Run:

```powershell
$allBefore = (gh api 'repos/echestnov/vexa/actions/workflows?per_page=100' |
  ConvertFrom-Json).workflows
$otherStates = @{}
foreach ($item in $allBefore) {
  if ($item.id -ne 322833841) { $otherStates[[string]$item.id] = $item.state }
}

$workflow = gh api repos/echestnov/vexa/actions/workflows/322833841 | ConvertFrom-Json
if ($workflow.path -ne '.github/workflows/latest-drift.yml') {
  throw "Workflow ID 322833841 points to unexpected path: $($workflow.path)"
}
if ($workflow.name -ne 'latest-drift') {
  throw "Workflow ID 322833841 has unexpected name: $($workflow.name)"
}

if ($workflow.state -eq 'active') {
  gh api --method PUT repos/echestnov/vexa/actions/workflows/322833841/disable
  if ($LASTEXITCODE -ne 0) { throw 'Failed to disable latest-drift registration' }
}

$disabled = gh api repos/echestnov/vexa/actions/workflows/322833841 | ConvertFrom-Json
if ($disabled.state -ne 'disabled_manually') {
  throw "Unexpected latest-drift state: $($disabled.state)"
}

$allAfter = (gh api 'repos/echestnov/vexa/actions/workflows?per_page=100' |
  ConvertFrom-Json).workflows
foreach ($item in $allAfter) {
  if ($item.id -eq 322833841) { continue }
  $id = [string]$item.id
  if (-not $otherStates.ContainsKey($id)) { throw "Unexpected new workflow ID: $id" }
  if ($otherStates[$id] -ne $item.state) {
    throw "Unrelated workflow $id changed from $($otherStates[$id]) to $($item.state)"
  }
}
if ($allAfter.Count -ne $allBefore.Count) {
  throw "Workflow registration count changed from $($allBefore.Count) to $($allAfter.Count)"
}
```

Expected: only `latest-drift` ID `322833841` transitions from `active` to `disabled_manually`.
The code verifies that the other six workflow IDs and states are unchanged.

- [ ] **Step 3: Remove `workflow` scope through the user-present auth flow**

Run:

```powershell
gh auth refresh --hostname github.com --remove-scopes workflow --clipboard
```

Expected: GitHub CLI presents a one-time device code, copies it to the clipboard, opens or prints
the GitHub device URL, and waits. The user completes the browser authorization. Do not automate
the user's approval and do not continue until CLI reports success.

- [ ] **Step 4: Verify the minimum remaining scopes**

Run:

```powershell
$auth = gh auth status --hostname github.com 2>&1 | Out-String
$auth
if ($auth -match "'workflow'") { throw 'workflow scope is still present' }
if ($auth -notmatch "'repo'") { throw 'repo scope is missing' }
if ($auth -notmatch "'read:org'") { throw 'read:org scope is missing' }
if ($auth -notmatch "'gist'") { throw 'gist scope is missing' }
```

Expected: active account remains `echestnov`; scopes are `gist`, `read:org`, and `repo`, with no
`workflow`.

- [ ] **Step 5: Confirm ordinary Git access still works**

Run:

```powershell
git ls-remote origin refs/heads/main
git push --dry-run origin main:main
```

Expected: remote `main` is readable and dry-run reports no push required or a successful
up-to-date result. This proves ordinary repository access remains available without performing a
new write.

### Task 6: Synchronize local main and remove completed branches

**Files:**
- Remove after verification: the session-owned worktree
  `F:\vexa\.superpowers\sdd\worktrees\fork-actions-safety-20260731`.
- Delete after worktree removal: local branch `agent/fork-actions-safety-20260731`.

**Interfaces:**
- Consumes: both merged PRs and clean session-owned worktree.
- Produces: local `main` exactly matching `origin/main`, no SBOM/safety remote feature branches,
  and no leftover safety worktree.

- [ ] **Step 1: Fast-forward and compare local/remote main**

Run:

```powershell
git -C F:\vexa fetch origin --prune
git -C F:\vexa merge --ff-only origin/main
$localMain = git -C F:\vexa rev-parse main
$remoteMain = git -C F:\vexa rev-parse origin/main
if ($localMain -ne $remoteMain) { throw 'Local main does not match origin/main' }
git -C F:\vexa status --short --branch
```

Expected: fast-forward succeeds, SHAs match, and primary checkout is clean.

- [ ] **Step 2: Verify completed remote branches and PR queue**

Run:

```powershell
git -C F:\vexa ls-remote --heads origin `
  agent/fix-lite-sbom-inheritance-20260730 `
  agent/fork-actions-safety-20260731
gh pr list --repo echestnov/vexa --state open
```

Expected: no output for either remote branch and no open PR created by these tasks.

- [ ] **Step 3: Remove only this session's clean worktree and local branch**

From `F:\vexa`, first verify:

```powershell
git -C F:\vexa\.superpowers\sdd\worktrees\fork-actions-safety-20260731 status --porcelain
```

Expected: no output. Then run:

```powershell
git -C F:\vexa worktree remove -- F:\vexa\.superpowers\sdd\worktrees\fork-actions-safety-20260731
git -C F:\vexa branch -d agent/fork-actions-safety-20260731
git -C F:\vexa worktree prune
```

Expected: only the exact session worktree and its fully merged local branch are removed. Do not
touch `F:\vexa\.worktrees\alloy-lite-runtime-provenance` or any dirty/unrelated worktree.

- [ ] **Step 4: Run the final repository and GitHub audit**

Run:

```powershell
git -C F:\vexa status --short --branch
git -C F:\vexa worktree list --porcelain
git -C F:\vexa branch -vv
git -C F:\vexa branch -r
gh auth status --hostname github.com
gh api repos/echestnov/vexa/actions/workflows/322833841
gh run list --repo echestnov/vexa --limit 20
```

Expected -> Actual -> Verdict must explicitly report:

- local `main` equals `origin/main` and is clean;
- both task branches are merged and absent remotely;
- there are no open PRs from these branches;
- `latest-drift.yml` is absent from remote `main`;
- workflow registration `322833841` is `disabled_manually`;
- `workflow` scope is absent while `repo` remains;
- all new PR checks are terminal green;
- historical failed runs, if listed, are retained history rather than active unresolved work;
- the pre-existing provenance worktree is reported separately and left untouched.
