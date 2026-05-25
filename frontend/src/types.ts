export type User = {
  id: number;
  name: string;
  email: string;
  bio: string;
  avatarUrl: string;
  createdAt: string;
};

export type Journey = {
  id: number;
  userId: number;
  authorName: string;
  title: string;
  description: string;
  country: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
  startDate: string | null;
  endDate: string | null;
  cost: number;
  currency: string;
  images: string[];
  heritageSites: string[];
  placesToVisit: string[];
  transportRating: number;
  safetyRating: number;
  crowdRating: number;
  natureRating: number;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
};

export type JourneyInput = {
  title: string;
  description: string;
  country: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
  startDate: string;
  endDate: string;
  cost: number;
  currency: string;
  images: string[];
  heritageSites: string[];
  placesToVisit: string[];
  transportRating: number;
  safetyRating: number;
  crowdRating: number;
  natureRating: number;
  isPublic: boolean;
};

export type AuthResponse = {
  token: string;
  user: User;
};
