# Personal-fork GitHub Actions safety boundary

Status: approved direction; implementation pending design-record review

## Context

This checkout publishes to the personal downstream repository `echestnov/vexa`.
The scheduled `latest-drift` workflow inspects the upstream-owned
`vexaai/vexa-lite:latest` image. The personal fork neither publishes nor controls
that image, so the schedule produces unactionable failures and must not run here.

Disabling a registered workflow in GitHub is not a sufficient safety boundary.
The authenticated GitHub actor retains classic `repo` scope, which can manage
Actions state. The current local GitHub CLI credential also has `workflow`
scope, which permits adding or updating workflow files. The same GitHub account
is used by the human and local agents, so a repository ruleset that exempts or
can be bypassed by that account is not an independent authorization boundary.

The repository already has a global destination policy and a repository
pre-push gate. This design keeps those responsibilities intact and does not
duplicate them in another hook.

## Goals

- Remove the irrelevant scheduled `latest-drift` job from `echestnov/vexa`.
- Preserve ordinary commits and pushes to the personal repository.
- Require a deliberate, interactive user reauthorization before any local
  agent can add or update `.github/workflows/**`.
- Detect an accidental reintroduction of `latest-drift.yml` by an upstream
  merge before that change is accepted or pushed.
- Keep the application runtime and upstream-compatible Vexa behavior unchanged.

## Non-goals

- Disabling GitHub Actions for the entire personal fork.
- Changing or publishing `vexaai/vexa-lite:latest`.
- Modifying the upstream `Vexa-ai/vexa` repository.
- Adding broad branch protection or a ruleset as the primary authorization
  boundary.
- Reworking the existing global publish policy or repository pre-push gate.
- Changing any application, deployment, API, transcription, or image behavior.

## Design

### 1. Delete the fork-irrelevant workflow

Delete `.github/workflows/latest-drift.yml` from the downstream branch. No
replacement schedule is added. Other workflows remain unchanged and enabled.

After the deletion reaches the default branch, disable the historical
`latest-drift` workflow registration in `echestnov/vexa`. This removes it from
the active Actions surface while preserving GitHub's historical run records.

### 2. Add one repository regression owner

Add `scripts/fork-workflow-policy.test.mjs`. The test owns one invariant:
`.github/workflows/latest-drift.yml` must not exist.

The test is deliberately narrow. It does not parse or restrict all workflows,
and it does not duplicate destination validation or the existing pre-push
suite. Its source comment identifies the downstream boundary with `ALLOY:`.
The existing `node --test scripts/*.test.mjs` discovery makes the check part of
the repository's static test surface.

The test gives upstream merges a deterministic repository-level signal. It is
not the credential boundary: a process able to edit both production code and
tests could edit the check as well.

### 3. Record the downstream CI customization

Add a non-runtime "Personal-fork CI boundary" section to
`docs/ALLOY-CUSTOMIZATIONS.md`. It records:

- why `latest-drift` is absent in the personal fork;
- the regression-test owner;
- the external GitHub workflow-registration state;
- the local credential requirement;
- the manual rollback and reauthorization procedure.

This boundary has no `ALLOY_*` runtime switch because it does not alter Vexa
runtime behavior. It is still marked as downstream-owned and independently
reversible.

### 4. Remove workflow-write authority last

Publish and merge the repository change before changing credentials. Then run
the interactive user-controlled operation:

```text
gh auth refresh --hostname github.com --remove-scopes workflow
```

The classic `repo` scope remains so ordinary repository pushes continue to
work. Removing only `workflow` prevents that credential from adding or updating
GitHub Actions workflow files. Reauthorization must require a user-present
device/browser flow.

The sequence is mandatory:

1. commit the deletion, regression test, and documentation;
2. push and merge the branch into `echestnov/vexa` default branch;
3. confirm the workflow file is absent remotely;
4. disable the historical `latest-drift` workflow registration;
5. remove the local credential's `workflow` scope;
6. verify the remaining scopes and an ordinary repository operation.

Removing the scope earlier could block publication of the deletion itself.

## Security reasoning

The design uses two complementary controls:

- Repository state removes the unwanted scheduled code and makes accidental
  upstream reintroduction fail a deterministic test.
- Credential state prevents the normal local GitHub credential from adding or
  updating workflow files without manual user reauthorization.

Disabling the workflow alone is insufficient because a credential with classic
`repo` scope can manage its enabled state. Deleting the file alone is
insufficient while the same credential retains `workflow` scope and can restore
it. A ruleset is not the primary control because the human and agent currently
act as the same GitHub account.

This boundary intentionally does not claim that every possible GitHub
credential, browser session, or repository administrator is unable to change
workflows. It constrains the local GitHub CLI credential used by this checkout
and requires the user to reauthorize workflow-file writes deliberately.

## Test-driven implementation and evidence

Implementation follows a red-to-green sequence:

1. Add the regression test while `latest-drift.yml` still exists and record the
   expected failing assertion.
2. Delete the workflow and record the focused test passing.
3. Run the stable script-test surface and the full Linux gate
   `node scripts/gates.mjs all`.
4. Confirm the remote default branch no longer contains the workflow file.
5. Confirm GitHub reports no active `latest-drift` workflow registration.
6. Remove `workflow` scope and confirm `gh auth status` no longer lists it.
7. Confirm an ordinary repository read and push-capability check still work.

The Windows linked-worktree mutation harness is not accepted as the final
full-gate witness because it currently has path-routing failures unrelated to
this change. The full-gate claim must come from the repository's Linux
environment. Focused cross-platform tests may still be run on Windows.

Expected evidence is reported as Expected -> Actual -> Verdict. A running check
is not treated as a green check.

## Rollback

Rollback is deliberate and user-present:

1. Reauthorize workflow-file writes interactively:

   ```text
   gh auth refresh --hostname github.com --scopes workflow
   ```

2. Restore `.github/workflows/latest-drift.yml` from the reviewed upstream
   revision, remove or update the regression invariant in the same reviewed
   change, and merge it.
3. Explicitly enable the restored workflow in GitHub.

Restoring only the credential scope does not restore the scheduled job.
Restoring only the file without the scope cannot be published by the constrained
local credential.

## Stop conditions

- If `workflow` scope is removed before the deletion is merged, stop and
  reauthorize only long enough to complete the reviewed publication.
- If the workflow file remains on the remote default branch after merge, do not
  remove the scope; diagnose the branch or merge result first.
- If removing `workflow` also breaks ordinary repository push capability, stop,
  report the exact scopes and error, and recover the minimum required
  non-workflow authority.
- If any unrelated workflow is disabled, deleted, or edited, stop and restore
  the intended scope of the change before continuing.
- If the Linux gate is not green, do not merge or claim completion.

## DRY and SOLID boundary

The repository invariant has one test owner, credential authorization remains
separate from repository policy, and existing destination/pre-push checks are
reused rather than copied. This keeps responsibilities explicit, coupling low,
rollback independently testable, and future maintenance localized without
introducing speculative abstractions.

## Authoritative references

- GitHub OAuth scopes:
  <https://docs.github.com/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps>
- GitHub Actions workflow management:
  <https://docs.github.com/actions/managing-workflow-runs-and-deployments/managing-workflow-runs/disabling-and-enabling-a-workflow>
- GitHub CLI authentication refresh:
  <https://cli.github.com/manual/gh_auth_refresh>
