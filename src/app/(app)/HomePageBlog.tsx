import { useEffect, useState } from "react";
import { PartialPost } from "../types/data/blog";
import { displayDate } from "@/lib/displayDate";
import Image from "next/image";
import Link from "next/link";

const HomePageBlog = () => {
    const [posts, setPosts] = useState<PartialPost[]>([]);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        const fetchPosts = async () => {
            const response = await fetch("/api/v1/blog");
            const data = await response.json();
            setPosts(data);
            setLoading(false);
        };
        fetchPosts();
    }, []);
    return (
        <div className="block-element with-border with-rounded">
            <div className="m-4">
                <h4 className="font-bold my-4">Blog</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {loading ? Array.from({ length: 4 }).map((_, index) => (
                            <div
                                className="flex flex-col items-start gap-1 text-left"
                                key={index}
                            >
                                <div
                                    className="with-rounded w-full mb-2 background-color-secondary animate-pulse"
                                    style={{ aspectRatio: "16/9" }}
                                ></div>
                                <div className="with-rounded font-bold background-color-secondary h-6 w-3/4 animate-pulse"></div>
                                <div className="with-rounded text-color-secondary background-color-secondary h-4 w-1/2 animate-pulse"></div>
                            </div>
                        )) : posts.map((post, index) => (
                            <Link
                            href={"/blog/" + post.slug}
                            key={"vatsim-event-" + index}
                            className="flex flex-col items-start gap-1 text-left"
                            >
                                <div
                                className="with-rounded w-full mb-2 relative overflow-hidden background-color-secondary"
                                style={{ aspectRatio: "16/9" }}
                                >
                                    <Image
                                    key={"vatsim-event-image-" + index}
                                    src={post.image_url}
                                    alt={post.summary}
                                    fill
                                    quality={20}
                                    />
                                </div>
                                <h4 className="font-bold">{post.title}</h4>
                                <p className="text-color-secondary">
                                {displayDate(new Date(post.created_at), false)}
                                </p>
                                <div>
                                {post.categories.map((category) => (
                                    <div
                                    className="inline-block px-2.5 py-0.5 btn-blue rounded-full !font-normal mr-1 mb-1 text-sm"
                                    key={
                                        "article-" + index + "-" + category.name
                                    }
                                    >
                                    {category.display_name}
                                    </div>
                                ))}
                                </div>
                            </Link>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default HomePageBlog;