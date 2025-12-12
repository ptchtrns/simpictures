import { HTMLAttributes, Ref } from "react";
import { twMerge } from "tailwind-merge";
import clsx from "clsx";

interface BlockElementProps extends HTMLAttributes<HTMLDivElement> {
    ref?: Ref<HTMLDivElement>;
    bgVariant?: "default" | "alternative";
}

const BlockElement = ({children, className, bgVariant = "default", ...rest}: BlockElementProps) => {
    const bg = bgVariant == "default" ? "bg-white dark:bg-sp-gray-700" : "bg-sp-gray-100 dark:bg-sp-gray-800";
    return (
        <div className={twMerge(clsx("rounded-xl overflow-visible outline-hidden border border-sp-gray-200 dark:border-sp-gray-600", bg, className))} {...rest}>
            {children}
        </div>
    )
}

export default BlockElement;
