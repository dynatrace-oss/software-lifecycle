import eolData from '../assets/eol-data.json';
import { addOSTechToEOL } from './utils/add-host-tech-eol-lookup.action';
import { addPGTechToEOL } from './utils/add-process-tech-eol-lookup.action';
import { executeDQL } from './utils/helpers';
import { saveLookupTable } from './utils/save-lookup-table';
import type { EntityStats, HostOSData, PGTechData, TechData } from './utils/types';

export default async function () {
  try {
    // Retrieve unique OS versions found among all hosts.
    // Direct osType field gives us short name of the OS, example "Windows Server" and "Windows" Both are returned as "WINDOWS"
    // So, we need os_main instead of osType to get the full name.
    const osResult = await executeDQL(
      `fetch dt.entity.host
      | parse osVersion, "LD:os (',' | ' ('|EOF)"
      | parse os, "[a-zA-Z-/ ]*:os_main ':'? [0-9.a-zA-Z ]*:os_version"
      | fields osType = upper(os_main), osVersion
      | dedup osType, osVersion`,
    );

    // Match the  tech versions as reported by Grail against the EoL
    // Create entries as needed for later lookup in Grail.
    const foundOperSystems: HostOSData[] = osResult.records as unknown as HostOSData[];
    const matchedHostEOLData = addOSTechToEOL(eolData, foundOperSystems);

    // Retrieve unique sofware technologies found among all process groups.
    const pgResult = await executeDQL(
      `fetch dt.entity.process_group
      | fields softwareTechnologies
      | expand softwareTechnologies
      | dedup softwareTechnologies
      | filterOut isNull(softwareTechnologies)`,
    );
    const foundTechnologies: PGTechData[] = pgResult.records as unknown as PGTechData[];
    const matchedTechEOLData = addPGTechToEOL(eolData, foundTechnologies);

    // Store the results as a lookup table in Dynatrace.
    const uploadResult = await saveLookupTable({
      ...matchedHostEOLData,
      ...matchedTechEOLData,
    });

    // Calculate stats
    const stats: EntityStats = {
      total: 0,
      matched: 0,
      unmatched: 0,
      byCategory: {},
    };

    const countStats = (dataset: Record<string, TechData>, type: 'OS' | 'TECHNOLOGY') => {
      Object.values(dataset).forEach((entry) => {
        const category = entry.category ?? 'Unknown';
        const isMatched = entry.cycle !== 'unknown';

        if (!(category in stats.byCategory)) {
          stats.byCategory[category] = { total: 0, matched: 0, unmatched: 0, type };
        }

        stats.total++;
        stats.byCategory[category].total++;

        if (isMatched) {
          stats.matched++;
          stats.byCategory[category].matched++;
        } else {
          stats.unmatched++;
          stats.byCategory[category].unmatched++;
        }
      });
    };

    countStats(matchedHostEOLData, 'OS');
    countStats(matchedTechEOLData, 'TECHNOLOGY');

    // Return structured result
    return {
      status: uploadResult.status,
      message: uploadResult.message,
      stats,
    };
  } catch (err) {
    if (err instanceof Error) {
      return {
        status: 500,
        message: err.message,
      };
    }
  }
}
