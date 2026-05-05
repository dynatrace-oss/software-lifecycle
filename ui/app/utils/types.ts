import type { ResultRecord } from '@dynatrace-sdk/client-query/types/packages/client/query/src';

export type EolStatusCounts = {
  unknown: number;
  upToDate: number;
  expiring: number;
  expired: number;
};

export type ResultRecordWithDays = ResultRecord & {
  daysLeft: number | null;
};

/** Tree map helper types */
export type TechnologyNode = {
  name: string; // technology
  value: number; // count of records
  nodes: VersionNode[];
};

export type VersionNode = {
  name: string; // entity_name
  value: number; // numeric version (for treemap layout)
};

/** Generic function type to extract a string field from a data item. */
export type GetField<T> = (item: T) => string;
