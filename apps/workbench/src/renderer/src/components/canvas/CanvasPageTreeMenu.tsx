import {
  CheckIcon,
  ChevronRightIcon,
  ChevronsUpDownIcon,
  LayersIcon,
  SearchIcon,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { AppConfig } from "../../../../shared/ipc-types";
import {
  type CanvasTreePageItem,
  groupCanvasTreePages,
} from "./canvas-page-tree-model";

export type { CanvasTreeChildItem, CanvasTreePageItem } from "./canvas-page-tree-model";

interface CanvasPageTreeMenuProps {
  pages: CanvasTreePageItem[];
  apps?: AppConfig[];
  currentPageId: string | null;
  onSelectPage: (pageId: string) => void;
  onMenuOpenChange?: (open: boolean) => void;
  fallbackLabel?: string;
}

export function CanvasPageTreeMenu({
  pages,
  apps = [],
  currentPageId,
  onSelectPage,
  onMenuOpenChange,
  fallbackLabel = "概览",
}: CanvasPageTreeMenuProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  const regularPages = useMemo(() => pages.filter((p) => !p.kind || p.kind === "page"), [pages]);

  const hasAnyChildren = useMemo(() => pages.some((p) => (p.children?.length ?? 0) > 0), [pages]);

  const q = query.trim().toLowerCase();
  const matchesQuery = useCallback(
    (p: CanvasTreePageItem) =>
      !q ||
      p.name.toLowerCase().includes(q) ||
      Boolean(p.subtitle?.toLowerCase().includes(q)) ||
      Boolean(p.sourceLabel?.toLowerCase().includes(q)) ||
      Boolean(p.dsName?.toLowerCase().includes(q)) ||
      Boolean(p.group?.toLowerCase().includes(q)),
    [q],
  );

  const filteredRegular = useMemo(() => {
    if (!q) return regularPages;
    const result: CanvasTreePageItem[] = [];
    for (const page of regularPages) {
      const pageMatches = matchesQuery(page);
      if (page.children && page.children.length > 0) {
        if (pageMatches) {
          result.push(page);
        } else {
          const matchingChildren = page.children.filter(
            (child) =>
              child.name.toLowerCase().includes(q) ||
              Boolean(child.subtitle?.toLowerCase().includes(q)),
          );
          if (matchingChildren.length > 0) {
            result.push({ ...page, children: matchingChildren });
          }
        }
      } else if (pageMatches) {
        result.push(page);
      }
    }
    return result;
  }, [regularPages, q, matchesQuery]);

  // Group pages by App only when there are multiple Apps (auto-flatten for <= 1 App)
  const useMultiAppGrouping = apps.length > 1;
  const { crossAppPages, appPageGroups } = useMemo(() => {
    if (!useMultiAppGrouping) {
      return {
        crossAppPages: filteredRegular,
        appPageGroups: [] as Array<{ app: AppConfig; pages: CanvasTreePageItem[] }>,
      };
    }
    const knownAppIds = new Set(apps.map((a) => a.id));
    const cross: CanvasTreePageItem[] = [];
    const byApp = new Map<string, CanvasTreePageItem[]>();
    for (const app of apps) {
      byApp.set(app.id, []);
    }
    for (const page of filteredRegular) {
      if (page.appId && knownAppIds.has(page.appId)) {
        byApp.get(page.appId)?.push(page);
      } else {
        cross.push(page);
      }
    }
    return {
      crossAppPages: cross,
      appPageGroups: apps
        .map((app) => ({ app, pages: byApp.get(app.id) ?? [] }))
        .filter((g) => !q || g.pages.length > 0),
    };
  }, [useMultiAppGrouping, apps, filteredRegular, q]);

  const activeSelection = useMemo(() => {
    if (currentPageId) {
      const direct = regularPages.find((p) => p.id === currentPageId);
      if (direct) {
        return {
          id: direct.id,
          label: direct.name,
        };
      }
      for (const page of regularPages) {
        const child = page.children?.find((c) => c.id === currentPageId);
        if (child) {
          return {
            id: child.id,
            label: child.name,
          };
        }
      }
    }
    const first = regularPages[0];
    if (!first) {
      return { id: null, label: fallbackLabel };
    }
    return {
      id: first.id,
      label: first.name,
    };
  }, [regularPages, currentPageId, fallbackLabel]);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) setQuery("");
    onMenuOpenChange?.(next);
  };

  const handlePick = (pageId: string) => {
    onSelectPage(pageId);
    handleOpenChange(false);
  };

  const toggleGroup = (groupId: string, defaultExpanded = false) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [groupId]: !(prev[groupId] ?? defaultExpanded),
    }));
  };

  const renderPageNode = (page: CanvasTreePageItem) => {
    if (page.children && page.children.length > 0) {
      const groupId = `page:${page.id}`;
      const expanded = expandedGroups[groupId] ?? true;
      const isOpen = expanded || Boolean(q);
      return (
        <div key={page.id} className="flex flex-col gap-0.5">
          <button
            type="button"
            onClick={() => toggleGroup(groupId, true)}
            className="flex h-7 w-full items-center gap-1.5 rounded-md px-2 text-left text-[12px] font-medium text-muted-foreground transition-colors hover:bg-accent/50 hover:text-foreground"
          >
            <ChevronRightIcon
              className={cn("size-3 shrink-0 transition-transform", isOpen && "rotate-90")}
            />
            <span className="min-w-0 flex-1 truncate">{page.name}</span>
            <span className="font-mono text-[10.5px] opacity-75 tabular-nums">
              {page.children.length}
            </span>
          </button>
          {isOpen && (
            <div className="ml-3.5 flex flex-col gap-0.5 border-l border-border/60 pl-2">
              {page.children.map((child) => {
                const active = child.id === activeSelection.id;
                return (
                  <button
                    key={child.id}
                    type="button"
                    onClick={() => handlePick(child.id)}
                    className={cn(
                      "flex h-7 w-full items-center gap-2 rounded-md px-2 text-left text-[12px] transition-colors",
                      active
                        ? "bg-accent font-medium text-foreground"
                        : "text-foreground/85 hover:bg-accent/60 hover:text-foreground",
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate">{child.name}</span>
                    {active && <CheckIcon className="size-3 shrink-0 text-foreground" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      );
    }
    const active = page.id === activeSelection.id;
    return (
      <button
        key={page.id}
        type="button"
        onClick={() => handlePick(page.id)}
        className={cn(
          "flex h-7.5 w-full items-center gap-2 rounded-md px-2 text-left text-[12.5px] transition-colors",
          active
            ? "bg-accent font-medium text-foreground"
            : "text-foreground/85 hover:bg-accent/60 hover:text-foreground",
        )}
      >
        <span className="min-w-0 flex-1 truncate">{page.name}</span>
        {typeof page.frameCount === "number" && page.frameCount > 0 && (
          <span className="font-mono text-[10.5px] text-muted-foreground/75 tabular-nums">
            {page.frameCount}
          </span>
        )}
        {active && <CheckIcon className="size-3.5 shrink-0 text-foreground" />}
      </button>
    );
  };

  const renderRegularPageNodes = (nodesSource: CanvasTreePageItem[]) =>
    groupCanvasTreePages(nodesSource).map((node) => {
      if (node.type === "page") return renderPageNode(node.page);
      const groupId = `page-group:${node.name}`;
      const expanded = expandedGroups[groupId] ?? false;
      const isOpen = (expanded || Boolean(q)) && node.pages.length > 0;
      return (
        <div
          key={`page-group:${node.name}`}
          data-page-group={node.name}
          className="flex flex-col gap-0.5"
        >
          <button
            type="button"
            onClick={() => toggleGroup(groupId)}
            className="flex h-7 w-full items-center gap-1.5 rounded-md px-2 text-left text-[12px] font-medium text-muted-foreground transition-colors hover:bg-accent/50 hover:text-foreground"
          >
            <ChevronRightIcon
              className={cn("size-3 shrink-0 transition-transform", isOpen && "rotate-90")}
            />
            <span className="min-w-0 flex-1 truncate">{node.name}</span>
            <span className="font-mono text-[10.5px] opacity-75 tabular-nums">
              {node.pages.length}
            </span>
          </button>
          {isOpen && (
            <div className="ml-3.5 flex flex-col gap-0.5 border-l border-border/60 pl-2">
              {node.pages.map((page) => renderPageNode(page))}
            </div>
          )}
        </div>
      );
    });

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-canvas-page-tree-trigger
          className="flex h-7 items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium text-foreground transition-colors hover:bg-accent"
        >
          <LayersIcon className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="max-w-56 truncate">{activeSelection.label}</span>
          <ChevronsUpDownIcon className="size-3 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        alignOffset={-8}
        sideOffset={12}
        data-canvas-chrome
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="w-72 overflow-hidden p-0"
        onCloseAutoFocus={(e) => e.preventDefault()}
      >
        {(regularPages.length > 6 || hasAnyChildren) && (
          <div className="border-b border-border/60 p-2">
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索页面…"
                className="h-7 bg-muted/40 pl-8 text-xs shadow-none"
              />
            </div>
          </div>
        )}

        <div className="max-h-[480px] overflow-y-auto overscroll-contain">
          <div className="flex flex-col gap-1 p-1.5">
            {/* Level 1 Group: Business Pages */}
            {filteredRegular.length > 0 && (
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium text-muted-foreground">
                  <LayersIcon className="size-3 shrink-0" />
                  <span>页面 ({filteredRegular.length})</span>
                </div>

                {!useMultiAppGrouping ? (
                  renderRegularPageNodes(filteredRegular)
                ) : (
                  <>
                    {renderRegularPageNodes(crossAppPages)}
                    {appPageGroups.map(({ app, pages: appPages }) => {
                      const groupId = `app:${app.id}`;
                      const expanded = expandedGroups[groupId] ?? true;
                      const isOpen = (expanded || Boolean(q)) && appPages.length > 0;
                      return (
                        <div key={app.id} className="flex flex-col gap-0.5">
                          <button
                            type="button"
                            disabled={appPages.length === 0}
                            onClick={() => toggleGroup(groupId, true)}
                            className={cn(
                              "flex h-7 w-full items-center gap-1.5 rounded-md px-2 text-left text-[12px] font-medium transition-colors",
                              appPages.length > 0
                                ? "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                                : "cursor-default text-muted-foreground/50",
                            )}
                          >
                            <ChevronRightIcon
                              className={cn(
                                "size-3 shrink-0 transition-transform",
                                isOpen && "rotate-90",
                                appPages.length === 0 && "opacity-40",
                              )}
                            />
                            <span className="min-w-0 flex-1 truncate">{app.name}</span>
                            <span className="font-mono text-[10.5px] opacity-75 tabular-nums">
                              {appPages.length}
                            </span>
                          </button>
                          {isOpen && (
                            <div className="ml-3.5 flex flex-col gap-0.5 border-l border-border/60 pl-2">
                              {renderRegularPageNodes(appPages)}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            )}

            {filteredRegular.length === 0 && (
              <div className="px-3 py-6 text-center text-xs text-muted-foreground">
                没有匹配的页面
              </div>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
