import 'server-only';

import { ok, err } from '@/lib/utils/result';
import { selectBlogPosts, selectBlogPost } from '@/db/queries/blog';

export async function getBlogPosts(excludedUuid: string) {
  const rows = await selectBlogPosts(excludedUuid);
  return ok(rows);
}

export async function getBlogPost(slug: string) {
  const post = await selectBlogPost(slug);
  if (!post) return err({ reason: 'PostNotFound' as const });
  return ok(post);
}
