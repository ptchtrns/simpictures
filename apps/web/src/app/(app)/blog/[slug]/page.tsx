import { notFound } from 'next/navigation';
import { getBlogPost } from '@/services/blog/blog.service';
import BlogPostPage from '@/components/feature/blog/BlogPostPage';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [error, article] = await getBlogPost((await params).slug);
  if (error) return notFound();
  return {
    title: article.title,
    description: article.summary,
    keywords: article.keywords,
    openGraph: {
      title: `${article.title} - SimPictures Blog`,
      description: article.summary,
      images: [
        {
          url: article.imageUrl,
          type: 'image/jpeg',
          width: 1200,
          height: 630,
        },
      ],
      card: `${article.title} - SimPictures Blog`,
      siteName: 'SimPictures',
    },
  };
}

const Page = async ({ params }: { params: Promise<{ slug: string }> }) => {
  const [error, article] = await getBlogPost((await params).slug);
  if (error) return notFound();
  return <BlogPostPage article={article} />;
};

export default Page;
