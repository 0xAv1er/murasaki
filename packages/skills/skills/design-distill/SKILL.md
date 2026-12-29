---
name: design-distill
description: "Stage 5 (Distill): After Human UAT passes, apply the Rule of Two/Three to promote reusable components, functional/perceptual patterns, and exemplars into the Design System, then finalize via murasaki_commit."
---

# design-distill: Design System Evolution & Milestone Commit

Use this skill ONLY after Human UAT has passed. Its job is to ensure every iteration leaves the Design System clearer and stronger—without polluting it with one-off noise.

## Workflow

### 1. Review What Emerged This Round
Inspect `murasaki_check_page` (`{ workspaceId }`, reading `delta.unregisteredComponents` and `delta.changedPages`), `murasaki_inspect` (`{ workspaceId, kind: "workspace" }`), and `murasaki_ds_query` (`{ workspaceId, ... }`) to list every candidate asset created or refined in this iteration:
- New or refined **Design Assets** under `design-systems/<dsId>/collections/<collectionId>/<assetId>/` — each asset lives in its own directory containing `asset.json` (fixed `DesignAssetSchema`: `usage.whenToUse` / `whenNotToUse` / `instead`, `props`, `slots`, `keyboard`, `a11y`, `motion`, `responsive`, `related`), `index.tsx` (self-contained reusable component source), and `preview.tsx` (embedded live specimen). Every `<collectionId>` directory must be explicitly declared in `ds.json#collections`.
  - **Component-library hygiene**: Put the actual reusable component code in `index.tsx` (using CSS tokens / `dark:` classes, never reaching back into `apps/` via `../../../apps/...`). In `preview.tsx`, render the component and its variants/states directly with a **transparent background**—never add an outer container background color, fake card box, or fixed `minHeight` canvas wrapper; the host stage owns centering, padding, and light/dark backdrop toggling.
- Refined **Design Principles** in `ds.json#principles` (`{ id, title, rule, avoid }`) and W3C DTCG variables in root `tokens.dtcg.json` (zero `.md` files in the Design System directory).

### 2. Filter by the Rule of Two/Three (*Design Systems*, Ch. 10.4.2)
- **Promote into the Design System**: Clearly general primitives, or local experiments that are now reused across 2+ pages/contexts (verify with the Change Test: *"If I change A, should B change too?"*).
- **Keep as a Small-Scale Experiment**: First-time, single-page custom visuals—record a brief note in `shared-language/experiments.json` instead of prematurely generalizing.

### 3. Confirm & Write Directly (Gate 4)
- Present the concise distillation list to the user (using `murasaki_ask_user` with `{ workspaceId }` when there are multiple candidates to pick from).
- Write the user-confirmed assets directly into `design-systems/<dsId>/` inside the workspace, run `murasaki_ds_validate` (`{ workspaceId }`) to confirm zero schema/path/alias issues, and clean up any temporary comparison frames if no longer needed.

### 4. Finalize via `murasaki_commit` & Optional `murasaki_ds_publish` (Mandatory Inline Confirmation)
- Call `murasaki_commit` with structured fields:
  - `workspaceId`: active workspace id
  - `type`: `page` | `system` | `polish` | `refactor` | `milestone`
  - `title`: crisp, human-readable title in the user's language
  - `summary`: concise Markdown release notes (prefer short `- ...` bullet list explaining what was added, refined, or distilled; rendered natively in the Timeline)
  - `pages`: affected page names
  - `systemUpdates`: promoted components, patterns, or perceptual rules
- For local Design Systems ready to share across workspaces, publish an immutable SemVer release to the global Registry via `murasaki_ds_publish`:
  - `{ workspaceId, dsId?, bump, title?, notes? }` where `bump` is `patch` | `minor` | `major`; omit `dsId` when the workspace has exactly one local Design System (or pass it explicitly when multiple exist); `title` and `notes` default to a deterministic snapshot diff summary.
  - Publishing is decoupled from daily `murasaki_commit`.
- Both `murasaki_commit` and `murasaki_ds_publish` always open an inline confirmation card. If the user cancels, stop and ask what they would like to adjust.

## Workspace Contract

- All Murasaki MCP tools take `{ workspaceId }` as the workspace key.
- **HARD RULE**: Split every distinct screen/page into its own TSX file under `apps/<appId>/src/pages/`, registered as an individual frame in `canvas.json` and connected via `@murasaki/runtime` (`Link` / `useRouter`); never simulate multi-page navigation inside one frame with `useState`.
- **First-Round Naming**: On the first build round of a newly created workspace, refine `workspace.json#name` into a concise 4–14 character formal title in the same step you first edit the workspace.
