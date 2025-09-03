"use client"

import { StyledDropwdownMenu } from "@/app/components/styledComponents/Dropdown";
import { pfpWithPreview } from "@/lib/profileImages";
import useClickOutside from "@/lib/useClickOutside";
import axios from "axios";
import Image from "next/image";
import { Dispatch, SetStateAction, useEffect, useRef, useState } from "react";

type Week = {
    year: number;
    week_number: number;
    start: Date;
    end: Date;
    moderator_id: number | null;
    username: string | null;
    pfp: string | null;
    pfp_preview_hash: string | null;
}

type Moderator = {
    id: number;
    username: string;
    pfp: string | null;
    pfp_preview_hash: string | null;
}

const WeekRow = ({
    week,
    setWeeks,
    moderators
}: {
    week: Week;
    setWeeks: Dispatch<SetStateAction<Week[]>>;
    moderators: Moderator[];
}) => {
    const [showMenu, setShowMenu] = useState<boolean>(false)
    const menuButtonRef = useRef(null);
    const menuRef = useRef(null);
    useClickOutside(() => setShowMenu(false), [menuButtonRef, menuRef]);
    // 🔒 Lock if week ended less than 14 days ago
    const now = new Date();
    const twoWeeksAgo = new Date();
    twoWeeksAgo.setUTCDate(now.getUTCDate() - 14);

    const isLockedWeek = week.end < now;
    return (
        <tr
            key={`${week.year}-${week.week_number}`}
            className={
                new Date() >= week.start && new Date() <= week.end
                ? "bg-sp-blue-500/80"
                : week.moderator_id && !isLockedWeek ? "bg-sp-green-400/80" : isLockedWeek ? "bg-sp-gray-300 dark:bg-sp-gray-600" : ""
            }>
            <td className="border border-sp-gray-500 px-3 py-1">{week.year}</td>
            <td className="border border-sp-gray-500 px-3 py-1">{week.week_number}</td>
            <td className="border border-sp-gray-500 px-3 py-1">{week.start.toISOString().slice(0, 10)}</td>
            <td className="border border-sp-gray-500 px-3 py-1">{week.end.toISOString().slice(0, 10)}</td>
            <td className="border border-sp-gray-500 px-3 py-1">
                {!week.moderator_id ?
                <div className="relative">
                    <button onClick={() => {setShowMenu(true)}} ref={menuButtonRef} className="hover:enabled:bg-sp-blue-500 p-2" disabled={isLockedWeek}>Assign</button>
                    <StyledDropwdownMenu showMenu={showMenu} setShowMenu={setShowMenu} ref={menuRef}>
                        {moderators.map((moderator) => (
                            <button
                                key={`${week.year}-${week.week_number}-${moderator.username}`}
                                className="w-full p-2 text-left hover:bg-sp-blue-500 inline-flex items-center gap-2 with-rounded"
                                onClick={async () => {
                                    await axios.post("/api/v1/moderation/highlights-calendar", {
                                        week_year: week.year,
                                        week_number: week.week_number,
                                        user_id: moderator.id,
                                    }).then(() => {
                                        setWeeks((prev) =>
                                            prev.map((w) =>
                                                w.year == week.year && w.week_number == week.week_number
                                                ? {
                                                    ...w,
                                                    moderator_id: moderator.id,
                                                    username: moderator.username,
                                                    pfp: moderator.pfp,
                                                    pfp_preview_hash: moderator.pfp_preview_hash,
                                                    }
                                                : w
                                            )
                                        );
                                    })
                                }}
                            >
                                <div className="size-6 inline-block relative">
                                    <Image
                                        {...pfpWithPreview(
                                        moderator.pfp ?? "",
                                        moderator.pfp_preview_hash ?? "",
                                        )}
                                        fill
                                        alt="profile picture"
                                        quality={100}
                                        className="rounded-full"
                                    />
                                </div>
                                {moderator.username}
                            </button>
                        ))}
                    </StyledDropwdownMenu>
                </div> :
                <button
                    className="w-full p-2 text-left hover:enabled:bg-sp-red-400 hover:text-white inline-flex items-center gap-2"
                    disabled={isLockedWeek}
                    onClick={async () => {
                        await axios.delete("/api/v1/moderation/highlights-calendar", {
                            data: {
                                week_year: week.year,
                                week_number: week.week_number,
                            },
                        }).then(() => {
                            setWeeks((prev) =>
                                prev.map((w) =>
                                w.year == week.year && w.week_number == week.week_number
                                    ? {
                                        ...w,
                                        moderator_id: null,
                                        username: null,
                                        pfp: null,
                                        pfp_preview_hash: null,
                                    }
                                    : w
                                )
                            );
                        });
                    }}
                >
                    <div className="size-6 inline-block relative">
                        <Image
                        {...pfpWithPreview(
                            week.pfp ?? "",
                            week.pfp_preview_hash ?? ""
                        )}
                        fill
                        alt="profile picture"
                        quality={100}
                        className="rounded-full"
                        />
                    </div>
                    {week.username}
                </button>
                }
            </td>
        </tr>
    )
}

