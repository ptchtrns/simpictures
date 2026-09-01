import {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  TextChannel,
  REST,
  Routes,
  DiscordAPIError,
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  MessageFlags,
  parseEmoji,
} from 'discord.js';
import { config } from '../config';
import { getConnectedUsername } from '../services/member.service';

class DiscordBotService {
  private client: Client;

  constructor() {
    this.client = new Client({
      intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
    });

    this.client.once('clientReady', () => {
      console.log(`Bot is connected as ${this.client.user?.tag}`);
    });

    this.client.on('guildMemberAdd', async (member) => {
      if (member.guild.id !== config.discord.guildId) return;
      const username = await getConnectedUsername(member.user.id);
      if (username) {
        await member.roles
          .add(config.discord.memberRoleId)
          .catch(console.error);
        await member.setNickname(username).catch(console.error);
      }
    });

    this.client.on('interactionCreate', async (interaction) => {
      if (!interaction.isChatInputCommand()) return;
      if (interaction.commandName === 'init') {
        await this.handleInitCommand(interaction);
      }
    });
  }

  private async handleInitCommand(
    interaction: ChatInputCommandInteraction,
  ): Promise<void> {
    if (!interaction.guild) {
      await interaction.reply({
        content: 'This command can only be used in a server.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (interaction.user.id !== interaction.guild.ownerId) {
      await interaction.reply({
        content: 'Only the server owner can use this command.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const embed = new EmbedBuilder()
      .setTitle('Welcome! One last step before you can chat.')
      .setDescription(
        'Connect your account to verify your membership and gain access to all channels.',
      );

    const button = new ButtonBuilder()
      .setLabel('Verify')
      .setEmoji(parseEmoji(config.discord.emojis.simpictures)!)
      .setURL(
        `${config.websiteBaseUrl}/auth/connect/discord/initiate?returnTo=success`,
      )
      .setStyle(ButtonStyle.Link);

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(button);

    const channel = await this.getTextChannel(config.discord.channels.init);
    await channel.send({ embeds: [embed], components: [row] });
    await interaction.reply({
      content: 'Done.',
      flags: MessageFlags.Ephemeral,
    });
  }

  async start(): Promise<void> {
    await this.client.login(config.discord.token);
    await new Promise<void>((resolve) => {
      if (this.client.isReady()) return resolve();
      this.client.once('clientReady', () => resolve());
    });

    await this.registerCommands();
  }

  private async registerCommands(): Promise<void> {
    const commands = [
      new SlashCommandBuilder()
        .setName('init')
        .setDescription(
          'Send the account connection message (server owner only)',
        )
        .toJSON(),
    ];

    const rest = new REST().setToken(config.discord.token);
    await rest.put(Routes.applicationCommands(this.client.user!.id), {
      body: [],
    });
    await rest.put(
      Routes.applicationGuildCommands(
        this.client.user!.id,
        config.discord.guildId,
      ),
      { body: commands },
    );
    console.log('Slash commands registered');
  }

  async addRole(discordUserId: string, roleId: string): Promise<void> {
    try {
      await this.client.rest.put(
        Routes.guildMemberRole(config.discord.guildId, discordUserId, roleId),
      );
    } catch (err) {
      console.error(`Failed to add role ${roleId} to ${discordUserId}:`, err);
    }
  }

  async removeRole(discordUserId: string, roleId: string): Promise<void> {
    try {
      await this.client.rest.delete(
        Routes.guildMemberRole(config.discord.guildId, discordUserId, roleId),
      );
    } catch (err) {
      // 10007 = Unknown Member: user is not in the server, nothing to do
      if (err instanceof DiscordAPIError && err.code === 10007) return;
      console.error(
        `Failed to remove role ${roleId} from ${discordUserId}:`,
        err,
      );
    }
  }

  async addMemberRole(discordUserId: string): Promise<void> {
    await this.addRole(discordUserId, config.discord.memberRoleId);
    const username = await getConnectedUsername(discordUserId);
    if (username) {
      await this.client.rest
        .patch(Routes.guildMember(config.discord.guildId, discordUserId), {
          body: { nick: username },
        })
        .catch((err) =>
          console.error(`Failed to set nickname for ${discordUserId}:`, err),
        );
    }
  }

  async removeMemberRole(discordUserId: string): Promise<void> {
    await this.removeRole(discordUserId, config.discord.memberRoleId);
    await this.client.rest
      .patch(Routes.guildMember(config.discord.guildId, discordUserId), {
        body: { nick: null },
      })
      .catch((err) => {
        if (err instanceof DiscordAPIError && err.code === 10007) return;
        console.error(`Failed to clear nickname for ${discordUserId}:`, err);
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

  async createThread(
    channelId: string,
    messageId: string,
    name: string,
  ): Promise<string | null> {
    try {
      const channel = await this.getTextChannel(channelId);
      const message = await channel.messages.fetch(messageId);
      const thread = await message.startThread({ name });
      return thread.id;
    } catch (err) {
      console.error(`Failed to create thread on message ${messageId}:`, err);
      return null;
    }
  }

  async sendThreadMessage(threadId: string, content: string): Promise<void> {
    try {
      const thread = await this.client.channels.fetch(threadId);
      if (!thread?.isThread())
        throw new Error(`Channel ${threadId} is not a thread`);
      await thread.send(content);
    } catch (err) {
      console.error(`Failed to send message to thread ${threadId}:`, err);
    }
  }
}

export const discordBot = new DiscordBotService();
