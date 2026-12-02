import type { ContentDocument } from "../content/model";
import { editorAreas } from "../content/pages";

export function previewTarget(content: ContentDocument, area: string, selectedId?: string) {
  const anchorId = content.inserted.find(block => block.id === selectedId)?.afterId ?? selectedId;
  if (area === "footer" && anchorId?.startsWith("page.footer.")) {
    return { page: "contacto", commercial: true, href: "/contacto" };
  }
  return {
    page: area === "navbar" || area === "footer" ? "landing" : area,
    commercial: area !== "navbar" || !anchorId?.startsWith("navbar.#"),
    href: editorAreas.find(([id]) => id === area)?.[2] ?? "/",
  };
}
