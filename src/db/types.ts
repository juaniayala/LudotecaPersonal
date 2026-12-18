export type AvailabilityStatus =
  | "available"
  | "loaned"
  | "playing"
  | "maintenance"
  | "wishlist";

export type ManualStatus =
  | "pdf_local"
  | "external_link"
  | "physical_only"
  | "unavailable";

export interface Game {
  id: number;
  bggId: number | null;
  title: string;
  yearPublished: number | null;
  description: string;
  coverLocalPath: string | null;
  coverBggUrl: string | null;
  coverUrl: string | null; // Computed URL ready for <img>
  bggRating: number | null;
  bggBayesRating: number | null;
  bggRank: number | null;
  personalRating: number;
  minPlayers: number;
  maxPlayers: number;
  bestPlayers: string | null;
  weightDifficulty: number | null;
  minPlaytime: number | null;
  maxPlaytime: number | null;
  availabilityStatus: AvailabilityStatus;
  loanedTo: string | null;
  loanedAt: string | null;
  manualStatus: ManualStatus;
  manualPdfPath: string | null;
  manualExternalUrl: string | null;
  manualUrl: string | null; // Computed URL ready to open/view
  bggFilesUrl: string | null; // Computed BGG files URL when bggId exists
  shelfName: string | null;
  notes: string | null;
  categories: string[];
  mechanics: string[];
  bggSyncedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrUpdateGameInput {
  bggId?: number | null;
  title: string;
  yearPublished?: number | null;
  description?: string;
  coverLocalPath?: string | null;
  coverBggUrl?: string | null;
  bggRating?: number | null;
  bggBayesRating?: number | null;
  bggRank?: number | null;
  personalRating?: number;
  minPlayers?: number;
  maxPlayers?: number;
  bestPlayers?: string | null;
  weightDifficulty?: number | null;
  minPlaytime?: number | null;
  maxPlaytime?: number | null;
  availabilityStatus?: AvailabilityStatus;
  loanedTo?: string | null;
  loanedAt?: string | null;
  manualStatus?: ManualStatus;
  manualPdfPath?: string | null;
  manualExternalUrl?: string | null;
  shelfName?: string | null;
  notes?: string | null;
  categories?: string[];
  mechanics?: string[];
  bggSyncedAt?: string | null;
}

export interface BggSearchResult {
  bggId: number;
  title: string;
  yearPublished: number | null;
  type: string;
}

export interface BggThingDetails {
  bggId: number;
  title: string;
  alternateNames: string[];
  yearPublished: number | null;
  description: string;
  imageUrl: string | null;
  thumbnailUrl: string | null;
  bggRating: number | null;
  bggBayesRating: number | null;
  bggRank: number | null;
  minPlayers: number;
  maxPlayers: number;
  bestPlayers: string | null;
  weightDifficulty: number | null;
  minPlaytime: number | null;
  maxPlaytime: number | null;
  categories: string[];
  mechanics: string[];
}
