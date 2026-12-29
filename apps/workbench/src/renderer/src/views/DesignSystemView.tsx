import { BookOpenIcon } from "lucide-react";
import { useCallback, useMemo } from "react";
import { DsAssetStage } from "@/components/design-system/DsAssetStage";
import { DsLanguageStage, type FlatTokenRow } from "@/components/design-system/DsLanguageStage";
import { DsSidebarTree } from "@/components/design-system/DsSidebarTree";
import { type DsLanguageTabSection, useWorkbenchStore } from "@/store/workbench-store";

type TokenLanguageBucket = Exclude<DsLanguageTabSection, "principles">;

function classifyTokenBucket(type: string, path: string): TokenLanguageBucket {
  if (type === "color" || type === "gradient") return "colors";
  if (type === "fontFamily" || type === "fontWeight" || type === "typography") return "typography";
  if (type === "duration" || type === "cubicBezier" || type === "transition") return "motion";
  const lower = path.toLowerCase();
  if (
    lower.includes("color") ||
    lower.includes("bg") ||
    lower.includes("surface") ||
    lower.includes("ink")
  ) {
    return "colors";
  }
  if (lower.includes("font") || lower.includes("text") || lower.includes("typo")) {
    return "typography";
  }
  if (lower.includes("motion") || lower.includes("ease") || lower.includes("duration")) {
    return "motion";
  }
  return "spacing";
}

function classifyTier(tokenPath: string): FlatTokenRow["tier"] {
  if (tokenPath.startsWith("primitive.")) return "primitive";
  if (tokenPath.startsWith("semantic.")) return "semantic";
  if (tokenPath.startsWith("component.")) return "component";
  return "other";
}

function flattenTokenTree(
  tree: Record<string, unknown>,
  prefix = "",
): Array<{ path: string; type: string; rawValue: string; description?: string }> {
  const out: Array<{ path: string; type: string; rawValue: string; description?: string }> = [];
  for (const [key, value] of Object.entries(tree)) {
    if (
      key.startsWith("$") ||
      typeof value !== "object" ||
      value === null ||
      Array.isArray(value)
    ) {
      continue;
    }
    const record = value as Record<string, unknown>;
    const nextPath = prefix ? `${prefix}.${key}` : key;
    if ("$value" in record) {
      const rawValue =
        typeof record.$value === "string" ? record.$value : JSON.stringify(record.$value);
      out.push({
        path: nextPath,
        type: typeof record.$type === "string" ? record.$type : "other",
        rawValue,
        description: typeof record.$description === "string" ? record.$description : undefined,
      });
    } else {
      out.push(...flattenTokenTree(record, nextPath));
    }
  }
  return out;
}

function resolveAliasValue(raw: string, byPath: Map<string, string>, depth = 0): string {
  if (depth > 8) return raw;
  return raw.replace(/\{([a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)*)\}/g, (match, ref: string) => {
    const target = byPath.get(ref);
    if (!target) return match;
    return resolveAliasValue(target, byPath, depth + 1);
  });
}

