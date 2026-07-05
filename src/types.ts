export interface ExampleComparison {
  before: string;
  explanation: string;
}

export interface ActionableStep {
  title: string;
  whyItWorks: string;
  howToApply: string;
  exampleComparison: ExampleComparison;
}

export interface FeedbackData {
  spark: string;
  actionableSteps: ActionableStep[];
  challengeQuestion: string;
  overallOxfordTip: string;
}

export interface StepReview {
  title: string;
  completed: boolean;
  comment: string;
}

export interface RevisionReviewData {
  isImproved: boolean;
  praiseForRevision: string;
  stepAnalysis: StepReview[];
  finalPraise: string;
}

export interface EssayPrompt {
  id: string;
  title: string;
  description: string;
  starter: string;
}
