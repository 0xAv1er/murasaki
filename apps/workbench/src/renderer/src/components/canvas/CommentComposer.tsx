import { PaperclipIcon, SendIcon, XIcon } from "lucide-react";
import { type ChangeEvent, type ClipboardEvent, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export interface CommentDraftAttachment {
  label: string;
  dataUrl?: string;
  path?: string;
  mimeType?: string;
}

export interface CommentComposerProps {
  placeholder?: string;
  submitLabel?: string;
  cancelLabel?: string;
  hint?: string;
  rows?: number;
  autoFocus?: boolean;
  compact?: boolean;
  inputDataAttr?: string;
  submitDataAttr?: string;
  /** Optional pre-attached items (e.g., auto-captured element crop) merged on submit. */
  initialAttachments?: CommentDraftAttachment[];
  onSubmit: (body: string, attachments: CommentDraftAttachment[]) => void | Promise<void>;
  onCancel?: () => void;
  onFocus?: () => void;
  className?: string;
}

function readFilesAsAttachments(files: File[]): Promise<CommentDraftAttachment[]> {
  const tasks = files.map(
    (file) =>
      new Promise<CommentDraftAttachment | null>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === "string") {
            resolve({
              label: file.name || `image-${Date.now()}.png`,
              dataUrl: reader.result,
              mimeType: file.type || "image/png",
            });
          } else {
            resolve(null);
          }
        };
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      }),
  );
  return Promise.all(tasks).then((list) =>
    list.filter((item): item is CommentDraftAttachment => item !== null),
  );
}

export function CommentComposer({
  placeholder = "写下评论或修改建议…",
  submitLabel = "发送",
  cancelLabel = "取消",
  hint,
  rows = 2,
  autoFocus = false,
  compact = false,
  inputDataAttr,
  submitDataAttr,
  initialAttachments,
  onSubmit,
  onCancel,
  onFocus,
  className,
}: CommentComposerProps) {
  const [body, setBody] = useState("");
  const [attachments, setAttachments] = useState<CommentDraftAttachment[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const allAttachments = [...(initialAttachments ?? []), ...attachments];

  const handleFiles = async (files: File[]) => {
    if (files.length === 0) return;
    const loaded = await readFilesAsAttachments(files);
    if (loaded.length > 0) {
      setAttachments((prev) => [...prev, ...loaded]);
    }
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    void handleFiles(files);
  };

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(e.clipboardData?.files ?? []).filter((f) =>
      f.type.startsWith("image/"),
    );
    if (files.length === 0) return;
    e.preventDefault();
    void handleFiles(files);
  };

  const handleSubmit = async () => {
    const trimmed = body.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    try {
      await onSubmit(trimmed, allAttachments);
      setBody("");
      setAttachments([]);
    } finally {
      setSubmitting(false);
    }
  };

  const textareaExtraProps = inputDataAttr ? { [inputDataAttr]: "" } : {};
  const submitExtraProps = submitDataAttr ? { [submitDataAttr]: "" } : {};

  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-lg border border-border/70 bg-card",
        compact ? "p-2" : "p-2.5",
        className,
      )}
    >
      <Textarea
        autoFocus={autoFocus}
        rows={rows}
        value={body}
        onFocus={onFocus}
        onChange={(e) => setBody(e.target.value)}
        onPaste={handlePaste}
        onKeyDown={(e) => {
          if (e.key === "Escape" && onCancel) {
            e.preventDefault();
            e.stopPropagation();
            onCancel();
            return;
          }
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            void handleSubmit();
          }
        }}
        placeholder={placeholder}
        className="min-h-0 resize-none border-0 bg-transparent p-0 text-xs shadow-none focus-visible:ring-0"
        {...textareaExtraProps}
      />

      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {attachments.map((att, idx) => (
            <div
              key={`${att.label}-${idx}`}
              className="flex max-w-full items-center gap-1.5 rounded-md border border-border/70 bg-muted/60 px-1.5 py-1 text-[11px]"
            >
              {att.dataUrl && (
                <img
                  src={att.dataUrl}
                  alt={att.label}
                  className="size-5 shrink-0 rounded object-cover"
                />
              )}
              <span className="max-w-32 truncate text-foreground">{att.label}</span>
              <button
                type="button"
                onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                className="rounded p-0.5 text-muted-foreground hover:text-foreground"
                aria-label="移除附件"
              >
                <XIcon className="size-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-2 border-t border-border/50 pt-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleFileInputChange}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="上传图片或截图（也支持直接粘贴）"
            className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <PaperclipIcon className="size-3.5" />
          </button>
          {hint && <span className="truncate text-[10.5px] text-muted-foreground">{hint}</span>}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {onCancel && (
            <Button type="button" size="xs" variant="ghost" onClick={onCancel}>
              {cancelLabel}
            </Button>
          )}
          <Button
            type="button"
            size="xs"
            disabled={!body.trim() || submitting}
            onClick={() => void handleSubmit()}
            {...submitExtraProps}
          >
            <SendIcon className="size-3" />
            <span>{submitLabel}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
