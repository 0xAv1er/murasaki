import { CheckIcon, CopyIcon, MessageSquarePlusIcon, SearchIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import type { DsLanguageTabSection } from "@/store/workbench-store";
import type {
  ResolvedDesignPrincipleItem,
  ResolvedTokenSourceInfo,
} from "../../../../shared/ipc-types";

export interface FlatTokenRow {
  path: string;
  tier: "primitive" | "semantic" | "component" | "other";
  type: string;
  rawValue: string;
  resolvedValue: string;
  description?: string;
  source?: ResolvedTokenSourceInfo;
}

interface DsLanguageStageProps {
  section: DsLanguageTabSection;
  dsName: string;
  principles: ResolvedDesignPrincipleItem[];
  tokens: FlatTokenRow[];
  onQuoteToChat: (snippet: string) => void;
}

const SECTION_META: Record<DsLanguageTabSection, { title: string; subtitle: string }> = {
  principles: {
    title: "设计原则",
    subtitle: "约束整个工作区视觉气质、交互红线与反模式黑名单的结构化规约。",
  },
  colors: {
    title: "色彩",
    subtitle: "统一 W3C DTCG 色彩与渐变变量，支持上游继承与本地覆写溯源。",
  },
  typography: {
    title: "排版与图标",
    subtitle: "字体栈、字重与复合排版阶梯变量。",
  },
  spacing: {
    title: "间距与形态",
    subtitle: "尺寸、间距、圆角、阴影层级与线型变量。",
  },
  motion: {
    title: "动效与交互",
    subtitle: "时长、缓动曲线与过渡组合变量。",
  },
};

function toCssVar(tokenPath: string): string {
  return `--${tokenPath
    .split(".")
    .map((s) =>
      s
        .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
        .replace(/[^a-zA-Z0-9-]/g, "-")
        .toLowerCase(),
    )
    .join("-")}`;
}

export function DsLanguageStage({
  section,
  dsName,
  principles,
  tokens,
  onQuoteToChat,
}: DsLanguageStageProps) {
  const [search, setSearch] = useState("");
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const meta = SECTION_META[section];

  const q = search.trim().toLowerCase();
  const filteredTokens = useMemo(() => {
    if (!q) return tokens;
    return tokens.filter(
      (t) =>
        t.path.toLowerCase().includes(q) ||
        t.resolvedValue.toLowerCase().includes(q) ||
        t.rawValue.toLowerCase().includes(q) ||
        Boolean(t.description?.toLowerCase().includes(q)),
    );
  }, [tokens, q]);

  const groupedByTier = useMemo(() => {
    const order: Array<FlatTokenRow["tier"]> = ["semantic", "component", "primitive", "other"];
    const labels: Record<FlatTokenRow["tier"], string> = {
      semantic: "语义层（Semantic）",
      component: "组件层（Component）",
      primitive: "基础标尺（Primitive）",
      other: "其他变量",
    };
    return order
      .map((tier) => ({
        tier,
        label: labels[tier],
        items: filteredTokens.filter((t) => t.tier === tier),
      }))
      .filter((g) => g.items.length > 0);
  }, [filteredTokens]);

  const handleCopy = (tokenPath: string) => {
    const cssVar = `var(${toCssVar(tokenPath)})`;
    void navigator.clipboard?.writeText(cssVar);
    setCopiedPath(tokenPath);
    window.setTimeout(() => setCopiedPath((prev) => (prev === tokenPath ? null : prev)), 1400);
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-8 py-7">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border/60 pb-5">
        <div className="flex flex-col gap-1">
          <div className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
            {dsName} · 设计语言
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">{meta.title}</h1>
          <p className="text-[13px] text-muted-foreground">{meta.subtitle}</p>
        </div>

        {section !== "principles" && (
          <div className="relative w-64">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="筛选变量名或色值…"
              className="h-8 bg-muted/40 pl-8 text-xs shadow-none focus-visible:border-foreground/50 focus-visible:ring-0"
            />
          </div>
        )}
      </header>

      {section === "principles" ? (
        principles.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/80 bg-muted/20 p-8 text-center text-xs text-muted-foreground">
            尚未在 <code className="font-mono">ds.json#principles</code> 中定义设计原则。
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {principles.map((p, idx) => (
              <div
                key={p.id ?? `${p.title}-${idx}`}
                className="group flex flex-col gap-2 rounded-xl border border-border/70 bg-card p-4 transition-colors hover:border-border"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <h2 className="text-[14px] font-semibold text-foreground">{p.title}</h2>
                    <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                      {p.sourceKind === "local" ? "local" : p.sourceLabel}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onQuoteToChat(`@principle(${p.title})`)}
                    className="flex h-6 items-center gap-1 rounded-md border border-border/70 bg-background px-2 text-[11px] text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-foreground"
                  >
                    <MessageSquarePlusIcon className="size-3" />
                    <span>引用到对话</span>
                  </button>
                </div>
                <p className="text-[13px] leading-relaxed text-foreground/90">{p.rule}</p>
                {p.avoid && (
                  <div className="rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-[12px] text-destructive/90">
                    <span className="font-medium">避免：</span>
                    {p.avoid}
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      ) : groupedByTier.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border/80 bg-muted/20 p-8 text-center text-xs text-muted-foreground">
          当前分类下暂无匹配的 DTCG 变量。
        </div>
      ) : (
        <div className="flex flex-col gap-7">
          {groupedByTier.map((group) => (
            <section key={group.tier} className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-muted-foreground">{group.label}</h2>
                <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {group.items.length}
                </span>
              </div>

              <div className="overflow-hidden rounded-xl border border-border/70 bg-card divide-y divide-border/60">
                {group.items.map((item) => {
                  const cssVar = toCssVar(item.path);
                  const isColor = item.type === "color" || item.type === "gradient";
                  return (
                    <div
                      key={item.path}
                      className="group flex items-center gap-3 px-3.5 py-2.5 transition-colors hover:bg-muted/30"
                    >
                      {isColor && (
                        <span
                          className="size-7 shrink-0 rounded-md border border-border/70 shadow-2xs"
                          style={{ background: item.resolvedValue }}
                        />
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[12.5px] font-medium text-foreground">
                            {item.path}
                          </span>
                          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10.5px] text-muted-foreground">
                            {cssVar}
                          </code>
                          {item.source?.overrides ? (
                            <span
                              title={`覆写自 ${item.source.overrides.sourceLabel}: ${item.source.overrides.previousValue}`}
                              className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-400"
                            >
                              本地覆写
                            </span>
                          ) : item.source ? (
                            <span className="rounded bg-muted/70 px-1.5 py-0.5 text-[10px] text-muted-foreground">
                              {item.source.sourceKind === "local" ? "local" : item.source.sourceLabel}
                            </span>
                          ) : null}
                        </div>
                        {item.description && (
                          <div className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                            {item.description}
                          </div>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span className="max-w-44 truncate font-mono text-[12px] text-muted-foreground">
                          {item.resolvedValue}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(item.path)}
                          title="复制 CSS 变量"
                          className="flex size-6 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:bg-accent hover:text-foreground"
                        >
                          {copiedPath === item.path ? (
                            <CheckIcon className="size-3.5 text-emerald-600" />
                          ) : (
                            <CopyIcon className="size-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onQuoteToChat(`@token(${item.path})`)}
                          title="引用到对话"
                          className="flex h-6 items-center gap-1 rounded-md border border-border/70 bg-background px-2 text-[11px] text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-foreground"
                        >
                          <MessageSquarePlusIcon className="size-3" />
                          <span>引用</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
