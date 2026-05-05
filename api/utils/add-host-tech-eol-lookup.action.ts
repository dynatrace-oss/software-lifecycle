import heuristics from "../../assets/heuristics.json";
import prematchedMap from "../../assets/lookup-table-defaults.json";
import { findMostSimilarTech, findMostSimilarVersion } from "./matchers";
import type {
  TechOutput,
  HostOSData,
  TechData,
  TechnologyData,
  HeuristicsData,
} from "./types";

// Constants for windows starting edition groups
const EDITION_IOT_LTS = "iot-lts";
const EDITION_ENTERPRISE_GROUP = ["enterprise", "education", "iot"];
const EDITION_WORKSTATION_GROUP = ["pro", "home", "workstations"];

/** Regex patterns for version and half-year codes for windows starting technologies */
// Matches the version number immediately following the word "Windows" (case-insensitive).
const WINDOWS_VERSION_REGEX = /windows\s+(\d+)/i; // -> In "Windows 11 Pro", it will match "11"
// Matches a two-digit number followed by 'H2', representing a Windows half-year release, like "24H2".
const WINDOWS_HALF_REGEX = /\b(\d{2}H2)\b/i; //-> In "Windows 11 Pro 24H2", it will match "24H2".

const unknownVersionData: TechData = {
  cycle: "unknown",
  releaseDate: "unknown",
  eol: "unknown",
  latest: "unknown",
  latestReleaseDate: "unknown",
  lts: false,
};

/**
     * ----From eol site---------
     * (E)	Enterprise, Education and IoT Enterprise editions
     * (W)	Home, Pro, Pro Education and Pro for Workstations editions
     * LTS	Long-Term Servicing Channel/Branch
     * ----------------------------------------------
     * comparing with cycle and not release label, because cycle field will be present for all tech. and release label can be missing.
     *            -So, for comparison for all we will be comparing with cycle.
     * ----------------------------------------------
     * What if two records with (e) tag and lts diff? compare by cycle for windows?
      {
        "cycle": "11-24h2-e-lts",
        "releaseLabel": "11 24H2 (E)",
        "latest": "10.0.26100",
        "lts": true,
      },
      {
        "cycle": "11-24h2-e",
        "releaseLabel": "11 24H2 (E)",
        "latest": "10.0.26100",
        "lts": false,
      },
 */

