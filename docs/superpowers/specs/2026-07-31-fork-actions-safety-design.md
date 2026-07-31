# Personal-fork GitHub Actions safety boundary

Status: revised direction approved; implementation pending revised design-record review

## Context

This checkout publishes to the personal downstream repository `echestnov/vexa`.
The scheduled `latest-drift` workflow inspects the upstream-owned
`vexaai/vexa-lite:latest` image. The personal fork neither publishes nor controls
that image, so the schedule produces unactionable failures and must not run here.

PR #3 exposed a second upstream-only assumption. `merge-card` requires a
`state: value-signed` attestation from a non-author human before every merge.
The personal fork has one GitHub actor: `echestnov` is both repository owner and
PR author. Applying the label from that same account would manufacture an
attestation the Delivery contract says did not occur. The companion
`merge-card-comment` workflow exists only to render that check's status.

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
- Remove the inapplicable `merge-card` check and its comment-only companion from
  the personal fork instead of fabricating an independent sign-off.
- Preserve ordinary commits and pushes to the personal repository.
- Require a deliberate, interactive user reauthorization before any local
  agent can add or update `.github/workflows/**`.
- Detect accidental reintroduction of any removed personal-fork workflow by an
  upstream merge before that change is accepted or pushed.
- Keep the application runtime and upstream-compatible Vexa behavior unchanged.

## Non-goals

- Disabling GitHub Actions for the entire personal fork.
- Changing or publishing `vexaai/vexa-lite:latest`.
- Modifying the upstream `Vexa-ai/vexa` repository.
- Adding broad branch protection or a ruleset as the primary authorization
  boundary.
- Reworking the existing global publish policy or repository pre-push gate.
- Removing `scripts/merge-card-gate.mjs`, its tests, ADR 0030, or the upstream
  Delivery documentation. They remain inert upstream history without a workflow
  entrypoint and reduce future merge divergence.
- Removing `pr-value.yml` or `pr-welcome.yml`; neither caused the observed
  blocking check, so they remain outside this focused correction.
- Changing any application, deployment, API, transcription, or image behavior.

## Design

### 1. Delete the fork-irrelevant workflow entrypoints

Delete exactly:

- `.github/workflows/latest-drift.yml`;
- `.github/workflows/merge-card.yml`;
- `.github/workflows/merge-card-comment.yml`.

No replacement schedule, merge-card, or automated value-signoff is added.
`gates`, `docs-current`, `pr-value`, `pr-welcome`, and release workflows remain
unchanged.

After the deletions reach the default branch, disable all three historical
workflow registrations in `echestnov/vexa`. This removes them from the active
Actions surface while preserving GitHub's historical run records.

### 2. Add one repository regression owner

Add `scripts/fork-workflow-policy.test.mjs`. The test owns one invariant: none
of the three personal-fork-forbidden workflow paths may exist.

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

- why `latest-drift`, `merge-card`, and `merge-card-comment` are absent in the
  personal fork;
- the regression-test owner;
- the external GitHub workflow-registration state;
- the local credential requirement;
- the manual rollback and reauthorization procedure.

This boundary has no `ALLOY_*` runtime switch because it does not alter Vexa
runtime behavior. It is still marked as downstream-owned and independently
reversible.

### 4. Bootstrap the corrected policy directly into personal `main`

The existing `merge-card` rejects every honest single-actor PR, including the
PR intended to remove it. Because `echestnov/vexa/main` has no branch protection
or ruleset, use one explicitly authorized bootstrap push directly to that
personal default branch.

Before the push, rebase the safety branch onto the current `origin/main` so the
bootstrap contains no SBOM change. Run the focused test, complete Linux static
discovery, full Linux gate, and the existing pre-push policies against the exact
candidate. Push only the reviewed fast-forward candidate to
`origin HEAD:main`; never push to `upstream`.

After the bootstrap:

1. confirm all three forbidden workflow paths are absent from remote `main`;
2. rebase the existing SBOM feature branch onto the new `origin/main`, producing
   a fresh head for PR #3;
3. force-push only that already-reviewed feature branch with
   `--force-with-lease`;
