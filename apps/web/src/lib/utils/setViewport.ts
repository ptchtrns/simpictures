"use client";

export interface ViewportObject {
  themeColor?: string;
  viewport?: string;
}

export function setViewportMeta(meta: ViewportObject) {
  const head = document.head;

  function setMetaTag(name: string, content: string) {
    let tag = head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
    if (!tag) {
      tag = document.createElement("meta");
      tag.setAttribute("name", name);
      head.appendChild(tag);
    }
    tag.setAttribute("content", content);
  }

  if (meta.themeColor) setMetaTag("theme-color", meta.themeColor);
  if (meta.viewport) setMetaTag("viewport", meta.viewport);
}
