# Alloy.Meeting Productization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship an exact-opt-in Alloy.Meeting-branded personal Vexa fork with the complete ALLOY Lite profile, current-source containers, and a live Google Meet witness.

**Architecture:** `ALLOY_BRANDING=1` is resolved once at each build/runtime boundary and exposed through one small brand owner per language; exact non-`1` values preserve upstream Vexa behavior. Existing `VEXA_*` identifiers, APIs, packages, containers, schemas, and external Vexa-service references remain compatibility contracts.

**Tech Stack:** TypeScript/React 19/Next.js 15/Vitest, Python/FastAPI/pytest, Node/esbuild browser-extension build, GNU Make/Bash, Docker under WSL2, GitHub CLI.

## Global Constraints

- Every Alloy-owned behavior is exact opt-in, marked `ALLOY:` in code/comments, documented with default/enabled/rollback, and byte-for-behavior compatible when disabled.
- The visible product name is exactly `Alloy.Meeting`; the explicit non-empty `NEXT_PUBLIC_DEFAULT_BOT_NAME` continues to override the branded default bot name.
- Do not rename `@vexa/*`, `vexa_mcp`, `VEXA_*`, API routes, schemas, cookies, Docker resources, Redis/database identifiers, or `VexaBrowserUtils`.
- Keep truthful references to the external hosted Vexa service and `vexa.ai`.
- Apply DRY and SOLID proportionately: one brand resolver per runtime, configuration separate from rendering, no duplicated env parsing, no speculative framework.
- Use TDD: observe each intended red first, then minimal green, then refactor while green.
- Use `F:\.pnpm-store\v11`; never create a project-local PNPM store.
- Push only to `https://github.com/echestnov/vexa`; `upstream` remains read-only.
- Do not claim a product witness from unit/build green; the final claim requires exact-SHA Docker proof and the supplied Google Meet.

---

### Task 1: Repair the Windows-only Terminal palette gate

**Files:**
- Modify: `clients/terminal/src/surfaces/__tests__/colorTokens.test.ts`

**Interfaces:**
- Consumes: absolute source file paths returned by Node `fs`.
- Produces: normalized repo-relative paths using `/`, matching the existing allowlist on Windows and Linux.

- [ ] **Step 1: Reconfirm the existing red**

Run:

```powershell
pnpm --filter @vexa/terminal exec vitest run src/surfaces/__tests__/colorTokens.test.ts
```

Expected: one failure containing `surfaces\routines.tsx` even though
`HEX_ALLOWLIST` contains `surfaces/routines.tsx`.

- [ ] **Step 2: Normalize relative paths at the test boundary**

Change the path import and add one helper:

```ts
import { join, relative } from "node:path";

const sourceRelative = (file: string): string =>
  relative(SRC, file).replaceAll("\\", "/");
```

Use `sourceRelative(f)` in both palette tests instead of `f.slice(SRC.length + 1)`. Do not change
the deliberately allowlisted `background: "#fff"` production style.

- [ ] **Step 3: Verify the focused and full Terminal green**

Run:

```powershell
pnpm --filter @vexa/terminal exec vitest run src/surfaces/__tests__/colorTokens.test.ts
pnpm --filter @vexa/terminal test
```

Expected: 2/2 focused and 434/434 full Terminal tests pass.

- [ ] **Step 4: Commit**

```powershell
git add -- clients/terminal/src/surfaces/__tests__/colorTokens.test.ts
git diff --cached --check
git commit -m "test(terminal): normalize palette guard paths"
```

---

### Task 2: Add the Terminal brand owner and branded bot default

**Files:**
- Create: `clients/terminal/src/app/productBrand.ts`
- Create: `clients/terminal/src/app/__tests__/productBrand.test.ts`
- Modify: `clients/terminal/src/surfaces/defaultBotName.ts`
- Modify: `clients/terminal/src/surfaces/__tests__/defaultBotName.test.ts`

