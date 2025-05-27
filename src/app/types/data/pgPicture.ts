export interface pgFullPicture {
  id: number;
  created_at: Date;
  image: string;
  user_id: number;
  user_username: string;
  user_pfp: string;
  user_pfp_preview_hash: string;
  aspect_ratio: string;
  preview_hash: string;
  usage_outside: boolean;
  is_published: boolean;
  flightsim_id: number;
  flightsim_name: string;
  callsign: string;
  airline_callsign: string;
  location_prefix: string;
  location_string: string | null;
  location_airport_id: number | null;
  location_airport_icao: string | null;
  location_airport_name: string | null;
  airline_id: number | null;
  airline_name: string;
  aircraft_id: number;
  aircraft_name: string;
  aircraft_code: string;
  aircraft_registration: string;
  flight_time: number | null;
  flight_distance: number | null;
  flight_number: string | null;
  departure_airport_id: number | null;
  departure_airport_icao: string | null;
  departure_airport_name: string | null;
  departure_airport_municipality: string | null;
  arrival_airport_id: number | null;
  arrival_airport_icao: string | null;
  arrival_airport_name: string | null;
  arrival_airport_municipality: string | null;
  description: string;
  flightsim_short_name?: string | null;
  is_liked: boolean;
  like_count: number;
  comment_count: number;
  addons: [
    {
      id: number;
      name: string;
    },
  ];
  liked_users: [
    {
      id: number;
      username: string;
      pfp: string;
      pfp_preview_hash: string;
    },
  ];
  moderator_username: string | null;
  moderator_pfp: string | null;
  moderator_pfp_preview_hash: string | null;
  notes: string | undefined;
  user_sharing: string | undefined;
  accent_color: string;
  is_highlighted: boolean;
}

export type pgFullUnpublishedPicture = Omit<
  pgFullPicture,
  "is_liked" | "like_count" | "comment_count" | "liked_users" | "is_highlighted"
> & {
  aircraft_id: number | null;
  moderation_status: string | null;
  moderation_message: string | null;
  addons: [
    {
      id: number | null;
      name: string;
    },
  ];
  preview_uuid: string;
  allow_appeals: boolean;
};
