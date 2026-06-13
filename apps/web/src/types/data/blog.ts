export type BlogCategory = {
  name: string;
  displayName: string;
};

export type Post = {
  uuid: string;
  title: string;
  slug: string;
  keywords: string;
  content: string;
  createdAt: string; // ISO 8601 string
  authorUsername: string;
  authorPfp: string;
  authorPfpPreviewHash: string;
  authorPfpStorageVersion: 1 | 2;
  categories: BlogCategory[];
  imageUrl: string;
  summary: string;
};

export type PartialPost = Omit<Post, 'content'>;
