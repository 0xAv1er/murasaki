import {
  CheckIcon,
  CornerDownLeftIcon,
  EyeIcon,
  EyeOffIcon,
  MessageSquareIcon,
  RotateCcwIcon,
  SendIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import { useState } from "react";
import { AttachmentMediaGallery } from "@/components/AttachmentMediaGallery";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import type { DesignComment } from "../../../../shared/ipc-types";
import { commentPinColorClass } from "./canvas-geometry";
import { CommentComposer, type CommentDraftAttachment } from "./CommentComposer";

export interface CanvasCommentsDrawerProps {
  embedded?: boolean;
  activeComments: DesignComment[];
  closedComments: DesignComment[];
  visibleDrawerComments: DesignComment[];
  showClosedComments: boolean;
  onToggleShowClosed: () => void;
  onClose: () => void;
  selectedElementsCount: number;
  onSubmitDrawerComment: (body: string, attachments: CommentDraftAttachment[]) => Promise<void>;
  checkedCommentIds: string[];
  activeCommentId: string | null;
  onToggleCommentChecked: (commentId: string) => void;
  onSetCheckedCommentIds: (commentIds: string[]) => void;
  onSelectComment: (commentId: string) => void;
  onRunEditComment: (prompt: string, commentId: string) => void;
  onToggleCommentStatus: (comment: DesignComment) => Promise<void>;
  onDeleteComment: (commentId: string) => Promise<void>;
  editingCommentId: string | null;
  editingCommentBody: string;
  onStartEditComment: (commentId: string, body: string) => void;
  onEditingCommentBodyChange: (body: string) => void;
  onCancelEditComment: () => void;
  onSaveEditComment: (commentId: string, body: string) => Promise<void>;
  onReplySubmit: (
    commentId: string,
    body: string,
    attachments: CommentDraftAttachment[],
  ) => void | Promise<void>;
  onFocusChat: () => void;
}

export function CanvasCommentsDrawer({
  embedded = false,
  activeComments,
  closedComments,
  visibleDrawerComments,
  showClosedComments,
  onToggleShowClosed,
  onClose,
  selectedElementsCount,
  onSubmitDrawerComment,
  checkedCommentIds,
  activeCommentId,
  onToggleCommentChecked,
  onSetCheckedCommentIds,
  onSelectComment,
  onRunEditComment,
  onToggleCommentStatus,
  onDeleteComment,
  editingCommentId,
  editingCommentBody,
  onStartEditComment,
  onEditingCommentBodyChange,
  onCancelEditComment,
  onSaveEditComment,
  onReplySubmit,
  onFocusChat,
}: CanvasCommentsDrawerProps) {
  const { t } = useI18n();
  const [replyingCommentId, setReplyingCommentId] = useState<string | null>(null);
  const visibleIds = visibleDrawerComments.map((c) => c.id);
  const allVisibleChecked =
    visibleIds.length > 0 && visibleIds.every((id) => checkedCommentIds.includes(id));
  const handleToggleSelectAll = () => {
    if (visibleIds.length === 0) return;
    if (allVisibleChecked) {
      onSetCheckedCommentIds(checkedCommentIds.filter((id) => !visibleIds.includes(id)));
    } else {
      onSetCheckedCommentIds(Array.from(new Set([...checkedCommentIds, ...visibleIds])));
    }
  };

  const inner = (
    <>
      {!embedded ? (
        <div className="flex h-11 shrink-0 items-center justify-between border-b border-border/60 px-3.5">
          <div className="flex items-center gap-2 text-xs">
            <MessageSquareIcon className="size-3.5 text-muted-foreground" />
            <span className="font-semibold text-foreground">{t("canvas.commentsPill")}</span>
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {t("canvas.commentsActiveCount", { count: activeComments.length })}
            </span>
          </div>
          <div className="flex items-center gap-1">
            {closedComments.length > 0 && (
              <button
                type="button"
                onClick={onToggleShowClosed}
                className="inline-flex h-6 items-center gap-1 rounded-md px-2 text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                {showClosedComments ? (
                  <EyeOffIcon className="size-3" />
                ) : (
                  <EyeIcon className="size-3" />
                )}
                <span>
                  {showClosedComments
                    ? t("canvas.hideClosedComments", { count: closedComments.length })
                    : t("canvas.showClosedComments", { count: closedComments.length })}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <XIcon className="size-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/50 px-3.5 py-2 text-xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (showClosedComments) onToggleShowClosed();
              }}
              className={cn(
                "transition-colors",
                !showClosedComments
                  ? "font-medium text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              未解决 {activeComments.length}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!showClosedComments) onToggleShowClosed();
              }}
              className={cn(
                "transition-colors",
                showClosedComments
                  ? "font-medium text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              全部 {activeComments.length + closedComments.length}
            </button>
          </div>
          {visibleDrawerComments.length > 0 && (
            <button
              type="button"
              onClick={handleToggleSelectAll}
              className="inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground transition-colors hover:text-foreground"
            >
              <Checkbox
                checked={allVisibleChecked}
                onCheckedChange={handleToggleSelectAll}
                onClick={(e) => e.stopPropagation()}
                className="size-3.5"
                aria-label={allVisibleChecked ? "取消全选" : "全选"}
              />
              <span>{allVisibleChecked ? "取消全选" : "全选"}</span>
            </button>
          )}
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="flex min-w-0 flex-col divide-y divide-border/50">
          {/* Unified Comment Composer — paste or upload screenshots */}
          <div className="p-3">
            <CommentComposer
              inputDataAttr="data-drawer-comment-input"
              submitDataAttr="data-drawer-comment-submit"
              placeholder={t("canvas.commentPlaceholder")}
              submitLabel={t("canvas.postComment")}
              hint={
                selectedElementsCount > 0
                  ? `已关联 ${selectedElementsCount} 个元素 · 可粘贴/上传图片`
                  : "可粘贴或上传截图"
              }
              onSubmit={onSubmitDrawerComment}
            />
          </div>

          {/* Comment Threads */}
          {visibleDrawerComments.length === 0 ? (
            <div className="p-6 text-center text-xs leading-relaxed text-muted-foreground">
              {t("canvas.noCommentsYet")}
            </div>
          ) : (
            visibleDrawerComments.map((c: DesignComment) => {
              const activeIndex = activeComments.findIndex((ac) => ac.id === c.id);
              const badgeNumber = activeIndex >= 0 ? activeIndex + 1 : "·";
              const isClosed = c.status === "closed";
              const isChecked = checkedCommentIds.includes(c.id);
              const isFocused = activeCommentId === c.id;
              const statusLabel =
                c.status === "open"
                  ? t("canvas.commentStatusOpen")
                  : c.status === "in_progress"
                    ? t("canvas.commentStatusInProgress")
                    : c.status === "waiting_review"
                      ? t("canvas.commentStatusWaitingReview")
                      : t("canvas.commentStatusClosed");
              const anchorLabel =
                c.anchor.kind === "general"
                  ? t("canvas.commentAnchorGeneral")
                  : c.anchor.kind === "point"
                    ? t("canvas.commentAnchorPoint")
                    : c.anchor.kind === "region"
                      ? t("canvas.commentAnchorRegion")
                      : c.anchor.componentName ||
                        c.anchor.textSnippet ||
                        c.anchor.tagName ||
                        t("canvas.commentAnchorElement");
              const messages =
                c.messages && c.messages.length > 0
                  ? c.messages
                  : [
                      {
                        id: `${c.id}-root`,
                        threadId: c.id,
                        authorRole: "human" as const,
                        body: c.body,
                        attachments: c.attachments ?? [],
                        createdAt: c.createdAt,
                        updatedAt: c.updatedAt,
                      },
                    ];

              return (
                <div
                  key={c.id}
                  data-comment-card={c.id}
                  className={cn(
                    "flex flex-col gap-2 p-3.5 text-xs transition-colors",
                    isFocused && "bg-accent/35",
                    isClosed && "opacity-65",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      {!isClosed && (
                        <Checkbox
                          checked={isChecked}
                          data-comment-checkbox={c.id}
                          aria-label={t("canvas.commentCheckToSend")}
                          onCheckedChange={() => onToggleCommentChecked(c.id)}
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectComment(c.id)}
                        className="flex min-w-0 items-center gap-2 text-left"
                      >
                        <span
                          className={cn(
                            "flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold",
                            commentPinColorClass(c.status),
                          )}
                        >
                          {badgeNumber}
                        </span>
                        <Badge
                          variant={isClosed ? "secondary" : "outline"}
                          className="shrink-0 text-[10.5px]"
                        >
                          {statusLabel}
                        </Badge>
                        <span className="truncate text-[11px] text-muted-foreground hover:text-foreground">
                          {anchorLabel}
                        </span>
                      </button>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {!isClosed && (
                        <button
                          type="button"
                          onClick={() => {
                            onRunEditComment(`请处理画布评论「${anchorLabel}」：${c.body}`, c.id);
                          }}
                          title={t("canvas.runEditCommentTooltip")}
                          className="inline-flex h-5 items-center gap-1 rounded-md border border-border/80 bg-card px-1.5 text-[10.5px] font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-accent"
                        >
                          <span>{t("canvas.runEditCommentBtn")}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        data-comment-status-btn={c.id}
                        onClick={() => void onToggleCommentStatus(c)}
                        title={isClosed ? t("canvas.reopenComment") : t("canvas.resolveComment")}
                        className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                      >
                        {isClosed ? (
                          <RotateCcwIcon className="size-3" />
                        ) : (
                          <CheckIcon className="size-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteComment(c.id)}
                        title={t("canvas.deleteComment")}
                        className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-destructive"
                      >
                        <Trash2Icon className="size-3" />
                      </button>
                    </div>
                  </div>

                  {/* Multi-Turn Thread Messages */}
                  <div className="flex flex-col gap-1.5">
                    {messages.map((m, mIdx) => {
                      const isAgent = m.authorRole === "agent";
                      const isEditableHuman = !isAgent && mIdx === 0 && editingCommentId === c.id;
                      return (
                        <div
                          key={m.id}
                          className={cn(
                            "rounded-lg px-2.5 py-2",
                            isAgent ? "bg-muted/65" : "bg-card shadow-(--shadow-card)",
                          )}
                        >
                          <div className="mb-0.5 text-[10.5px] font-medium text-muted-foreground">
                            {m.authorName ??
                              (isAgent
                                ? t("canvas.commentAuthorAgent")
                                : t("canvas.commentAuthorHuman"))}
                          </div>
                          {isEditableHuman ? (
                            <div className="flex flex-col gap-1.5">
                              <Textarea
                                rows={2}
                                value={editingCommentBody}
                                onChange={(e) => onEditingCommentBodyChange(e.target.value)}
                                className="text-xs"
                              />
                              <div className="flex justify-end gap-1">
                                <Button size="xs" variant="ghost" onClick={onCancelEditComment}>
                                  {t("common.cancel")}
                                </Button>
                                <Button
                                  size="xs"
                                  onClick={() => void onSaveEditComment(c.id, editingCommentBody)}
                                >
                                  {t("common.save")}
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <p
                              className="leading-relaxed whitespace-pre-wrap text-foreground"
                              onDoubleClick={() => {
                                if (!isAgent && mIdx === 0) {
                                  onStartEditComment(c.id, c.body);
                                }
                              }}
                            >
                              {m.body}
                            </p>
                          )}
                          {m.attachments.length > 0 && (
                            <AttachmentMediaGallery
                              compact
                              className="mt-1.5"
                              items={m.attachments.map((att) => ({
                                id: att.id,
                                label: att.label,
                                path: att.path,
                                mimeType: att.mimeType,
                              }))}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Douyin-style On-Demand Reply Composer */}
                  {!isClosed && (
                    <div className="pt-0.5">
                      {replyingCommentId === c.id ? (
                        <CommentComposer
                          autoFocus
                          compact
                          rows={2}
                          placeholder={t("canvas.commentReplyPlaceholder")}
                          submitLabel={t("canvas.commentReplySend")}
                          cancelLabel={t("common.cancel")}
                          onCancel={() => setReplyingCommentId(null)}
                          onSubmit={async (body, attachments) => {
                            await onReplySubmit(c.id, body, attachments);
                            setReplyingCommentId(null);
                          }}
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => setReplyingCommentId(c.id)}
                          className="inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                        >
                          <CornerDownLeftIcon className="size-3" />
                          <span>追评 / 回复</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {checkedCommentIds.length > 0 && (
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border/60 bg-muted/40 px-3.5 py-2.5 text-xs">
          <span className="truncate text-muted-foreground">
            {t("canvas.checkedBarSummary", { count: checkedCommentIds.length })}
          </span>
          <Button size="xs" onClick={onFocusChat}>
            <SendIcon data-icon="inline-start" />
            {t("canvas.focusChatBtn")}
          </Button>
        </div>
      )}
    </>
  );

  if (embedded) {
    return (
      <div data-comments-drawer className="flex min-h-0 flex-1 flex-col">
        {inner}
      </div>
    );
  }

  return (
    <aside
      data-comments-drawer
      className="flex w-84 shrink-0 flex-col border-l border-border/60 bg-panel"
    >
      {inner}
    </aside>
  );
}
