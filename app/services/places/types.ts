import type { Place } from "~/types";
import type { LngLat } from "~/shared/utils/geo";

export interface NearbyQuery {
  center: LngLat;
  radiusMeters: number;
  signal?: AbortSignal;
}

export type PlacesErrorKind = "network" | "rate-limited" | "unavailable";

export class PlacesError extends Error {
  constructor(
    public kind: PlacesErrorKind,
    message: string,
  ) {
    super(message);
    this.name = "PlacesError";
  }
}

/**
 * Any source of real venues (OpenStreetMap today; a licensed API behind a
 * proxy tomorrow) implements this. Providers must never invent venues,
 * coordinates, ratings or opening status.
 */
export interface PlacesProvider {
  id: string;
  name: string;
  attribution: string;
  attributionUrl: string;
  searchNearby(q: NearbyQuery): Promise<Place[]>;
}
