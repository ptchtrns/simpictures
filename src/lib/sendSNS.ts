import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";

const sendSNS = async (subject: string, message: string) => {
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;

  if (!accessKeyId || !secretAccessKey)
    throw new Error("AWS keys not specified in .env");

  // Create an SNS client
  const snsClient = new SNSClient({
    region: "eu-north-1",
    credentials: {
      accessKeyId: accessKeyId,
      secretAccessKey: secretAccessKey,
    },
  }); // Change the region as needed

  const topicArn = process.env.SNS_TOPIC;
  if (!topicArn) throw new Error("No SNS_TOPIC specified");

  const command = new PublishCommand({
    Subject: subject,
    Message: message,
    TopicArn: topicArn,
  });

  try {
    const response = await snsClient.send(command);
    console.log("Notification sent successfully:", response.MessageId);
  } catch (error) {
    console.error("Error sending notification:", error);
  }
};

export default sendSNS;
