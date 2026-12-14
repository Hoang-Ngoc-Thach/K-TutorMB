export type PersonalCard = {
  id: string;
  deckId: string;
  word: string;
  meaning: string;
  example: string | null;
  note: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PersonalDeck = {
  id: string;
  title: string;
  description: string | null;
  cardCount?: number;
  cards?: PersonalCard[];
  createdAt: string;
  updatedAt: string;
};

export type TranslationResult = {
  text: string;
  meaningVi: string;
  partOfSpeech: string;
  pronunciation: string;
  exampleKo: string;
  exampleVi: string;
};
