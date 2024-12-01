import "server-only";

import {
  RekognitionClient,
  DetectModerationLabelsCommand,
} from "@aws-sdk/client-rekognition";
import logger from "./logger";

const analyzeImageForModeration = async (
  imageBuffer: Buffer,
): Promise<boolean> => {
  try {
    const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
    const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;

    if (!accessKeyId || !secretAccessKey)
      throw new Error("AWS keys not specified in .env");

    const client = new RekognitionClient({
      region: "eu-central-1",
      credentials: {
        accessKeyId: accessKeyId,
        secretAccessKey: secretAccessKey,
      },
    });

    const command = new DetectModerationLabelsCommand({
      Image: { Bytes: imageBuffer },
      MinConfidence: 70, // Minimum confidence level for labels (optional)
    });

    const response = await client.send(command);

    if (response.ModerationLabels?.length) {
      logger.info(
        `inappropriate_detected | ${JSON.stringify(response.ModerationLabels)}`,
      );
      return true;
    } else {
      return false;
    }
  } catch (error) {
    console.error("Error analyzing image:", error);
    return false;
  }
};

export default analyzeImageForModeration;
