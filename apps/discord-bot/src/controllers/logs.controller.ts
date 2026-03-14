import { Request, Response } from "express";
import { EmbedBuilder } from "discord.js";
import { discordBot } from "../bot/discord-bot.service";
import { DiscordLogDto } from "../models/dto";
import { config } from "../config";

export async function postLog(req: Request, res: Response): Promise<void> {
  const body = req.body as DiscordLogDto;

  if (!body?.title || !body?.message) {
    res.status(400).json({ error: "Missing title or message" });
    return;
  }

  const embed = new EmbedBuilder()
    .setTitle(body.title)
    .setDescription(body.message)
    .setTimestamp();

  if (body.environment) {
    embed.setFooter({ text: body.environment });
  }

  await discordBot.sendEmbed(config.discord.channels.logs, embed);

  res.status(200).json({ ok: true });
}
