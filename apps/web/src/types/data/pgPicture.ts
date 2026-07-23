import type {
  PictureCategoryValue,
  PictureSubcategoryValue,
} from '@simpictures/shared';

export interface PictureScreeningRecord {
  id: number;
  createdAt: string;
  action: 'accept' | 'reject' | 'edit' | 'escalate' | 'skip';
  note: string;
  final: boolean;
}

export interface pgFullPicture {
  id: number;
  createdAt: Date;
  image: string;
  userId: number;
  userUsername: string;
  userPfp: string;
  userPfpPreviewHash: string;
  userPfpStorageVersion: 1 | 2;
  aspectRatio: string;
  previewHash: string;
  usageOutside: boolean;
  isPublished: boolean;
  flightsimId: number;
  flightsimName: string;
  callsign: string;
  airlineCallsign: string;
  airlineIcao: string;
  airlineIata: string;
  category: PictureCategoryValue | null;
  subcategory: PictureSubcategoryValue | null;
  locationPrefix: string | null;
  locationString: string | null;
  locationAirportId: number | null;
  locationAirportIcao: string | null;
  locationAirportName: string | null;
  airlineId: number | null;
  airlineName: string;
  aircraftId: number;
  aircraftName: string;
  aircraftCode: string;
  aircraftRegistration: string;
  flightTime: number | null;
  flightDistance: number | null;
  flightNumber: string | null;
  departureAirportId: number | null;
  departureAirportIcao: string | null;
  departureAirportName: string | null;
  departureAirportMunicipality: string | null;
  arrivalAirportId: number | null;
  arrivalAirportIcao: string | null;
  arrivalAirportName: string | null;
  arrivalAirportMunicipality: string | null;
  description: string;
  flightsimShortName?: string | null;
  isLiked: boolean;
  likeCount: number;
  commentCount: number;
  addons: [
    {
      id: number | null;
      name: string;
    },
  ];
  allowAppeals: boolean;
  screeningStatus: string | null;
  screeningMessage: string | null;
  screeningResponsible: number | null;
  watermark: null | Record<string, string>;
  moderatorUsername: string | null;
  moderatorPfp: string | null;
  moderatorPfpPreviewHash: string | null;
  moderatorPfpStorageVersion: 1 | 2;
  discordQueueThreadUrl: string | null;
  discordHighlightThreadUrl: string | null;
  notes: string | undefined;
  screenings: PictureScreeningRecord[];
  userSharing: string | undefined;
  accentColor: string;
  highlightStatus: 'highlighted' | 'submitted' | 'declined' | null;
  highlightVotesFor: number;
  highlightVotesAgainst: number;
  highlightVoteMessages: string[];
  currentModeratorHighlightVote: 'for' | 'against' | null;
  previewUuid: string;
  storageVersion: 1 | 2;
  isCancelled?: boolean;
}
