# Alloy.Meeting Productization Design

**Date:** 2026-07-31

**Branch:** `agent/alloy-meeting-productization-20260731`

**Base:** `dc60aaf80c560597b0480e2fbeca7caea10a459c`

## Goal

Turn the already-merged ALLOY work into the default local Alloy.Meeting experience without
breaking upstream Vexa compatibility:

1. finish the known local WIP and the pre-existing Terminal palette failure;
2. show `Alloy.Meeting` on every user- or operator-visible surface shipped from this checkout;
3. make the meeting participant name default to `Alloy.Meeting`;
4. enable the complete approved ALLOY Lite profile;
5. build and run the exact current source rather than a stale image;
6. prove the assembled product in the supplied Google Meet.

The integration target is the personal fork only: the feature branch, local `main`, and
`origin/main` at `https://github.com/echestnov/vexa`. `upstream/main` remains a read-only update
source; its push URL stays disabled.

## Current Evidence

- Local `main` and `origin/main` are equal at `dc60aaf8`.
- PRs 1, 2, and 3 in the personal fork are merged; there is no open PR or unmerged local ALLOY
  branch to recover.
- The current Lite container is healthy but source-stale: it was built from `2a771916`, while the
  checkout is `dc60aaf8`.
- The telemetry implementation exists in both revisions, but the repository `.env` omits
  `ALLOY_STT_TELEMETRY` and the running container has `ALLOY_STT_TELEMETRY=0`; both status routes
  return 404 and Terminal deliberately renders `reset layout`.
- The current `.env` enables only `ALLOY_STT_MAX_CONCURRENCY=1` and
  `ALLOY_STT_LANGUAGE_MODE=auto`; the approved backpressure, telemetry, UI, build, and provenance
  profile is incomplete.
- Before this branch changes any production file, the Terminal baseline is 433 passing and one
  failing test on Windows: `colorTokens.test.ts` receives `surfaces\routines.tsx`, while its
  deliberate allowlist contains the POSIX form `surfaces/routines.tsx`. The same failure
  reproduces on the untouched primary `main`; the production color is intentionally allowlisted.
- The ALLOY Lite opt-in baseline is 9/9 green.

## Scope

### Product-facing surfaces

The Alloy.Meeting brand applies, behind an exact opt-in, to:

- Terminal document metadata, sign-in/bootstrap, shell/sidebar, onboarding, meeting actions,
  calendar copy, network errors, and hidden admin/infra UI;
- the default meeting participant name sent by Terminal;
- Lite startup, status, and operator messages;
- MCP tool descriptions, prompts, and OpenAPI service title;
- the local transcription service OpenAPI title and health identity;
- the browser extension manifest, side panel, microphone permission page, and user-facing errors.

### Technical identities that remain Vexa

The following are compatibility contracts, not visible branding, and are not renamed:

- GitHub repository/remotes and upstream documentation history;
- `@vexa/*` package names and Python module names;
- `VEXA_*` environment variables and auth cookie defaults;
- contract/schema names and existing API routes;
- Docker image/container/network/volume names;
- Redis keys, database names, internal globals such as `VexaBrowserUtils`, and log prefixes used by
  existing integrations;
- truthful references to the external hosted Vexa service and `vexa.ai`.

When a technical identifier must appear in an operator error, the surrounding product copy uses
Alloy.Meeting while the exact identifier remains unchanged.

## Considered Approaches

### A. Global text and identifier replacement

Replace every case-insensitive occurrence of Vexa in the repository.

**Rejected.** This would rename public APIs, package imports, container resources, env contracts,
goldens, and upstream history. It violates the local customization contract and would make future
upstream merges unnecessarily destructive.

### B. Deployment-only overrides

Set `NEXT_PUBLIC_DEFAULT_BOT_NAME=Alloy.Meeting` and patch a few Terminal labels in `.env` or at
container start.

**Rejected.** Next.js client copy and the browser extension manifest are build-time artifacts.
This approach cannot cover every visible surface and would leave branding split between ad-hoc
overrides.

### C. Centralized exact opt-in at each runtime