**Interfaces:**
- Consumes: `NEXT_PUBLIC_ALLOY_BRANDING` and `NEXT_PUBLIC_DEFAULT_BOT_NAME`.
- Produces:
  - `isAlloyBrandingEnabled(raw?: string): boolean`
  - `productName(raw?: string): "Vexa" | "Alloy.Meeting"`
  - `terminalName(raw?: string): string`
  - `defaultBotName(): string`

- [ ] **Step 1: Write brand-contract red tests**

Create `productBrand.test.ts` with these assertions:

```ts
import { describe, expect, it } from "vitest";
import {
  isAlloyBrandingEnabled,
  productName,
  terminalName,
} from "../productBrand";

describe("ALLOY product branding", () => {
  it.each([undefined, "", "0", "true", "yes", "2"])(
    "keeps Vexa for %s",
    (raw) => {
      expect(isAlloyBrandingEnabled(raw)).toBe(false);
      expect(productName(raw)).toBe("Vexa");
      expect(terminalName(raw)).toBe("Vexa Terminal");
    },
  );

  it("enables Alloy.Meeting only for trimmed exact one", () => {
    expect(isAlloyBrandingEnabled(" 1 ")).toBe(true);
    expect(productName(" 1 ")).toBe("Alloy.Meeting");
    expect(terminalName(" 1 ")).toBe("Alloy.Meeting Terminal");
  });
});
```

Extend `defaultBotName.test.ts` so exact branded mode defaults to `Alloy.Meeting`, invalid values
default to `Vexa`, and a trimmed explicit `NEXT_PUBLIC_DEFAULT_BOT_NAME` wins in both modes.

- [ ] **Step 2: Verify the tests fail for the missing contract**

Run:

```powershell
pnpm --filter @vexa/terminal exec vitest run src/app/__tests__/productBrand.test.ts src/surfaces/__tests__/defaultBotName.test.ts
```

Expected: red because `productBrand.ts` does not exist and the current bot fallback is always
`Vexa`.

- [ ] **Step 3: Implement the minimal pure brand owner**

Create:

```ts
/** ALLOY: one exact-opt-in owner for user-visible product identity. */
export const UPSTREAM_PRODUCT_NAME = "Vexa" as const;
export const ALLOY_PRODUCT_NAME = "Alloy.Meeting" as const;

export function isAlloyBrandingEnabled(
  raw = process.env.NEXT_PUBLIC_ALLOY_BRANDING,
): boolean {
  return raw?.trim() === "1";
}

export function productName(
  raw = process.env.NEXT_PUBLIC_ALLOY_BRANDING,
): typeof UPSTREAM_PRODUCT_NAME | typeof ALLOY_PRODUCT_NAME {
  return isAlloyBrandingEnabled(raw)
    ? ALLOY_PRODUCT_NAME
    : UPSTREAM_PRODUCT_NAME;
}

export function terminalName(
  raw = process.env.NEXT_PUBLIC_ALLOY_BRANDING,
): string {
  return `${productName(raw)} Terminal`;
}
```

Update `defaultBotName()`:

```ts
const explicit = process.env.NEXT_PUBLIC_DEFAULT_BOT_NAME?.trim();
return explicit || productName();
```

- [ ] **Step 4: Verify green**

Run the same focused command. Expected: all brand/default-name tests pass.

- [ ] **Step 5: Commit**

```powershell
git add -- clients/terminal/src/app/productBrand.ts clients/terminal/src/app/__tests__/productBrand.test.ts clients/terminal/src/surfaces/defaultBotName.ts clients/terminal/src/surfaces/__tests__/defaultBotName.test.ts
git diff --cached --check
git commit -m "feat(terminal): add opt-in Alloy.Meeting identity"
```

---

### Task 3: Route all Terminal product copy through the brand owner

