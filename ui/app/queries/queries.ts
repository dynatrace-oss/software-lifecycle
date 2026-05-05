export const GET_BUSINESS_EVENTS_INITIAL_QUERY = "fetch bizevents";

export const GET_LOOKUP_TABLE_DATA = `fetch dt.system.files | filter name == "/lookups/eol-data"`;

export const GET_BUSINESS_EVENTS_WITH_TIMEFRAME = `fetch bizevents, from: now()-4d
| filter matchesValue(event.provider, "softwarelifecycle")
// | dedup {formatTimestamp(timestamp, format:"MM-dd-yyyy"), billedEntityId, module }, sort: { timestamp desc }`;

export const GET_HOST_DATA_BIZEVENTS = `fetch bizevents, from: now()-4d
| filter matchesValue(event.provider, "softwarelifecycle")
| filter matchesValue(event.type,  "softwarelifecycle.host")
| dedup entity_name`;

export const GET_PROCESS_GROUP_DATA_BIZEVENTS = `fetch bizevents, from: now()-4d
| filter matchesValue(event.provider, "softwarelifecycle")
| filter matchesValue(event.type,  "softwarelifecycle.pg")
| dedup entity_name`;

export const GET_HOST_COVERAGE_DATA = `fetch dt.entity.host
      | parse osVersion, "LD:os (',' | ' ('|EOF)"
      | parse os, "[a-zA-Z-/ ]*:os_main ':'? [0-9.a-zA-Z ]*:os_version"
      | fields entity.name, osType = upper(os_main), osVersion, version = os_version
      | lookup [ load "/lookups/eol-data" ],
        sourcefield: osVersion,
        lookupField: tech
      | filter lookup.cycle != "null" and lookup.cycle != "unknown"
      | fields entity_name = entity.name,
          cycle = lookup.cycle,
          releaseDate = lookup.releaseDate,
          eolDate = lookup.eol,
          latestReleaseDate = lookup.latestReleaseDate,
          supportDate = lookup.support,
          extendedSupportDate = lookup.extendedSupport,
          lts = lookup.lts,
          link = lookup.link,
          host_os = lookup.tech,
          releaseLabel = lookup.releaseLabel,
          os_main = lower(osType),
          os_version = version,
          vulnerability=""`;

export const GET_PROCESS_COVERAGE_DATA = `fetch dt.entity.process_group_instance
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
    | fields entity_name = entity.name,
                cycle = lookup.cycle,
                releaseDate = lookup.releaseDate,
                eolDate = lookup.eol,
                latestReleaseDate = lookup.latestReleaseDate,
                supportDate = lookup.support,
                extendedSupportDate = lookup.extendedSupport,
                lts = lookup.lts,
                technology,
                technology_edition,
                technology_version,
                host_name,
                vulnerability=""`;
