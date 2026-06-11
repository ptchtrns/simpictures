import { relations } from 'drizzle-orm/relations';
import {
  users,
  notifications,
  aircraft,
  aircraftFlightsimsRelations,
  flightsims,
  addons,
  addonsFlightsimsRelations,
  developers,
  addonsPicturesRelations,
  pictures,
  pictureLikes,
  sessions,
  airports,
  airlines,
  comments,
  commentLikes,
  addonsAirportsRelations,
  blogPostCategories,
  blogPostCategoriesRelations as blogPostCategoriesRelationsTable,
  blogPosts,
  highlightWeekAssignments,
  loginAttempts,
  highlightedPictures,
  uploadLog,
  securityEvents,
  userConnections,
} from './schema';

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  notifications: many(notifications),
  pictureLikes: many(pictureLikes),
  sessions: many(sessions),
  airport: one(airports, {
    fields: [users.homeAirportId],
    references: [airports.id],
  }),
  pictures_moderationResponsible: many(pictures, {
    relationName: 'pictures_moderationResponsible_users_id',
  }),
  pictures_userId: many(pictures, {
    relationName: 'pictures_userId_users_id',
  }),
  comments: many(comments),
  commentLikes: many(commentLikes),
  highlightWeekAssignments: many(highlightWeekAssignments),
  loginAttempts: many(loginAttempts),
  blogPosts: many(blogPosts),
  highlightedPictures: many(highlightedPictures),
  uploadLogs: many(uploadLog),
  securityEvents: many(securityEvents),
  userConnections: many(userConnections),
}));

export const aircraftFlightsimsRelationsRelations = relations(
  aircraftFlightsimsRelations,
  ({ one }) => ({
    aircraft: one(aircraft, {
      fields: [aircraftFlightsimsRelations.aircraftId],
      references: [aircraft.id],
    }),
    flightsim: one(flightsims, {
      fields: [aircraftFlightsimsRelations.flightsimId],
      references: [flightsims.id],
    }),
  }),
);

export const aircraftRelations = relations(aircraft, ({ one, many }) => ({
  aircraftFlightsimsRelations: many(aircraftFlightsimsRelations),
  pictures: many(pictures),
  developer: one(developers, {
    fields: [aircraft.developerId],
    references: [developers.id],
  }),
}));

export const flightsimsRelations = relations(flightsims, ({ one, many }) => ({
  aircraftFlightsimsRelations: many(aircraftFlightsimsRelations),
  addonsFlightsimsRelations: many(addonsFlightsimsRelations),
  pictures: many(pictures),
  developer: one(developers, {
    fields: [flightsims.developerId],
    references: [developers.id],
  }),
}));

export const addonsFlightsimsRelationsRelations = relations(
  addonsFlightsimsRelations,
  ({ one }) => ({
    addon: one(addons, {
      fields: [addonsFlightsimsRelations.addonId],
      references: [addons.id],
    }),
    flightsim: one(flightsims, {
      fields: [addonsFlightsimsRelations.flightsimId],
      references: [flightsims.id],
    }),
  }),
);

export const addonsRelations = relations(addons, ({ one, many }) => ({
  addonsFlightsimsRelations: many(addonsFlightsimsRelations),
  developer: one(developers, {
    fields: [addons.developerId],
    references: [developers.id],
  }),
  addonsPicturesRelations: many(addonsPicturesRelations),
  addonsAirportsRelations: many(addonsAirportsRelations),
}));

export const developersRelations = relations(developers, ({ many }) => ({
  addons: many(addons),
  flightsims: many(flightsims),
  aircraft: many(aircraft),
}));

export const addonsPicturesRelationsRelations = relations(
  addonsPicturesRelations,
  ({ one }) => ({
    addon: one(addons, {
      fields: [addonsPicturesRelations.addonId],
      references: [addons.id],
    }),
    picture: one(pictures, {
      fields: [addonsPicturesRelations.pictureId],
      references: [pictures.id],
    }),
  }),
);

export const picturesRelations = relations(pictures, ({ one, many }) => ({
  addonsPicturesRelations: many(addonsPicturesRelations),
  pictureLikes: many(pictureLikes),
  aircraft: one(aircraft, {
    fields: [pictures.aircraftId],
    references: [aircraft.id],
  }),
  airline: one(airlines, {
    fields: [pictures.airlineId],
    references: [airlines.id],
  }),
  airport_arrivalAirportId: one(airports, {
    fields: [pictures.arrivalAirportId],
    references: [airports.id],
    relationName: 'pictures_arrivalAirportId_airports_id',
  }),
  airport_departureAirportId: one(airports, {
    fields: [pictures.departureAirportId],
    references: [airports.id],
    relationName: 'pictures_departureAirportId_airports_id',
  }),
  flightsim: one(flightsims, {
    fields: [pictures.flightsimId],
    references: [flightsims.id],
  }),
  airport_locationAirportId: one(airports, {
    fields: [pictures.locationAirportId],
    references: [airports.id],
    relationName: 'pictures_locationAirportId_airports_id',
  }),
  user_moderationResponsible: one(users, {
    fields: [pictures.moderationResponsible],
    references: [users.id],
    relationName: 'pictures_moderationResponsible_users_id',
  }),
  user_userId: one(users, {
    fields: [pictures.userId],
    references: [users.id],
    relationName: 'pictures_userId_users_id',
  }),
  comments: many(comments),
  highlightedPictures: many(highlightedPictures),
}));