**Files:**
- Create: `clients/terminal/src/app/__tests__/productBrandSurfaces.test.ts`
- Modify: `clients/terminal/src/app/AuthGate.tsx`
- Modify: `clients/terminal/src/app/App.tsx`
- Modify: `clients/terminal/src/app/layout.tsx`
- Modify: `clients/terminal/src/workbench/Workbench.tsx`
- Modify: `clients/terminal/src/surfaces/apiClient.ts`
- Modify: `clients/terminal/src/surfaces/meeting.tsx`
- Modify: `clients/terminal/src/surfaces/meetingsOnboarding.tsx`
- Modify affected existing tests under `clients/terminal/src/**/__tests__/`

**Interfaces:**
- Consumes: `productName()` and `terminalName()` only.
- Produces: selected product copy across auth, shell, metadata, meeting actions, onboarding,
  failure presentation, and the admin-visible workbench.

- [ ] **Step 1: Add a red surface-coverage guard**

The test reads the listed production files and requires each visible-brand surface to import
`productBrand`. It rejects user-visible literals matching `Vexa Terminal`, `Continue to Vexa`,
`This Vexa instance`, `Vexa reads your calendar`, `Vexa bot`, or `Vexa server`.

Explicitly exclude:

- comments and `VEXA_*` identifiers;
- `SetupGate.tsx` hosted-Vexa/vexa.ai copy;
- compatibility filenames such as `/vexa-logo.svg`.

- [ ] **Step 2: Verify red**

Run:

```powershell
pnpm --filter @vexa/terminal exec vitest run src/app/__tests__/productBrandSurfaces.test.ts
```

Expected: the guard reports the current literal product copy.

- [ ] **Step 3: Replace visible literals through the brand owner**

At each React function boundary resolve once:

```ts
const brand = productName();
```

Use it for image `alt`, headings, onboarding prose, button titles, and error headlines. In
`layout.tsx`, derive metadata from `productName()`/`terminalName()`. In `apiClient.ts`, use a
function rather than a module constant so tests can change the env without re-importing:

```ts
const networkHeadline = () =>
  `Couldn't reach the ${productName()} server — check that the stack is running.`;
