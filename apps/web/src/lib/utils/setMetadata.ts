'use client';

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

function getMetadata(): MetadataObject {
  // Check if we're in a browser environment
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return {}; // Return empty object during SSR
  }

  const body = document.body;

  function getMetaContent(
    nameOrProperty: string,
    isProperty = false,
  ): string | undefined {
    const selector = isProperty
      ? `meta[property="${nameOrProperty}"]`
      : `meta[name="${nameOrProperty}"]`;
    const tag = body.querySelector<HTMLMetaElement>(selector);
    return tag?.getAttribute('content') || undefined;
  }

  function getAllMetaContents(
    nameOrProperty: string,
    isProperty = false,
  ): string[] {
    const selector = isProperty
      ? `meta[property="${nameOrProperty}"]`
      : `meta[name="${nameOrProperty}"]`;
    const tags = body.querySelectorAll<HTMLMetaElement>(selector);
    return Array.from(tags)
      .map((tag) => tag.getAttribute('content'))
      .filter((content): content is string => content !== null);
  }

  const meta: MetadataObject = {};

  // Title
  const titleTag = body.querySelector('title');
  if (titleTag?.textContent) {
    meta.title = titleTag.textContent;
  }

  // Basic meta tags
  const description = getMetaContent('description');
  if (description) meta.description = description;

  const author = getMetaContent('author');
  if (author) meta.author = author;

  const keywords = getMetaContent('keywords');
  if (keywords) {
    meta.keywords = keywords.split(',').map((k) => k.trim());
  }

  // Open Graph
  const ogTitle = getMetaContent('og:title', true);
  const ogDescription = getMetaContent('og:description', true);
  const ogUrl = getMetaContent('og:url', true);
  const ogSiteName = getMetaContent('og:site_name', true);
  const ogType = getMetaContent('og:type', true);
  const ogLocale = getMetaContent('og:locale', true);
  const ogLicense = getMetaContent('og:license', true);
  const ogUsername = getMetaContent('og:username', true);
  const ogImageUrls = getAllMetaContents('og:image', true);

  if (
    ogTitle ||
    ogDescription ||
    ogUrl ||
    ogSiteName ||
    ogType ||
    ogLocale ||
    ogLicense ||
    ogUsername ||
    ogImageUrls.length > 0
  ) {
    meta.openGraph = {};
    if (ogTitle) meta.openGraph.title = ogTitle;
    if (ogDescription) meta.openGraph.description = ogDescription;
    if (ogUrl) meta.openGraph.url = ogUrl;
    if (ogSiteName) meta.openGraph.siteName = ogSiteName;
    if (ogType) meta.openGraph.type = ogType;
    if (ogLocale) meta.openGraph.locale = ogLocale;
    if (ogLicense) meta.openGraph.license = ogLicense;
    if (ogUsername) meta.openGraph.username = ogUsername;

    if (ogImageUrls.length > 0) {
      meta.openGraph.images = ogImageUrls.map((url) => {
        const img: OpenGraphImage = { url };
        // Note: This simplified version assumes one set of image properties
        // A more complex implementation could match properties to specific images
        const type = getMetaContent('og:image:type', true);
        const width = getMetaContent('og:image:width', true);
        const height = getMetaContent('og:image:height', true);
        const alt = getMetaContent('og:image:alt', true);

        if (type) img.type = type;
        if (width) img.width = parseInt(width, 10);
        if (height) img.height = parseInt(height, 10);
        if (alt) img.alt = alt;

        return img;
      });
    }
  }

  // Article
  const publishedTime = getMetaContent('article:published_time', true);
  const articleAuthor = getMetaContent('article:author', true);

  if (publishedTime || articleAuthor) {
    meta.article = {};
    if (publishedTime) meta.article.publishedTime = publishedTime;
    if (articleAuthor) meta.article.author = articleAuthor;
  }

  return meta;
}

function setMetadata(meta: MetadataObject) {
  const body = document.body;

  function setMetaTag(
    nameOrProperty: string,
    content: string,
    isProperty = false,
  ) {
    const selector = isProperty
      ? `meta[property="${nameOrProperty}"]`
      : `meta[name="${nameOrProperty}"]`;
    let tag = body.querySelector<HTMLMetaElement>(selector);
    if (!tag) {
      tag = document.createElement('meta');
      if (isProperty) tag.setAttribute('property', nameOrProperty);
      else tag.setAttribute('name', nameOrProperty);
      body.appendChild(tag);
    }
    tag.setAttribute('content', content);
  }

  // Title
  if (meta.title) {
    let titleTag = body.querySelector('title');
    if (!titleTag) {
      titleTag = document.createElement('title');
      body.appendChild(titleTag);
    }
    titleTag.textContent = meta.title;
  }

  if (meta.description) setMetaTag('description', meta.description);
  if (meta.author) setMetaTag('author', meta.author);
  if (meta.keywords) setMetaTag('keywords', meta.keywords.join(', '));

  // Open Graph
  if (meta.openGraph) {
    const og = meta.openGraph;
    if (og.title) setMetaTag('og:title', og.title, true);
    if (og.description) setMetaTag('og:description', og.description, true);
    if (og.url) setMetaTag('og:url', og.url, true);
    if (og.siteName) setMetaTag('og:site_name', og.siteName, true);
    if (og.type) setMetaTag('og:type', og.type, true);
    if (og.locale) setMetaTag('og:locale', og.locale, true);
    if (og.license) setMetaTag('og:license', og.license, true);
    if (og.username) setMetaTag('og:username', og.username, true);

    og.images?.forEach((img) => {
      setMetaTag('og:image', img.url, true);
      if (img.type) setMetaTag('og:image:type', img.type, true);
      if (img.width) setMetaTag('og:image:width', img.width.toString(), true);
      if (img.height)
        setMetaTag('og:image:height', img.height.toString(), true);
      if (img.alt) setMetaTag('og:image:alt', img.alt, true);
    });
  }

  // Article
  if (meta.article) {
    const art = meta.article;
    if (art.publishedTime)
      setMetaTag('article:published_time', art.publishedTime, true);
    if (art.author) setMetaTag('article:author', art.author, true);
  }
}

export { setMetadata, getMetadata };
