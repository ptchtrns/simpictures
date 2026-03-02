import "server-only";
import { ivaoExampleEvents } from "@/constants/ivaoExampleEvents";
import { vatsimExampleEvents } from "@/constants/vatsimExampleEvents";
import { where2flyExampleConditions } from "@/constants/where2flyExampleConditions";
import axios from "axios";
import { cacheLife } from "next/cache";
import getPictureList from "../pictures/getPictureList";
import fetchBlogPosts from "../blog/fetchBlogPosts";
import { getFullPictureData } from "../pictures/getPictureData";

// Functions to fetch data for home page in a combined request

// TODO: Check if use cache behavior works correctly here

export const fetchIvaoEvents = async () => {
    "use cache"
    cacheLife("integration")

    // Return example data if the EXAMPLE_EVENTS env var is set to TRUE (useful for development/testing)
    if (process.env.EXAMPLE_EVENTS === "TRUE") {
        return ivaoExampleEvents;
    }

    const openidUrl = "https://api.ivao.aero/.well-known/openid-configuration";

    const openIdConfig = await axios.get(openidUrl).then((res) => res.data);
    const token = await axios
        .post(openIdConfig.token_endpoint, {
            grant_type: "client_credentials",
            client_id: process.env.IVAO_CLIENT_ID,
            client_secret: process.env.IVAO_CLIENT_SECRET,
            scope: "",
        })
        .then((res) => res.data.access_token);

    const events = await axios.get("https://api.ivao.aero/v1/events", {
        headers: { Authorization: `Bearer ${token}` },
    });
    return events;
}

export const fetchVatsimEvents = async () => {
    "use cache"
    cacheLife("integration")

    // Return example data if the EXAMPLE_EVENTS env var is set to TRUE (useful for development/testing)
    if (process.env.EXAMPLE_EVENTS === "TRUE") {
        return vatsimExampleEvents;
    }
    
    const events = await axios.get(
        "https://my.vatsim.net/api/v2/events/latest",
    );
    return events;
}

export const fetchWhere2flyConditions = async () => {
    "use cache"
    cacheLife("integration")

    // Return example data if the EXAMPLE_EVENTS env var is set to TRUE (useful for development/testing)
    if (process.env.EXAMPLE_EVENTS === "TRUE") {
        return where2flyExampleConditions.data;
    }

    const { data: airports } = await axios.get("https://where2fly.today/api/top");
    return airports;
}

export const fetchHighligtedPictures = async () => {
    const { rows } = await getPictureList(
            {
                status: "highlighted"
            },
            null,
            false,
            "created_at"
        );

    const highlighted = rows.slice(0, 8).map(i => i.id);

    return await getFullPictureData(highlighted);
}


export const fetchBlogPostsHomePage = async () => {
    const posts = await fetchBlogPosts("");
    return posts;
}