```

Do not alter hosted Vexa product references or exact `VEXA_*` configuration names.

- [ ] **Step 4: Verify focused and full Terminal green**

Run:

```powershell
pnpm --filter @vexa/terminal exec vitest run src/app/__tests__/productBrandSurfaces.test.ts src/surfaces/__tests__/defaultBotName.test.ts
pnpm --filter @vexa/terminal test
pnpm --filter @vexa/terminal build
```

Expected: coverage guard green, 434+ tests green, Next.js build exit 0.

- [ ] **Step 5: Commit**

Stage only the named Terminal paths, run `git diff --cached --check`, then:

```powershell
git commit -m "feat(terminal): apply Alloy.Meeting product copy"
```

---

### Task 4: Propagate the brand through Lite build and runtime

**Files:**
- Modify: `deploy/lite/tests/test_alloy_opt_in.py`
- Modify: `deploy/lite/Makefile`
- Modify: `deploy/lite/Dockerfile.lite`
- Modify: `deploy/lite/entrypoint.sh`

**Interfaces:**
- Consumes: `ALLOY_BRANDING`.
- Produces:
  - build arg `ALLOY_BRANDING=0|1`;
  - browser build env `NEXT_PUBLIC_ALLOY_BRANDING=0|1`;
  - runtime env `ALLOY_BRANDING=0|1`;
  - selected operator display name.

- [ ] **Step 1: Extend Lite opt-in tests first**

Add `ALLOY_BRANDING: "0"` to safe runtime/build defaults and `"1"` to the local profile. Extend
the build-arg parser and exact resolver assertions. Add negative cases for `true`, `yes`, and `2`.
Assert the Dockerfile exposes the browser-safe value only through the centralized build arg and the
entrypoint preserves explicit `1`.

- [ ] **Step 2: Verify red in WSL**

Run:

```powershell
wsl.exe -d Ubuntu --cd /mnt/f/vexa/.worktrees/alloy-meeting-productization -- env -i PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin HOME=/tmp LC_ALL=C python3 deploy/lite/tests/test_alloy_opt_in.py --posix
```

Expected: failures show missing build/runtime propagation.

- [ ] **Step 3: Implement one Lite resolver path**

Add this build arg beside the other ALLOY build args:

```make
--build-arg ALLOY_BRANDING=$(call alloy_build_value,ALLOY_BRANDING)
```

Resolve `ALLOY_BRANDING` with `alloyv` in `up`, pass it using `-e ALLOY_BRANDING=...`, and derive
the operator display name once. In the Terminal builder/final image:

```dockerfile
# ALLOY: exact opt-in product identity; default preserves upstream Vexa.
ARG ALLOY_BRANDING="0"
ENV NEXT_PUBLIC_ALLOY_BRANDING=$ALLOY_BRANDING
```

Export `ALLOY_BRANDING="${ALLOY_BRANDING:-0}"` in the entrypoint and use its exact value for startup
copy. Keep image/container/resource names unchanged.

- [ ] **Step 4: Verify green and shell syntax**

Run the WSL test above plus:

```powershell
wsl.exe -d Ubuntu --cd /mnt/f/vexa/.worktrees/alloy-meeting-productization -- bash -n deploy/lite/entrypoint.sh
node scripts/gates.mjs lite-makefile
```

Expected: all opt-in tests and Lite gate green.

- [ ] **Step 5: Commit**

```powershell
git add -- deploy/lite/tests/test_alloy_opt_in.py deploy/lite/Makefile deploy/lite/Dockerfile.lite deploy/lite/entrypoint.sh
git diff --cached --check
git commit -m "feat(lite): propagate Alloy.Meeting branding"
```

---

### Task 5: Brand MCP and transcription service surfaces

**Files:**
- Create: `core/meetings/services/mcp/src/vexa_mcp/brand.py`
- Create: `core/meetings/services/mcp/tests/test_branding.py`
- Modify: `core/meetings/services/mcp/src/vexa_mcp/app.py`
- Modify: `core/meetings/services/mcp/src/vexa_mcp/prompts.py`
- Create: `core/meetings/services/transcription/src/transcription/brand.py`
- Create: `core/meetings/services/transcription/tests/test_branding.py`
- Modify: `core/meetings/services/transcription/src/transcription/main.py`
- Modify affected existing service tests

**Interfaces:**
- Consumes: runtime `ALLOY_BRANDING`.
- Produces: `product_name(raw: str | None = None)` and service-name helpers in each independently
  deployed Python package.

- [ ] **Step 1: Write pure red tests**

For both packages assert:

```py
@pytest.mark.parametrize("raw", [None, "", "0", "true", "yes", "2"])
def test_non_exact_values_keep_vexa(raw):
    assert product_name(raw) == "Vexa"

def test_trimmed_exact_one_selects_alloy():
    assert product_name(" 1 ") == "Alloy.Meeting"
```

MCP tests additionally assert branded prompt titles/content while preserving technical prompt keys
such as `vexa.meeting_prep`. Transcription tests assert default/branded service names.

- [ ] **Step 2: Verify red**

Run:

```powershell
wsl.exe -d Ubuntu --cd /mnt/f/vexa/.worktrees/alloy-meeting-productization -- python3 -m pytest core/meetings/services/mcp/tests/test_branding.py core/meetings/services/transcription/tests/test_branding.py -q
```

Expected: imports fail because the brand modules do not exist.

- [ ] **Step 3: Implement pure helpers and route visible copy**

Each package owns this boundary:

```py
def product_name(raw: str | None = None) -> str:
    resolved = os.getenv("ALLOY_BRANDING") if raw is None else raw
    return "Alloy.Meeting" if resolved and resolved.strip() == "1" else "Vexa"
