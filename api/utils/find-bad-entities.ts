import { executeDQL, isBadEntity, generateId, toStringOrDash } from "./helpers";
import type { PGData, BizEvent, HostData } from "./types";

// TODO: Add days until eol in Query
export const findBadHosts = async (): Promise<BizEvent[]> => {
  // Get all Hosts and see if they have a problem.
  // Create a BizEvent for each one that does.
  const queryData = await executeDQL(
    `fetch dt.entity.host
      | parse osVersion, "LD:os (',' | ' ('|EOF)"
      | parse os, "[a-zA-Z-/ ]*:os_main ':'? [0-9.a-zA-Z ]*:os_version"
      | fields entity.name, osType = upper(os_main), osVersion, version = os_version, id
      | lookup [ load "/lookups/eol-data" ],
        sourcefield: osVersion,
        lookupField: tech
      | filter lookup.cycle != "null" and lookup.cycle != "unknown"
      | join [fetch events
      | filter event.kind == "SECURITY_EVENT"
      | filter event.category == "VULNERABILITY_MANAGEMENT"
      | filter vulnerability.resolution.status == "OPEN"
      | filter vulnerability.mute.status != "MUTED"
      | expand related_entities.hosts.ids
      | filter startsWith(related_entities.hosts.ids, "HOST-")
      | dedup {vulnerability.display_id, related_entities.hosts.ids, vulnerability.davis_assessment.level}, sort:{timestamp}
      | summarize vulnerability_count = count(), by:{id = related_entities.hosts.ids, vulnerability.davis_assessment.level}
      ],on:{id}, kind:leftOuter, executionOrder:leftFirst
      | summarize vulnerability=toString(sum(right.vulnerability_count)), by:{id, entity_name = entity.name,os_main = lower(osType), os_version = version, cycle = lookup.cycle, releaseDate = lookup.releaseDate,
        eolDate = lookup.eol,latestReleaseDate = lookup.latestReleaseDate,supportDate = lookup.support, extendedSupportDate = lookup.extendedSupport, lts = lookup.lts, link = lookup.link,
        host_os = lookup.tech,releaseLabel = lookup.releaseLabel}`,
  );

  const entityList: HostData[] = queryData.records as unknown as HostData[];

  return entityList
    .filter(isBadEntity)
    .map((host: HostData) => {
      const updatedHost: Record<string, unknown> = { ...host };
      for (const prop in updatedHost) {
        updatedHost[prop] = toStringOrDash(updatedHost[prop]);
      }
      return updatedHost as unknown as HostData;
    })
    .map((host: HostData) => ({
      specversion: "1.0",
      source: "softwarelifecycle",
      type: "softwarelifecycle.host",
      id: generateId(host.id, host.entity_name, host.os_main, host.os_version),
      data: { ...host, entityId: host.id },
    }));
};

export const findBadTechs = async (): Promise<BizEvent[]> => {
  const queryData = await executeDQL(
    `fetch dt.entity.process_group_instance
    | fields id, entity.name, softwareTechnologies, host_id = belongs_to[dt.entity.host]
    | fieldsAdd host_name = entityName(host_id, type:"dt.entity.host")
    | expand softwareTechnologies
    | lookup [ load "/lookups/eol-data" ],
        sourcefield: softwareTechnologies,
        lookupField: tech
    | filter lookup.cycle != "null" and lookup.cycle != "unknown"
    | fieldsAdd tech_string=toString(softwareTechnologies)
    | filterOut isNull(tech_string)
    | parse tech_string, "'type:'[^,]*:technology"
    | parse tech_string, "LD 'edition:'[^,]*:technology_edition"
    | parse tech_string, "LD 'version:'[^,]*:technology_version"
    | join [fetch events
    | filter event.kind == "SECURITY_EVENT"
    | filter event.category == "VULNERABILITY_MANAGEMENT"
    | filter vulnerability.resolution.status == "OPEN"
    | filter vulnerability.mute.status != "MUTED"
    | expand affected_entity.affected_processes.ids
    | filter startsWith(affected_entity.affected_processes.ids, "PROCESS_GROUP_INSTANCE")
    | dedup {vulnerability.display_id, affected_entity.affected_processes.ids, vulnerability.davis_assessment.level}, sort:{timestamp}
    | summarize vulnerability_count = count(), by:{id = affected_entity.affected_processes.ids, vulnerability.davis_assessment.level}
    | fieldsAdd vulnerability_count
    ], on:{id}, kind:leftOuter, executionOrder:leftFirst
    | summarize vulnerability=toString(sum(right.vulnerability_count)), by:{id, entity_name = entity.name, technology, technology_edition, technology_version,
      cycle = lookup.cycle, releaseDate = lookup.releaseDate,eolDate = lookup.eol,latestReleaseDate = lookup.latestReleaseDate,supportDate = lookup.support,
      extendedSupportDate = lookup.extendedSupport,lts = lookup.lts,host_name}`,
  );

  const entityList: PGData[] = queryData.records as object as PGData[];

  return entityList
    .filter(isBadEntity)
    .map((pg: PGData) => {
      const updatedTech: Record<string, unknown> = { ...pg };
      for (const prop in updatedTech) {
        updatedTech[prop] = toStringOrDash(updatedTech[prop]);
      }
      return updatedTech as object as PGData;
    })
    .map((pg: PGData) => ({
      specversion: "1.0",
      source: "softwarelifecycle",
      type: "softwarelifecycle.pg",
      id: generateId(pg.id, pg.entity_name, pg.softwareTechnologies, ""),
      data: { ...pg, entityId: pg.id },
    }));
};
