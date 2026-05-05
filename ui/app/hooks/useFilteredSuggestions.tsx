import {
  FilterField,
  type FilterFieldPrimitive,
  type FilterFieldSuggestion,
  type FilterFieldSuggestionsCallback,
} from '@dynatrace/strato-components-preview/filters';
import React, { useState, useMemo, useCallback } from 'react';
import { type FieldSemanticType, type KeySuggestionType, type SemanticOperator } from './types';

// Defines which comparison operators are valid for each field type.
// This is used to ensure that only meaningful operators are shown
// (e.g. string fields should not allow <, >, <=, >=).
const OPERATOR_BY_TYPE: Record<FieldSemanticType, string[]> = {
  string: ['=', '!=', 'contains', 'not-contains', 'starts-with', 'not-starts-with', 'ends-with', 'not-ends-with'],
  number: ['=', '!=', '>', '>=', '<', '<='],
  version: ['=', '!=', '>', '>=', '<', '<='],
  boolean: ['=', '!='],
  duration: ['=', '!=', '>', '>=', '<', '<='],
};

// FilterField encodes different operators using similar symbols
// (e.g. "= *" can mean "contains" or "exists").
// This function normalizes those tokens into a single meaningful value.
const resolveSemanticOperator = (raw: string, details?: unknown): SemanticOperator | null => {
  const v = raw.trim();
  // Operators that can be resolved by simple lookup
  const directMap: Record<string, SemanticOperator> = {
    '>=': '>=',
    '<=': '<=',
    '>': '>',
    '<': '<',
    '=': '=',
    '!=': '!=',
    '= ': 'starts-with',
    '!= ': 'not-starts-with',
    '= *': 'contains',
    '!= *': 'not-contains',
  };
  // List operators
  if (v.startsWith('not in')) return 'not-in';
  if (v.startsWith('in')) return 'in';
  // Exists operators (depend on details)
  if (details && v === '= *') return 'exists';
  if (details && v === '!= *') return 'not-exists';
  return directMap[v] ?? null;
};

// Returns the semantic type of a key based on key suggestions.
// Defaults to "string" when no type information is available.
export const getKeySemanticType = (
  key: string,
  keySuggestions: { value: string; type: FieldSemanticType }[],
): FieldSemanticType => {
  const match = keySuggestions.find((suggestion) => suggestion.value === key);

  return match?.type ?? 'string';
};

// Custom hook that filters FilterField suggestions based on the
// current input context (key, value, or comparison operator).
export const useFilteredSuggestions = (
  valueSuggestions: Record<string, (FilterFieldSuggestion | { type: FilterFieldPrimitive })[]>,
  keySuggestions: FilterFieldSuggestion[],
) => {
  const [suggestions, setSuggestions] = useState<FilterFieldSuggestion[]>(keySuggestions);

  // Memoized rendering of suggestion components
  const memoizedSuggestions = useMemo(() => {
    return suggestions.map((suggestion) => <FilterField.Suggestion key={suggestion.value} {...suggestion} />);
  }, [suggestions]);

  // Main callback used by FilterField to request suggestions
  const getSuggestions: FilterFieldSuggestionsCallback = useCallback(
    (state) => {
      if (!state) {
        setSuggestions([]);
        return;
      }
      const { suggestionType, currentToken, currentStatement, autoSuggestions } = state;
      const filterSuggestions = (tokenValue: string, suggestionsValue: FilterFieldSuggestion[] = []) =>
        suggestionsValue.filter((suggestion) => tokenValue === '' || suggestion.value?.toString().includes(tokenValue));
      switch (suggestionType) {
        // ----KEY----
        case 'key':
          setSuggestions(filterSuggestions(currentToken.textValue, keySuggestions));
          break;
        // ----VALUE----
        case 'value': {
          const key = currentStatement?.key?.textValue ?? '';
          const values = valueSuggestions[key] ?? [];
          setSuggestions(
            filterSuggestions(
              currentToken.textValue,
              values.filter((v): v is FilterFieldSuggestion => 'value' in v),
            ),
          );
          break;
        }
        // ----COMPARISON OPERATOR----
        case 'comparisonOperator': {
          const key = currentStatement?.key?.value ?? '';
          const semanticType = getKeySemanticType(key, keySuggestions as KeySuggestionType);
          const allowedOperators = OPERATOR_BY_TYPE[semanticType];
          // Filter operators based on field type
          setSuggestions(
            autoSuggestions.filter(({ value, details }) => {
              const semanticOp = resolveSemanticOperator(String(value), details);
              return semanticOp !== null && allowedOperators.includes(semanticOp);
            }),
          );
          break;
        }
        default:
          setSuggestions([]);
      }
    },
    [keySuggestions, valueSuggestions],
  );
  return {
    memoizedSuggestions,
    getSuggestions,
  };
};
