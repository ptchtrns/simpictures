import { displayDate } from "@/lib/displayDate";
import Link from "next/link";
import { PartialPost } from "../types/data/blog";

const HomePageBlog = ({posts, loading}: {posts: PartialPost[], loading: boolean}) => {
    return (
        <div className="block-element with-border with-rounded">
            <div className="m-4">
                <div className="flex flex-col gap-4">
                    {loading ? Array.from({ length: 4 }).map((_, index) => (
                            <div
                                className="flex flex-col items-start gap-4 text-left"
                                key={index}
                            >
                                <div className="with-rounded font-bold background-color-secondary h-6 w-3/4 animate-pulse"></div>
                                <div className="with-rounded text-color-secondary background-color-secondary h-4 w-1/2 animate-pulse"></div>
                            </div>
                        )) : posts.map((post, index) => (
                            <Link
                            href={"/blog/" + post.slug}
                            key={"vatsim-event-" + index}
                            className="flex flex-col items-start gap-1 text-left"
                            >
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