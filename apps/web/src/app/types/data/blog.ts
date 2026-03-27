export type BlogCategory = {
  name: string;
  display_name: string;
};

export type Post = {
  uuid: string;
  title: string;
  slug: string;
  keywords: string;
  content: string;
  created_at: string; // ISO 8601 string
  author_username: string;
  author_pfp: string;
  author_pfp_preview_hash: string;
  author_pfp_storage_version: 1 | 2;
  categories: BlogCategory[];
  image_url: string;
  summary: string;
};

export type PartialPost = Omit<Post, 'content'>;
