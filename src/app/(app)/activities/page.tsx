"use client"

import { IvaoEvent } from "@/app/types/data/ivaoEvent";
import { VatsimEvent } from "@/app/types/data/vatsimEvent";
import { WhereToFlyAirport } from "@/app/types/data/whereToFly";
import { Tab, Tabs } from "@/components/common/Tabs";
import IvaoSlider from "@/components/feature/eventSliders/IvaoSlider";
import VatsimSlider from "@/components/feature/eventSliders/VatsimSlider";
import Where2FlySlider from "@/components/feature/eventSliders/Where2FlySlider";
import axios from "axios";
import { useEffect, useState } from "react";

const page = () => {
    const [activityTab, setActivityTab] = useState<
        "blog" | "vatsim" | "ivao" | "where2fly"
        >("vatsim");
    const [whereToFly, setWhereToFly] = useState<WhereToFlyAirport[]>([]);

    const [ivaoEvents, setIvaoEvents] = useState<IvaoEvent[]>([]);
    const [ivaoPage, setIvaoPage] = useState(0);
    const [ivaoLoading, setIvaoLoading] = useState(true);

    const [vatsimEvents, setVatsimEvents] = useState<VatsimEvent[]>([]);
    const [vatsimPage, setVatsimPage] = useState(0);
    const [vatsimLoading, setVatsimLoading] = useState(true);

    useEffect(() => {
        const fetchStuff = async () => {
        try {
            const response = await axios.get("/api/v1/integrations/events/ivao");
            setIvaoEvents(response.data);
        } catch (error) {
            console.error("Failed to fetch IVAO events:", error);
        } finally {
            setIvaoLoading(false);
        }
        try {
            const response = await axios.get("/api/v1/integrations/events/vatsim");
            setVatsimEvents(response.data);
        } catch (error) {
            console.error("Failed to fetch VATSIM events:", error);
        } finally {
            setVatsimLoading(false);
        }
        try {
            const newWhereToFly = await axios.get("/api/v1/integrations/where2fly");
            setWhereToFly(newWhereToFly.data.data);
        } catch (error) {
            console.error("Failed to fetch Where2fly:", error);
        }
        };

        fetchStuff();
    }, []);
    return (
        <div className="mt-4">
            <Tabs gap={6} className="mb-2">
                <Tab
                    active={activityTab === "vatsim"}
                    onClick={() => setActivityTab("vatsim")}
                >
                    VATSIM
                </Tab>
                <Tab
                    active={activityTab === "ivao"}
                    onClick={() => setActivityTab("ivao")}
                >
                    IVAO
                </Tab>
                <Tab
                    active={activityTab === "where2fly"}
                    onClick={() => setActivityTab("where2fly")}
                >
                    Where2Fly
                </Tab>
            </Tabs>
            {activityTab === "vatsim" && (
            <VatsimSlider
                events={vatsimEvents}
                page={vatsimPage}
                setPage={setVatsimPage}
                loading={vatsimLoading}
                setLoading={setVatsimLoading}
            />
            )}
            {activityTab === "ivao" && (
            <IvaoSlider
                events={ivaoEvents}
                page={ivaoPage}
                setPage={setIvaoPage}
                loading={ivaoLoading}
                setLoading={setIvaoLoading}
            />
            )}
            {activityTab === "where2fly" && (
            <Where2FlySlider
                airports={whereToFly}
            />
            )}
      </div>
    );
}

export default page;