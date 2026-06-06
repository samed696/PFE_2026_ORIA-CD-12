export type Screen = "dashboard" | "test" | "chatbot" | "roadmaps" | "notifications";

export interface Question {
  id: string;
  label: string;
  category: string;
  domains: string[];
  skills: string[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt?: string;
}

export interface Profile {
  name?: string;
  bacType?: string;
  bacAverage?: number;
  french?: number;
  english?: number;
  math?: number;
  physics?: number;
  svt?: number;
  FG?: number;
  gov?: string | null;
}

export interface ProfileForm {
  name: string;
  bacType: string;
  bacAverage: string;
  french: string;
  english: string;
  math: string;
  physics: string;
  svt: string;
  gov: string;
}

export interface Theme {
  dark: boolean;
  bg: string;
  surface: string;
  surfaceSoft: string;
  surfaceAlt: string;
  text: string;
  muted: string;
  border: string;
  primary: string;
  primarySoft: string;
  primaryDark: string;
  secondary: string;
  success: string;
  warning: string;
  danger: string;
}

export type RootStackParamList = {
  Login: undefined;
  Main: undefined;
};

// API response types
export interface AuthResponse {
  access_token: string;
}

export interface DomainScore {
  domain: string;
  score: number;
}

export interface TestResult {
  id: string;
  dominantDomains: DomainScore[];
  report?: { id: string } | null;
}

export interface TestSubmissionResponse {
  test: TestResult;
}

export interface ChatResponse {
  reply?: string;
  response?: string;
}

export interface RoadmapCard {
  domain?: string;
  field?: string;
  description?: string;
  demand?: string;
  difficulty?: string;
  icon?: string;
  relevanceScore?: number;
}

export interface RoadmapResponse {
  cards: RoadmapCard[];
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  readAt: string | null;
  createdAt: string;
}
