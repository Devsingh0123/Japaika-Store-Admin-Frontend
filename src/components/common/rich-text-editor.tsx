"use client";

import { useEffect, useState, type ReactNode } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TableKit } from "@tiptap/extension-table";
import { Placeholder } from "@tiptap/extensions";
import {
  Bold,
  Code,
  Columns,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link2,
  Link2Off,
  List,
  ListOrdered,
  Minus,
  Pilcrow,
  Plus,
  Quote,
  Redo2,
  RemoveFormatting,
  Rows,
  Strikethrough,
  Table as TableIcon,
  Trash2,
  Underline as UnderlineIcon,
  Undo2,
  X,
} from "lucide-react";
import { FormField } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  countWordsFromPlainText,
  extractPlainTextFromHtml,
  validateSafeRichTextHref,
} from "@/lib/rich-text";
import { cn } from "@/lib/utils";
import "./rich-text-prose.css";

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  disabled?: boolean;
  placeholder?: string;
  ariaLabel?: string;
  minHeightClassName?: string;
  minCharsToPublish?: number;
  maxContentLength?: number;
  recommendedMaxJsonBytes?: number;
  hasError?: boolean;
  describedBy?: string;
}

function ToolbarIconButton({
  label,
  active = false,
  disabled = false,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            disabled={disabled}
            onClick={onClick}
            aria-label={label}
            aria-pressed={active}
            className={cn(
              "inline-flex size-8 cursor-pointer items-center justify-center rounded-md border text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40",
              active
                ? "border-brand/50 bg-brand-muted text-foreground"
                : "border-transparent text-muted-foreground hover:border-border hover:bg-accent hover:text-foreground"
            )}
          >
            {children}
          </button>
        }
      />
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  );
}

function ToolbarDivider() {
  return (
    <span
      aria-hidden="true"
      className="mx-1 h-5 w-px shrink-0 bg-border"
    />
  );
}

function LinkEditorDialog({
  open,
  initialHref,
  initialNewTab,
  hasExistingLink,
  onOpenChange,
  onSave,
  onRemove,
}: {
  open: boolean;
  initialHref: string;
  initialNewTab: boolean;
  hasExistingLink: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (href: string, openInNewTab: boolean) => void;
  onRemove: () => void;
}) {
  const [href, setHref] = useState(initialHref);
  const [openInNewTab, setOpenInNewTab] = useState(initialNewTab);
  const [error, setError] = useState<string | null>(null);

  const handleApply = () => {
    const validated = validateSafeRichTextHref(href);
    if (!validated) {
      setError(
        "Enter a valid link using https://, http://, mailto:, tel:, /path, or #anchor."
      );
      return;
    }
    setError(null);
    onSave(validated, openInNewTab);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent variant="modal" className="max-w-md">
        <DialogHeader>
          <div className="space-y-1 pr-2">
            <DialogTitle className="flex items-center gap-2">
              <Link2 className="size-4 text-brand" aria-hidden="true" />
              {hasExistingLink ? "Edit link" : "Insert link"}
            </DialogTitle>
            <DialogDescription>
              Add a storefront path, section anchor, email, phone, or external
              URL.
            </DialogDescription>
          </div>
          <DialogClose
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Close modal"
                className="cursor-pointer"
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            }
          />
        </DialogHeader>

        <div className="space-y-4 px-6 py-5">
          <FormField
            htmlFor="rich-editor-link-href"
            label="Link URL"
            required
            error={error ?? undefined}
            hint="Supported: https://..., /contact, #section, mailto:..., tel:..."
          >
            <Input
              id="rich-editor-link-href"
              type="url"
              value={href}
              onChange={(e) => {
                setHref(e.target.value);
                if (error) setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleApply();
                }
              }}
              placeholder="https://japaika.com/contact or mailto:support@japaika.com"
              autoFocus
            />
          </FormField>

          <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/25 px-3.5 py-2.5">
            <div>
              <p className="text-xs font-medium text-foreground">
                Open in new browser tab
              </p>
              <p className="text-[0.7rem] text-muted-foreground">
                Adds target=&quot;_blank&quot; with rel=&quot;noopener
                noreferrer&quot;.
              </p>
            </div>
            <Switch
              checked={openInNewTab}
              onCheckedChange={setOpenInNewTab}
              aria-label="Open link in new browser tab"
            />
          </div>
        </div>

        <DialogFooter className="sm:justify-between">
          <div>
            {hasExistingLink ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onRemove();
                  onOpenChange(false);
                }}
                className="cursor-pointer text-destructive hover:text-destructive"
              >
                <Link2Off className="size-3.5" aria-hidden="true" />
                Remove link
              </Button>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleApply}
              className="cursor-pointer"
            >
              Apply link
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Reusable Tiptap v3 WYSIWYG rich-text editor configured to emit sanitized HTML
 * aligned with admin-backend's rich-text allowlist.
 */