function extractOSAndVersion(
  osType: string,
  osVersion: string,
): { osName: string; version: string } {
  if (!osType || !osVersion) {
    return { osName: "unknown", version: "unknown" };
  }
  let osName = osType.toLowerCase().trimEnd();
  let version = osVersion.toLowerCase();

  if (osName.includes("linux - ")) {
    osName = "linux"; // -> "debian gnu/linux 12"
  }

  switch (osName) {
    case "ibm z/os":
      break;

    case "aix":
    case "solaris":
    case "unix":
      // e.g., "Unix - AIX 7.2" from "Unix - AIX 7.2 (64-bit)"
      osName = osVersion.split(" (")[0];
      version = String(/\d+[\d.]+/.exec(osName)?.[0]); // -> "7.2"
      break;

    case "macos":
    case "linux":
    case "ubuntu":
      {
        // // e.g., "Linux - Debian GNU/Linux 11" from "Linux - Debian GNU/Linux 11 (bullseye) (kernel 5.10.240-238.966.amzn2.x86_64)"
        osName = osVersion.toLocaleLowerCase().split(" (")[0];

        if (osName.includes("linux - ")) {
          osName = osName.replace("linux - ", "").trim(); // -> "debian gnu/linux 11"
        }

        const osKernel = osVersion.split("(kernel ")[1]; // -> "5.10.240-238.966.amzn2.x86_64)"
        // Try to extract version number from the osName first, if not found, extract from osKernel
        version =
          /\d+[\d.]+/.exec(osName)?.[0] ||
          /\d+/.exec(osName)?.[0] ||
          /\(\d+[\d.]+/.exec(osKernel)?.[0] ||
          osKernel.substring(0, 4);
      }
      break;

    case "windows":
      {
        // Extract version and half-year code using regex
        // e.g., "Windows 11 Pro 24H2 2009, ver. 10.0.26100"
        // versMatch = [Windows 11, 11], halfMatch = [24H2, 24H2]
        const versMatch = WINDOWS_VERSION_REGEX.exec(
          osVersion,
        ) as RegExpExecArray; // [Windows 11, 11]
        const halfMatch = WINDOWS_HALF_REGEX.exec(osVersion) as RegExpExecArray; // [24H2, 24H2]
        const baseCycle = `${versMatch[1]}-${halfMatch[1].toLowerCase()}`; //-> 11-24h2

        let suffix = "";
        if (version.includes("iot") && version.includes("lts")) {
          suffix = EDITION_IOT_LTS;
        } else if (
          EDITION_ENTERPRISE_GROUP.some((group) => version.includes(group))
        ) {
          suffix = "e";
        } else if (
          EDITION_WORKSTATION_GROUP.some((group) => version.includes(group))
        ) {
          suffix = "w";
        }

        version = `${baseCycle}-${suffix}`; // e.g., "11-24h2-w" for Windows 11 Pro 24H2
      }
      break;
    //TODO : Remove this and try by heuristics
    case "windows server":
      osName = "windows-server";
      version = String(
        /windows server\s*(\d+)/i.exec(osVersion.toLocaleLowerCase())?.[1],
      ); // e.g., "2019" for Windows Server 2019
      break;

    default:
      // Use default osName and version.
      break;
  }

  return { osName, version };
}

export const addOSTechToEOL = (
  eolDataJSON: TechnologyData[],
  detectedOSVersions: HostOSData[],
) => {
  const prematchedOSMap: TechOutput = prematchedMap as unknown as TechOutput;
  const matchedOSMap: Map<string, TechData> = new Map();

  for (const { osType, osVersion } of detectedOSVersions) {
    if (!osType || !osVersion || matchedOSMap.has(osType)) continue;

    // Extract a normalized OS name and version for matching.
    const { osName, version } = extractOSAndVersion(osType, osVersion);

    if (Object.prototype.hasOwnProperty.call(prematchedOSMap, osVersion)) {
      matchedOSMap.set(osVersion, {
        ...prematchedOSMap[osVersion],
        category: osName,
      });
      continue;
    }

    // Flatten the array into a single object for easy lookup
    const eolData = Object.assign({}, ...eolDataJSON) as TechnologyData;

    let matchedOS = eolData[osName];

    // Check for a direct match in the known technology map.
    if (typeof matchedOS === "undefined") {
      // Find the most similar technology in the technology map.
      // Example: findMostSimilarTech("nods", techDataMap) returns "Node.js"
      const versionKeyWords = osVersion
        .split(" ")
        .map((keyw) => keyw.toLowerCase());

      const tech = heuristics.find((h: HeuristicsData) =>
        h.keys.every((k: string) => versionKeyWords.includes(k)),
      )?.tech;
      if (tech) {
        matchedOS = eolData[tech];
      } else {
        const mostSimilarOS = findMostSimilarTech(osName, eolData);
        eolData[osName] = mostSimilarOS ? eolData[mostSimilarOS] : {};
        matchedOS = eolData[osName];
      }
    }

    // Check for a direct match in the known version map.
    let matchedVersion = matchedOS[version];
    if (typeof matchedVersion === "undefined") {
      // Find the most similar version from the version map.
      const mostSimilarVersion = findMostSimilarVersion(
        osType,
        version,
        matchedOS,
      );
      matchedOS[version] = mostSimilarVersion
        ? matchedOS[mostSimilarVersion]
        : { ...unknownVersionData };
      matchedVersion = matchedOS[version];
    }

    matchedOSMap.set(osVersion, { ...matchedVersion, category: osName });
  }

  return Object.fromEntries(matchedOSMap);
};
