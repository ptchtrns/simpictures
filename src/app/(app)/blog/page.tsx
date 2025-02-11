import dbConnect from "@/lib/dbConnect";
import pgConnect from "@/lib/pgConnect";
import { pfpWithPreview } from "@/lib/profileImages";
import { Blog, BlogModel } from "@/models/Blog";
import { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Blog",
};

export const revalidate = 0;

export default async function Page() {
  await dbConnect();
  const articles = await BlogModel.find().sort({ date: -1 });
  const authorsUsernames = [
    ...new Set(articles.map((article) => article.author)),
  ];
  const client = await pgConnect();
  // Create a parameterized query using placeholders for the usernames
  const placeholders = authorsUsernames
    .map((_, index) => `$${index + 1}`)
    .join(", ");
  const authorsFullInfo = (
    await client.query(
      `SELECT username, pfp, pfp_preview_hash FROM users WHERE username IN (${placeholders})`,
      authorsUsernames,
    )
  ).rows;
  const firstArticleAuthorInfo = authorsFullInfo.find(
    (author: { username: string; pfp: string; pfp_preview_hash: string }) =>
      author.username === articles[0].author,
  );
  return (
    <div className="items-center">
      <h1 className="mt-10">Blog</h1>
      <Link href={"/blog/" + articles[0]._id.toString()}>
        <div
          className="mt-10 relative rounded-lg overflow-hidden max-h-[55vh] mx-auto"
          style={{ aspectRatio: "1.91/1" }}
        >
          <Image
            src={
              "https://dsnlhrsdkgpnq.cloudfront.net/" +
              articles[0]._id.toString() +
              ".jpg"
            }
            fill
            alt={articles[0].title}
            quality={100}
          />
        </div>
        <h1 className="mt-6 md:mt-8">{articles[0].title}</h1>
        <span className="block mt-2 text-color-secondary">
          {new Date(articles[0].date).toLocaleString("en-gb", {
            month: "long",
          })}{" "}
          {new Date(articles[0].date).toLocaleString("de-de", {
            day: "2-digit",
          })}
          , {new Date(articles[0].date).getFullYear()}
        </span>
        <div className="flex items-center gap-2 mt-3">
          <div className="size-6 relative rounded-full overflow-hidden">
            <Image
              {...pfpWithPreview(
                firstArticleAuthorInfo.pfp,
                firstArticleAuthorInfo.pfp_preview_hash,
              )}
              alt={"Profile picture of " + firstArticleAuthorInfo.username}
              fill
            />
          </div>
          <span className="block">{firstArticleAuthorInfo.username}</span>
        </div>
      </Link>
      <div className="mt-10 md:mt-16 mx-8 md:mx-0 grid md:grid-cols-2 xl:grid-cols-3 gap-10">
        {articles.slice(1).map((article: Blog) => {
          const authorInfo = authorsFullInfo.find(
            (author: {
              username: string;
              pfp: string;
              pfp_preview_hash: string;
            }) => author.username === article.author,
          );
          return (
            <div key={article._id.toString()}>
              <Link
                href={"/blog/" + article._id.toString()}
                className="flex flex-col"
              >
                <div
                  className="relative rounded-lg overflow-hidden flex-shrink-0"
                  style={{ aspectRatio: "1.91/1" }}
                >
                  <Image
                    src={
                      "https://dsnlhrsdkgpnq.cloudfront.net/" +
                      article._id.toString() +
                      ".jpg"
                    }
                    alt={article.title}
                    fill
                  />
                </div>
                <div className="flex grow items-center pt-6 pb-4 pr-8 gap-2">
                  <div className="grow">
                    <h2 className="font-extrabold">{article.title}</h2>
                    <span className="block mt-2 text-sm text-color-secondary">
                      {new Date(article.date).toLocaleString("en-gb", {
                        month: "long",
                      })}{" "}
                      {new Date(article.date).toLocaleString("de-de", {
                        day: "2-digit",
                      })}
                      , {new Date(article.date).getFullYear()}
                    </span>
                    <div className="flex items-center gap-2 mt-3">
                      <div className="size-6 relative rounded-full overflow-hidden">
                        <Image
                          {...pfpWithPreview(
                            authorInfo.pfp,
                            authorInfo.pfp_preview_hash,
                          )}
                          alt={"Profile picture of " + authorInfo.username}
                          fill
                        />
                      </div>
                      <span className="block">{authorInfo.username}</span>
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
