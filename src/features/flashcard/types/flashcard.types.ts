export type ExampleSentence = {
  id: string;
  korean: string;
  meaning: string;
};

export type Vocabulary = {
  id: string;
  korean: string;
  meaning: string;
  pronunciation: string | null;
  examples?: ExampleSentence[];
};

export type Rating = 'remembered' | 'review';
