import { Jimp } from "jimp";

const getAccentColor = async (imageBuffer: Buffer): Promise<string | null> => {
  try {
    // Load the image using Jimp
    const image = await Jimp.read(imageBuffer);

    // Calculate the average color
    const { r, g, b, count } = image.bitmap.data.reduce(
      (acc, _, i, arr) => {
        if (i % 4 === 0) {
          acc.r += arr[i];
          acc.g += arr[i + 1];
          acc.b += arr[i + 2];
          acc.count++;
        }
        return acc;
      },
      { r: 0, g: 0, b: 0, count: 0 },
    );

    const avgR = Math.round(r / count);
    const avgG = Math.round(g / count);
    const avgB = Math.round(b / count);

    // Convert RGB to HEX
    const hexColor = `${((1 << 24) + (avgR << 16) + (avgG << 8) + avgB)
      .toString(16)
      .slice(1)}`;

    return hexColor;
  } catch (error) {
    console.error("Error extracting accent color:", error);
    return null;
  }
};

export default getAccentColor;