Add one deployment switch, `ALLOY_BRANDING`, default `0`, and one brand owner per language/build
boundary. Exact `1` selects Alloy.Meeting; any other value preserves Vexa.

**Selected.** This is upstream-compatible, testable, reversible, and proportionately DRY/SOLID:
configuration resolution is separate from rendering, callers consume a small product-brand
interface, and technical contracts stay decoupled from copy.

## Design

### 1. Brand contract

The operator-facing switch is:

```env
ALLOY_BRANDING=1
```

Contract:

- unset, empty, `0`, or any value other than exact `1` preserves the current Vexa product copy;
- exact `1` selects `Alloy.Meeting`;
- `NEXT_PUBLIC_DEFAULT_BOT_NAME`, when non-empty, remains the highest-precedence explicit bot-name
  override;
- otherwise the bot name is the selected product name;
- rollback is `ALLOY_BRANDING=0` followed by a rebuild/restart of the affected artifact.

Lite forwards the same resolved value to runtime services and to build stages. The Terminal build
receives a browser-safe derived value; callers do not independently parse environment variables.

### 2. Terminal

A small pure brand module owns:

- exact opt-in parsing;
- `productName` (`Vexa` or `Alloy.Meeting`);
- `terminalName`;
- default meeting-bot name with explicit override precedence;
- short reusable phrases needed by multiple surfaces.

Terminal components import this module rather than reading `ALLOY_BRANDING` themselves. The module
is safe in client-bundled code because the Lite build injects the resolved public value. Existing
technical `VEXA_*` env reads stay at their current server boundaries.

The logo file may retain its compatibility filename, but its `alt` text and adjacent wordmark use
the selected brand. No new logo artwork is invented in this change.

The hidden admin/infra surface receives the same selected product identity through normal UI
imports. A source-level guard prevents new user-facing literal `Vexa` copy outside explicitly
allow-listed external-service or technical-contract references.

### 3. Lite and services

The Lite Makefile remains the single deployment resolver:

- build and push use the existing env-file-aware ALLOY build-value function;
- `up` resolves the runtime value using the existing explicit → `.env` → safe-default precedence;
- the app container receives `ALLOY_BRANDING`;
- the Terminal builder receives the derived browser-safe flag;
- entrypoint and Make output derive the display name once rather than duplicating conditionals.

MCP and transcription each have one pure Python brand helper because they are independent runtime
artifacts and cannot import the TypeScript helper. OpenAPI titles, health service identity, and
human-facing prompt copy consume that helper. Module names, API descriptions that document Vexa
compatibility, and credential names stay unchanged.

### 4. Browser extension

The checked-in `manifest.json` remains the upstream-compatible Vexa source. The existing build
owner (`build.mjs`) resolves exact `ALLOY_BRANDING=1` once and writes a branded manifest and branded
copies of static HTML into `dist/`. TypeScript UI messages consume an injected build constant.

Tests build both default and branded artifacts into controlled temporary outputs and assert:

- default output still says Vexa;
- exact `1` output says Alloy.Meeting on every user-visible extension surface;
- invalid truthy values such as `true` do not enable branding;
- technical capture globals and package imports are unchanged.

The extension is not part of the Lite container, so its artifact is verified independently and is
not claimed as deployed by the Lite witness.

### 5. Approved ALLOY Lite profile

The local ignored `.env` is updated without exposing or altering secrets:

```env
ALLOY_STT_MAX_CONCURRENCY=1
ALLOY_STT_CHANNEL_BACKPRESSURE=1
ALLOY_STT_LANGUAGE_MODE=auto
ALLOY_STT_TELEMETRY=1
NEXT_PUBLIC_ALLOY_HIDE_EMPTY_ROOM_COUNT=1
ALLOY_SKIP_HF_CACHE_WARM=1
ALLOY_LITE_BUNDLED_PYTHON=1
ALLOY_BRANDING=1
```

`ALLOY_LITE_PROVENANCE=1` remains deliberately command-scoped through `make lite-dev`; it is not
made sticky in `.env`. `ALLOY_STT_HEALTHCHECK=1` is also passed explicitly to the build/up command
because its documented contract intentionally refuses `ENV_FILE` activation.