export function DesignSystemView() {
  const {
    activeWorkspaceId,
    workspaceResolvedDs,
    dsActiveView,
    dsSourceFilter,
    servers,
    setDsActiveView,
    setDsSourceFilter,
    setSidebarOpen,
    dispatchAgentAction,
  } = useWorkbenchStore();

  const activeServer = useMemo(
    () =>
      servers.find(
        (s) => s.alive && s.kind === "workspace" && s.workspaceId === activeWorkspaceId,
      ) ?? null,
    [servers, activeWorkspaceId],
  );

  const sources = workspaceResolvedDs?.sources ?? [];
  const collections = workspaceResolvedDs?.collections ?? [];
  const assets = workspaceResolvedDs?.assets ?? [];
  const tokenSources = workspaceResolvedDs?.tokenSources ?? {};

  const filteredPrinciples = useMemo(() => {
    const all = workspaceResolvedDs?.principles ?? [];
    if (dsSourceFilter === "merged") return all;
    return all.filter((p) => p.sourceId === dsSourceFilter);
  }, [workspaceResolvedDs?.principles, dsSourceFilter]);

  const allFlatTokens = useMemo<FlatTokenRow[]>(() => {
    const rawTree = (workspaceResolvedDs?.snapshot.tokens ?? {}) as Record<string, unknown>;
    const leaves = flattenTokenTree(rawTree);
    const byPath = new Map(leaves.map((l) => [l.path, l.rawValue]));
    return leaves
      .map((leaf) => ({
        path: leaf.path,
        tier: classifyTier(leaf.path),
        type: leaf.type,
        rawValue: leaf.rawValue,
        resolvedValue: resolveAliasValue(leaf.rawValue, byPath),
        description: leaf.description,
        source: tokenSources[leaf.path],
      }))
      .filter((row) => {
        if (dsSourceFilter === "merged") return true;
        return row.source?.sourceId === dsSourceFilter;
      });
  }, [workspaceResolvedDs?.snapshot.tokens, tokenSources, dsSourceFilter]);

  const tokensByBucket = useMemo(() => {
    const map: Record<TokenLanguageBucket, FlatTokenRow[]> = {
      colors: [],
      typography: [],
      spacing: [],
      motion: [],
    };
    for (const row of allFlatTokens) {
      map[classifyTokenBucket(row.type, row.path)].push(row);
    }
    return map;
  }, [allFlatTokens]);

  const tokenCounts = useMemo<Record<TokenLanguageBucket, number>>(
    () => ({
      colors: tokensByBucket.colors.length,
      typography: tokensByBucket.typography.length,
      spacing: tokensByBucket.spacing.length,
      motion: tokensByBucket.motion.length,
    }),
    [tokensByBucket],
  );

  const selectedAsset = useMemo(() => {
    if (dsActiveView.kind !== "asset") return null;
    return (
      assets.find(
        (a) =>
          a.sourceId === dsActiveView.sourceId &&
          a.collectionId === dsActiveView.collectionId &&
          a.id === dsActiveView.assetId,
      ) ?? null
    );
  }, [assets, dsActiveView]);

  const handleQuoteToChat = useCallback(
    (snippet: string) => {
      setSidebarOpen(true);
      window.dispatchEvent(
        new CustomEvent("murasaki:append-chat-draft", { detail: { text: snippet } }),
      );
    },
    [setSidebarOpen],
  );

  const handleRequestAgentFix = useCallback(
    (payload: { file: string; error: string }) => {
      const qualifiedFile =
        selectedAsset?.sourceKind === "local" && !payload.file.startsWith("design-systems/")
          ? `design-systems/${selectedAsset.sourceId}/${payload.file}`
          : payload.file;
      setSidebarOpen(true);
      void dispatchAgentAction({
        type: "fix-issue",
        errorSummary: `${qualifiedFile} - ${payload.error}`,
      });
    },
    [dispatchAgentAction, selectedAsset, setSidebarOpen],
  );

  const hasAnyDesignSystem =
    sources.length > 0 ||
    allFlatTokens.length > 0 ||
    assets.length > 0 ||
    filteredPrinciples.length > 0;

  if (!activeWorkspaceId) return null;

  if (!hasAnyDesignSystem) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-background p-8 text-center">
        <div className="flex size-11 items-center justify-center rounded-xl border border-border/70 bg-muted/40 text-muted-foreground">
          <BookOpenIcon className="size-5" />
        </div>
        <h2 className="text-[15px] font-semibold text-foreground">当前工作区尚未配置设计体系</h2>
        <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
          你可以在左侧对话里让 AI 建立本地设计体系（<code className="font-mono">ds.json</code> +{" "}
          <code className="font-mono">tokens.dtcg.json</code> +{" "}
          <code className="font-mono">collections/</code>），或在工作区设置中绑定已发布的设计体系。
        </p>
      </div>
    );
  }

  const dsName =
    dsSourceFilter === "merged"
      ? (workspaceResolvedDs?.snapshot.manifest.name ?? "设计体系")
      : (sources.find((s) => s.id === dsSourceFilter)?.label ?? dsSourceFilter);

  return (
    <div className="flex h-full min-h-0 w-full overflow-hidden bg-background">
      <DsSidebarTree
        sources={sources}
        sourceFilter={dsSourceFilter}
        onSourceFilterChange={setDsSourceFilter}
        collections={collections}
        assets={assets}
        activeView={dsActiveView}
        onSelectView={setDsActiveView}
        principleCount={filteredPrinciples.length}
        tokenCounts={tokenCounts}
      />

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-background">
        {dsActiveView.kind === "asset" && selectedAsset ? (
          <DsAssetStage
            key={`${selectedAsset.sourceId}:${selectedAsset.collectionId}:${selectedAsset.id}`}
            workspaceId={activeWorkspaceId}
            asset={selectedAsset}
            collectionName={
              collections.find((c) => c.id === selectedAsset.collectionId)?.name ??
              selectedAsset.collectionId
            }
            previewBaseUrl={activeServer?.url ?? null}
            allAssets={assets}
            onSelectAsset={(target) =>
              setDsActiveView({
                kind: "asset",
                sourceId: target.sourceId,
                collectionId: target.collectionId,
                assetId: target.id,
              })
            }
            onQuoteToChat={handleQuoteToChat}
            onRequestAgentFix={handleRequestAgentFix}
          />
        ) : (
          <DsLanguageStage
            section={dsActiveView.kind === "language" ? dsActiveView.section : "principles"}
            dsName={dsName}
            principles={filteredPrinciples}
            tokens={
              dsActiveView.kind === "language" && dsActiveView.section !== "principles"
                ? tokensByBucket[dsActiveView.section]
                : []
            }
            onQuoteToChat={handleQuoteToChat}
          />
        )}
      </div>
    </div>
  );
}
