import { type TreeMapData } from "@dynatrace/strato-components-preview/charts";
import { convertToColumnsV2 } from "@dynatrace/strato-components-preview/tables";
import Colors from "@dynatrace/strato-design-tokens/colors";
import {
  queryExecutionClient,
  type Metadata,
  type QueryResult,
  type RangedFieldTypes,
  type ResultRecord,
} from "@dynatrace-sdk/client-query";
import { isNull, isUndefined } from "lodash-es";
import type {
  EolStatusCounts,
  GetField,
  ResultRecordWithDays,
  TechnologyNode,
} from "./types";
import type { FilterItemValues } from "@dynatrace/strato-components-preview/filters";
import type { DataTableV2ColumnDef } from "@dynatrace/strato-components-preview/tables";

// gives meaningfull error messages
export const giveMeaningFullErrorMessage = (err: unknown): string => {
  if (err instanceof Error) {
    return err.message;
  } else if (typeof err === "string") {
    return err;
  }
  return "An unexpected error occurred";
};

export const executeDQL = async (
  query: string,
): Promise<QueryResult | undefined> => {
  const result = await queryExecutionClient.queryExecute({
    body: {
      query,
      requestTimeoutMilliseconds: 5000,
    },
  });

  let queryData: QueryResult | undefined;

  if (result.requestToken) {
    // We have to poll periodically until the data is ready.
    while (!queryData) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      const poll = await queryExecutionClient.queryPoll({
        requestToken: result.requestToken,
      });
      queryData = poll.result;
    }
  } else {
    // The data is ready.
    queryData = result.result;
  }
  return queryData;
};

/**
 * Calculates the number of days between the current date and the provided end-of-life (EoL) date.
 * Handles invalid dates or null/undefined values by returning null.
 * positive number represents days after exipiration.
 * negative number represents days remaining for expiration.
 */
export function calculateNumberOfDays(
  eolDate: string | Date | null | undefined,
): number | null {
  if (!eolDate) {
    return null;
  } // Handle null or undefined by returning null

  const today = new Date();
  const eolDateConverted = new Date(eolDate);

  // Ensure eolDateConverted is a valid date
  if (isNaN(eolDateConverted.getTime())) {
    console.error("Invalid date provided", { details: { eolDate } });
    return null;
  }

  today.setHours(0, 0, 0, 0);
  eolDateConverted.setHours(0, 0, 0, 0);

  // Calculate the difference in time (in milliseconds)
  const diffInTime = eolDateConverted.getTime() - today.getTime();
  const diffInDays = diffInTime / (1000 * 3600 * 24);
  return Math.floor(diffInDays);
}

/** It applies case-insensitive string matching across all filter values and entry fields. - Used in filtering */
export const filterFn = (
  filters: FilterItemValues,
  entry: ResultRecord,
): boolean => {
  return Object.keys(filters).every((filterName) =>
    Object.values(entry)
      .join()
      .toLowerCase()
      .includes((filters[filterName].value as string).toLowerCase()),
  );
};

/** Adds a 'daysLeft' property to each record, representing days until EoL. */
export function addDaysLeft(data: ResultRecord[]) {
  return data.map((record) => ({
    ...record,
    daysLeft: record.eolDate
      ? calculateNumberOfDays(String(record.eolDate))
      : null,
  }));
}

/**
 * ------------QueryTab helper -----------------
 */
// extracts query data from query result
const extractQueryDataFromQueryResult = (result: QueryResult | undefined) => {
  let emptyData = {
    metadata: {} as Metadata,
    records: [] as (ResultRecord | null)[],
    types: [] as RangedFieldTypes[],
  };

  if (isUndefined(result) || isNull(result.records)) {
    return emptyData;
  } else {
    emptyData = { ...result };
  }

  return emptyData;
};

/**  gives columns & data for dataTableV2 - (QueryTab data extraction helper) */
export const extractColumnsAndTableDataFroDataTableV2 = (
  result: QueryResult | undefined,
) => {
  const { metadata, records, types } = extractQueryDataFromQueryResult(result);

  const columnsV2 = convertToColumnsV2(
    types,
  ) as DataTableV2ColumnDef<ResultRecord>[];

  return { metadata, records, types, columnsV2 };
};

/**
 * ------------ Coverage Page Helpers (Process and Host) ----------------
 */