const HighlightsCalendar = () => {
    const [weeks, setWeeks] = useState<Week[]>([])
    const [moderators, setModerators] = useState<Moderator[]>([])

    useEffect(() => {
        const fetchData = async () => {
            try {
                // 1️⃣ Fetch moderators
                const modRes = await axios.get<Moderator[]>("/api/v1/moderation/highlights-calendar/moderators");
                const moderatorsData = modRes.data;
                setModerators(moderatorsData);

                // 2️⃣ Generate weeks
                const now = new Date();
                const utcNow = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
                const years = [utcNow.getUTCFullYear() - 1, utcNow.getUTCFullYear(), utcNow.getUTCFullYear() + 1];
                const weeksArray: Week[] = [];

                for (const year of years) {
                    const d = new Date(Date.UTC(year, 0, 1));
                    d.setUTCDate(d.getUTCDate() + ((1 - d.getUTCDay() + 7) % 7)); // first Monday
                    let weekNumber = 1;

                    while (d.getUTCFullYear() === year) {
                        const startOfWeek = new Date(d);
                        const endOfWeek = new Date(d);
                        endOfWeek.setUTCDate(d.getUTCDate() + 6);

                        const twoWeeksAgo = new Date(utcNow);
                        twoWeeksAgo.setUTCDate(twoWeeksAgo.getUTCDate() - 14);

                        if (endOfWeek >= twoWeeksAgo) {
                            weeksArray.push({
                                year,
                                week_number: weekNumber,
                                start: startOfWeek,
                                end: endOfWeek,
                                moderator_id: null,
                                username: null,
                                pfp: null,
                                pfp_preview_hash: null,
                            });
                        }

                        d.setUTCDate(d.getUTCDate() + 7);
                        weekNumber++;
                    }
                }

                // 3️⃣ Fetch existing week assignments from DB
                const weekRes = await axios.get<Week[]>("/api/v1/moderation/highlights-calendar");
                const assignedWeeks = weekRes.data;

                // 4️⃣ Merge assigned moderators from DB into generated weeks
                const mergedWeeks = weeksArray.map((w) => {
                    const assigned = assignedWeeks.find(
                    (aw) => aw.year === w.year && aw.week_number === w.week_number
                    );
                    return assigned
                    ? {
                        ...w,
                        moderator_id: assigned.moderator_id,
                        username: assigned.username,
                        pfp: assigned.pfp,
                        pfp_preview_hash: assigned.pfp_preview_hash,
                        }
                    : w;
                });

                setWeeks(mergedWeeks);
            } catch (err) {
                console.error("Error fetching weeks/moderators:", err);
            }
        };

        fetchData();
    }, []);

    return (
        <div>
            <h1 className="mb-6 mt-6 block">Highlights calendar</h1>
            <p className="mb-4 mt-3 block">Here you can schedule the weeks you wish to handle highlights.</p>
            <table className="table-auto border-collapse border border-sp-gray-500">
                <thead>
                <tr>
                    <th className="border border-sp-gray-500 px-3 py-1">Year</th>
                    <th className="border border-sp-gray-500 px-3 py-1">Week</th>
                    <th className="border border-sp-gray-500 px-3 py-1">Start</th>
                    <th className="border border-sp-gray-500 px-3 py-1">End</th>
                    <th className="border border-sp-gray-500 px-3 py-1">Moderator</th>
                </tr>
                </thead>
                <tbody>
                    {weeks.map((week) => (
                        <WeekRow key={`${week.year}-${week.week_number}`} week={week} setWeeks={setWeeks} moderators={moderators} />
                    ))}
                </tbody>
            </table>
        </div>
    )
}

export default HighlightsCalendar