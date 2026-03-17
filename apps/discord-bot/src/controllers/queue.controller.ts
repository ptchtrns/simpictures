import { Request, Response } from 'express';
import { EmbedBuilder } from 'discord.js';
import { discordBot } from '../bot/discord-bot.service';
import {
  getPictureDetails,
  updateDiscordQueueMessageId,
} from '../services/picture.service';
import { config } from '../config';

const COLOR_PENDING = 0x1da4de;
const COLOR_ACCEPTED = 0x3eb833;
const COLOR_REJECTED = 0xde1d1d;

export async function postQueue(req: Request, res: Response): Promise<void> {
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
    .setColor(COLOR_PENDING)
    .setAuthor({
      name: picture.authorUsername,
      iconURL: picture.authorPfp,
      url: picture.authorUrl,
    })
    .setImage(picture.image)
    .setURL(picture.previewUrl)
    .setTimestamp(picture.submittedAt)
    .setFooter({ text: '⏳ Pending' });

  const messageId = await discordBot.sendEmbed(
    config.discord.channels.queue,
    embed,
  );
  await updateDiscordQueueMessageId(id, messageId);

  res.status(200).json({ messageId });
}

export async function patchQueue(req: Request, res: Response): Promise<void> {
  const id = Number(req.query.id);
  const status = (req.query.status as string | undefined)?.toLowerCase();

  if (!id || !status) {
    res.status(400).json({ error: 'Missing id or status' });
    return;
  }

  const picture = await getPictureDetails(id);
  if (!picture?.discordMessageId) {
    res.status(404).json({ error: 'Picture or Discord message not found' });
    return;
  }

  const moderatorName = picture.moderatorUsername ?? 'Unknown';
  let color: number;
  let footerText: string;
  let imageUrl: string;
  let embedUrl: string;

  switch (status) {
    case 'accepted':
      color = COLOR_ACCEPTED;
      footerText = `✅ Accepted by ${moderatorName}`;
      imageUrl = picture.image;
      embedUrl = picture.pictureUrl;
      break;
    case 'rejected':
      color = COLOR_REJECTED;
      footerText = `❌ Rejected by ${moderatorName}`;
      imageUrl = picture.previewUrl;
      embedUrl = picture.previewUrl;
      break;
    default:
      color = COLOR_PENDING;
      footerText = '⏳ Pending';
      imageUrl = picture.previewUrl;
      embedUrl = picture.previewUrl;
  }

  const embed = new EmbedBuilder()
    .setTitle(picture.title)
    .setDescription(picture.description || null)
    .setColor(color)
    .setAuthor({
      name: picture.authorUsername,
      iconURL: picture.authorPfp,
      url: picture.authorUrl,
    })
    .setImage(imageUrl)
    .setURL(embedUrl)
    .setTimestamp(picture.submittedAt)
    .setFooter({ text: footerText });

  await discordBot.editEmbed(
    config.discord.channels.queue,
    picture.discordMessageId,
    embed,
  );

  res.status(200).json({ ok: true });
}

export async function deleteQueue(req: Request, res: Response): Promise<void> {
  const id = Number(req.query.id);
  if (!id) {
    res.status(400).json({ error: 'Missing id' });
    return;
  }

  const picture = await getPictureDetails(id);
  if (!picture?.discordMessageId) {
    res.status(404).json({ error: 'Picture or Discord message not found' });
    return;
  }

  await discordBot.deleteMessage(
    config.discord.channels.queue,
    picture.discordMessageId,
  );

  res.status(204).send();
}
