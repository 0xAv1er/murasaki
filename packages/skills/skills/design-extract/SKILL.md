---
name: design-extract
description: "Extract W3C DTCG Tokens, Perceptual Patterns, pure-UI Functional Components, Business Patterns, and Exemplars from an existing Production Repo into a Murasaki DesignSystem."
---

# design-extract: Production Repo Cold-Start Extraction

Use this skill when onboarding an existing product codebase into a clean, decoupled Murasaki DesignSystem.

## Core Rules

- **Strict UI decoupling**: Never import backend APIs, auth guards, routers, or global business stores into Murasaki previews. Strip business side effects and author pure-UI React components driven solely by deterministic mock props.
- **Single unified workspace root**: Write extracted Design System files directly inside `design-systems/<dsId>/` using the canonical zero-Markdown layout: `ds.json` (metadata + `principles` + declared `collections`), root `tokens.dtcg.json`, and directory-scoped assets `collections/<collectionId>/<assetId>/{asset.json, index.tsx, preview.tsx}`. Never run raw `git` commands; call `murasaki_ds_validate` after edits and `murasaki_commit` with `{ workspaceId }` (with inline human approval) after UAT.
- **Separate facts from conventions**: Clearly distinguish verifiable upstream tokens/behaviors from local design conventions.

## Workflow

1. **Extract Design Principles & Redlines**:
   - Inspect layout shells, typography hierarchy, color proportions, focus rules, motion feel, and copy tone in the Production Repo.
   - Record concise structured principles (`{ id, title, rule, avoid }`) directly in `ds.json#principles` (no `foundation/` directory and no `.md` files).
2. **Extract 3-Tier W3C DTCG Tokens**:
   - Scan CSS variables, Tailwind configs, and UI library overrides into root `tokens.dtcg.json` (`primitive` -> `semantic` -> `component`) with valid `{a.b.c}` aliases.
3. **Extract Pure-UI Collection Assets**:
   - Declare collections in `ds.json#collections` and create each asset in its own directory `collections/<collectionId>/<assetId>/` with `asset.json`, `index.tsx`, and `preview.tsx`.
   - **Self-contained source & transparent specimen**: Author the standalone pure-UI component in `index.tsx` driven by CSS tokens and `dark:` classes (never importing back from `apps/` or hardcoding a static JS theme object). Keep `preview.tsx` **background-free and transparent**—showcase component variants/states directly without wrapping them in an opaque canvas/card backdrop or fixed `minHeight` shell, because the host preview stage already owns centering, padding, and light/dark background toggling.
   - Run `murasaki_ds_validate` (`{ workspaceId }`) to verify all tokens, collections, schemas, and files.
4. **Capture 2–3 Exemplars & Verify**:
   - Build 2–3 representative reference screens and verify live rendering via `murasaki_check_page` (`{ workspaceId }`) and `preview_screenshot` (`{ workspaceId, ... }`).
   - Present the result and **MANDATORY STOP for Human UAT** — end your turn and wait for the user to inspect the Canvas and explicitly approve.
   - **NEVER call `murasaki_commit` before explicit user UAT approval.** After approval, finalize via `murasaki_commit` (`{ workspaceId }`) with its inline human confirmation.

## Workspace Contract

- All Murasaki MCP tools take `{ workspaceId }` as the workspace key.
- **HARD RULE**: Split every distinct screen/page into its own TSX file under `apps/<appId>/src/pages/`, registered as an individual frame in `canvas.json` and connected via `@murasaki/runtime` (`Link` / `useRouter`); never simulate multi-page navigation inside one frame with `useState`.
- **First-Round Naming**: On the first build round of a newly created workspace, refine `workspace.json#name` into a concise 4–14 character formal title in the same step you first edit the workspace.