export function RichTextEditor({
  value,
  onChange,
  disabled = false,
  placeholder = "Start writing content...",
  ariaLabel = "Rich text content editor",
  minHeightClassName = "min-h-[380px]",
  minCharsToPublish = 20,
  maxContentLength = 200000,
  recommendedMaxJsonBytes = 95000,
  hasError = false,
  describedBy,
}: RichTextEditorProps) {
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [linkSeedHref, setLinkSeedHref] = useState("");
  const [linkSeedNewTab, setLinkSeedNewTab] = useState(false);

  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    editable: !disabled,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4] },
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: "https",
          isAllowedUri: (url) => validateSafeRichTextHref(url) !== null,
        },
      }),
      TableKit.configure({
        table: {
          resizable: false,
        },
      }),
      Placeholder.configure({
        placeholder,
      }),
    ],
    content: value || "",
    editorProps: {
      attributes: {
        class: cn(
          "rich-prose px-5 py-4 outline-none focus:outline-none",
          minHeightClassName
        ),
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": ariaLabel,
        ...(describedBy ? { "aria-describedby": describedBy } : {}),
      },
    },
    onUpdate: ({ editor: activeEditor }) => {
      const html = activeEditor.isEmpty ? "" : activeEditor.getHTML();
      onChange(html);
    },
  });

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!disabled);
  }, [editor, disabled]);

  useEffect(() => {
    if (!editor) return;
    const currentHtml = editor.isEmpty ? "" : editor.getHTML();
    if ((value || "") !== currentHtml) {
      editor.commands.setContent(value || "", { emitUpdate: false });
    }
  }, [editor, value]);

  const plainText = extractPlainTextFromHtml(value);
  const wordCount = countWordsFromPlainText(plainText);
  const readableLength = plainText.length;
  const isNearJsonLimit = value.length > recommendedMaxJsonBytes;
  const isOverMaxLength = value.length > maxContentLength;
  const isInTable = Boolean(editor?.isActive("table"));

  const handleOpenLinkModal = () => {
    if (!editor) return;
    const attrs = editor.getAttributes("link") as {
      href?: string;
      target?: string;
    };
    setLinkSeedHref(attrs.href ?? "");
    setLinkSeedNewTab(attrs.target === "_blank");
    setLinkDialogOpen(true);
  };

  const handleSaveLink = (href: string, openInNewTab: boolean) => {
    if (!editor) return;
    editor
      .chain()
      .focus()
      .extendMarkRange("link")
      .setLink({
        href,
        target: openInNewTab ? "_blank" : null,
        rel: openInNewTab ? "noopener noreferrer" : null,
      })
      .run();
  };

  const handleRemoveLink = () => {
    if (!editor) return;
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
  };

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border bg-card transition-colors",
        hasError
          ? "border-destructive ring-1 ring-destructive/30"
          : "border-border focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20"
      )}
    >
      {/* Formatting Toolbar */}
      <div
        role="toolbar"
        aria-label="Formatting options"
        className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b border-border bg-muted/35 px-2.5 py-2 backdrop-blur-xs"
      >
        <ToolbarIconButton
          label="Undo (Ctrl+Z)"
          disabled={disabled || !editor?.can().undo()}
          onClick={() => editor?.chain().focus().undo().run()}
        >
          <Undo2 className="size-4" aria-hidden="true" />
        </ToolbarIconButton>
        <ToolbarIconButton
          label="Redo (Ctrl+Y)"
          disabled={disabled || !editor?.can().redo()}
          onClick={() => editor?.chain().focus().redo().run()}
        >
          <Redo2 className="size-4" aria-hidden="true" />
        </ToolbarIconButton>

        <ToolbarDivider />

        <ToolbarIconButton
          label="Normal paragraph"
          active={Boolean(editor?.isActive("paragraph"))}
          disabled={disabled || !editor}
          onClick={() => editor?.chain().focus().setParagraph().run()}
        >
          <Pilcrow className="size-4" aria-hidden="true" />
        </ToolbarIconButton>
        <ToolbarIconButton
          label="Heading 1"
          active={Boolean(editor?.isActive("heading", { level: 1 }))}
          disabled={disabled || !editor}
          onClick={() =>
            editor?.chain().focus().toggleHeading({ level: 1 }).run()
          }
        >
          <Heading1 className="size-4" aria-hidden="true" />
        </ToolbarIconButton>
        <ToolbarIconButton
          label="Heading 2"
          active={Boolean(editor?.isActive("heading", { level: 2 }))}
          disabled={disabled || !editor}
          onClick={() =>
            editor?.chain().focus().toggleHeading({ level: 2 }).run()
          }
        >
          <Heading2 className="size-4" aria-hidden="true" />
        </ToolbarIconButton>
        <ToolbarIconButton
          label="Heading 3"
          active={Boolean(editor?.isActive("heading", { level: 3 }))}
          disabled={disabled || !editor}
          onClick={() =>
            editor?.chain().focus().toggleHeading({ level: 3 }).run()
          }
        >
          <Heading3 className="size-4" aria-hidden="true" />
        </ToolbarIconButton>

        <ToolbarDivider />

        <ToolbarIconButton
          label="Bold (Ctrl+B)"
          active={Boolean(editor?.isActive("bold"))}
          disabled={disabled || !editor}
          onClick={() => editor?.chain().focus().toggleBold().run()}
        >
          <Bold className="size-4" aria-hidden="true" />
        </ToolbarIconButton>
        <ToolbarIconButton
          label="Italic (Ctrl+I)"
          active={Boolean(editor?.isActive("italic"))}
          disabled={disabled || !editor}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        >
          <Italic className="size-4" aria-hidden="true" />
        </ToolbarIconButton>
        <ToolbarIconButton
          label="Underline (Ctrl+U)"
          active={Boolean(editor?.isActive("underline"))}
          disabled={disabled || !editor}
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
        >
          <UnderlineIcon className="size-4" aria-hidden="true" />
        </ToolbarIconButton>
        <ToolbarIconButton
          label="Strikethrough"
          active={Boolean(editor?.isActive("strike"))}
          disabled={disabled || !editor}
          onClick={() => editor?.chain().focus().toggleStrike().run()}
        >
          <Strikethrough className="size-4" aria-hidden="true" />
        </ToolbarIconButton>
        <ToolbarIconButton
          label="Inline code"
          active={Boolean(editor?.isActive("code"))}
          disabled={disabled || !editor}
          onClick={() => editor?.chain().focus().toggleCode().run()}
        >
          <Code className="size-4" aria-hidden="true" />
        </ToolbarIconButton>

        <ToolbarDivider />

        <ToolbarIconButton
          label="Bullet list"
          active={Boolean(editor?.isActive("bulletList"))}
          disabled={disabled || !editor}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        >
          <List className="size-4" aria-hidden="true" />
        </ToolbarIconButton>
        <ToolbarIconButton
          label="Numbered list"
          active={Boolean(editor?.isActive("orderedList"))}
          disabled={disabled || !editor}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="size-4" aria-hidden="true" />
        </ToolbarIconButton>
        <ToolbarIconButton
          label="Blockquote"
          active={Boolean(editor?.isActive("blockquote"))}
          disabled={disabled || !editor}
          onClick={() => editor?.chain().focus().toggleBlockquote().run()}
        >
          <Quote className="size-4" aria-hidden="true" />
        </ToolbarIconButton>
        <ToolbarIconButton
          label="Horizontal divider"
          disabled={disabled || !editor}
          onClick={() => editor?.chain().focus().setHorizontalRule().run()}
        >
          <Minus className="size-4" aria-hidden="true" />
        </ToolbarIconButton>

        <ToolbarDivider />

        <ToolbarIconButton
          label={editor?.isActive("link") ? "Edit link" : "Insert link"}
          active={Boolean(editor?.isActive("link"))}
          disabled={disabled || !editor}
          onClick={handleOpenLinkModal}
        >
          <Link2 className="size-4" aria-hidden="true" />
        </ToolbarIconButton>

        <ToolbarIconButton
          label="Insert 3×3 table"
          active={isInTable}
          disabled={disabled || !editor}
          onClick={() =>
            editor
              ?.chain()
              .focus()
              .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
              .run()
          }
        >
          <TableIcon className="size-4" aria-hidden="true" />
        </ToolbarIconButton>

        {isInTable ? (
          <>
            <ToolbarIconButton
              label="Add table row below"
              disabled={disabled || !editor}
              onClick={() => editor?.chain().focus().addRowAfter().run()}
            >
              <span className="inline-flex items-center gap-0.5">
                <Rows className="size-3.5" aria-hidden="true" />
                <Plus className="size-2.5" aria-hidden="true" />
              </span>
            </ToolbarIconButton>
            <ToolbarIconButton
              label="Add table column after"
              disabled={disabled || !editor}
              onClick={() => editor?.chain().focus().addColumnAfter().run()}
            >
              <span className="inline-flex items-center gap-0.5">
                <Columns className="size-3.5" aria-hidden="true" />
                <Plus className="size-2.5" aria-hidden="true" />
              </span>
            </ToolbarIconButton>
            <ToolbarIconButton
              label="Delete current row"
              disabled={disabled || !editor}
              onClick={() => editor?.chain().focus().deleteRow().run()}
            >
              <Rows className="size-3.5 text-destructive" aria-hidden="true" />
            </ToolbarIconButton>
            <ToolbarIconButton
              label="Delete current column"
              disabled={disabled || !editor}
              onClick={() => editor?.chain().focus().deleteColumn().run()}
            >
              <Columns
                className="size-3.5 text-destructive"
                aria-hidden="true"
              />
            </ToolbarIconButton>
            <ToolbarIconButton
              label="Delete table"
              disabled={disabled || !editor}
              onClick={() => editor?.chain().focus().deleteTable().run()}
            >
              <Trash2
                className="size-3.5 text-destructive"
                aria-hidden="true"
              />
            </ToolbarIconButton>
          </>
        ) : null}

        <ToolbarDivider />

        <ToolbarIconButton
          label="Clear formatting"
          disabled={disabled || !editor}
          onClick={() =>
            editor?.chain().focus().unsetAllMarks().clearNodes().run()
          }
        >
          <RemoveFormatting className="size-4" aria-hidden="true" />
        </ToolbarIconButton>
      </div>

      {/* Editor Canvas */}
      <div
        className={cn(
          "bg-card",
          disabled && "cursor-not-allowed bg-muted/20 opacity-80"
        )}
      >
        <EditorContent editor={editor} />
      </div>

      {/* Live Document Metrics Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/25 px-4 py-2 text-[0.72rem] text-muted-foreground">
        <div className="flex flex-wrap items-center gap-3 tabular-nums">
          <span>
            {wordCount} word{wordCount === 1 ? "" : "s"}
          </span>
          <span>
            {readableLength.toLocaleString("en-IN")} readable character
            {readableLength === 1 ? "" : "s"}
          </span>
          {readableLength < minCharsToPublish ? (
            <span className="text-warning">
              Need {minCharsToPublish - readableLength} more readable chars to
              publish
            </span>
          ) : (
            <span className="text-success">Ready to publish</span>
          )}
        </div>

        <div className="tabular-nums">
          {isOverMaxLength ? (
            <span className="font-medium text-destructive">
              Content exceeds maximum {maxContentLength.toLocaleString("en-IN")}{" "}
              characters
            </span>
          ) : isNearJsonLimit ? (
            <span className="text-warning">
              Approaching request size limit
            </span>
          ) : (
            <span>Pasted styles are automatically cleaned</span>
          )}
        </div>
      </div>

      <LinkEditorDialog
        key={`link-dialog-${linkDialogOpen}-${linkSeedHref}-${linkSeedNewTab}`}
        open={linkDialogOpen}
        initialHref={linkSeedHref}
        initialNewTab={linkSeedNewTab}
        hasExistingLink={Boolean(editor?.isActive("link"))}
        onOpenChange={setLinkDialogOpen}
        onSave={handleSaveLink}
        onRemove={handleRemoveLink}
      />
    </div>
  );
}