```

Use the result for FastAPI titles, MCP human-facing tool/prompt copy, and transcription health
identity. Preserve `vexa.*` prompt names, Python module names, credential examples, and docstrings
that truthfully describe Vexa API compatibility.

- [ ] **Step 4: Verify package tests**

Run the focused tests, then each package's existing pytest lane. Expected: green with no schema or
route changes.

- [ ] **Step 5: Commit**

Stage only the named MCP/transcription paths, run `git diff --cached --check`, then:

```powershell
git commit -m "feat(services): expose Alloy.Meeting identity"
```

---

### Task 6: Produce an opt-in branded extension artifact

**Files:**
- Create: `clients/extension/scripts/branding.mjs`
- Create: `clients/extension/scripts/branding.test.mjs`
- Modify: `clients/extension/build.mjs`
- Modify: `clients/extension/package.json`
- Modify: `clients/extension/src/sidepanel.ts`
- Modify: `clients/extension/src/mic-permission.ts`
- Modify: `clients/extension/src/capture-liveness.ts`
- Modify: `clients/extension/src/background.ts`

**Interfaces:**
- Consumes: build-time `ALLOY_BRANDING`.
- Produces:
  - `isAlloyBrandingEnabled(raw)`
  - `productName(raw)`
  - `brandManifest(manifest, raw)`
  - `brandStaticHtml(html, raw)`
  - esbuild-defined `__ALLOY_PRODUCT_NAME__`

- [ ] **Step 1: Write artifact-transform red tests**

Use `node:test` to assert default/invalid values preserve a cloned manifest and HTML, while exact
`1` changes the manifest name/description/action title and visible HTML `Vexa` copy to
`Alloy.Meeting`. Assert technical filenames such as `vexa-pcm-worklet.js` are unchanged.

- [ ] **Step 2: Verify red**

Run:

```powershell
Set-Location clients/extension
npm ci --no-audit --no-fund
npm run test:branding
```

Expected: red because `scripts/branding.mjs` is absent.

- [ ] **Step 3: Implement build-owned transforms**

`build.mjs` resolves exact opt-in once, injects the selected product string through esbuild
`define`, transforms only the emitted manifest/static HTML, and leaves checked-in `manifest.json`
unchanged. Replace compiled user-message literals with `__ALLOY_PRODUCT_NAME__`; keep technical log
prefixes and `VexaBrowserUtils` unchanged.

- [ ] **Step 4: Verify both artifacts**

Run:

```powershell
npm run test
$env:ALLOY_BRANDING='0'; npm run build
$env:ALLOY_BRANDING='1'; npm run build
Remove-Item Env:ALLOY_BRANDING
```

After each build, inspect `dist/manifest.json`, `dist/sidepanel.html`, and
`dist/mic-permission.html`. Expected: Vexa for `0`, Alloy.Meeting for `1`; package tests green.

- [ ] **Step 5: Commit**

Stage only source/build/test files, never `dist/` or `node_modules/`, then:

```powershell
git diff --cached --check
git commit -m "feat(extension): build Alloy.Meeting identity on opt-in"
```

---

### Task 7: Document the switch and activate the complete local profile

**Files:**
- Modify: `docs/ALLOY-CUSTOMIZATIONS.md`
- Modify: `deploy/lite/README.md`
- Modify: `clients/terminal/README.md`
- Modify: `clients/extension/README.md`
- Create: `docs/changelog.d/alloy-meeting-productization.md`
- Local ignored config: `F:\vexa\.env`

**Interfaces:**
- Produces: one authoritative activation/rollback contract and one local operator profile.

- [ ] **Step 1: Add docs-contract checks where existing Lite tests inspect flags**

Extend `test_alloy_opt_in.py` or the nearest existing docs check to require the exact
`ALLOY_BRANDING` default/enabled/rollback wording and complete approved profile.

- [ ] **Step 2: Verify the docs check is red**

Run the ALLOY Lite opt-in test. Expected: missing branding documentation/profile row.

- [ ] **Step 3: Update documentation**

Document:

```env
ALLOY_BRANDING=1
ALLOY_STT_MAX_CONCURRENCY=1
ALLOY_STT_CHANNEL_BACKPRESSURE=1
ALLOY_STT_LANGUAGE_MODE=auto
ALLOY_STT_TELEMETRY=1
NEXT_PUBLIC_ALLOY_HIDE_EMPTY_ROOM_COUNT=1
ALLOY_SKIP_HF_CACHE_WARM=1
ALLOY_LITE_BUNDLED_PYTHON=1
```

State that `make lite-dev` explicitly owns provenance and
`ALLOY_STT_HEALTHCHECK=1` remains command-scoped. Explain why technical Vexa identifiers remain.

- [ ] **Step 4: Update the ignored local `.env` safely**

Preserve all existing lines and secrets. Add or replace only the eight non-secret profile keys
above. Verify without printing secrets:

```powershell
$names = @(
  'ALLOY_BRANDING',
  'ALLOY_STT_MAX_CONCURRENCY',
  'ALLOY_STT_CHANNEL_BACKPRESSURE',
  'ALLOY_STT_LANGUAGE_MODE',
  'ALLOY_STT_TELEMETRY',
  'NEXT_PUBLIC_ALLOY_HIDE_EMPTY_ROOM_COUNT',
  'ALLOY_SKIP_HF_CACHE_WARM',
  'ALLOY_LITE_BUNDLED_PYTHON'
)
$names | ForEach-Object {
  if (Select-String -LiteralPath 'F:\vexa\.env' -Pattern "^$([regex]::Escape($_))=") {
    "$_=SET"
  } else {
    "$_=MISSING"
  }
}
```

Expected: every key reports `SET`; no secret value is printed.

- [ ] **Step 5: Verify and commit tracked docs**

Run focused docs/Lite tests and `git diff --check`, then:

```powershell
git add -- docs/ALLOY-CUSTOMIZATIONS.md deploy/lite/README.md clients/terminal/README.md clients/extension/README.md docs/changelog.d/alloy-meeting-productization.md
git commit -m "docs: document Alloy.Meeting local profile"
```

---

### Task 8: Run automated gates and build the exact feature image

**Files:**
- No source edits unless a deterministic gate exposes a real defect; any fix starts a new red/green
  cycle and a focused commit.

**Interfaces:**
- Consumes: clean committed feature SHA and `F:\vexa\.env`.
- Produces: gate outputs, exact image/container provenance, front-door and STT-smoke evidence.

- [ ] **Step 1: Run focused checks**

Run:

```powershell
git status --short
git diff --check
pnpm --filter @vexa/terminal test
pnpm --filter @vexa/terminal build
node scripts/gates.mjs lite-makefile
```

Run MCP, transcription, and extension package tests in their native package environments.

- [ ] **Step 2: Run the full Linux gate**

```powershell
wsl.exe -d Ubuntu --cd /mnt/f/vexa/.worktrees/alloy-meeting-productization -- node scripts/gates.mjs all
```

Expected: exit 0 and every reported gate group green. One unexplained failure gets at most one
rerun; an identical second failure is investigated, not relabelled a flake.

- [ ] **Step 3: Record current runtime identities**

Record only non-secret data:

- app/PostgreSQL/MinIO/Whisper container IDs and image IDs;
- app image revision labels;
- sidecar volume/mount names;
- `make lite-status FORMAT=json`.

- [ ] **Step 4: Build and start the exact feature SHA**

From WSL:

```bash
make lite-dev ENV_FILE=/mnt/f/vexa/.env ALLOY_STT_HEALTHCHECK=1
make lite-status FORMAT=json
make -C deploy/lite test
make -C deploy/lite stt-smoke
```

Expected: `MATCH`, clean source, exact feature revision, healthy app, all front doors green, and
recognizable STT smoke output. PostgreSQL/MinIO/Whisper IDs and volumes remain stable unless a
recorded health incompatibility required replacement.

- [ ] **Step 5: Commit any evidence artifact required by existing project convention**

Do not edit fingerprinted source after the final image build. Put post-build raw evidence in the PR
observation bundle rather than making the runtime immediately stale.

---

### Task 9: Run the Alloy.Meeting Google Meet witness

**Files:**
- No code edits during the witness. A discovered defect returns to its owning task with a failing
  regression test.

**Interfaces:**
- Consumes: exact feature container and `https://meet.google.com/giq-hzmp-vnn`.
- Produces: corroborated UI/API/container evidence for user-visible value.

