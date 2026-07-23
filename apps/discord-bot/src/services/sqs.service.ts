import {
  SQSClient,
  ReceiveMessageCommand,
  DeleteMessageCommand,
} from '@aws-sdk/client-sqs';
import { EmbedBuilder } from 'discord.js';
import type { DiscordSqsMessage } from '@simpictures/shared';
import { config } from '../config';
import { discordBot } from '../bot/discord-bot.service';
import {
  getPictureDetails,
  updateDiscordQueueMessageId,
  updateDiscordQueueThreadUrl,
  updateDiscordHighlightThreadUrl,
  updateDiscordHighlightMessageId,
} from './picture.service';
import { hexToColor } from '../helpers/color.helper';

const COLOR_PENDING = 0x1da4de;
const COLOR_ACCEPTED = 0x3eb833;
const COLOR_REJECTED = 0xde1d1d;

const client = new SQSClient({
  region: process.env.AWS_REGION,
});

async function processMessage(body: DiscordSqsMessage): Promise<void> {
  switch (body.type) {
    case 'log': {
      const embed = new EmbedBuilder()
        .setTitle(body.title)
        .setDescription(body.message)
        .setFooter({ text: body.environment })
        .setTimestamp();
      await discordBot.sendEmbed(config.discord.channels.logs, embed);
      break;
    }

    case 'feed': {
      const picture = await getPictureDetails(body.pictureId);
      if (!picture) return;
      const embed = new EmbedBuilder()
        .setTitle(picture.title || null)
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
      await updateDiscordQueueMessageId(body.pictureId, messageId);
      break;
    }

    case 'queue_create': {
      const picture = await getPictureDetails(body.pictureId);
      if (!picture) return;
      const embed = new EmbedBuilder()
        .setTitle(picture.title || null)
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
      await updateDiscordQueueMessageId(body.pictureId, messageId);
      const threadId = await discordBot.createThread(
        config.discord.channels.queue,
        messageId,
        picture.title,
      );
      if (threadId) {
        await discordBot.sendThreadMessage(
          threadId,
          'Please keep discussions about the submission in this thread.',
        );
        const threadUrl = `https://discord.com/channels/${config.discord.guildId}/${threadId}`;
        await updateDiscordQueueThreadUrl(body.pictureId, threadUrl);
      }
      break;
    }

    case 'queue_update': {
      const picture = await getPictureDetails(body.pictureId);
      if (!picture || !picture.discordMessageId) return;
      const moderatorName = picture.moderatorUsername ?? 'Unknown';
      let color: number;
      let footerText: string;
      let imageUrl: string;
      let embedUrl: string;
      switch (body.status) {
        case 'accepted':
          color = COLOR_ACCEPTED;
          footerText = `✅ Accepted by ${moderatorName}`;
          imageUrl = picture.image;
          embedUrl = picture.pictureUrl;
          break;
        case 'rejected':
          color = COLOR_REJECTED;
          footerText = `❌ Rejected by ${moderatorName}`;
          imageUrl = picture.image;
          embedUrl = picture.previewUrl;
          break;
        default:
          color = COLOR_PENDING;
          footerText = '⏳ Pending';
          imageUrl = picture.image;
          embedUrl = picture.previewUrl;
      }
      const embed = new EmbedBuilder()
        .setTitle(picture.title || null)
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
      break;
    }

    case 'highlight_create': {
      const picture = await getPictureDetails(body.pictureId);
      if (!picture) return;
      const embed = new EmbedBuilder()
        .setTitle(picture.title || null)
        .setDescription(picture.description || null)
        .setColor(hexToColor(picture.accentColor))
        .setAuthor({
          name: picture.authorUsername,
          iconURL: picture.authorPfp,
          url: picture.authorUrl,
        })
        .setImage(picture.image)
        .setURL(picture.pictureUrl)
        .setTimestamp(picture.submittedAt)
        .setFooter({ text: '⭐ Highlight suggestion' });
      const messageId = await discordBot.sendEmbed(
        config.discord.channels.highlights,
        embed,
      );
      await updateDiscordHighlightMessageId(body.pictureId, messageId);
      const threadId = await discordBot.createThread(
        config.discord.channels.highlights,
        messageId,
        picture.title,
      );
      if (threadId) {
        await discordBot.sendThreadMessage(
          threadId,
          'Please discuss this highlight suggestion in this thread.',
        );
        const threadUrl = `https://discord.com/channels/${config.discord.guildId}/${threadId}`;
        await updateDiscordHighlightThreadUrl(body.pictureId, threadUrl);
      }
      break;
    }

    case 'highlight_update': {
      const picture = await getPictureDetails(body.pictureId);
      if (!picture || !picture.discordHighlightMessageId) return;
      const color =
        body.status === 'highlighted' ? COLOR_ACCEPTED : COLOR_REJECTED;
      const footerText =
        body.status === 'highlighted'
          ? `✅ Highlighted by ${body.decidedBy}`
          : `❌ Declined by ${body.decidedBy}`;
      const embed = new EmbedBuilder()
        .setTitle(picture.title || null)
        .setDescription(picture.description || null)
        .setColor(color)
        .setAuthor({
          name: picture.authorUsername,
          iconURL: picture.authorPfp,
          url: picture.authorUrl,
        })
        .setImage(picture.image)
        .setURL(picture.pictureUrl)
        .setTimestamp(picture.submittedAt)
        .setFooter({ text: footerText });
      await discordBot.editEmbed(
        config.discord.channels.highlights,
        picture.discordHighlightMessageId,
        embed,
      );
      break;
    }

    case 'queue_delete': {
      await discordBot.deleteMessage(
        config.discord.channels.queue,
        body.discordQueueMessageId,
      );
      break;
    }

    case 'discord_connect': {
      await discordBot.addMemberRole(body.discordUserId);
      break;
    }

    case 'discord_disconnect': {
      await discordBot.removeMemberRole(body.discordUserId);
      break;
    }
  }
}

export class SqsConsumer {
  private running = false;

  async start(): Promise<void> {
    this.running = true;
    console.log('SQS consumer started');
    while (this.running) {
      await this.poll();
    }
  }

  stop(): void {
    this.running = false;
    console.log('SQS consumer stopped');
  }

  private async poll(): Promise<void> {
    try {
      const result = await client.send(
        new ReceiveMessageCommand({
          QueueUrl: config.sqs.queueUrl,
          MaxNumberOfMessages: 10,
          WaitTimeSeconds: 20,
        }),
      );

      const messages = result.Messages ?? [];
      await Promise.all(
        messages.map(async (msg) => {
          if (!msg.Body || !msg.ReceiptHandle) return;
          try {
            const body = JSON.parse(msg.Body) as DiscordSqsMessage;
            await processMessage(body);
            await client.send(
              new DeleteMessageCommand({
                QueueUrl: config.sqs.queueUrl,
                ReceiptHandle: msg.ReceiptHandle,
              }),
            );
          } catch (err) {
            console.error('Failed to process SQS message:', err);
          }
        }),
      );
    } catch (err) {
      console.error('SQS poll error:', err);
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
  }
}

export const sqsConsumer = new SqsConsumer();
