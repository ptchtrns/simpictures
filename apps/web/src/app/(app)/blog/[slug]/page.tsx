import { faAngleRight } from '@fortawesome/free-solid-svg-icons';
import Image from 'next/image';
import Link from 'next/link';
import { readingTime } from 'reading-time-estimator';
import { Button } from '@/components/common/Button';
import SocialMedia from '@/components/layout/SocialMedia';
import { PartialPost, Post } from '@/app/types/data/blog';
import fetchBlogPost from '@/repositories/blog/fetchBlogPost';
import { notFound } from 'next/navigation';
import fetchBlogPosts from '@/repositories/blog/fetchBlogPosts';
import { MDXRemote, MDXRemoteOptions } from 'next-mdx-remote-client/rsc';
import { CustomMDXComponents } from '@/components/feature/mdx/CustomMDXComponents';
import rehypeSlug from 'rehype-slug';
import { LabelDiv } from '@/components/common/Label';
import { generatePfpWithPreview } from '@/lib/utils/generatePfpWithPreview';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const article: Post | null = await fetchBlogPost((await params).slug);
  if (!article) return notFound();
  return {
    title: article.title,
    description: article.summary,
    keywords: article.keywords,
    openGraph: {
      title: `${article.title} - SimPictures Blog`,
      description: article.summary,
      images: [
        {
          url: article.image_url,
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

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const article: Post | null = await fetchBlogPost((await params).slug);
  if (!article) return notFound();
  const time = readingTime(article.content, { wordsPerMinute: 200 });
  const options: MDXRemoteOptions = {
    mdxOptions: {
      rehypePlugins: [rehypeSlug],
    },
  };
  return (
    <div className="items-center">
      <div className="mt-6">
        <div
          className="relative rounded-lg overflow-hidden max-h-[55vh] mx-auto"
          style={{ aspectRatio: '1.91/1' }}
        >
          <Image
            src={article.image_url}
            fill
            alt={article.title}
            quality={100}
          />
        </div>
        <div className="flex flex-col md:flex-row mt-2 align-top">
          <div className="w-48 xl:w-64 shrink-0 hidden md:block">
            <Link
              href={'/member/' + article.author_username}
              className="inline-block"
            >
              <div className="size-20 mt-16 relative rounded-full overflow-hidden">
                <Image
                  {...generatePfpWithPreview(
                    article.author_pfp,
                    article.author_pfp_preview_hash,
                    article.author_pfp_storage_version,
                    'small',
                  )}
                  alt={article.author_username + ' profile picture'}
                  fill
                />
              </div>
              <div>
                <span className="mt-2 block font-bold">
                  by {article.author_username}
                </span>
                <span className="text-sp-gray-500 dark:text-sp-gray-400 block">
                  {new Date(article.created_at).toLocaleString('en-gb', {
                    month: 'long',
                  })}{' '}
                  {new Date(article.created_at).toLocaleString('de-de', {
                    day: '2-digit',
                  })}
                  , {new Date(article.created_at).getFullYear()}
                </span>
              </div>
            </Link>
          </div>
          <div className="grow min-w-0">
            <h1 className="mt-6 md:mt-8 mb-2">{article.title}</h1>
            <span className="py-2 flex flex-wrap md:hidden items-center gap-2">
              Published by{' '}
              <Link
                href={'/member/' + article.author_username}
                className="inline-flex items-center gap-2 font-bold"
              >
                <div className="size-6 inline-block relative">
                  <Image
                    {...generatePfpWithPreview(
                      article.author_pfp,
                      article.author_pfp_preview_hash,
                      article.author_pfp_storage_version,
                      'small',
                    )}
                    fill
                    alt={`${article.author_username}'s profile picture`}
                    quality={100}
                    className="rounded-full"
                  />
                </div>
                {article.author_username}
              </Link>
              on{' '}
              {new Date(article.created_at).toLocaleString('en-gb', {
                month: 'long',
              })}{' '}
              {new Date(article.created_at).toLocaleString('de-de', {
                day: '2-digit',
              })}
              , {new Date(article.created_at).getFullYear()}
            </span>
            <span className="text-sp-gray-500 dark:text-sp-gray-400 block">
              {time.text}
            </span>
            <span className="text-sp-gray-500 dark:text-sp-gray-400 block"></span>
            <article>
              <MDXRemote
                source={article.content}
                components={CustomMDXComponents}
                options={options}
              />
            </article>
            <span className="block text-sp-gray-500 dark:text-sp-gray-400">
              Tags:
            </span>
            {article.categories.map((category) => (
              <LabelDiv
                key={`article-${category.name}`}
                text={category.display_name}
                className="mt-2"
              />
            ))}
            <p className="mt-6 mb-2 text-sp-gray-500 dark:text-sp-gray-400">
              Follow SimPictures on:
            </p>
            <SocialMedia />
          </div>
        </div>
        <Link
          href={'/'}
          className="bg-linear-to-l dark:bg-linear-to-r from-sp-blue-600 via-sp-blue-300 to-sp-blue-100 p-8 mt-8 block rounded-xl"
        >
          <h2 className="font-extrabold">Discover SimPictures</h2>
          <p className="mt-2">The perfect place for your screenshots</p>
          <Button
            text="Start exploring"
            icon={faAngleRight}
            className="mt-6"
            variant="green"
          />
        </Link>
      </div>
      <ReadMore uuid={article.uuid} />
    </div>
  );
}

const ReadMore = async ({ uuid }: { uuid: string }) => {
  const articles: PartialPost[] = (await fetchBlogPosts(uuid)).slice(0, 3);
  return (
    <>
      <h2 className="mt-8 text-2xl">More articles</h2>
      <div className="mt-8 grid md:grid-cols-2 xl:grid-cols-3 gap-10">
        {articles.map((article: PartialPost, index) => {
          return (
            <div key={article.uuid}>
              <Link href={'/blog/' + article.slug} className="block">
                <div
                  className="w-full relative rounded-lg overflow-hidden shrink-0"
                  style={{ aspectRatio: '1.91/1' }}
                >
                  <Image src={article.image_url} fill alt={article.summary} />
                </div>
                <div className="flex grow items-center pt-6 pb-4 pr-8 gap-2">
                  <div className="grow">
                    <h2 className="font-extrabold">{article.title}</h2>
                    <span className="block mt-2 text-sm text-sp-gray-500 dark:text-sp-gray-400">
                      {new Date(article.created_at).toLocaleString('en-gb', {
                        month: 'long',
                      })}{' '}
                      {new Date(article.created_at).toLocaleString('de-de', {
                        day: '2-digit',
                      })}
                      , {new Date(article.created_at).getFullYear()}
                    </span>
                    {article.categories.map((category) => (
                      <LabelDiv
                        key={`article-${index}-${category.name}`}
                        text={category.display_name}
                        className="mt-2"
                      />
                    ))}
                  </div>
                </div>
              </Link>
            </div>
          );
        })}
      </div>
    </>
  );
};