- [ ] **Step 1: Rehearse non-human legs**

Confirm:

- Terminal loads at `http://localhost:3001`;
- shell/auth/admin surfaces say Alloy.Meeting;
- `/api/alloy/stt/status` is registered and authenticated;
- footer shows STT telemetry, not `reset layout`;
- bot launch endpoint is reachable;
- model is warm.

- [ ] **Step 2: Send the bot and observe lifecycle**

Use the Terminal to send a bot to the supplied meeting. Record the API response, meeting/workload
identifier, and container log transition. Verify the requested bot name is `Alloy.Meeting`.

- [ ] **Step 3: Verify real transcript and pressure telemetry**

During recognizable speech, capture:

- the transcript text shown in Terminal;
- STT telemetry movement (`active`, `waiting`, `queued`, lag/RTF/health as applicable);
- matching backend snapshot and worker logs.

If admission or human speech is unavailable, mark only that row blocked; do not infer it from unit
or smoke tests.

- [ ] **Step 4: Stop and prove teardown**

Stop the bot from Terminal. Verify the workload reaches a terminal state, the meeting participant
leaves, telemetry returns to idle/healthy or expires, and no orphan bot process/container remains.

---

### Task 10: Push, PR, merge, update main, and rebuild final-main runtime

**Files:**
- Git/GitHub state only.

