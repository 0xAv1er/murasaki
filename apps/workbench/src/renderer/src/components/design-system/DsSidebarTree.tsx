import {
  ChevronRightIcon,
  ComponentIcon,
  PaletteIcon,
  RulerIcon,
  SearchIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TypeIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { DsLanguageTabSection, DsViewTarget } from "@/store/workbench-store";
import type {
  DesignCollection,
  DesignSystemSourceMeta,
  ResolvedDesignAssetItem,
} from "../../../../shared/ipc-types";

interface DsSidebarTreeProps {
  sources: DesignSystemSourceMeta[];
  sourceFilter: "merged" | string;
  onSourceFilterChange: (next: "merged" | string) => void;
  collections: DesignCollection[];
  assets: ResolvedDesignAssetItem[];
  activeView: DsViewTarget;
  onSelectView: (next: DsViewTarget) => void;
  principleCount: number;
  tokenCounts: Record<Exclude<DsLanguageTabSection, "principles">, number>;
}

const LANGUAGE_ITEMS: Array<{
  section: DsLanguageTabSection;
  label: string;
  icon: typeof PaletteIcon;
}> = [
  { section: "principles", label: "设计原则", icon: ShieldCheckIcon },
  { section: "colors", label: "色彩", icon: PaletteIcon },
  { section: "typography", label: "排版与图标", icon: TypeIcon },
  { section: "spacing", label: "间距与形态", icon: RulerIcon },
  { section: "motion", label: "动效与交互", icon: SparklesIcon },
];

export function DsSidebarTree({
  sources,
  sourceFilter,
  onSourceFilterChange,
  collections,
  assets,
  activeView,
  onSelectView,
  principleCount,
  tokenCounts,
}: DsSidebarTreeProps) {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const q = query.trim().toLowerCase();

  const filteredAssets = useMemo(() => {
    return assets.filter((asset) => {
      if (sourceFilter !== "merged" && asset.sourceId !== sourceFilter) return false;
      if (!q) return true;
      return (
        asset.name.toLowerCase().includes(q) ||
        asset.id.toLowerCase().includes(q) ||
        asset.description.toLowerCase().includes(q) ||
        Boolean(asset.category?.toLowerCase().includes(q))
      );
    });
  }, [assets, sourceFilter, q]);

  const groupedCollections = useMemo(() => {
    const byCol = new Map<string, ResolvedDesignAssetItem[]>();
    for (const col of collections) {
      byCol.set(col.id, []);
    }
    for (const asset of filteredAssets) {
      const list = byCol.get(asset.collectionId) ?? [];
      list.push(asset);
      byCol.set(asset.collectionId, list);
    }
    const ordered: Array<{ id: string; name: string; items: ResolvedDesignAssetItem[] }> = [];
    for (const col of collections) {
      ordered.push({ id: col.id, name: col.name, items: byCol.get(col.id) ?? [] });
    }
    for (const [colId, items] of byCol.entries()) {
      if (!collections.some((c) => c.id === colId)) {
        ordered.push({ id: colId, name: colId, items });
      }
    }
    return ordered.filter((g) => !q || g.items.length > 0);
  }, [collections, filteredAssets, q]);

  const toggleCollection = (colId: string) => {
    setExpanded((prev) => ({ ...prev, [colId]: !(prev[colId] ?? true) }));
  };

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-border/70 bg-background">
      <div className="flex flex-col gap-2 border-b border-border/60 p-3">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索组件、模式、资产…"
            className="h-8 bg-muted/40 pl-8 text-xs shadow-none focus-visible:border-foreground/50 focus-visible:ring-0"
          />
        </div>

        {sources.length > 1 && (
          <select
            aria-label="设计体系来源筛选"
            value={sourceFilter}
            onChange={(e) => onSourceFilterChange(e.target.value)}
            className="h-7 w-full rounded-md border border-border/70 bg-background px-2 text-xs text-foreground outline-none focus:border-foreground/50"
          >
            <option value="merged">合并生效视图（全部来源）</option>
            {sources.map((src) => (
              <option key={src.id} value={src.id}>
                {src.label} ({src.kind === "local" ? "本地" : `v${src.version ?? ""}`})
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
        <div className="mb-3">
          <div className="px-2 py-1 text-[11px] font-medium tracking-wide text-muted-foreground">
            设计语言
          </div>
          <div className="flex flex-col gap-0.5">
            {LANGUAGE_ITEMS.map(({ section, label, icon: Icon }) => {
              const active = activeView.kind === "language" && activeView.section === section;
              const count = section === "principles" ? principleCount : tokenCounts[section];
              return (
                <button
                  key={section}
                  type="button"
                  onClick={() => onSelectView({ kind: "language", section })}
                  className={cn(
                    "flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-[12.5px] transition-colors",
                    active
                      ? "bg-accent font-medium text-foreground"
                      : "text-foreground/80 hover:bg-accent/50 hover:text-foreground",
                  )}
                >
                  <Icon className="size-3.5 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate">{label}</span>
                  <span className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-border/60 pt-2.5">
          <div className="px-2 py-1 text-[11px] font-medium tracking-wide text-muted-foreground">
            资产集合
          </div>
          <div className="flex flex-col gap-1">
            {groupedCollections.map((col) => {
              const isOpen = q ? true : (expanded[col.id] ?? true);
              return (
                <div key={col.id} className="flex flex-col gap-0.5">
                  <button
                    type="button"
                    onClick={() => toggleCollection(col.id)}
                    className="flex h-7 w-full items-center gap-1.5 rounded-md px-2 text-left text-[12px] font-medium text-muted-foreground transition-colors hover:bg-accent/50 hover:text-foreground"
                  >
                    <ChevronRightIcon
                      className={cn("size-3 shrink-0 transition-transform", isOpen && "rotate-90")}
                    />
                    <ComponentIcon className="size-3 shrink-0 opacity-70" />
                    <span className="min-w-0 flex-1 truncate">{col.name}</span>
                    <span className="font-mono text-[10.5px] opacity-75 tabular-nums">
                      {col.items.length}
                    </span>
                  </button>

                  {isOpen && col.items.length > 0 && (
                    <div className="ml-3.5 flex flex-col gap-0.5 border-l border-border/60 pl-2">
                      {col.items.map((asset) => {
                        const active =
                          activeView.kind === "asset" &&
                          activeView.sourceId === asset.sourceId &&
                          activeView.collectionId === asset.collectionId &&
                          activeView.assetId === asset.id;
                        return (
                          <button
                            key={`${asset.sourceId}:${asset.collectionId}:${asset.id}`}
                            type="button"
                            onClick={() =>
                              onSelectView({
                                kind: "asset",
                                sourceId: asset.sourceId,
                                collectionId: asset.collectionId,
                                assetId: asset.id,
                              })
                            }
                            className={cn(
                              "flex h-7 w-full items-center gap-2 rounded-md px-2 text-left text-[12px] transition-colors",
                              active
                                ? "bg-accent font-medium text-foreground"
                                : "text-foreground/80 hover:bg-accent/50 hover:text-foreground",
                            )}
                          >
                            <span className="min-w-0 flex-1 truncate">{asset.name}</span>
                            {asset.sourceKind === "local" && sources.length > 1 && (
                              <span className="shrink-0 rounded bg-muted px-1 py-0.5 font-mono text-[9.5px] text-muted-foreground">
                                local
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {isOpen && col.items.length === 0 && !q && (
                    <div className="ml-5 px-2 py-1 text-[11px] text-muted-foreground/60">
                      暂无资产
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </aside>
  );
}