export const pictureLikesRelations = relations(pictureLikes, ({ one }) => ({
  picture: one(pictures, {
    fields: [pictureLikes.pictureId],
    references: [pictures.id],
  }),
  user: one(users, {
    fields: [pictureLikes.userId],
    references: [users.id],
  }),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const airportsRelations = relations(airports, ({ many }) => ({
  users: many(users),
  pictures_arrivalAirportId: many(pictures, {
    relationName: 'pictures_arrivalAirportId_airports_id',
  }),
  pictures_departureAirportId: many(pictures, {
    relationName: 'pictures_departureAirportId_airports_id',
  }),
  pictures_locationAirportId: many(pictures, {
    relationName: 'pictures_locationAirportId_airports_id',
  }),
  addonsAirportsRelations: many(addonsAirportsRelations),
}));

export const airlinesRelations = relations(airlines, ({ many }) => ({
  pictures: many(pictures),
}));

export const commentsRelations = relations(comments, ({ one, many }) => ({
  comment_originalReplyTo: one(comments, {
    fields: [comments.originalReplyTo],
    references: [comments.id],
    relationName: 'comments_originalReplyTo_comments_id',
  }),
  comments_originalReplyTo: many(comments, {
    relationName: 'comments_originalReplyTo_comments_id',
  }),
  picture: one(pictures, {
    fields: [comments.pictureId],
    references: [pictures.id],
  }),
  comment_replyTo: one(comments, {
    fields: [comments.replyTo],
    references: [comments.id],
    relationName: 'comments_replyTo_comments_id',
  }),
  comments_replyTo: many(comments, {
    relationName: 'comments_replyTo_comments_id',
  }),
  user: one(users, {
    fields: [comments.userId],
    references: [users.id],
  }),
  commentLikes: many(commentLikes),
}));

export const commentLikesRelations = relations(commentLikes, ({ one }) => ({
  comment: one(comments, {
    fields: [commentLikes.commentId],
    references: [comments.id],
  }),
  user: one(users, {
    fields: [commentLikes.userId],
    references: [users.id],
  }),
}));

export const addonsAirportsRelationsRelations = relations(
  addonsAirportsRelations,
  ({ one }) => ({
    addon: one(addons, {
      fields: [addonsAirportsRelations.addonId],
      references: [addons.id],
    }),
    airport: one(airports, {
      fields: [addonsAirportsRelations.airportId],
      references: [airports.id],
    }),
  }),
);

export const blogPostCategoriesRelationsRelations = relations(
  blogPostCategoriesRelationsTable,
  ({ one }) => ({
    blogPostCategory: one(blogPostCategories, {
      fields: [blogPostCategoriesRelationsTable.categoryId],
      references: [blogPostCategories.id],
    }),
    blogPost: one(blogPosts, {
      fields: [blogPostCategoriesRelationsTable.postId],
      references: [blogPosts.id],
    }),
  }),
);

export const blogPostCategoriesRelations = relations(
  blogPostCategories,
  ({ many }) => ({
    blogPostCategoriesRelations: many(blogPostCategoriesRelationsTable),
  }),
);

export const blogPostsRelations = relations(blogPosts, ({ one, many }) => ({
  blogPostCategoriesRelations: many(blogPostCategoriesRelationsTable),
  user: one(users, {
    fields: [blogPosts.userId],
    references: [users.id],
  }),
}));

export const highlightWeekAssignmentsRelations = relations(
  highlightWeekAssignments,
  ({ one }) => ({
    user: one(users, {
      fields: [highlightWeekAssignments.userId],
      references: [users.id],
    }),
  }),
);

export const loginAttemptsRelations = relations(loginAttempts, ({ one }) => ({
  user: one(users, {
    fields: [loginAttempts.userId],
    references: [users.id],
  }),
}));

export const highlightedPicturesRelations = relations(
  highlightedPictures,
  ({ one }) => ({
    user: one(users, {
      fields: [highlightedPictures.highlightedBy],
      references: [users.id],
    }),
    picture: one(pictures, {
      fields: [highlightedPictures.pictureId],
      references: [pictures.id],
    }),
  }),
);

export const uploadLogRelations = relations(uploadLog, ({ one }) => ({
  user: one(users, {
    fields: [uploadLog.userId],
    references: [users.id],
  }),
}));

export const securityEventsRelations = relations(securityEvents, ({ one }) => ({
  user: one(users, {
    fields: [securityEvents.userId],
    references: [users.id],
  }),
}));

export const userConnectionsRelations = relations(
  userConnections,
  ({ one }) => ({
    user: one(users, {
      fields: [userConnections.userId],
      references: [users.id],
    }),
  }),
);
