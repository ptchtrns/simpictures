export type DiscordSqsLogMessage = {
  type: 'log';
  title: string;
  message: string;
  environment: string;
};

export type DiscordSqsFeedMessage = {
  type: 'feed';
  pictureId: number;
};

export type DiscordSqsQueueCreateMessage = {
  type: 'queue_create';
  pictureId: number;
};

export type DiscordSqsQueueUpdateMessage = {
  type: 'queue_update';
  pictureId: number;
  status: 'accepted' | 'rejected' | 'pending';
};

export type DiscordSqsQueueDeleteMessage = {
  type: 'queue_delete';
  discordQueueMessageId: 'string';
  pictureId: number;
};

export type DiscordSqsDiscordConnectMessage = {
  type: 'discord_connect';
  discordUserId: string;
};

export type DiscordSqsDiscordDisconnectMessage = {
  type: 'discord_disconnect';
  discordUserId: string;
};

export type DiscordSqsMessage =
  | DiscordSqsLogMessage
  | DiscordSqsFeedMessage
  | DiscordSqsQueueCreateMessage
  | DiscordSqsQueueUpdateMessage
  | DiscordSqsQueueDeleteMessage
  | DiscordSqsDiscordConnectMessage
  | DiscordSqsDiscordDisconnectMessage;