The configuration documentation records every added switch, default, enabled behavior, and
rollback value in the same change.

### 6. Runtime provenance and container policy

The final app image is built from a clean, committed feature SHA with `make lite-dev`, then started
with the approved profile. `make lite-status FORMAT=json` must report:

- `verdict: MATCH`;
- the exact final source revision;
- `source_dirty: 0`;
- the expected image ID equal to the running container image ID;
- `health: healthy`.

Before replacement, record app and sidecar container/image IDs and mounts. The app container is
replaced; PostgreSQL, MinIO, and local Whisper state are preserved unless a failed health or
incompatible image proves replacement necessary. After bring-up:

- only the expected Lite app and sidecars may be running for this deployment;
- no older Vexa Lite app container may remain running;
- stopped legacy app containers may be removed after their exact names/IDs are recorded;
- images are not mass-deleted merely to make the list look clean.

### 7. Google Meet witness

Use `https://meet.google.com/giq-hzmp-vnn` only after the exact-image and automated gates are green.
The assembled witness records:

1. Terminal visibly says Alloy.Meeting, including the admin/infra surface.
2. The footer shows ALLOY STT telemetry rather than `reset layout`.
3. Sending the bot creates a Meet participant named `Alloy.Meeting`.
4. The bot reaches an active lifecycle state.
5. Real speech produces a recognizable transcript.
6. Queue/processing telemetry changes while STT is active and returns to idle/healthy.
7. Stopping the bot removes the workload without leaving a running orphan.

Browser screenshots, API status, container logs, and provenance JSON must corroborate. A blocked
admission or unavailable human microphone is reported as a blocked witness row, never converted
into a green claim.

## Error Handling

- Invalid `ALLOY_BRANDING` values fail closed to Vexa and are covered by negative controls.
- Branding cannot change API/resource identifiers, so a branding failure cannot make the stack
  unreachable.
- Telemetry unavailability renders `STT unavailable`; it must not claim an empty queue.
- A build/runtime mismatch stops the live witness and is repaired at source/image selection rather
  than hidden in UI copy.
- A deterministic repeated gate failure is investigated once, not rerun until green.

## Test Strategy

Every behavior change follows red → green:

1. Preserve the existing failing `colorTokens` observation and normalize scanned relative paths to
   `/` before allowlist comparison; this closes the pre-existing Windows gate defect without
   changing the deliberately allowed white switch knob.
2. Add pure Terminal brand tests for exact opt-in, default behavior, and bot-name precedence.
3. Add rendered/source guards for Terminal and admin copy.
4. Extend Lite opt-in tests for build/runtime precedence and Dockerfile propagation.
5. Add MCP and transcription tests for default/branded/invalid values.
6. Add extension dual-build artifact tests.
7. Run focused package tests and builds.
8. Run `node scripts/gates.mjs all` in the Git-visible WSL worktree.
9. Build the exact Docker image, prove `MATCH`, run Lite front-door and STT smoke checks.
10. Run the Google Meet witness at the user-facing altitude.

## Documentation

Update:

- `docs/ALLOY-CUSTOMIZATIONS.md` for the switch contract and complete local profile;
- `deploy/lite/README.md` for build, activation, rollback, status, and witness commands;
- the Terminal and extension READMEs for which identifiers are brandable versus compatibility
  contracts;
- one changelog fragment under `docs/changelog.d/`.

Upstream governance pages continue to call the upstream project Vexa; changing historical or
architectural ownership language is explicitly out of scope.

## Integration

1. Commit design and implementation in the isolated feature worktree.
2. Push only to `echestnov/vexa`.
3. Open a PR from the feature branch to the personal fork's `main`.
4. Merge only after focused tests, full gate, exact-image Lite proof, and the live witness are
   honestly mapped.
5. Fast-forward/update the primary local `main` from `origin/main`.
6. Delete the feature worktree and branch only after local/remote ancestry and clean-state checks.

No operation writes to `Vexa-ai/vexa`.
