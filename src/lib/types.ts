export type Dimension =
  | 'background'
  | 'personality'
  | 'values'
  | 'experiences'
  | 'relationships'
  | 'tastes'
  | 'voice'
  | 'stances';

export type QuestionType = 'choice' | 'text';

export interface ChoiceQuestion {
  key: string;
  dimension: Dimension;
  type: 'choice';
  text: string;
  options: string[];
}

export interface TextQuestion {
  key: string;
  dimension: Dimension;
  type: 'text';
  text: string;
  hint: string;
}

export type BackboneQuestion = ChoiceQuestion | TextQuestion;
