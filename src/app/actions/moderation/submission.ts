"use server";

import { SubmissionData } from "@/app/types/forms/upload";
import resetFields from "@/lib/resetFields";
import { z } from "zod";
import getDistanceBetweenAirports from "@/lib/distance";
import pgConnect from "@/lib/pgConnect";
import logger from "@/lib/logger";
import { internal_checkAuth } from "@/lib/internalCheckAuth";
import handleValidationError from "@/lib/handleValidationError";
import sendNotification from "@/lib/notificationsControl";
import discordLogger from "@/lib/discordLogger";
import axios from "axios";
import { createErrorResponse } from "@/lib/createResponse";

type SubmissionPayload = {
  picture: number;
  aircraft: number | string;
  aircraftReg?: string;
  airline?: number | string;
  departure?: number;
  arrival?: number;
  flightNumber?: string;
  callsign?: string;
  blockTime?: string;
  locationType: string;
  locationAirport?: number;
  customLocation?: string;
  description: string;
  addons: (string | number)[];
  submissionNotes: string;
  rejectionReason: string;
  action: string;
};

export default async function submission(payload: SubmissionPayload) {
  const user = await internal_checkAuth();

  const client = await pgConnect();

  if (!user || user.status !== "moderator") {
    return createErrorResponse("Unauthorized to perform this action");
  }

  const {
    picture,
    aircraft,
    aircraftReg,
    airline,
    departure,
    arrival,
    flightNumber,
    callsign,
    blockTime,
    locationType,
    locationAirport,
    customLocation,
    addons,
    description,
    submissionNotes,
    rejectionReason,
    action
  } = payload;

  const pictureObject = (
    await client.query(
      `SELECT id, image, user_id FROM pictures WHERE id = $1`,
      [picture],
    )
  ).rows[0];
  if (!pictureObject) {
    return createErrorResponse("Picture not found");
  }
  if (pictureObject.moderation_status) {
    return createErrorResponse("Decision already taken");
  }
  const authorObject = (
    await client.query(`SELECT email, username FROM users WHERE id = $1`, [
      pictureObject.user_id,
    ])
  ).rows[0];

  async function reject(userId: number) {
    const Data = z.object({
      pictureId: z.number(),
      submissionMessage: z.string().max(800, {
        message: "Subumission message must be 800 or less characters long",
      }),
    });

    try {
      Data.parse({
        picture: picture,
        submissionMessage: submissionMessage,
      });
    } catch (error) {
      newState = handleValidationError(error, newState);
      return { ...newState };
    }

    await client.query(
      `UPDATE pictures SET moderation_status = 'rejected', moderation_message = $1, allow_appeals = $3, moderation_responsible = $4 WHERE id = $2`,
      [submissionMessage, pictureId, allowAppeals, userId],
    );

    // Reject submission in discord queue channel
    await axios
      .patch(
        `${process.env.BACKEND_BASE_URL}/discord/queue?id=${pictureId}&status=rejected`,
        null,
        {
          headers: {
            "X-API-KEY": process.env.BACKEND_INTERNAL_API_KEY,
          },
        },
      )
      .then((response) => {
        console.log("Success:", response.data);
      })
      .catch((error) => {
        console.error("Error:", error);
      });

    newState.message = "success";

    return { ...newState };
  }

  async function accept(userId: number) {
    const saved = await save();
    if (saved.message !== "saved") return { ...saved };

    await client.query(
      `
      UPDATE pictures
      SET
        is_published = TRUE,
        moderation_status = null,
        moderation_message = null,
        moderation_responsible = $1
      WHERE
        id = $2
      `,
      [userId, pictureId],
    );

    // Accept submission in discord queue channel
    await axios
      .patch(
        `${process.env.BACKEND_BASE_URL}/discord/queue?id=${pictureId}&status=accepted`,
        null,
        {
          headers: {
            "X-API-KEY": process.env.BACKEND_INTERNAL_API_KEY,
          },
        },
      )
      .then((response) => {
        console.log("Success:", response.data);
      })
      .catch((error) => {
        console.error("Error:", error);
      });

    // Add picture to discord feed
    await axios
      .post(
        `${process.env.BACKEND_BASE_URL}/discord/feed?id=${pictureId}`,
        null,
        {
          headers: {
            "X-API-KEY": process.env.BACKEND_INTERNAL_API_KEY,
          },
        },
      )
      .then((response) => {
        console.log("Success:", response.data);
      })
      .catch((error) => {
        console.error("Error:", error);
      });

    newState.message = "success";

    return { ...newState };
  }

  async function save() {
    const Data = z.object({
      pictureId: z.number(),
      aircraft: z.number(),
      aircraftReg: z.string().max(8, {
        message:
          "Aircraft registration number must be 8 or less characters long",
      }),
      airline: z.number().nullable(),
      departureId: z.number().nullable(),
      arrivalId: z.number().nullable(),
      flightNumber: z.string().max(8, {
        message: "Flight number must be 200 or less characters long",
      }),
      callsign: z
        .string()
        .max(8, { message: "Callsign must be 200 or less characters long" }),
      flightTime: z.string().regex(/^[0-9]{4}$/, {
        message: "Block time must be exactly 4 digits long (0-9)",
      }),
      locationPrefix: z.enum(
        [
          "ramp",
          "pushback",
          "taxi",
          "takeOff",
          "landing",
          "goAround",
          "approach",
          "climb",
          "descend",
          "cruise",
        ],
        { message: "Location prefix is incorrect" },
      ),
      locationId: z.number().nullable(),
      locationString: z
        .string()
        .max(100, { message: "Location must be 100 or less characters long" }),
      addons: z.array(z.number()),
      description: z.string().max(1000, {
        message: "Description must be 1000 or less characters long",
      }),
      submissionMessage: z.string().max(800, {
        message: "Subumission message must be 800 or less characters long",
      }),
      submissionNotes: z.string().max(200, {
        message: "Subumission notes must be 1000 or less characters long",
      }),
      allowAppeals: z.boolean(),
    });

    const distance: number =
      departureId && arrivalId
        ? await getDistanceBetweenAirports(departureId, arrivalId)
        : 0;

    try {
      Data.parse({
        pictureId: pictureId,
        aircraft: aircraft,
        aircraftReg: aircraftReg,
        airline: airline,
        departureId: departureId,
        arrivalId: arrivalId,
        flightNumber: flightNumber,
        callsign: callsign,
        flightTime: flightTime,
        locationPrefix: locationPrefix,
        locationId: locationId,
        locationString: locationString,
        addons: addons,
        description: description,
        submissionMessage: submissionMessage,
        submissionNotes,
        allowAppeals,
      });
    } catch (error) {
      newState = handleValidationError(error, newState);
      return { ...newState };
    }

    await client.query(
      `
      UPDATE pictures
      SET
        description = $1,
        callsign = $2,
        flight_number = $3,
        location_prefix = $4,
        location_string = $5,
        location_airport_id = $6,
        flight_time = $7,
        flight_distance = $8,
        airline_id = $9,
        departure_airport_id = $10,
        arrival_airport_id = $11,
        aircraft_id = $12,
        aircraft_registration = $13,
        notes = $15
      WHERE id = $14
      `,
      [
        description,
        callsign,
        flightNumber,
        locationPrefix,
        locationString,
        locationId,
        flightTime,
        distance,
        airline,
        departureId,
        arrivalId,
        aircraft,
        aircraftReg,
        pictureId,
        submissionNotes,
      ],
    );

    await client.query(
      `
      DELETE FROM addons_pictures_relations WHERE picture_id = $1
      `,
      [pictureId],
    );
    for (const addon of addons) {
      console.log("Inserting", { pictureId, addonId: addon });
      await client.query(
        `
        INSERT INTO addons_pictures_relations (picture_id, addon_id) VALUES ($1,$2)
        `,
        [pictureId, Number(addon)],
      );
    }

    newState.message = "saved";

    return { ...newState };
  }

  if (action === "accept") {
    const saved = await save();
    if (saved.message !== "saved") return saved;
    logger.info(
      `${user.username} | picture_accepted | picture_id ${pictureId}`,
    );
    await discordLogger(
      "Picture accepted",
      `${user.username} accepted submission #${pictureId} by ${byUser.username}`,
    );
    await sendNotification(
      picture.user_id,
      `/picture/${pictureId}`,
      pictureId,
      "Congrats, your picture has been accepted!",
      "picture_accepted",
      `https://d1ikoftgz8tdc3.cloudfront.net/${picture.image}.jpg`,
    );
    return await accept(user.id);
  } else if (action === "reject") {
    logger.info(
      `${user.username} | picture_rejected | picture_id ${pictureId}`,
    );
    await discordLogger(
      "Picture rejected",
      `${user.username} rejected submission #${pictureId} by ${byUser.username}`,
    );
    // send user notification
    await sendNotification(
      picture.user_id,
      `/member/${byUser.username}`,
      pictureId,
      "Your picture has been rejected by screeners",
      "picture_rejected",
      `https://d1ikoftgz8tdc3.cloudfront.net/${picture.image}.jpg`,
    );
    return await reject(user.id);
  } else if (action === "save") {
    logger.info(`${user.username} | picture_save | picture_id ${pictureId}`);
    return await save();
  } else {
    newState.message = "Incorrect action";
    return { ...newState };
  }
}
