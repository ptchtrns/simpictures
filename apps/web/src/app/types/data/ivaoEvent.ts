export type IvaoEventType = "generic" | "hq_event" | "pde" | "rfe";

export type IvaoRoute = {
  departureIcao: string[];
  arrivalIcao: string[];
  route: string[];
};

export type IvaoEvent = {
  id: number;
  startDate: string; // ISO 8601 date-time string
  endDate: string; // ISO 8601 date-time string
  title: string;
  imageUrl: string;
  description: string;
  infoUrl: string;
  divisions: string[];
  airports: string[];
  eventType: IvaoEventType;
  hqeAward: boolean;
  routes: IvaoRoute[];
};
