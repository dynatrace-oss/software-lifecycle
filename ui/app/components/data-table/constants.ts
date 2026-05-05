import { type CombinedEolStatus } from './types';

export const HOST_COLUMN_IDS = {
  STATUS: 'status',
  FINAL_STATUS: 'finalStatus',
  EXTENDED_STATUS: 'extendedStatus',
  ENTITY_NAME: 'entity_name',
  EOL_CYCLE: 'cycle',
  EOL_LATEST: 'latestReleaseDate',
  EOL_RELEASE_DATE: 'releaseDate',
  SUPPORT: 'supportDate',
  EXTENDED_SUPPORT_DATE: 'extendedSupportDate',
  EOL: 'eolDate',
  NUMBER_OF_DAYS: 'numberOfDays',
  OS_VERSION_STRING: 'host_os',
  OS_MAIN: 'os_main',
  OS_VERSION: 'os_version',
  NUMBER_OF_EXTENDED_SUPPORT_DAYS: 'numberOfDaysExtendedSupport',
  VULNERABILITIES: 'vulnerability',
};

export const PROCESS_COLUMN_IDS = {
  STATUS: 'status',
  FINAL_STATUS: 'finalStatus',
  EXTENDED_STATUS: 'extendedStatus',
  ENTITY_NAME: 'entity_name',
  TECHNOLOGY: 'technology',
  HOST_NAME: 'host_name',
  TECHNOLOGY_EDITION: 'technology_edition',
  TECHNOLOGY_VERSION: 'technology_version',
  EOL_CYCLE: 'cycle',
  EOL_LATEST: 'latestReleaseDate',
  EOL_RELEASE_DATE: 'releaseDate',
  SUPPORT: 'supportDate',
  EXTENDED_SUPPORT_DATE: 'extendedSupportDate',
  EOL: 'eolDate',
  NUMBER_OF_DAYS: 'numberOfDays',
  NUMBER_OF_EXTENDED_SUPPORT_DAYS: 'numberOfDaysExtendedSupport',
  VULNERABILITIES: 'vulnerability',
};

export const COVERAGE_COLUMN_IDS = {
  NAME: 'name',
  VERSION: 'version',
  COUNT: 'count',
};

export const EOL_COLUMN_IDS = {
  TECH: 'tech',
  CYCLE: 'cycle',
  CODENAME: 'codename',
  RELEASE_DATE: 'releaseDate',
  LATEST: 'latest',
  LATEST_RELEASE_DATE: 'latestReleaseDate',
  SUPPORT: 'support',
  EOL: 'eol',
  LTS: 'lts',
  LINK: 'link',
};

/** Priority-based sorting for lifecycle statuses. Lower number = higher severity. */
export const STATUS_PRIORITY: Record<CombinedEolStatus, number> = {
  'Expired': 0,
  'Expiring (Ext. Support)': 1,
  'Expiring': 2,
  'OK (Ext. Support)': 3,
  'OK': 4,
  'Unknown': 5,
};