4. observe fresh PR checks on the new head, which can no longer include
   `merge-card`;
5. merge PR #3 only when its remaining checks are terminal green.

The direct default-branch push is a one-time transaction to remove an
unsatisfiable PR gate, not a new general delivery policy.

### 5. Remove workflow-write authority last

Publish the repository change, merge the refreshed SBOM PR, and disable the
three historical registrations before changing credentials. Then run the
interactive user-controlled operation:

```text
gh auth refresh --hostname github.com --remove-scopes workflow
```

The classic `repo` scope remains so ordinary repository pushes continue to
work. Removing only `workflow` prevents that credential from adding or updating
GitHub Actions workflow files. Reauthorization must require a user-present
device/browser flow.

The sequence is mandatory:

1. commit the three deletions, regression test, and documentation;
2. prove and bootstrap-push the exact fast-forward candidate to
   `echestnov/vexa/main`;
3. refresh, check, and merge the separate SBOM PR;
4. confirm all forbidden workflow files are absent remotely;
5. disable the three historical workflow registrations;
6. remove the local credential's `workflow` scope;
7. verify the remaining scopes and an ordinary repository operation.

Removing the scope earlier could block publication of the deletion itself.

## Security reasoning

The design uses two complementary controls:

- Repository state removes the unwanted scheduled code and makes accidental
  upstream reintroduction of the three entrypoints fail a deterministic test.
- Credential state prevents the normal local GitHub credential from adding or
  updating workflow files without manual user reauthorization.

Disabling the workflow alone is insufficient because a credential with classic
`repo` scope can manage its enabled state. Deleting the file alone is
insufficient while the same credential retains `workflow` scope and can restore
it. A ruleset is not the primary control because the human and agent currently
act as the same GitHub account.

Self-applying `state: value-signed` is rejected: it would make the check green
by falsifying its non-author human premise. Merging with an administrative
bypass while leaving the workflow active is also rejected because every future
personal PR would reproduce the same red state. Removing the inapplicable
entrypoint fixes the defect at its point of introduction.

This boundary intentionally does not claim that every possible GitHub
credential, browser session, or repository administrator is unable to change
workflows. It constrains the local GitHub CLI credential used by this checkout
and requires the user to reauthorize workflow-file writes deliberately.

## Test-driven implementation and evidence

Implementation follows a red-to-green sequence:

1. Add the regression test while all three forbidden workflows still exist and
   record the expected failing assertion listing them.
2. Delete the three workflow entrypoints and record the focused test passing.
3. Run the stable script-test surface and the full Linux gate
   `node scripts/gates.mjs all`.
4. Confirm the remote default branch contains none of the forbidden files.
5. Confirm fresh SBOM PR checks omit `merge-card` and are terminal green.
6. Confirm GitHub reports no active registration for any deleted workflow.
7. Remove `workflow` scope and confirm `gh auth status` no longer lists it.
8. Confirm an ordinary repository read and push-capability check still works.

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

2. Restore only the deliberately selected workflow entrypoint from the reviewed
   upstream revision, remove or update its regression invariant in the same
   reviewed change, and publish it.
3. Explicitly enable only the restored workflow registration in GitHub.

Restoring only the credential scope does not restore the scheduled job.
Restoring only the file without the scope cannot be published by the constrained
local credential.

## Stop conditions

- If `workflow` scope is removed before the deletion is merged, stop and
  reauthorize only long enough to complete the reviewed publication.
- If any forbidden workflow file remains on the remote default branch after the
  bootstrap, do not refresh the SBOM PR or remove the scope; diagnose the push
  result first.
- If the bootstrap candidate contains SBOM files, any application change, or a
  non-fast-forward update, stop before pushing.
- If the refreshed SBOM PR still receives a current-head `merge-card` run, stop
  and diagnose GitHub's workflow source/ref behavior.
- If removing `workflow` also breaks ordinary repository push capability, stop,
  report the exact scopes and error, and recover the minimum required
  non-workflow authority.
- If a workflow other than `latest-drift`, `merge-card`, or
  `merge-card-comment` is disabled, deleted, or edited, stop and restore the
  intended scope before continuing.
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
