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

/*
 * Carries no status of its own: the queue embed is rendered from the picture's
 * current `queueStatus`, which the web app derives from the picture row and its
 * screening history. Senders only have to say "this picture moved".
 */
export type DiscordSqsQueueUpdateMessage = {
  type: 'queue_update';
  pictureId: number;
};

export type PictureQueueStatus =
  | 'awaiting_custom_field_screening'
  | 'awaiting_screening'
  | 'awaiting_second_opinion'
  | 'awaiting_escalated_screening'
  | 'accepted'
  | 'rejected';

export type DiscordSqsQueueDeleteMessage = {
  type: 'queue_delete';
  discordQueueMessageId: string;
  pictureId: number;
};

export type DiscordSqsHighlightCreateMessage = {
  type: 'highlight_create';
  pictureId: number;
};

export type DiscordSqsHighlightUpdateMessage = {
  type: 'highlight_update';
  pictureId: number;
  status: 'highlighted' | 'declined';
  decidedBy: string;
};

export type DiscordSqsDiscordConnectMessage = {
  type: 'discord_connect';
  discordUserId: string;
};

export type DiscordSqsDiscordDisconnectMessage = {
  type: 'discord_disconnect';
  discordUserId: string;
};

export type DiscordSqsPatreonSupporterGrantMessage = {
  type: 'patreon_supporter_grant';
  discordUserId: string;
};

export type DiscordSqsPatreonSupporterRevokeMessage = {
  type: 'patreon_supporter_revoke';
  discordUserId: string;
};

export type DiscordSqsMessage =
  | DiscordSqsLogMessage
  | DiscordSqsFeedMessage
  | DiscordSqsQueueCreateMessage
  | DiscordSqsQueueUpdateMessage
  | DiscordSqsQueueDeleteMessage
  | DiscordSqsHighlightCreateMessage
  | DiscordSqsHighlightUpdateMessage
  | DiscordSqsDiscordConnectMessage
  | DiscordSqsDiscordDisconnectMessage
  | DiscordSqsPatreonSupporterGrantMessage
  | DiscordSqsPatreonSupporterRevokeMessage;
