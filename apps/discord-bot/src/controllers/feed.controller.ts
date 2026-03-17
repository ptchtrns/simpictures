import { Request, Response } from 'express';
import { EmbedBuilder } from 'discord.js';
import { discordBot } from '../bot/discord-bot.service';
import {
  getPictureDetails,
  updateDiscordQueueMessageId,
} from '../services/picture.service';
import { hexToColor } from '../helpers/color.helper';
import { config } from '../config';

export async function postFeed(req: Request, res: Response): Promise<void> {
  const id = Number(req.query.id);
  if (!id) {
    res.status(400).json({ error: 'Missing id' });
    return;
  }

  const picture = await getPictureDetails(id);
  if (!picture) {
    res.status(404).json({ error: 'Picture not found' });
    return;
  }

  const embed = new EmbedBuilder()
    .setTitle(picture.title)
    .setDescription(picture.description || null)
    .setColor(hexToColor(picture.accentColor))
    .setAuthor({
      name: picture.authorUsername,
      iconURL: picture.authorPfp,
      url: picture.authorUrl,
    })
    .setImage(picture.image)
    .setURL(picture.pictureUrl)
    .setTimestamp(picture.submittedAt);

  const messageId = await discordBot.sendEmbed(
    config.discord.channels.feed,
    embed,
  );
  await updateDiscordQueueMessageId(id, messageId);

  res.status(200).json({ messageId });
}
