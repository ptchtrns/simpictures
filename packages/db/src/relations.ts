import { defineRelations } from 'drizzle-orm';
import * as schema from './schema';

export const relations = defineRelations(schema, (r) => ({
  notifications: {
    user: r.one.users({ from: r.notifications.userId, to: r.users.id }),
  },

  users: {
    notifications: r.many.notifications(),
    pictureLikes: r.many.pictureLikes(),
    sessions: r.many.sessions(),
    airport: r.one.airports({ from: r.users.homeAirportId, to: r.airports.id }),
    pictures_screeningResponsible: r.many.pictures({
      from: r.users.id,
      to: r.pictures.screeningResponsible,
    }),
    pictures_userId: r.many.pictures({
      from: r.users.id,
      to: r.pictures.userId,
    }),
    comments: r.many.comments(),
    commentLikes: r.many.commentLikes(),
    highlightWeekAssignments: r.many.highlightWeekAssignments(),
    loginAttempts: r.many.loginAttempts(),
    blogPosts: r.many.blogPosts(),
    highlightedPictures: r.many.highlightedPictures(),
    highlightVotes: r.many.highlightVotes(),
    uploadLogs: r.many.uploadLog(),
    securityEvents: r.many.securityEvents(),
    userConnections: r.many.userConnections(),
    gdprExportRequests_userId: r.many.gdprExportRequests({
      from: r.users.id,
      to: r.gdprExportRequests.userId,
    }),
    gdprExportRequests_triggeredBy: r.many.gdprExportRequests({
      from: r.users.id,
      to: r.gdprExportRequests.triggeredBy,
    }),
    auditLog: r.many.auditLog(),
    userRoles_userId: r.many.userRoles({
      from: r.users.id,
      to: r.userRoles.userId,
    }),
    userRoles_grantedBy: r.many.userRoles({
      from: r.users.id,
      to: r.userRoles.grantedBy,
    }),
  },

  userRoles: {
    user: r.one.users({ from: r.userRoles.userId, to: r.users.id }),
    grantedByUser: r.one.users({
      from: r.userRoles.grantedBy,
      to: r.users.id,
    }),
  },

  aircraftFlightsimsRelations: {
    aircraft: r.one.aircraft({
      from: r.aircraftFlightsimsRelations.aircraftId,
      to: r.aircraft.id,
    }),
    flightsim: r.one.flightsims({
      from: r.aircraftFlightsimsRelations.flightsimId,
      to: r.flightsims.id,
    }),
  },

  aircraft: {
    aircraftFlightsimsRelations: r.many.aircraftFlightsimsRelations(),
    pictures: r.many.pictures(),
    developer: r.one.developers({
      from: r.aircraft.developerId,
      to: r.developers.id,
    }),
  },

  flightsims: {
    aircraftFlightsimsRelations: r.many.aircraftFlightsimsRelations(),
    addonsFlightsimsRelations: r.many.addonsFlightsimsRelations(),
    pictures: r.many.pictures(),
    developer: r.one.developers({
      from: r.flightsims.developerId,
      to: r.developers.id,
    }),
  },

  addonsFlightsimsRelations: {
    addon: r.one.addons({
      from: r.addonsFlightsimsRelations.addonId,
      to: r.addons.id,
    }),
    flightsim: r.one.flightsims({
      from: r.addonsFlightsimsRelations.flightsimId,
      to: r.flightsims.id,
    }),
  },

  addons: {
    addonsFlightsimsRelations: r.many.addonsFlightsimsRelations(),
    developer: r.one.developers({
      from: r.addons.developerId,
      to: r.developers.id,
    }),
    addonsPicturesRelations: r.many.addonsPicturesRelations(),
    addonsAirportsRelations: r.many.addonsAirportsRelations(),
  },

  developers: {
    addons: r.many.addons(),
    flightsims: r.many.flightsims(),
    aircraft: r.many.aircraft(),
  },

  addonsPicturesRelations: {
    addon: r.one.addons({
      from: r.addonsPicturesRelations.addonId,
      to: r.addons.id,
    }),
    picture: r.one.pictures({
      from: r.addonsPicturesRelations.pictureId,
      to: r.pictures.id,
    }),
  },

  pictures: {
    addonsPicturesRelations: r.many.addonsPicturesRelations(),
    pictureLikes: r.many.pictureLikes(),
    aircraft: r.one.aircraft({
      from: r.pictures.aircraftId,
      to: r.aircraft.id,
    }),
    airline: r.one.airlines({ from: r.pictures.airlineId, to: r.airlines.id }),
    airport_arrivalAirportId: r.one.airports({
      from: r.pictures.arrivalAirportId,
      to: r.airports.id,
    }),
    airport_departureAirportId: r.one.airports({
      from: r.pictures.departureAirportId,
      to: r.airports.id,
    }),
    airport_locationAirportId: r.one.airports({
      from: r.pictures.locationAirportId,
      to: r.airports.id,
    }),
    flightsim: r.one.flightsims({
      from: r.pictures.flightsimId,
      to: r.flightsims.id,
    }),
    user_screeningResponsible: r.one.users({
      from: r.pictures.screeningResponsible,
      to: r.users.id,
    }),
    user_userId: r.one.users({ from: r.pictures.userId, to: r.users.id }),
    comments: r.many.comments(),
    highlightedPictures: r.many.highlightedPictures(),
    highlightVotes: r.many.highlightVotes(),
  },

  pictureLikes: {
    picture: r.one.pictures({
      from: r.pictureLikes.pictureId,
      to: r.pictures.id,
    }),
    user: r.one.users({ from: r.pictureLikes.userId, to: r.users.id }),
  },

  sessions: {
    user: r.one.users({ from: r.sessions.userId, to: r.users.id }),
  },

  airports: {
    users: r.many.users(),
    pictures_arrivalAirportId: r.many.pictures({
      from: r.airports.id,
      to: r.pictures.arrivalAirportId,
    }),
    pictures_departureAirportId: r.many.pictures({
      from: r.airports.id,
      to: r.pictures.departureAirportId,
    }),
    pictures_locationAirportId: r.many.pictures({
      from: r.airports.id,
      to: r.pictures.locationAirportId,
    }),
    addonsAirportsRelations: r.many.addonsAirportsRelations(),
  },

  airlines: {
    pictures: r.many.pictures(),
  },

  comments: {
    comment_originalReplyTo: r.one.comments({
      from: r.comments.originalReplyTo,
      to: r.comments.id,
    }),
    comments_originalReplyTo: r.many.comments({
      from: r.comments.id,
      to: r.comments.originalReplyTo,
    }),
    picture: r.one.pictures({ from: r.comments.pictureId, to: r.pictures.id }),
    comment_replyTo: r.one.comments({
      from: r.comments.replyTo,
      to: r.comments.id,
    }),
    comments_replyTo: r.many.comments({
      from: r.comments.id,
      to: r.comments.replyTo,
    }),
    user: r.one.users({ from: r.comments.userId, to: r.users.id }),
    commentLikes: r.many.commentLikes(),
  },

  commentLikes: {
    comment: r.one.comments({
      from: r.commentLikes.commentId,
      to: r.comments.id,
    }),
    user: r.one.users({ from: r.commentLikes.userId, to: r.users.id }),
  },

  addonsAirportsRelations: {
    addon: r.one.addons({
      from: r.addonsAirportsRelations.addonId,
      to: r.addons.id,
    }),
    airport: r.one.airports({
      from: r.addonsAirportsRelations.airportId,
      to: r.airports.id,
    }),
  },

  blogPostCategoriesRelations: {
    blogPostCategory: r.one.blogPostCategories({
      from: r.blogPostCategoriesRelations.categoryId,
      to: r.blogPostCategories.id,
    }),
    blogPost: r.one.blogPosts({
      from: r.blogPostCategoriesRelations.postId,
      to: r.blogPosts.id,
    }),
  },

  blogPostCategories: {
    blogPostCategoriesRelations: r.many.blogPostCategoriesRelations(),
  },

  blogPosts: {
    blogPostCategoriesRelations: r.many.blogPostCategoriesRelations(),
    user: r.one.users({ from: r.blogPosts.userId, to: r.users.id }),
  },

  highlightWeekAssignments: {
    user: r.one.users({
      from: r.highlightWeekAssignments.userId,
      to: r.users.id,
    }),
  },

  loginAttempts: {
    user: r.one.users({ from: r.loginAttempts.userId, to: r.users.id }),
  },

  highlightedPictures: {
    user: r.one.users({
      from: r.highlightedPictures.highlightedBy,
      to: r.users.id,
    }),
    picture: r.one.pictures({
      from: r.highlightedPictures.pictureId,
      to: r.pictures.id,
    }),
  },

  highlightVotes: {
    user: r.one.users({
      from: r.highlightVotes.userId,
      to: r.users.id,
    }),
    picture: r.one.pictures({
      from: r.highlightVotes.pictureId,
      to: r.pictures.id,
    }),
  },

  uploadLog: {
    user: r.one.users({ from: r.uploadLog.userId, to: r.users.id }),
  },

  securityEvents: {
    user: r.one.users({ from: r.securityEvents.userId, to: r.users.id }),
  },

  userConnections: {
    user: r.one.users({ from: r.userConnections.userId, to: r.users.id }),
  },

  gdprExportRequests: {
    user: r.one.users({
      from: r.gdprExportRequests.userId,
      to: r.users.id,
    }),
    triggeredByUser: r.one.users({
      from: r.gdprExportRequests.triggeredBy,
      to: r.users.id,
    }),
  },

  auditLog: {
    actor: r.one.users({ from: r.auditLog.actorId, to: r.users.id }),
  },
}));
