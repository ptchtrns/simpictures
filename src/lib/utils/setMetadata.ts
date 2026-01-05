"use client";

export interface OpenGraphImage {
  url: string;
  type?: string;
  width?: number;
  height?: number;
  alt?: string;
}

export interface OpenGraph {
  title?: string;
  description?: string;
  url?: string;
  images?: OpenGraphImage[];
  siteName?: string;
  locale?: string;
  license?: string;
  type?: string;
  username?: string;
}

export interface Article {
  publishedTime?: string;
  author?: string;
}

export interface MetadataObject {
  title?: string;
  description?: string;
  author?: string;
  keywords?: string[];
  openGraph?: OpenGraph;
  article?: Article;
}

function setMetadata(meta: MetadataObject) {
  const head = document.head;

  function setMetaTag(
    nameOrProperty: string,
    content: string,
    isProperty = false,
  ) {
    const selector = isProperty
      ? `meta[property="${nameOrProperty}"]`
      : `meta[name="${nameOrProperty}"]`;
    let tag = head.querySelector<HTMLMetaElement>(selector);
    if (!tag) {
      tag = document.createElement("meta");
      if (isProperty) tag.setAttribute("property", nameOrProperty);
      else tag.setAttribute("name", nameOrProperty);
      head.appendChild(tag);
    }
    tag.setAttribute("content", content);
  }

  // Title
  if (meta.title) {
    let titleTag = head.querySelector("title");
    if (!titleTag) {
      titleTag = document.createElement("title");
      head.appendChild(titleTag);
    }
    titleTag.textContent = meta.title;
  }

  if (meta.description) setMetaTag("description", meta.description);
  if (meta.author) setMetaTag("author", meta.author);
  if (meta.keywords) setMetaTag("keywords", meta.keywords.join(", "));

  // Open Graph
  if (meta.openGraph) {
    const og = meta.openGraph;
    if (og.title) setMetaTag("og:title", og.title, true);
    if (og.description) setMetaTag("og:description", og.description, true);
    if (og.url) setMetaTag("og:url", og.url, true);
    if (og.siteName) setMetaTag("og:site_name", og.siteName, true);
    if (og.type) setMetaTag("og:type", og.type, true);
    if (og.locale) setMetaTag("og:locale", og.locale, true);
    if (og.license) setMetaTag("og:license", og.license, true);
    if (og.username) setMetaTag("og:username", og.username, true);

    og.images?.forEach((img) => {
      setMetaTag("og:image", img.url, true);
      if (img.type) setMetaTag("og:image:type", img.type, true);
      if (img.width) setMetaTag("og:image:width", img.width.toString(), true);
      if (img.height)
        setMetaTag("og:image:height", img.height.toString(), true);
      if (img.alt) setMetaTag("og:image:alt", img.alt, true);
    });
  }

  // Article
  if (meta.article) {
    const art = meta.article;
    if (art.publishedTime)
      setMetaTag("article:published_time", art.publishedTime, true);
    if (art.author) setMetaTag("article:author", art.author, true);
  }
}

export default setMetadata;
