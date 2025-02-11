import dbConnect from "@/lib/dbConnect";
import pgConnect from "@/lib/pgConnect";
import { pfpWithPreview } from "@/lib/profileImages";
import { Blog, BlogModel } from "@/models/Blog";
import { faAngleRight } from "@fortawesome/free-solid-svg-icons";
import Image from "next/image";
import Link from "next/link";
import { MDXRemote } from "next-mdx-remote/rsc";
import CustomMDXComponents from "../../CustomMDXComponents";
import { CustomMDXComponentsWrapper } from "../../CustomMDXComponentsWrapper";
import { readingTime } from "reading-time-estimator";
import { StyledButton } from "@/app/components/styledComponents/StyledButton";
import { notFound } from "next/navigation";
import SocialMedia from "@/app/components/SocialMedia";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await dbConnect();
  const article = await (async () => {
    try {
      return await BlogModel.findById((await params).id)
        .sort({ date: -1 })
        .limit(3);
    } catch (e: unknown) {
      console.log(e);
      return notFound();
    }
  })();
  if (article)
    return {
      title: article.title,
      description: article.description,
      openGraph: {
        title: `${article.title} - SimPictures Blog`,
        description: article.description,
        images: [
          {
            url: `https://dsnlhrsdkgpnq.cloudfront.net/${article._id.toString()}.jpg`,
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
  params: Promise<{ id: string }>;
}) {
  await dbConnect();
  const client = await pgConnect();
  const article = await (async () => {
    try {
      return await BlogModel.findById((await params).id)
        .sort({ date: -1 })
        .limit(3);
    } catch (e: unknown) {
      console.log(e);
      return notFound();
    }
  })();
  if (!article) return notFound();
  const author: { username: string; pfp: string; pfp_preview_hash: string } = (
    await client.query(
      `SELECT username, pfp, pfp_preview_hash FROM users WHERE username = $1`,
      [article.author],
    )
  ).rows[0];
  const time = readingTime(article.content, 200);
  return (
    <div className="items-center">
      <div className="mt-8">
        <div
          className="mt-10 relative rounded-lg overflow-hidden max-h-[55vh] mx-auto"
          style={{ aspectRatio: "1.91/1" }}
        >
          <Image
            src={
              "https://dsnlhrsdkgpnq.cloudfront.net/" +
              article._id.toString() +
              ".jpg"
            }
            fill
            alt={article.title}
            quality={100}
          />
        </div>
        {article.image_license && (
          <small className="text-color-secondary mt-2 block">
            {article.image_license}
          </small>
        )}
        <div className="flex flex-col md:flex-row mt-4 align-top">
          <div className="w-64 flex-shrink-0 block">
            <Link
              href={
                process.env.NEXT_PUBLIC_APP_AVAILABLE === "TRUE"
                  ? "https://app.simpictures.com/member/" + author.username
                  : ""
              }
              className="inline-block"
            >
              <div className="size-14 md:size-20 mt-6 md:mt-16 relative rounded-full overflow-hidden">
                <Image
                  {...pfpWithPreview(author.pfp, author.pfp_preview_hash)}
                  alt={author.username + " profile picture"}
                  fill
                />
              </div>
              <div>
                <span className="mt-2 block font-bold">
                  by {author.username}
                </span>
                <span className="text-color-secondary block">
                  {new Date(article.date).toLocaleString("en-gb", {
                    month: "long",
                  })}{" "}
                  {new Date(article.date).toLocaleString("de-de", {
                    day: "2-digit",
                  })}
                  , {new Date(article.date).getFullYear()}
                </span>
              </div>
            </Link>
          </div>
          <div className="grow">
            <h1 className="mt-6 md:mt-8">{article.title}</h1>
            <span className="text-color-secondary mt-2 block">{time.text}</span>
            <article>
              <CustomMDXComponentsWrapper>
                <MDXRemote
                  source={article.content}
                  components={CustomMDXComponents}
                />
              </CustomMDXComponentsWrapper>
            </article>
            <h5 className="mt-6 mb-2 text-color-secondary">
              Follow SimPictures on:
            </h5>
            <SocialMedia />
          </div>
        </div>
        <Link
          href={
            process.env.NEXT_PUBLIC_APP_AVAILABLE === "TRUE"
              ? "https://app.simpictures.com/"
              : "/"
          }
          className="block-element bg-gradient-to-l dark:bg-gradient-to-r from-bd2 via-bb1 to-bb3 with-border p-8 mt-8 block"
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
      <ReadMore id={(await params).id} />
    </div>
  );
}

const ReadMore = async ({ id }: { id: string }) => {
  await dbConnect();
  const articles = await BlogModel.find()
    .where({ _id: { $ne: id } })
    .sort({ date: 1 });
  if (!articles.length) return <></>;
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
  return (
    <>
      <h2 className="mt-8 text-2xl">More articles</h2>
      <div className="mt-8 grid md:grid-cols-2 xl:grid-cols-3 gap-10">
        {articles.map((article: Blog) => {
          const authorInfo = authorsFullInfo.find(
            (author: {
              username: string;
              pfp: string;
              pfp_preview_hash: string;
            }) => author.username === article.author,
          );
          return (
            <div key={article._id.toString()}>
              <Link href={"/blog/" + article._id.toString()} className="block">
                <div
                  className="w-full relative rounded-lg overflow-hidden flex-shrink-0"
                  style={{ aspectRatio: "1.91/1" }}
                >
                  <Image
                    src={
                      "https://dsnlhrsdkgpnq.cloudfront.net/" +
                      article._id.toString() +
                      ".jpg"
                    }
                    fill
                    alt={article.description}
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
                          alt={authorInfo.username + " profile picture"}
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
    </>
  );
};
