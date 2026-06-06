import { ConversationStage } from '../conversation/conversation-stage';

export type DifficultyPreference = 'easy' | 'medium' | 'challenge' | null;

export type PreferredStyle = 'direct' | 'detailed' | 'fast';

export interface ConversationState {
  likedDomains: string[];
  rejectedDomains: string[];
  likedCareers: string[];
  rejectedCareers: string[];
  difficultyPreference: DifficultyPreference;
  shownPrograms: string[];
  shownJobs: string[];
  askedQuestions: string[];
  conversationStage: ConversationStage;
  lastIntent: string | null;
  userGoals: string[];
  preferredStyle: PreferredStyle;
  messageCount: number;
  createdAt: Date;
  updatedAt: Date;
}
