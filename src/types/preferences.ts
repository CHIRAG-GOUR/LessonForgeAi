export type FeedbackSentiment = 'like' | 'dislike';

export interface FeedbackDoc {
  id?: string;
  userId: string;
  toolId: string;
  generationId?: string | null;
  contentKey: string;
  tags: string[];
  sentiment: FeedbackSentiment;
  createdAt: string;
  updatedAt: string;
}

export interface UserPreferenceProfile {
  userId: string;
  toolScores: Record<string, number>;
  tagScores: Record<string, number>;
  totalLikes: number;
  totalDislikes: number;
  lastUpdated: string;
}

export interface GlobalToolStats {
  toolId: string;
  likes: number;
  dislikes: number;
}

export interface ToolRecommendation {
  toolId: string;
  score: number;
}
