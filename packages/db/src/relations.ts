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
    blogPosts: r.many.blogPosts(),
    highlightVotes: r.many.highlightVotes(),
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

  aircraftTypes: {
    aircraftTypeModels: r.many.aircraftTypeModels(),
    addonAircraftTypes: r.many.addonAircraftTypes(),
  },

  aircraftTypeModels: {
    aircraftType: r.one.aircraftTypes({
      from: r.aircraftTypeModels.aircraftTypeId,
      to: r.aircraftTypes.id,
    }),
    aircraftManufacturer: r.one.aircraftManufacturers({
      from: r.aircraftTypeModels.aircraftManufacturerId,
      to: r.aircraftManufacturers.id,
    }),
  },

  aircraftManufacturers: {
    aircraftManufacturerNames: r.many.aircraftManufacturerNames(),
    aircraftTypeModels: r.many.aircraftTypeModels(),
  },

  aircraftManufacturerNames: {
    aircraftManufacturer: r.one.aircraftManufacturers({
      from: r.aircraftManufacturerNames.aircraftManufacturerId,
      to: r.aircraftManufacturers.id,
    }),
  },

  flightsims: {
    aircraftFlightsimsRelations: r.many.aircraftFlightsimsRelations(),
    addonsFlightsimsRelations: r.many.addonsFlightsimsRelations(),
    addonLinks: r.many.addonLinks(),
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
    addonsPicturesRelations: r.many.addonsPicturesRelations(),
    addonsAirportsRelations: r.many.addonsAirportsRelations(),
    addonDevelopers: r.many.addonDevelopers(),
    addonAircraftTypes: r.many.addonAircraftTypes(),
    addonRelations_addonId: r.many.addonRelations({
      from: r.addons.id,
      to: r.addonRelations.addonId,
    }),
    addonRelations_relatedAddonId: r.many.addonRelations({
      from: r.addons.id,
      to: r.addonRelations.relatedAddonId,
    }),
    addonGroupsAddonsRelations: r.many.addonGroupsAddonsRelations(),
    addonLinks: r.many.addonLinks(),
    pictures: r.many.pictures(),
  },

  addonDevelopers: {
    addon: r.one.addons({
      from: r.addonDevelopers.addonId,
      to: r.addons.id,
    }),
    developer: r.one.developers({
      from: r.addonDevelopers.developerId,
      to: r.developers.id,
    }),
  },

  addonAircraftTypes: {
    addon: r.one.addons({
      from: r.addonAircraftTypes.addonId,
      to: r.addons.id,
    }),
    aircraftType: r.one.aircraftTypes({
      from: r.addonAircraftTypes.aircraftTypeId,
      to: r.aircraftTypes.id,
    }),
  },

  addonRelations: {
    addon: r.one.addons({
      from: r.addonRelations.addonId,
      to: r.addons.id,
    }),
    relatedAddon: r.one.addons({
      from: r.addonRelations.relatedAddonId,
      to: r.addons.id,
    }),
  },

  addonGroups: {
    addonGroupsAddonsRelations: r.many.addonGroupsAddonsRelations(),
    addonLinks: r.many.addonLinks(),
  },

  addonGroupsAddonsRelations: {
    addonGroup: r.one.addonGroups({
      from: r.addonGroupsAddonsRelations.addonGroupId,
      to: r.addonGroups.id,
    }),
    addon: r.one.addons({
      from: r.addonGroupsAddonsRelations.addonId,
      to: r.addons.id,
    }),
  },

  addonLinks: {
    addon: r.one.addons({
      from: r.addonLinks.addonId,
      to: r.addons.id,
    }),
    addonGroup: r.one.addonGroups({
      from: r.addonLinks.addonGroupId,
      to: r.addonGroups.id,
    }),
    flightsim: r.one.flightsims({
      from: r.addonLinks.flightsimId,
      to: r.flightsims.id,
    }),
  },

  developers: {
    addonDevelopers: r.many.addonDevelopers(),
    developerLinks: r.many.developerLinks(),
    flightsims: r.many.flightsims(),
    aircraft: r.many.aircraft(),
  },

  developerLinks: {
    developer: r.one.developers({
      from: r.developerLinks.developerId,
      to: r.developers.id,
    }),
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
    aircraftAddon: r.one.addons({
      from: r.pictures.aircraftAddonId,
      to: r.addons.id,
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
    airlineDesignators: r.many.airlineDesignators(),
    airlineNames: r.many.airlineNames(),
    airline_parentId: r.one.airlines({
      from: r.airlines.parentId,
      to: r.airlines.id,
    }),
    airlines_parentId: r.many.airlines({
      from: r.airlines.id,
      to: r.airlines.parentId,
    }),
    airlineIataCodes: r.many.airlineIataCodes(),
    airlineRelations_airlineId: r.many.airlineRelations({
      from: r.airlines.id,
      to: r.airlineRelations.airlineId,
    }),
    airlineRelations_relatedAirlineId: r.many.airlineRelations({
      from: r.airlines.id,
      to: r.airlineRelations.relatedAirlineId,
    }),
  },

  airlineIataCodes: {
    airline: r.one.airlines({
      from: r.airlineIataCodes.airlineId,
      to: r.airlines.id,
    }),
  },

  airlineRelations: {
    airline_airlineId: r.one.airlines({
      from: r.airlineRelations.airlineId,
      to: r.airlines.id,
    }),
    airline_relatedAirlineId: r.one.airlines({
      from: r.airlineRelations.relatedAirlineId,
      to: r.airlines.id,
    }),
  },

  airlineDesignators: {
    airline: r.one.airlines({
      from: r.airlineDesignators.airlineId,
      to: r.airlines.id,
    }),
  },

  airlineNames: {
    airline: r.one.airlines({
      from: r.airlineNames.airlineId,
      to: r.airlines.id,
    }),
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
