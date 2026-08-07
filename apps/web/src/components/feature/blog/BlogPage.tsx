'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { PartialPostRow } from '@/db/queries/blog';
import { useEffect, useState } from 'react';
import SkeletonElement from '@/components/common/SkeletonElement';
import { LabelDiv } from '@/components/common/Label';
import { cn } from '@/lib/utils/cn';

const BlogPage = () => {
  const [articles, setArticles] = useState<PartialPostRow[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const fetchArticles = async () => {
      const data = await fetch('/api/v1/blog')
        .then((r) => r.json())
        .then((res) => res.data);
      setArticles(data);
      setLoading(false);
    };
    fetchArticles();
  }, []);
  return (
    <div className="items-center">
      <h1 className="mt-6">Blog</h1>
      {loading ? (
        <div>
          <SkeletonElement className="mt-10 max-h-[55vh] mx-auto aspect-[1.91/1]" />
          <SkeletonElement className="h-10 max-w-96 mt-6 md:mt-8" />
          <SkeletonElement className="h-5 max-w-40 mt-2" />
          <div className="mx-8 md:mx-0 grid md:grid-cols-2 xl:grid-cols-3 gap-10">
            <div>
              <SkeletonElement className="mt-10 max-h-[55vh] mx-auto aspect-[1.91/1]" />
              <SkeletonElement className="h-6 max-w-64 mt-6" />
              <SkeletonElement className="h-4 max-w-40 mt-2" />
            </div>
            <div>
              <SkeletonElement className="mt-10 max-h-[55vh] mx-auto aspect-[1.91/1]" />
              <SkeletonElement className="h-6 max-w-64 mt-6" />
              <SkeletonElement className="h-4 max-w-40 mt-2" />
            </div>
            <div>
              <SkeletonElement className="mt-10 max-h-[55vh] mx-auto aspect-[1.91/1]" />
              <SkeletonElement className="h-6 max-w-64 mt-6" />
              <SkeletonElement className="h-4 max-w-40 mt-2" />
            </div>
          </div>
        </div>
      ) : (
        articles[0] && (
          <div>
            <Link href={'/blog/' + articles[0].slug}>
              <div
                className={cn(
                  'aspect-[1.91/1] mt-10 relative rounded-xl overflow-hidden max-h-[55vh] mx-auto',
                )}
              >
                <Image
                  src={articles[0].imageUrl}
                  fill
                  alt={articles[0].title}
                  quality={100}
                />
              </div>
              <h2 className="mt-6 md:mt-8">{articles[0].title}</h2>
              <span className="block mt-2 text-sp-gray-500 dark:text-sp-gray-400">
                {new Date(articles[0].createdAt).toLocaleString('en-gb', {
                  month: 'long',
                })}{' '}
                {new Date(articles[0].createdAt).toLocaleString('de-de', {
                  day: '2-digit',
                })}
                , {new Date(articles[0].createdAt).getFullYear()}
              </span>
              {articles[0].categories.map((category) => (
                <LabelDiv
                  key={'article-top-' + category.name}
                  text={category.displayName}
                  className="mt-2"
                />
              ))}
            </Link>
            <div className="mt-10 md:mt-16 mx-0 grid grid-cols-2 xl:grid-cols-3 gap-4 md:gap-10">
              {articles.slice(1).map((article: PartialPostRow, index) => {
                return (
                  <div key={article.uuid}>
                    <Link
                      href={'/blog/' + article.slug}
                      className="flex flex-col"
                    >
                      <div
                        className={cn(
                          'aspect-[1.91/1] relative rounded-xl overflow-hidden shrink-0',
                        )}
                      >
                        <Image
                          src={article.imageUrl}
                          alt={article.title}
                          fill
                        />
                      </div>
                      <div className="flex grow items-center mt-4 pb-2 pr-8 gap-2">
                        <div className="grow">
                          <h2 className="font-extrabold text-lg md:text-lg">
                            {article.title}
                          </h2>
                          <span className="block mt-2 text-sp-gray-500 dark:text-sp-gray-400">
                            {new Date(article.createdAt).toLocaleString(
                              'en-gb',
                              {
                                month: 'long',
                              },
                            )}{' '}
                            {new Date(article.createdAt).toLocaleString(
                              'de-de',
                              {
                                day: '2-digit',
                              },
                            )}
                            , {new Date(article.createdAt).getFullYear()}
                          </span>
                          {article.categories.map((category) => (
                            <LabelDiv
                              key={`article-${index}-${category.name}`}
                              text={category.displayName}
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
          </div>
        )
      )}
    </div>
  );
};

export default BlogPage;
