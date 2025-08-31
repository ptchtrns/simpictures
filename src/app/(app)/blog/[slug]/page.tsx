import { pfpWithPreview } from "@/lib/profileImages";
import { faAngleRight } from "@fortawesome/free-solid-svg-icons";
import Image from "next/image";
import Link from "next/link";
import { readingTime } from "reading-time-estimator";
import { StyledButton } from "@/app/components/styledComponents/StyledButton";
import SocialMedia from "@/app/components/SocialMedia";
import { PartialPost, Post } from "@/app/types/data/blog";
import fetchBlogPost from "@/app/api/v1/blog/[slug]/fetchBlogPost";
import { notFound } from "next/navigation";
import fetchBlogPosts from "@/app/api/v1/blog/fetchBlogPosts";
import { MDXRemote, MDXRemoteOptions } from "next-mdx-remote-client/rsc";
import { CustomMDXComponents } from "../../CustomMDXComponents";
import rehypeSlug from "rehype-slug";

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
          type: "image/jpeg",
          width: 1200,
          height: 630,
        },
      ],
      card: `${article.title} - SimPictures Blog`,
      siteName: "SimPictures",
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
  const time = readingTime(article.content, 200);
  const options: MDXRemoteOptions = {
    mdxOptions: {
      rehypePlugins: [
        rehypeSlug,
      ],
    },
  };
  return (
    <div className="items-center">
      <div className="mt-6">
        <div
          className="relative rounded-lg overflow-hidden max-h-[55vh] mx-auto"
          style={{ aspectRatio: "1.91/1" }}
        >
          <Image
            src={article.image_url}
            fill
            alt={article.title}
            quality={100}
          />
        </div>
        <div className="flex flex-col md:flex-row mt-4 align-top">
          <div className="w-64 flex-shrink-0 block">
            <Link
              href={
                process.env.NEXT_PUBLIC_APP_AVAILABLE === "TRUE"
                  ? "https://simpictures.com/member/" + article.author_username
                  : ""
              }
              className="inline-block"
            >
              <div className="size-14 md:size-20 mt-6 md:mt-16 relative rounded-full overflow-hidden">
                <Image
                  {...pfpWithPreview(
                    article.author_pfp,
                    article.author_pfp_preview_hash,
                  )}
                  alt={article.author_username + " profile picture"}
                  fill
                />
              </div>
              <div>
                <span className="mt-2 block font-bold">
                  by {article.author_username}
                </span>
                <span className="text-color-secondary block">
                  {new Date(article.created_at).toLocaleString("en-gb", {
                    month: "long",
                  })}{" "}
                  {new Date(article.created_at).toLocaleString("de-de", {
                    day: "2-digit",
                  })}
                  , {new Date(article.created_at).getFullYear()}
                </span>
              </div>
            </Link>
          </div>
          <div className="grow">
            <h1 className="mt-6 md:mt-8">{article.title}</h1>
            <span className="text-color-secondary mt-3 block">{time.text}</span>
            <article>
              <MDXRemote
                source={article.content}
                components={CustomMDXComponents}
                options={options}
              />
            </article>
            <span className="block text-color-secondary">Tags:</span>
            {article.categories.map((category) => (
              <div
                className="inline-block px-2.5 py-0.5 btn-blue rounded-full !font-normal mr-1 mb-1 text-sm mt-3"
                key={"article-" + category.name}
              >
                {category.display_name}
              </div>
            ))}
            <h5 className="mt-6 mb-2 text-color-secondary">
              Follow SimPictures on:
            </h5>
            <SocialMedia />
          </div>
        </div>
        <Link
          href={
            process.env.NEXT_PUBLIC_APP_AVAILABLE === "TRUE"
              ? "https://simpictures.com/"
              : "/"
          }
          className="block-element bg-gradient-to-l dark:bg-gradient-to-r from-sp-blue-600 via-sp-blue-300 to-sp-blue-100 with-border p-8 mt-8 block"
        >
          <h2 className="font-extrabold">Discover SimPictures</h2>
          <p className="mt-2">The perfect place for your screenshots</p>
          <StyledButton
            text="Start exploring"
            icon={faAngleRight}
            className="inline-block mt-6 text-white"
            buttonClassName="btn btn-green"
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
              <Link href={"/blog/" + article.slug} className="block">
                <div
                  className="w-full relative rounded-lg overflow-hidden flex-shrink-0"
                  style={{ aspectRatio: "1.91/1" }}
                >
                  <Image src={article.image_url} fill alt={article.summary} />
                </div>
                <div className="flex grow items-center pt-6 pb-4 pr-8 gap-2">
                  <div className="grow">
                    <h2 className="font-extrabold">{article.title}</h2>
                    <span className="block mt-2 text-sm text-color-secondary">
                      {new Date(article.created_at).toLocaleString("en-gb", {
                        month: "long",
                      })}{" "}
                      {new Date(article.created_at).toLocaleString("de-de", {
                        day: "2-digit",
                      })}
                      , {new Date(article.created_at).getFullYear()}
                    </span>
                    {article.categories.map((category) => (
                      <div
                        className="inline-block px-2.5 py-0.5 btn-blue rounded-full !font-normal mr-1 mb-1 text-sm mt-2"
                        key={"article-" + index + "-" + category.name}
                      >
                        {category.display_name}
                      </div>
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
