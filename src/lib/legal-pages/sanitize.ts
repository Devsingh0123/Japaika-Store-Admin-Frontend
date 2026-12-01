import { validateSafeLegalHref } from "@/lib/legal-pages/schemas";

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
    const safeHref = rawHref ? validateSafeLegalHref(rawHref) : null;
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
 * safe against XSS even before saving.
 */
export function sanitizeLegalPreviewHtml(rawHtml: string): string {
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
