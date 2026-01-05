"use client";

import { useEffect, useMemo } from "react";
import { useParams, usePathname } from "next/navigation";
import { pgFullPicture } from "@/app/types/data/pgPicture";
import { getRatioInfo, RatioString } from "@/constants/imageSizes";
import locationTypeConverter from "@/lib/utils/locationTypeConverter";
import setMetadata, { MetadataObject } from "@/lib/utils/setMetadata";

interface UsePictureMetadataProps {
  getPictureById: (id: number) => pgFullPicture | undefined;
  originUrl: string;
  initialMetadata: MetadataObject;
}

/**
 * Hook to automatically set picture metadata based on the current URL ID
 */
export function usePictureMetadata({
  getPictureById,
  originUrl,
  initialMetadata,
}: UsePictureMetadataProps) {
  const params = useParams();
  const pathname = usePathname();

  // Fetch picture data by ID
  const data: pgFullPicture | undefined = useMemo(() => {
    const id = Number(params.id);
    if (isNaN(id)) return undefined;
    return getPictureById(id);
  }, [params.id, getPictureById]);

  useEffect(() => {
    // No data or on originUrl → fallback to initial metadata
    if (!data || pathname === originUrl) {
      setMetadata(initialMetadata);
      return;
    }

    // Build keywords
    const rawKeywords = [
      data.flightsim_name,
      data.flightsim_short_name,
      data.aircraft_name,
    ];

    if (data.departure_airport_id && data.arrival_airport_id) {
      rawKeywords.push(
        data.departure_airport_icao,
        data.departure_airport_name,
        data.arrival_airport_icao,
        data.arrival_airport_name
      );
    }

    if (data.airline_id) rawKeywords.push(data.airline_name);
    if (data.callsign) rawKeywords.push(data.callsign);
    if (data.aircraft_registration) rawKeywords.push(data.aircraft_registration);
    data.addons.forEach((addon) => rawKeywords.push(addon.name));

    const keywords = rawKeywords.filter(
      (kw): kw is string => typeof kw === "string" && kw.length > 0
    );

    // Construct MetadataObject
    const metadataObject: MetadataObject = {
      title: data.is_published
        ? `${data.aircraft_registration || data.aircraft_code} ${locationTypeConverter(data.location_prefix)} ${data.location_airport_icao ?? data.location_string}`
        : `Picture by ${data.user_username} (Preview)`,
      author: data.user_username,
      description: data.description,
      keywords,
      openGraph: {
        title: `${locationTypeConverter(data.location_prefix)} ${data.location_airport_icao ? data.location_airport_name + " (" + data.location_airport_icao + ")" : data.location_string}`,
        description: data.description,
        url: data.is_published
          ? `https://simpictures.com/data/${data.id}`
          : `https://simpictures.com/picture/preview/${data.preview_uuid}`,
        images: [
          {
            url: `https://d1ikoftgz8tdc3.cloudfront.net/${data.image}.jpg`,
            type: "image/jpeg",
            width: getRatioInfo(data.aspect_ratio as RatioString).sizes.full.width,
            height: getRatioInfo(data.aspect_ratio as RatioString).sizes.full.height,
            alt: `${locationTypeConverter(data.location_prefix)} ${data.location_airport_icao ? data.location_airport_name + " (" + data.location_airport_icao + ")" : data.location_string}`,
          },
        ],
        siteName: "SimPictures",
        locale: "en_US",
        license: data.usage_outside
          ? "https://creativecommons.org/licenses/by-nd/4.0/"
          : "All Rights Reserved",
        type: "article",
      },
      article: {
        publishedTime: new Date(data.created_at).toISOString(),
        author: data.user_username,
      },
    };

    setMetadata(metadataObject);
  }, [data, pathname, originUrl, initialMetadata]);
}
