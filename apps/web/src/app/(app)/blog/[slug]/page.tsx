import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getBlogPost } from '@/services/blog/blog.service';
import BlogPostPage from '@/components/feature/blog/BlogPostPage';
import JsonLd from '@/components/common/JsonLd';
import { pageMetadata } from '@/lib/utils/pageMetadata';
import { blogPostData, breadcrumbData } from '@/lib/utils/structuredData';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const [error, article] = await getBlogPost((await params).slug);
  if (error) return notFound();
  return {
    ...pageMetadata({
      title: article.title,
      description: article.summary,
      path: `/blog/${article.slug}`,
      image: {
        url: article.imageUrl,
        width: 1200,
        height: 630,
        alt: article.title,
      },
      // Other articles are shared by link only
      index: article.visibility === 'public',
      openGraph: {
        type: 'article',
        publishedTime: new Date(article.createdAt).toISOString(),
        authors: [article.authorUsername],
      },
    }),
    keywords: article.keywords,
  };
}

const Page = async ({ params }: { params: Promise<{ slug: string }> }) => {
  const [error, article] = await getBlogPost((await params).slug);
  if (error) return notFound();
  return (
    <>
      <JsonLd data={blogPostData(article)} />
      <JsonLd
        data={breadcrumbData([
          { name: 'Blog', path: '/blog' },
          { name: article.title, path: `/blog/${article.slug}` },
        ])}
      />
      <BlogPostPage article={article} />
    </>
  );
};

export default Page;
