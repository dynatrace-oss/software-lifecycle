import prematchedMap from "../../assets/lookup-table-defaults.json";
import { findMostSimilarTech, findMostSimilarVersion } from "./matchers";
import type {
  ProcessTechData,
  PGTechData,
  TechData,
  TechnologyData,
} from "./types";

const unknownVersionData: TechData = {
  cycle: "unknown",
  releaseDate: "unknown",
  eol: "unknown",
  latest: "unknown",
  latestReleaseDate: "unknown",
  lts: false,
};

// TODO : For tech with unknown data, add them in Heuristic to find EoL data

export const addPGTechToEOL = (
  eolDataJSON: TechnologyData[],
  techData: PGTechData[],
) => {
  const prematchedTechMap: Record<string, TechData> = prematchedMap as Record<
    string,
    TechData
  >;
  const matchedTechMap: Map<string, TechData> = new Map();

  // const techData = [
  //   "type:ADO_NET,edition:System.Data,version:4.8.9221.0",
  //   "type:Angular,edition:core,version:18.2.0"
  // ];

  // we need something like this if present { 'ADO_NET' => 'Microsoft .NET Data Provider'}

  for (const tech of techData) {
    if (
      !tech.softwareTechnologies ||
      matchedTechMap.has(tech.softwareTechnologies)
    )
      continue;

    // Flatten the array into a single object for easy lookup
    const eolData = Object.assign({}, ...eolDataJSON) as TechnologyData;

    // processTech: "type: Node.js, edition: LTS, version: 18.16.0"
    // processTech: "type: ReactJS, version: 18.2.0"
    // processTech: "type: IIS, edition: , version: 10.0"
    const processTech = tech.softwareTechnologies
      .split(",")
      .reduce<ProcessTechData>(
        (acc, cur) => {
          const [key, value] = cur.split(":").map((s) => s.trim());
          if (key === "type" || key === "edition" || key === "version") {
            acc[key] = value === "null" ? "" : value; // assign only to known keys
          }
          return acc;
        },
        { type: "", edition: "", version: "" },
      );

    const { type, /* edition,*/ version } = processTech;

    if (Object.prototype.hasOwnProperty.call(prematchedTechMap, type)) {
      matchedTechMap.set(tech.softwareTechnologies, {
        ...prematchedTechMap[type],
        category: type,
      });
      continue;
    }

    if (!type || !version) continue;

    const technology = type.toLowerCase();

    // Check for a direct match in the known technology map.
    let matchedTech = eolData[technology];
    if (typeof matchedTech === "undefined") {
      // Find the most similar technology in the technology map.
      // Example: findMostSimilarTech("nods", techDataMap) returns "Node.js"
      const mostSimilarTech = findMostSimilarTech(technology, eolData, 0.5);
      eolData[technology] = mostSimilarTech ? eolData[mostSimilarTech] : {};
      matchedTech = eolData[technology];
    }

    // Special cases for certain technologies.
    /*    let threshold = 0.38;
        if (technology === 'iis_app_pool') {
            similarity = stringSimilarity.compareTwoStrings(versionData.latest, version);
        }
        if (technology === 'java' && versionData.latest === '8u441' && versionData.cycle === '8') {
            similarity = Math.max(similarity, 0.4); // Enforce at least 0.4 similarity
        }
        */
    // Check for a direct match in the known version map.
    let matchedVersion = matchedTech[version];
    if (typeof matchedVersion === "undefined") {
      // Find the most similar version from the version map.
      const mostSimilarVersion = findMostSimilarVersion(
        technology,
        version,
        matchedTech,
        0.5,
      );
      matchedTech[version] = mostSimilarVersion
        ? matchedTech[mostSimilarVersion]
        : { ...unknownVersionData };
      matchedVersion = matchedTech[version];
    }

    matchedTechMap.set(tech.softwareTechnologies, {
      ...matchedVersion,
      category: type,
    });
  }

  return Object.fromEntries(matchedTechMap);
};
