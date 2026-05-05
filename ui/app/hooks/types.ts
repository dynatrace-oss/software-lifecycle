// Filter field ---

export type FieldSemanticType = 'string' | 'number' | 'version' | 'boolean' | 'duration';

export type KeySuggestionType = { value: string; type: FieldSemanticType }[];

export type SemanticOperator =
  | '='
  | '!='
  | '<'
  | '<='
  | '>'
  | '>='
  | 'contains'
  | 'not-contains'
  | 'starts-with'
  | 'not-starts-with'
  | 'ends-with'
  | 'not-ends-with'
  | 'in'
  | 'not-in'
  | 'exists'
  | 'not-exists';
