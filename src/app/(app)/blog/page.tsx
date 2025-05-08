import { PartialPost } from "@/app/types/data/blog";
import { pfpWithPreview } from "@/lib/profileImages";
import { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Blog",
};

export const dynamic = "force-dynamic"; // force revalidation on every request

export default async function Page() {
  const response = await fetch(process.env.NEXT_PUBLIC_BASE_URL+"/api/v1/blog");
  const articles: PartialPost[] = await response.json();
  return (
    <div className="items-center">
      <h1 className="mt-10">Blog</h1>
      <Link href={"/blog/" + articles[0].slug}>
        <div
          className="mt-10 relative rounded-lg overflow-hidden max-h-[55vh] mx-auto"
          style={{ aspectRatio: "1.91/1" }}
        >
          <Image
            src={articles[0].image_url}
            fill
            alt={articles[0].title}
            quality={100}
          />
        </div>
        <h1 className="mt-6 md:mt-8">{articles[0].title}</h1>
        <span className="block mt-2 text-color-secondary">
          {new Date(articles[0].created_at).toLocaleString("en-gb", {
            month: "long",
          })}{" "}
          {new Date(articles[0].created_at).toLocaleString("de-de", {
            day: "2-digit",
          })}
          , {new Date(articles[0].created_at).getFullYear()}
        </span>
        {articles[0].categories.map((category) => (
            <div
            className="inline-block px-2.5 py-0.5 btn-blue rounded-full !font-normal mr-1 mb-1 text-sm mt-2"
            key={
                "article-top-" + category.name
            }
            >
            {category.display_name}
            </div>
        ))}
        <div className="flex items-center gap-2 mt-3">
          <div className="size-6 relative rounded-full overflow-hidden">
            <Image
              {...pfpWithPreview(
                articles[0].author_pfp,
                articles[0].author_pfp_preview_hash,
              )}
              alt={"Profile picture of " + articles[0].author_username}
              fill
            />
          </div>
          <span className="block">{articles[0].author_username}</span>
        </div>
      </Link>
      <div className="mt-10 md:mt-16 mx-8 md:mx-0 grid md:grid-cols-2 xl:grid-cols-3 gap-10">
        {articles.slice(1).map((article: PartialPost, index) => {
          return (
            <div key={article.uuid}>
              <Link
                href={"/blog/" + article.slug}
                className="flex flex-col"
              >
                <div
                  className="relative rounded-lg overflow-hidden flex-shrink-0"
                  style={{ aspectRatio: "1.91/1" }}
                >
                  <Image
                    src={article.image_url}
                    alt={article.title}
                    fill
                  />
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
                      key={
                          "article-"+ index +"-" + category.name
                      }
                      >
                      {category.display_name}
                      </div>
                    ))}
                    <div className="flex items-center gap-2 mt-3">
                      <div className="size-6 relative rounded-full overflow-hidden">
                        <Image
                          {...pfpWithPreview(
                            article.author_pfp,
                            article.author_pfp_preview_hash,
                          )}
                          alt={"Profile picture of " + article.author_username}
                          fill
                        />
                      </div>
                      <span className="block">{article.author_username}</span>
                    </div>
                  </div>
                </div>
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
