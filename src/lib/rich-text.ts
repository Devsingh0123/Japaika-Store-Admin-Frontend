export function validateSafeRichTextHref(rawHref: string): string | null {
  const trimmed = rawHref.trim();
  if (!trimmed || /[\x00-\x1F\x7F]/.test(trimmed)) {
    return null;
  }

  if (
    (trimmed.startsWith("/") && !trimmed.startsWith("//")) ||
    trimmed.startsWith("#")
  ) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (["http:", "https:", "mailto:", "tel:"].includes(parsed.protocol)) {
      return trimmed;
    }
  } catch {
    return null;
  }

  return null;
}

export function extractPlainTextFromHtml(html: string): string {
  if (!html) return "";
  const withBreaks = html
    .replace(/<\s*br\s*\/?>/gi, " ")
    .replace(/<\/\s*(p|h[1-6]|li|blockquote|pre|tr|th|td)\s*>/gi, " ");
  const stripped = withBreaks.replace(/<[^>]+>/g, "");
  return stripped
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function countWordsFromPlainText(plainText: string): number {
  if (!plainText) return 0;
  return plainText.split(/\s+/).filter(Boolean).length;
}

const ALLOWED_PREVIEW_TAGS = new Set([
  "p",
  "br",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "del",
  "ul",
  "ol",
  "li",
  "blockquote",
  "hr",
  "a",
  "code",
  "pre",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "sub",
  "sup",
]);

const VOID_TAGS = new Set(["br", "hr"]);

const STRIP_WHOLE_SUBTREE_TAGS = new Set([
  "script",
  "style",
  "iframe",
  "object",
  "embed",
  "svg",
  "math",
  "form",
  "input",
  "button",
  "textarea",
  "select",
  "meta",
  "link",
  "base",
  "xml",
]);

function sanitizeNode(node: Node, doc: Document): Node | null {
  if (node.nodeType === Node.TEXT_NODE) {
    return doc.createTextNode(node.textContent ?? "");
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }

  const element = node as Element;
  let tag = element.tagName.toLowerCase();

  if (STRIP_WHOLE_SUBTREE_TAGS.has(tag)) {
    return null;
  }

  if (tag === "div") {
    tag = "p";
  }

  if (!ALLOWED_PREVIEW_TAGS.has(tag)) {
    const fragment = doc.createDocumentFragment();
    for (const child of Array.from(element.childNodes)) {
      const cleaned = sanitizeNode(child, doc);
      if (cleaned) {
        fragment.appendChild(cleaned);
      }
    }
    return fragment;
  }

  const cleanEl = doc.createElement(tag);

  if (tag === "a") {
    const rawHref = element.getAttribute("href");
    const safeHref = rawHref ? validateSafeRichTextHref(rawHref) : null;
    if (safeHref) {
      cleanEl.setAttribute("href", safeHref);
      const target = element.getAttribute("target");
      if (target && target.toLowerCase() === "_blank") {
        cleanEl.setAttribute("target", "_blank");
        cleanEl.setAttribute("rel", "noopener noreferrer");
      }
    }
  } else if (tag === "th" || tag === "td") {
    for (const spanAttr of ["colspan", "rowspan"]) {
      const rawVal = element.getAttribute(spanAttr);
      if (rawVal && /^\d+$/.test(rawVal)) {
        const num = Number(rawVal);
        if (num >= 1 && num <= 20) {
          cleanEl.setAttribute(spanAttr, String(num));
        }
      }
    }
  }

  if (!VOID_TAGS.has(tag)) {
    for (const child of Array.from(element.childNodes)) {
      const cleaned = sanitizeNode(child, doc);
      if (cleaned) {
        cleanEl.appendChild(cleaned);
      }
    }
  }

  return cleanEl;
}

/**
 * Sanitizes rich-text HTML in the browser using the same allowlist as
 * admin-backend's `sanitizeRichTextHtml`, making live storefront previews
 * safe against XSS before or after saving.
 */
export function sanitizeRichTextPreviewHtml(rawHtml: string): string {
  if (!rawHtml || typeof DOMParser === "undefined") {
    return "";
  }

  const parser = new DOMParser();
  const parsed = parser.parseFromString(rawHtml, "text/html");
  const container = parsed.createElement("div");

  for (const child of Array.from(parsed.body.childNodes)) {
    const cleaned = sanitizeNode(child, parsed);
    if (cleaned) {
      container.appendChild(cleaned);
    }
  }

  return container.innerHTML;
}
