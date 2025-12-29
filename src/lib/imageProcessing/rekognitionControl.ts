import "server-only";
import { RekognitionClient, DetectModerationLabelsCommand } from "@aws-sdk/client-rekognition";
import logger from "../services/logger";

function getRekognitionClient(): RekognitionClient {
  const region = "eu-central-1";
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;

  if (!accessKeyId || !secretAccessKey) {
    throw new Error("AWS environment variables not properly configured");
  }

  const rekognitionClient = new RekognitionClient({
    region,
    credentials: { accessKeyId, secretAccessKey },
  });

  return rekognitionClient;
}

export async function analyzeImageForModeration(imageBuffer: Buffer): Promise<boolean> {
  const client = getRekognitionClient();

  const command = new DetectModerationLabelsCommand({
    Image: { Bytes: imageBuffer },
    MinConfidence: 70,
  });

  const response = await client.send(command);

  if (response.ModerationLabels?.length) {
    logger.info(`inappropriate_detected | ${JSON.stringify(response.ModerationLabels)}`);
    return true;
  }

  return false;
}
