"use client";

import Image from "next/image";
import Link from "next/link";
import { PartialPost } from "@/app/types/data/blog";
import { useEffect, useState } from "react";

const BlogPost = () => {
    const [articles, setArticles] = useState<PartialPost[]>([]);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        const fetchArticles = async () => {
            const response = await fetch("/api/v1/blog");
            const data: PartialPost[] = await response.json();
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
                    <div
                    className="mt-10 relative with-rounded overflow-hidden max-h-[55vh] mx-auto with-rounded background-color-secondary animate-pulse"
                    style={{ aspectRatio: "1.91/1" }}
                    ></div>
                    <div className="with-rounded font-bold background-color-secondary h-10 max-w-96 animate-pulse mt-6 md:mt-8"></div>
                    <div className="with-rounded text-color-secondary background-color-secondary h-5 max-w-40 animate-pulse mt-2"></div>
                    <div className="mx-8 md:mx-0 grid md:grid-cols-2 xl:grid-cols-3 gap-10">
                        <div>
                            <div
                            className="mt-10 relative with-rounded overflow-hidden max-h-[55vh] mx-auto with-rounded background-color-secondary animate-pulse"
                            style={{ aspectRatio: "1.91/1" }}
                            ></div>
                            <div className="with-rounded font-bold background-color-secondary h-6 max-w-64 animate-pulse mt-6"></div>
                            <div className="with-rounded text-color-secondary background-color-secondary h-4 max-w-40 animate-pulse mt-2"></div>
                        </div>
                        <div>
                            <div
                            className="mt-10 relative with-rounded overflow-hidden max-h-[55vh] mx-auto with-rounded background-color-secondary animate-pulse"
                            style={{ aspectRatio: "1.91/1" }}
                            ></div>
                            <div className="with-rounded font-bold background-color-secondary h-6 max-w-64 animate-pulse mt-6"></div>
                            <div className="with-rounded text-color-secondary background-color-secondary h-4 max-w-40 animate-pulse mt-2"></div>
                        </div>
                        <div>
                            <div
                            className="mt-10 relative with-rounded overflow-hidden max-h-[55vh] mx-auto with-rounded background-color-secondary animate-pulse"
                            style={{ aspectRatio: "1.91/1" }}
                            ></div>
                            <div className="with-rounded font-bold background-color-secondary h-6 max-w-64 animate-pulse mt-6"></div>
                            <div className="with-rounded text-color-secondary background-color-secondary h-4 max-w-40 animate-pulse mt-2"></div>
                        </div>
                    </div>
                </div>
            ) : (
                <div>
                    <Link href={"/blog/" + articles[0].slug}>
                        <div
                        className="mt-10 relative with-rounded overflow-hidden max-h-[55vh] mx-auto"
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
                    </Link>
                    <div className="mt-10 md:mt-16 mx-0 grid grid-cols-2 xl:grid-cols-3 gap-4 md:gap-10">
                        {articles.slice(1).map((article: PartialPost, index) => {
                        return (
                            <div key={article.uuid}>
                            <Link
                                href={"/blog/" + article.slug}
                                className="flex flex-col"
                            >
                                <div
                                className="relative with-rounded overflow-hidden flex-shrink-0"
                                style={{ aspectRatio: "1.91/1" }}
                                >
                                <Image
                                    src={article.image_url}
                                    alt={article.title}
                                    fill
                                />
                                </div>
                                <div className="flex grow items-center mt-4 pb-2 pr-8 gap-2">
                                <div className="grow">
                                    <h2 className="font-extrabold text-lg md:text-lg">{article.title}</h2>
                                    <span className="block mt-2 text-color-secondary">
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
                                </div>
                                </div>
                            </Link>
                            </div>
                        );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}

export default BlogPost;