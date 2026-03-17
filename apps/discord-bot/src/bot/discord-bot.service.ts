import {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  TextChannel,
} from 'discord.js';
import { config } from '../config';

class DiscordBotService {
  private client: Client;

  constructor() {
    this.client = new Client({
      intents: [GatewayIntentBits.Guilds],
    });

    this.client.once('clientReady', () => {
      console.log(`Bot is connected as ${this.client.user?.tag}`);
    });
  }

  async start(): Promise<void> {
    await this.client.login(config.discord.token);
    await new Promise<void>((resolve) => {
      if (this.client.isReady()) return resolve();
      this.client.once('clientReady', () => resolve());
    });
  }

  async stop(): Promise<void> {
    this.client.destroy();
  }

  private async getTextChannel(channelId: string): Promise<TextChannel> {
    const channel = await this.client.channels.fetch(channelId);
    if (!(channel instanceof TextChannel)) {
      throw new Error(`Channel ${channelId} is not a text channel`);
    }
    return channel;
  }

  async sendEmbed(channelId: string, embed: EmbedBuilder): Promise<string> {
    const channel = await this.getTextChannel(channelId);
    const message = await channel.send({ embeds: [embed] });
    return message.id;
  }

  async editEmbed(
    channelId: string,
    messageId: string,
    embed: EmbedBuilder,
  ): Promise<boolean> {
    try {
      const channel = await this.getTextChannel(channelId);
      const message = await channel.messages.fetch(messageId);
      await message.edit({ embeds: [embed] });
      return true;
    } catch (err) {
      console.error(`Failed to edit message ${messageId}:`, err);
      return false;
    }
  }

  async deleteMessage(channelId: string, messageId: string): Promise<boolean> {
    try {
      const channel = await this.getTextChannel(channelId);
      const message = await channel.messages.fetch(messageId);
      await message.delete();
      return true;
    } catch (err) {
      console.error(`Failed to delete message ${messageId}:`, err);
      return false;
    }
  }
}

export const discordBot = new DiscordBotService();
