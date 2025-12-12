"use client";

import React, { useState, createContext, useContext, ReactNode } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronDown } from "@fortawesome/free-solid-svg-icons";
import BlockElement from "./BlockElement";

type AccordionContextType = {
    openItems: string[];
    toggleItem: (value: string) => void;
};

// Context for managing open/close state
const AccordionContext = createContext<AccordionContextType | undefined>(
    undefined
);

export function Accordion({
    type = "single",
    collapsible = false,
    children,
    className = "",
}: {
    type?: "single" | "multiple";
    collapsible?: boolean;
    children: ReactNode;
    className?: string;
}) {
    const [openItems, setOpenItems] = useState<string[]>([]);

    const toggleItem = (value: string) => {
    setOpenItems((prev) => {
        if (type === "single") {
            if (prev.includes(value)) {
            return collapsible ? [] : prev;
            }
            return [value];
        }
        // multiple mode
        return prev.includes(value)
            ? prev.filter((v) => v !== value)
            : [...prev, value];
        });
    };

    return (
        <AccordionContext.Provider value={{ openItems, toggleItem }}>
            <div className={`flex flex-col gap-2 ${className}`}>{children}</div>
        </AccordionContext.Provider>
    );
}

export function AccordionItem({
    value,
    children,
}: {
    value: string;
    children: ReactNode;
}) {
    return (
        <BlockElement data-accordion-item={value} className="w-full px-4">
            {children}
        </BlockElement>
    );
}

export function AccordionTrigger({
    value,
    children,
}: {
    value: string;
    children: ReactNode;
}) {
    const context = useContext(AccordionContext);
    if (!context) {
        throw new Error("AccordionTrigger must be used within Accordion");
    }
    const { openItems, toggleItem } = context;
    const isOpen = openItems.includes(value);

    return (
        <button
        onClick={() => toggleItem(value)}
        className={`flex w-full items-center justify-between py-4 text-left transition font-bold ${isOpen && "text-sp-blue-400"}`}
        >
            {children}
            <FontAwesomeIcon
                icon={faChevronDown}
                className={`h-4 w-4 transition-transform duration-200 ${
                isOpen ? "rotate-180" : ""
                }`}
            />
        </button>
    );
    }

export function AccordionContent({
    value,
    children,
}: {
    value: string;
    children: ReactNode;
}) {
    const context = useContext(AccordionContext);
    if (!context) {
        throw new Error("AccordionTrigger must be used within Accordion");
    }
    const { openItems } = context;
    const isOpen = openItems.includes(value);

    return (
        <div
        className={`overflow-hidden transition-all duration-300 ${
            isOpen ? "max-h-40 opacity-100" : "max-h-0 opacity-0"
        }`}
        >
            <div className="pb-4">{children}</div>
        </div>
    );
}
