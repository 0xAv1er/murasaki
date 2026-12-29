import {
  CheckCircle2Icon,
  Code2Icon,
  EyeIcon,
  MessageSquarePlusIcon,
  MoonIcon,
  RefreshCwIcon,
  SunIcon,
  XCircleIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { SandboxRenderer, type SandboxRendererHandle } from "@/components/SandboxRenderer";
import { cn } from "@/lib/utils";
import type { RenderTarget, ResolvedDesignAssetItem } from "../../../../shared/ipc-types";

interface DsAssetStageProps {
  workspaceId: string;
  asset: ResolvedDesignAssetItem;
  collectionName: string;
  previewBaseUrl: string | null;
  allAssets: ResolvedDesignAssetItem[];
  onSelectAsset: (asset: ResolvedDesignAssetItem) => void;
  onQuoteToChat: (snippet: string) => void;
  onRequestAgentFix?: (payload: { file: string; error: string }) => void;
}

export function DsAssetStage({
  workspaceId,
  asset,
  collectionName,
  previewBaseUrl,
  allAssets,
  onSelectAsset,
  onQuoteToChat,
  onRequestAgentFix,
}: DsAssetStageProps) {
  const [stageTab, setStageTab] = useState<"preview" | "code">("preview");
  const [stageTheme, setStageTheme] = useState<"light" | "dark">("light");
  const [sourceCode, setSourceCode] = useState<string | null>(null);
  const [sourceLoading, setSourceLoading] = useState(false);
  const sandboxRef = useRef<SandboxRendererHandle | null>(null);

  const entryFile = asset.specimen?.file ?? asset.sourceFile ?? null;
  const codeFile = asset.sourceFile ?? asset.specimen?.file ?? null;
  const dsSourceParam = asset.sourceKind === "local" ? `local:${asset.sourceId}` : asset.sourceId;
  const specimenExport = asset.specimen?.export;

  const renderTarget = useMemo<RenderTarget | null>(
    () =>
      entryFile
        ? {
            file: entryFile,
            ...(specimenExport ? { export: specimenExport } : {}),
          }
        : null,
    [entryFile, specimenExport],
  );

  useEffect(() => {
    if (stageTab !== "code" || !codeFile) return;
    let cancelled = false;
    setSourceLoading(true);
    void window.murasaki.workspace
      .readResolvedDsSourceFile(workspaceId, asset.sourceId, codeFile)
      .then((text) => {
        if (!cancelled) setSourceCode(text);
      })
      .catch(() => {
        if (!cancelled) setSourceCode("// 无法读取资产源码文件");
      })
      .finally(() => {
        if (!cancelled) setSourceLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [stageTab, workspaceId, asset.sourceId, codeFile]);

  const relatedAssets = (asset.related ?? [])
    .map((relId) => allAssets.find((a) => a.id === relId))
    .filter((a): a is ResolvedDesignAssetItem => Boolean(a));

  const hasUsage =
    (asset.usage?.whenToUse?.length ?? 0) > 0 ||
    (asset.usage?.whenNotToUse?.length ?? 0) > 0 ||
    (asset.usage?.instead?.length ?? 0) > 0;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-7 px-8 py-7">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
            <span>{collectionName}</span>
            {asset.category && (
              <>
                <span>/</span>
                <span>{asset.category}</span>
              </>
            )}
            <span>/</span>
            <span className="font-mono text-foreground/80">{asset.id}</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{asset.name}</h1>
          <p className="max-w-2xl text-[13.5px] leading-relaxed text-muted-foreground">
            {asset.description}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onQuoteToChat(
              `@asset(${asset.collectionId}/${asset.id}${codeFile ? ` · ${codeFile}` : ""})`,
            )
          }
          className="flex h-8 items-center gap-1.5 rounded-lg border border-border/80 bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent"
        >
          <MessageSquarePlusIcon className="size-3.5" />
          <span>引用到对话</span>
        </button>
      </header>

      {/* Embedded Live Preview Stage */}
      <section className="flex flex-col overflow-hidden rounded-xl border border-border/80 bg-card">
        <div className="flex h-10 items-center justify-between border-b border-border/70 bg-muted/25 px-3">
          <div className="flex items-center gap-1 rounded-md border border-border/60 bg-background p-0.5 text-[11.5px]">
            <button
              type="button"
              onClick={() => setStageTab("preview")}
              className={cn(
                "flex h-6 items-center gap-1.5 rounded px-2 font-medium transition-colors",
                stageTab === "preview"
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <EyeIcon className="size-3" />
              <span>Preview</span>
            </button>
            <button
              type="button"
              disabled={!codeFile}
              onClick={() => setStageTab("code")}
              className={cn(
                "flex h-6 items-center gap-1.5 rounded px-2 font-medium transition-colors disabled:opacity-40",
                stageTab === "code"
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Code2Icon className="size-3" />
              <span>Code</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {codeFile && (
              <span className="hidden font-mono text-[11px] text-muted-foreground sm:inline">
                {codeFile}
              </span>
            )}
            {stageTab === "preview" && (
              <>
                <button
                  type="button"
                  onClick={() => setStageTheme((t) => (t === "light" ? "dark" : "light"))}
                  title={stageTheme === "light" ? "切换暗色舞台" : "切换浅色舞台"}
                  className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  {stageTheme === "light" ? (
                    <MoonIcon className="size-3.5" />
                  ) : (
                    <SunIcon className="size-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => sandboxRef.current?.reload()}
                  title="刷新预览"
                  className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <RefreshCwIcon className="size-3.5" />
                </button>
              </>
            )}
          </div>
        </div>

        {stageTab === "preview" ? (
          previewBaseUrl && renderTarget ? (
            <div
              className={cn(
                "relative h-[380px] w-full transition-colors",
                stageTheme === "dark" ? "bg-[#0d0e10]" : "bg-white",
              )}
            >
              <SandboxRenderer
                key={`${dsSourceParam}::${renderTarget.file}::${renderTarget.export ?? ""}`}
                ref={sandboxRef}
                serverUrl={previewBaseUrl}
                target={renderTarget}
                source={dsSourceParam}
                theme={stageTheme}
                mode="component"
                title={`${asset.name} 预览`}
                onRequestAgentFix={onRequestAgentFix}
                className="h-full w-full border-0"
              />
            </div>
          ) : (
            <div className="flex h-48 items-center justify-center text-xs text-muted-foreground">
              {previewBaseUrl
                ? "该资产尚未提供 preview.tsx / index.tsx 预览入口"
                : "正在启动预览运行时…"}
            </div>
          )
        ) : (
          <pre className="max-h-[420px] overflow-auto bg-muted/20 p-4 font-mono text-[12px] leading-relaxed text-foreground">
            <code>{sourceLoading ? "读取源码中…" : (sourceCode ?? "")}</code>
          </pre>
        )}
      </section>

      {/* Usage Boundaries */}
      {hasUsage && (
        <section className="flex flex-col gap-3">
          <h2 className="text-[15px] font-semibold text-foreground">使用边界</h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {(asset.usage?.whenToUse?.length ?? 0) > 0 && (
              <div className="rounded-xl border border-border/70 bg-card p-4">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2Icon className="size-3.5" />
                  <span>何时使用（When to use）</span>
                </div>
                <ul className="flex flex-col gap-1.5 text-[13px] leading-relaxed text-foreground/90">
                  {asset.usage?.whenToUse.map((line) => (
                    <li key={line} className="flex gap-2">
                      <span className="text-muted-foreground">•</span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {(asset.usage?.whenNotToUse?.length ?? 0) > 0 && (
              <div className="rounded-xl border border-border/70 bg-card p-4">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-destructive">
                  <XCircleIcon className="size-3.5" />
                  <span>避免使用（When not to use）</span>
                </div>
                <ul className="flex flex-col gap-1.5 text-[13px] leading-relaxed text-foreground/90">
                  {asset.usage?.whenNotToUse.map((line) => (
                    <li key={line} className="flex gap-2">
                      <span className="text-muted-foreground">•</span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {(asset.usage?.instead?.length ?? 0) > 0 && (
            <div className="overflow-hidden rounded-xl border border-border/70 bg-card divide-y divide-border/60">
              {asset.usage?.instead.map((item) => (
                <div
                  key={`${item.scenario}:${item.use}`}
                  className="flex items-center justify-between gap-4 px-4 py-2.5 text-[12.5px]"
                >
                  <span className="text-muted-foreground">{item.scenario}</span>
                  <span className="font-medium text-foreground">改用：{item.use}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Props API Table */}
      {(asset.props?.length ?? 0) > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-[15px] font-semibold text-foreground">API 参考（Props）</h2>
          <div className="overflow-x-auto rounded-xl border border-border/70 bg-card">
            <table className="w-full border-collapse text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-border/70 bg-muted/30 text-[11.5px] font-medium text-muted-foreground">
                  <th className="px-4 py-2.5">Prop</th>
                  <th className="px-4 py-2.5">Type</th>
                  <th className="px-4 py-2.5">Default</th>
                  <th className="px-4 py-2.5">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {asset.props.map((prop) => (
                  <tr key={prop.name}>
                    <td className="px-4 py-2.5 font-mono font-medium text-foreground">
                      {prop.name}
                      {prop.required && <span className="ml-0.5 text-destructive">*</span>}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11.5px] text-muted-foreground">
                      {prop.type}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11.5px] text-muted-foreground">
                      {prop.default ?? "—"}
                    </td>
                    <td className="px-4 py-2.5 text-foreground/85">{prop.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Slots Table */}
      {(asset.slots?.length ?? 0) > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-[15px] font-semibold text-foreground">插槽契约（Slots）</h2>
          <div className="overflow-hidden rounded-xl border border-border/70 bg-card divide-y divide-border/60">
            {asset.slots.map((slot) => (
              <div
                key={slot.name}
                className="flex items-start justify-between gap-4 px-4 py-2.5 text-[12.5px]"
              >
                <span className="font-mono font-medium text-foreground">
                  {slot.name}
                  {slot.required && (
                    <span className="ml-1 text-[10.5px] text-destructive">必填</span>
                  )}
                </span>
                <span className="text-foreground/85">{slot.description}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Behavioral Specifications */}
      {[
        { title: "键盘交互（Keyboard）", items: asset.keyboard },
        { title: "无障碍（Accessibility）", items: asset.a11y },
        { title: "动效规范（Motion）", items: asset.motion },
        { title: "响应式行为（Responsive）", items: asset.responsive },
      ]
        .filter((block) => (block.items?.length ?? 0) > 0)
        .map((block) => (
          <section key={block.title} className="flex flex-col gap-2">
            <h2 className="text-[15px] font-semibold text-foreground">{block.title}</h2>
            <ul className="flex flex-col gap-1.5 rounded-xl border border-border/70 bg-card p-4 text-[13px] leading-relaxed text-foreground/90">
              {block.items.map((line) => (
                <li key={line} className="flex gap-2">
                  <span className="text-muted-foreground">•</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}

      {/* Related Assets */}
      {relatedAssets.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-[15px] font-semibold text-foreground">关联资产</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {relatedAssets.map((rel) => (
              <button
                key={`${rel.sourceId}:${rel.collectionId}:${rel.id}`}
                type="button"
                onClick={() => onSelectAsset(rel)}
                className="flex flex-col gap-1 rounded-xl border border-border/70 bg-card p-3.5 text-left transition-colors hover:border-foreground/30 hover:bg-muted/30"
              >
                <span className="text-[13px] font-medium text-foreground">{rel.name}</span>
                <span className="line-clamp-2 text-[12px] text-muted-foreground">
                  {rel.description}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
