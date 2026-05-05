import type { CategoricalBarChartData } from '@dynatrace/strato-components-preview/charts';
import type { FilterFieldSuggestion } from '@dynatrace/strato-components-preview/filters';
import type { ResultRecord } from '@dynatrace-sdk/client-query';
/**
 * Extracts a safe, displayable string.
 * Prevents accidental "[object Object]" or "null" stringification in the UI.
 */
const getStringHelper = (tech: unknown): string | undefined => {
  if (typeof tech === 'string') {
    return tech;
  }
  if (
    typeof tech === 'object' &&
    tech !== null &&
    'name' in tech &&
    typeof (tech as { name: unknown }).name === 'string'
  ) {
    return (tech as { name: string }).name;
  }
  return undefined;
};

/*
processes an array of records to create a summary for visualizing categorical data.
It counts occurrences of either technology or osMain based on a given condition for numberOfDays.
 * {
   *   [technologyOrOS: string]: {
   *     [version: string]: count
   *   }
   * }
  * Used to group records by technology/OS and further by their versions.
**/
export function prepareDataForCategoricalChart(
  data: ResultRecord[],
  condition?: (numberOfDays: number) => boolean,
): CategoricalBarChartData[] {
  // technology -> version -> count
  const technologyMap: Record<string, Record<string, number>> = {};
  // Iterate over each record and build the grouped count map
  data.forEach((record) => {
    const technology = getStringHelper(record.technology) ?? getStringHelper(record.os_main) ?? 'Unknown'; // Use `os_main` or `technology`, name of the OS or tech;
    const version = record.technology
      ? getStringHelper(record.technology_version)
      : (getStringHelper(record.os_version) ?? 'Unknown'); // Use `os_version` or `technology_version` based on page data

    const numberOfDays = Number(record.numberOfDays);
    if (!technology || !version) {
      return;
    }
    // Apply condition if provided
    if (condition && !condition(numberOfDays)) {
      return;
    }

    /** Initialize the technology entry if it doesn't exist. */
    if (!technologyMap[technology]) {
      technologyMap[technology] = {};
    }
    // Increment the count for the specific version under the technology
    technologyMap[technology][version] = (technologyMap[technology][version] || 0) + 1;
  });

  /** Transform the grouped map into a structure compatible with CategoricalBarChartData */
  // Convert map to chart-friendly structure
  const categoricalChartData: CategoricalBarChartData[] = Object.entries(technologyMap).map(
    ([technology, versions]) => ({
      category: technology,
      value: versions,
      unit: '',
    }),
  );
  return categoricalChartData;
}

/** ---------------- Filter Helpers ------------------- */

// Safely reads a value from an object using a key.
const getFieldValue = <T, K extends keyof T>(obj: T, key: K): T[K] => obj[key];

// Compares two version strings like "1.2.10" and "1.3.0".
// Returns:
//  -  1 if a > b
//  - -1 if a < b
//  -  0 if both versions are equal
function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  // Compare each version part (major, minor, patch, etc.)
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const na = pa[i] ?? 0;
    const nb = pb[i] ?? 0;
    if (na > nb) return 1;
    if (na < nb) return -1;
  }
  // All parts are equal
  return 0;
}

// Parses a simple filter string like:
// "technology_version >= 1.2.3"
//
// Extracts:
// - field name
// - comparison operator
// - filter value
//
// Returns null if the input does not match the expected format.
function parseFilter(submittedValue: string) {
  // Regex supports common comparison operators (>=, <=, !=, =, >, <)
  const FILTER_REGEX = /^\s*([a-zA-Z0-9_.-]+)\s*(>=|<=|!=|=|>|<)\s*([^\s]+)\s*$/;
  const match = FILTER_REGEX.exec(submittedValue);
  if (!match) return null;
  const [, rawField, operator, rawValue] = match;
  return {
    // Normalize field name for lookup
    field: rawField.trim().toLowerCase(),
    operator,
    // Remove surrounding quotes and extra spaces from value
    value: rawValue.replace(/(^"|"$)/g, '').trim(),
  };
}
// Defines how each field should be compared. String use normal string comparison, version use semantic version comparison.
const fieldSemanticMap: Record<string, 'string' | 'version'> = {
  technology: 'string',
  entity_name: 'string',
  status: 'string',
  os_main: 'string',
  os_version: 'version',
  technology_version: 'version',
};
// Applies the parsed filter to a single record. Returns true if the record matches the filter, false otherwise. Used when we submit filter in filterfield
export const filterBySubmittedValue = (submittedValue: string, entry: ResultRecord): boolean => {
  // No filter -> allow all records
  if (!submittedValue) {
    return true;
  }
  const parsed = parseFilter(submittedValue);
  // Invalid filter format -> do not filter out the record
  if (!parsed) {
    return true;
  }
  const { field, operator, value: filterValue } = parsed;
  // Read the value from the record using the parsed field
  const entryValue = getFieldValue(entry, field as keyof ResultRecord);
  // Field not present in the record -> no match
  if (entryValue == null) {
    return false;
  }
  // Decide how to compare based on field type
  const semanticType = fieldSemanticMap[field] ?? 'string';
  // ---- VERSION COMPARISON ----
  if (semanticType === 'version') {
    if (typeof entryValue !== 'string') {
      return false;
    }
    const cmp = compareVersions(entryValue, filterValue);
    switch (operator) {
      case '=':
        return cmp === 0;
      case '!=':
        return cmp !== 0;
      case '>':
        return cmp > 0;
      case '>=':
        return cmp >= 0;
      case '<':
        return cmp < 0;
      case '<=':
        return cmp <= 0;
      default:
        return false;
    }
  }
  // ---- STRING COMPARISON ----

  if (typeof entryValue !== 'string' && typeof entryValue !== 'number') {
    return false;
  }
  const left = entryValue.toString();
  const right = filterValue;
  switch (operator) {
    case '=':
      return left === right;
    case '!=':
      return left !== right;
    case 'contains':
      return left.includes(right);
    default:
      return false;
  }
  // Unsupported semantic type
  return false;
};

// Helper function to generate unique string values for a given field
export const generateValueSuggestions = (records: ResultRecord[]): Record<string, FilterFieldSuggestion[]> => {
  const getUniqueStringValues = (
    field: 'status' | 'entity_name' | 'technology' | 'technology_version' | 'os_main' | 'os_version',
  ): FilterFieldSuggestion[] => {
    return Array.from(
      new Set(
        records
          .map((record) => {
            if (field in record) {
              const value = record[field as keyof typeof record]; // Safe field access with type assertion
              return typeof value === 'string' ? value : undefined;
            }
            return undefined;
          })
          .filter((value) => typeof value === 'string'),
      ),
    ).map((value) => ({ value }));
  };

  return {
    Status: getUniqueStringValues('status'),
    Process_Name: getUniqueStringValues('entity_name'),
    Technology: getUniqueStringValues('technology'),
    Technology_Version: getUniqueStringValues('technology_version'),
    Host_Name: getUniqueStringValues('entity_name'),
    OS_Type: getUniqueStringValues('os_main'),
    OS_Version: getUniqueStringValues('os_version'),
  };
};
