import stringSimilarity from "string-similarity";
import type { TechnologyData, TechOutput } from "./types";

/* identify the most similar technology name from a dataset (techDataMap) based on a given normalized input string (normalizedTech).
It uses a similarity comparison algorithm and returns the name of the technology that meets or exceeds a specified similarity threshold.

Example :
const techDataMap = {
  "ReactJS": { details: {...} }, -> Similarity: 0.85
  "Angular": { details: {...} }, -> Similarity: 0.1
  "VueJS": { details: {...} }, -> Similarity: 0.2
};

const normalizedTech = "react";
const similarityThreshold = 0.4;

const result = findMostSimilarTech(normalizedTech, techDataMap, similarityThreshold);
Output: "ReactJS"
**/

export function findMostSimilarTech(
  technology: string,
  techData: TechnologyData,
  similarityThreshold: number = 0.38,
): string | null {
  let mostSimilarTech: string | null = null;
  let lastSimilarity = 0;

  const techNames = Object.keys(techData);
  technology = technology.toLowerCase();

  for (const name of techNames) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    const similarity = stringSimilarity.compareTwoStrings(
      name.toLowerCase(),
      technology,
    );
    if (similarity > lastSimilarity) {
      lastSimilarity = similarity;
      mostSimilarTech = name;
    }
  }

  return lastSimilarity > similarityThreshold ? mostSimilarTech : null;
}

export function findMostSimilarVersion(
  technology: string, // Is needed because it may affect the similarity calculation
  version: string,
  versions: TechOutput,
  similarityThreshold: number = 0.38,
): string | null {
  let mostSimilarVersion: string | null = null;
  let lastSimilarity = 0;

  for (const versionKey in versions) {
    const versionData = versions[versionKey];

    /* eslint-disable @typescript-eslint/no-unsafe-member-access */
    const similarity = isMatchingVersion(version, versionData.cycle)
      ? 1
      : typeof versionData.latest === "string"
        ? stringSimilarity.compareTwoStrings(versionData.latest, version || "")
        : stringSimilarity.compareTwoStrings(versionData.cycle, version || "");
    /* eslint-enable @typescript-eslint/no-unsafe-member-access */

    if (similarity > lastSimilarity) {
      lastSimilarity = similarity;
      mostSimilarVersion = versionKey;
    }
  }

  return lastSimilarity > similarityThreshold ? mostSimilarVersion : null;
}

function normalizeAndSplit(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ") // Remove non-alphanumeric characters and replace them with spaces
    .trim()
    .split(" ");
}

function isMatchingVersion(
  version: string,
  cycle: string,
  isFuzzy: boolean = false,
): boolean {
  if (!version || !cycle) {
    return false;
  }

  if (isFuzzy) {
    const versionParts = normalizeAndSplit(version);
    const cycleParts = normalizeAndSplit(cycle);

    const versionString = versionParts.join(" ");
    const cycleString = cycleParts.join(" ");

    if (versionString.includes(cycleString)) return true;

    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    const similarity = stringSimilarity.compareTwoStrings(
      versionString,
      cycleString,
    );
    return similarity > 0.4;
  } else {
    const versionParts = version.split(".");
    const cycleParts = cycle.split(".");

    // If the first part of the version is 1 and the second part of the version matches the cycle string, it returns true
    if (
      versionParts[0] === "1" &&
      versionParts.length > 1 &&
      versionParts[1] === cycleParts.join(".")
    )
      return true;

    // Compare each part of the version and cycle strings directly.
    for (let i = 0; i < Math.min(versionParts.length, cycleParts.length); i++) {
      if (versionParts[i] !== cycleParts[i]) {
        return false;
      }
    }

    return true;
  }
}