/** Generates chart data for EoL status counts. */
export const getChartData = ({
  data,
  isProcess,
}: {
  data: EolStatusCounts;
  isProcess?: boolean;
}) => [
  {
    data: data.unknown,
    label: isProcess
      ? "Software with unknown end of life"
      : "Os with unknown end of life",
    color: Colors.Charts.Categorical.Color05.Default,
  },
  {
    data: data.upToDate,
    label: "Up to date",
    color: Colors.Charts.CategoricalThemed.Swamps.Color01.Default,
  },
  {
    data: data.expiring,
    label: "Expiring within 6 months",
    color: Colors.Charts.CategoricalThemed.Fireplace.Color03.Default,
  },
  {
    data: data.expired,
    label: "Expired",
    color: Colors.Charts.CategoricalThemed.PurpleRain.Color06.Default,
  },
];

export function generateDatatableData(
  data: ResultRecord[],
  nameKey: string,
  versionKey: string,
) {
  if (!data.length) return [];
  const map = new Map<
    string,
    { name: string; version: string; count: number }
  >();
  for (const item of data) {
    const name = String(item[nameKey]);
    const version = String(item[versionKey]);
    const key = `${name}__${version}`;
    const existing = map.get(key);
    if (existing) {
      existing.count++;
    } else {
      map.set(key, { name, version, count: 1 });
    }
  }
  return Array.from(map.values());
}

export function generateChartData(
  recordsWithDays: ResultRecordWithDays[],
  isProcess?: boolean,
) {
  const totalCount = recordsWithDays.length;
  if (totalCount === 0) {
    return {
      chartData: getChartData({
        data: { unknown: 0, upToDate: 0, expiring: 0, expired: 0 },
        isProcess,
      }),
      slices: { slices: [], unit: "Count" },
    };
  }
  const currentTech: ResultRecordWithDays[] = [];
  const nearingEol: ResultRecordWithDays[] = [];
  const alreadyEol: ResultRecordWithDays[] = [];
  let unknownCount = 0;
  for (const rec of recordsWithDays) {
    if (rec.daysLeft === null) {
      unknownCount++;
    } else if (rec.daysLeft > 180) {
      currentTech.push(rec);
    } else if (rec.daysLeft > 0) {
      nearingEol.push(rec);
    } else {
      alreadyEol.push(rec);
    }
  }
  const toPercentage = (count: number) =>
    Math.round((count / totalCount) * 100);
  const percentages = {
    unknown: toPercentage(unknownCount),
    upToDate: toPercentage(currentTech.length),
    expiring: toPercentage(nearingEol.length),
    expired: toPercentage(alreadyEol.length),
  };
  const slices = {
    slices: [
      {
        category: "Tech is Current",
        value: currentTech.length,
        color: Colors.Charts.Categorical.Color03.Default,
      },
      {
        category: "EoL Within 6 Months",
        value: nearingEol.length,
        color: Colors.Charts.Status.Warning.Default,
      },
      {
        category: "Tech is Already EoL",
        value: alreadyEol.length,
        color: Colors.Charts.Status.Critical.Default,
      },
      {
        category: "Not Covered",
        value: unknownCount,
        color: Colors.Charts.Categorical.Color05.Default,
      },
    ],
    unit: "Count",
  };
  return {
    chartData: getChartData({ data: percentages, isProcess }),
    slices,
  };
}

/** Safely converts an unknown value to string. Returns the fallback value if the input is not a string. */
export const asString = (value: unknown, fallback: string): string =>
  typeof value === "string" ? value : fallback;

/**
 * Builds TreeMap data grouped by technology and version for OS and Technology.
 *
 * @param data - Raw result records
 * @param getTechnology - Function to extract technology name from a record
 * @param getVersion - Function to extract version from a record
 * @param formatVersionLabel - Function for version node label
 */
export const buildTreeMapData = <T>(
  data: T[],
  getTechnology: GetField<T>,
  getVersion: GetField<T>,
  formatVersionLabel: (version: string) => string,
): TreeMapData => {
  const technologyMap: Record<string, TechnologyNode> = {};
  data.forEach((item) => {
    // Extract technology and version
    const technology = getTechnology(item);
    const version = getVersion(item);
    // Initialize technology node if it does not exist

    if (!technologyMap[technology]) {
      technologyMap[technology] = {
        name: technology,
        value: 0,
        nodes: [], // If no data present, It shows empty state
      };
    }

    // Increment technology-level count
    technologyMap[technology].value += 1;
    // Format version label (e.g. "Version 10.0")
    const versionLabel = formatVersionLabel(version);
    // Check if version node already exists under the technology
    const versionNode = technologyMap[technology].nodes.find(
      (node) => node.name === versionLabel,
    );
    if (versionNode) {
      versionNode.value += 1; // Increment count if version already exists
    } else {
      technologyMap[technology].nodes.push({
        // Create a new version node
        name: versionLabel,
        value: 1,
      });
    }
  });
  // Return TreeMap-compatible structure
  return {
    tree: {
      name: "",
      value: 0,
      nodes: Object.values(technologyMap),
    },
    unit: "instances",
  };
};
