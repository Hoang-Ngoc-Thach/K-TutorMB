import type { ExampleSentence } from '../../flashcard/types/flashcard.types';

export type Grammar = {
  id: string;
  title: string;
  content: string;
  examples?: ExampleSentence[];
};
