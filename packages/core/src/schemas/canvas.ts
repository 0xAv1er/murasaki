import { z } from "zod";

export const TargetPlatformSchema = z.enum([
  "macos-desktop",
  "win11-desktop",
  "ubuntu-desktop",
  "web-desktop",
  "ios-mobile",
  "ipados-tablet",
  "android-mobile",
  "harmony-mobile",
  "watchos",
  "responsive",
]);

export type TargetPlatform = z.infer<typeof TargetPlatformSchema>;

export const FrameShellSchema = z.enum([
  "macos-window",
  "macos-inset",
  "win11",
  "ubuntu",
  "ios-iphone",
  "ipados",
  "android",
  "harmony",
  "watchos",
  "web-safari",
  "none",
]);

export type FrameShell = z.infer<typeof FrameShellSchema>;

export const CanvasPageKindSchema = z.enum(["page", "ds-language", "ds-collection"]);

export type CanvasPageKind = z.infer<typeof CanvasPageKindSchema>;

export const CanvasPageSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  /** Optional parent page/group id for 2-3 level Cascader / tree navigation. */
  parentId: z.string().min(1).optional(),
  /** Optional page-tree group header; omitted means a flat level-1 page entry. */
  group: z.string().min(1).optional(),
  kind: CanvasPageKindSchema.optional(),
  /** Optional owning App id; omitted means a cross-app flow page. */
  appId: z.string().min(1).optional(),
  /** Optional DesignSystem collection id when kind is "ds-collection". */
  collectionId: z.string().min(1).optional(),
});

export type CanvasPage = z.infer<typeof CanvasPageSchema>;

/**
 * A Canvas frame directly maps a workspace React module (`file` + optional `export`)
 * and its input `props` (UI = f(props)) to a spatial artboard on the infinite canvas.
 */
export const CanvasFrameSchema = z.object({
  page: z.string().min(1),
  title: z.string().min(1),
  /** Optional owning App id; defaults to its parent page's appId, explicit on cross-app pages. */
  appId: z.string().min(1).optional(),
  stateTag: z.string().min(1).optional(),
  /** Optional platform shell chrome rendered by the host frame wrapper (zero contamination of app code). */
  shell: FrameShellSchema.optional(),
  file: z.string().min(1),
  export: z.string().min(1).optional(),
  props: z.record(z.string(), z.unknown()).optional(),
  x: z.number(),
  y: z.number(),
  w: z.number().positive(),
  h: z.number().positive(),
});

export type CanvasFrame = z.infer<typeof CanvasFrameSchema>;

export const CanvasGroupKindSchema = z.enum(["flow", "states", "variants", "responsive", "verify"]);

export type CanvasGroupKind = z.infer<typeof CanvasGroupKindSchema>;

export const CanvasGroupSchema = z.object({
  page: z.string().min(1),
  title: z.string().min(1),
  kind: CanvasGroupKindSchema.default("flow"),
  frames: z.array(z.string().min(1)),
  choose: z.boolean().optional(),
  recommend: z.string().min(1).optional(),
});

export type CanvasGroup = z.infer<typeof CanvasGroupSchema>;

export const CanvasEdgeSchema = z.object({
  id: z.string().min(1),
  page: z.string().min(1),
  from: z.string().min(1),
  to: z.string().min(1),
  label: z.string().optional(),
});

export type CanvasEdge = z.infer<typeof CanvasEdgeSchema>;

export const CanvasNoteSchema = z.object({
  page: z.string().min(1),
  kind: z.enum(["title", "sticky"]).default("sticky"),
  x: z.number(),
  y: z.number(),
  w: z.number().positive().optional(),
  text: z.string(),
  color: z.string().optional(),
});

export type CanvasNote = z.infer<typeof CanvasNoteSchema>;

function normalizeCanvasDocumentInput(raw: unknown): unknown {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw;
  const doc = raw as Record<string, unknown>;
  const frames =
    doc.frames && typeof doc.frames === "object" && !Array.isArray(doc.frames)
      ? (doc.frames as Record<string, Record<string, unknown>>)
      : {};
  const pages = Array.isArray(doc.pages) ? (doc.pages as Array<Record<string, unknown>>) : [];
  const defaultPageId =
    (typeof doc.activePage === "string" && doc.activePage.trim()) ||
    (typeof pages[0]?.id === "string" && pages[0].id.trim()) ||
    undefined;

  const groupPageFromPages = new Map<string, string>();
  for (const p of pages) {
    const pid = typeof p?.id === "string" ? p.id.trim() : "";
    if (!pid || !Array.isArray(p?.groups)) continue;
    for (const gid of p.groups) {
      if (typeof gid === "string" && gid.trim() && !groupPageFromPages.has(gid)) {
        groupPageFromPages.set(gid, pid);
      }
    }
  }

  let nextGroups = doc.groups;
  if (doc.groups && typeof doc.groups === "object" && !Array.isArray(doc.groups)) {
    const rawGroups = doc.groups as Record<string, unknown>;
    const patched: Record<string, unknown> = {};
    for (const [gid, gVal] of Object.entries(rawGroups)) {
      if (!gVal || typeof gVal !== "object" || Array.isArray(gVal)) {
        patched[gid] = gVal;
        continue;
      }
      const g = gVal as Record<string, unknown>;
      if (typeof g.page === "string" && g.page.trim()) {
        patched[gid] = g;
        continue;
      }
      const memberFrames = Array.isArray(g.frames) ? g.frames : [];
      let inferredPage = groupPageFromPages.get(gid);
      if (!inferredPage) {
        for (const fid of memberFrames) {
          const fp = typeof fid === "string" ? frames[fid]?.page : undefined;
          if (typeof fp === "string" && fp.trim()) {
            inferredPage = fp.trim();
            break;
          }
        }
      }
      inferredPage = inferredPage ?? defaultPageId;
      patched[gid] = inferredPage ? { ...g, page: inferredPage } : g;
    }
    nextGroups = patched;
  }

  let nextEdges = doc.edges;
  if (Array.isArray(doc.edges)) {
    nextEdges = doc.edges.map((eVal) => {
      if (!eVal || typeof eVal !== "object" || Array.isArray(eVal)) return eVal;
      const e = eVal as Record<string, unknown>;
      if (typeof e.page === "string" && e.page.trim()) return e;
      const fromPage = typeof e.from === "string" ? frames[e.from]?.page : undefined;
      const toPage = typeof e.to === "string" ? frames[e.to]?.page : undefined;
      const inferred =
        (typeof fromPage === "string" && fromPage.trim()) ||
        (typeof toPage === "string" && toPage.trim()) ||
        defaultPageId;
      return inferred ? { ...e, page: inferred } : e;
    });
  }

  return { ...doc, groups: nextGroups, edges: nextEdges };
}

const CanvasDocumentRawSchema = z.object({
  schemaVersion: z.literal("1").default("1"),
  activePage: z.string().min(1).optional(),
  pages: z.array(CanvasPageSchema).default([]),
  groups: z.record(z.string(), CanvasGroupSchema).default({}),
  frames: z.record(z.string(), CanvasFrameSchema).default({}),
  edges: z.array(CanvasEdgeSchema).default([]),
  notes: z.record(z.string(), CanvasNoteSchema).default({}),
});

export const CanvasDocumentSchema = z.preprocess(
  normalizeCanvasDocumentInput,
  CanvasDocumentRawSchema,
);

export type CanvasDocument = z.infer<typeof CanvasDocumentSchema>;

export interface DiscoveredModule {
  file: string;
  label: string;
  appId?: string;
  exports: string[];
  hasDefault: boolean;
}
