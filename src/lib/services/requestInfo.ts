import type { ReadonlyHeaders } from "next/dist/server/web/spec-extension/adapters/headers";

export const requestInfo = (headers: ReadonlyHeaders) => {
    const ip = headers.get("x-vercel-ip") ?? "unknown";

    const city = headers.get("x-vercel-ip-city");
    const region = headers.get("x-vercel-ip-country-region");
    const countryCode = headers.get("x-vercel-ip-country");

    const country =
        countryCode
        ? new Intl.DisplayNames(["en"], { type: "region" }).of(countryCode)
        : null;

    const location = [city, region, country].filter(Boolean).join(", ") || "unknown";

    return { ip, location };
};