**Interfaces:**
- Consumes: clean verified feature branch and observation bundle.
- Produces: merged `origin/main`, updated local `main`, exact final-main app container, and cleaned
  feature refs/worktree.

- [ ] **Step 1: Pre-push audit**

Run:

```powershell
git status --short
git log --oneline main..HEAD
git merge-base --is-ancestor main HEAD
node scripts/gates.mjs all
```

Expected: clean tree, ancestry true, full gate green on current head.

- [ ] **Step 2: Push the feature branch**

```powershell
git push -u origin agent/alloy-meeting-productization-20260731
```

The configured pre-push gate must pass. No other remote is eligible.

- [ ] **Step 3: Create and merge the personal-fork PR**

Create a ready PR to `echestnov/vexa:main` with:

- exact head SHA;
- requirement-by-requirement evidence;
- explicit deployment/env deltas;
- live witness rows and any honestly unclaimed rows;
- no AI attribution.

Wait for GitHub checks, verify the PR base/head repository, then merge using the repository-supported
strategy. Do not write to `Vexa-ai/vexa`.

- [ ] **Step 4: Update primary local main**

In `F:\vexa`:

```powershell
git switch main
git pull --ff-only origin main
git status --short --branch
```

Expected: local `main` equals `origin/main`, clean.

- [ ] **Step 5: Rebuild/restart from the final merge SHA**

Run `make lite-dev ENV_FILE=/mnt/f/vexa/.env ALLOY_STT_HEALTHCHECK=1` from final local `main`, then:

```bash
make lite-status FORMAT=json
make -C deploy/lite test
```

Expected: `MATCH` against the final merge SHA and healthy front doors. Recheck visible
Alloy.Meeting branding and telemetry at localhost.

- [ ] **Step 6: Clean feature refs only after proof**

Verify the merged feature is an ancestor of `origin/main`, then remove the feature worktree and
delete local/remote feature branches. Do not delete images, volumes, or unrelated inherited remote
branches.

- [ ] **Step 7: Final completion audit**

Prove separately:

1. no dirty work or unfinished local branch remains;
2. local/remote personal `main` SHAs match and GitHub checks are green;
3. user-visible active surfaces and bot participant use Alloy.Meeting;
4. complete ALLOY profile is active;
5. only the exact-final-main app container is running for Lite;
6. full Linux gate, Lite smoke, provenance, and Google Meet evidence support their claimed
   altitudes;
7. known baseline palette defect is closed and no planned task remains unchecked.
