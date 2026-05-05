export interface ProcessTechData {
  type: string;
  edition: string;
  version: string;
}
export interface HostOSData {
  osType: string;
  osVersion: string;
}

export interface PGTechData {
  softwareTechnologies: string;
}

export interface TechData {
  cycle: string;
  category?: string;
  codename?: string;
  releaseDate: string;
  eol: string | boolean;
  latest?: string;
  latestReleaseDate?: string;
  lts: boolean | string;
  link?: string | null;
  support?: string | boolean;
  extendedSupport?: string | boolean;
}

export type TechnologyVersions = {
  [version: string]: TechData;
};
export type TechnologyData = {
  [technology: string]: TechnologyVersions;
};

export type HeuristicsData = {
  keys: string[];
  tech: string;
};

export type TechOutput = Record<string, TechData>;

// Status types
export type EolStatus = 'OK' | 'Expired' | 'Expiring' | 'Unknown';
export type CombinedEolStatus =
  | 'OK'
  | 'OK (Ext. Support)'
  | 'Expiring'
  | 'Expiring (Ext. Support)'
  | 'Expired'
  | 'Unknown';

// This here is not the same as 'TechData'! It is what we get back from
// the DQL query when we analyze individual matched hosts and process
// groups for problematic entities.
export interface EntityData {
  id: string;
  entity_name: string;
  cycle: string;
  releaseDate: string;
  eolDate: string;
  latestReleaseDate: string;
  supportDate: string;
  extendedSupportDate: string;
  lts: boolean;
  extendedStatus?: EolStatus;
  finalStatus?: CombinedEolStatus;
  numberOfDays: number | null;
  numberOfDaysExtendedSupport?: number | null;
  vulnerability: string;
  technology: string;
  status: 'OK' | 'Expired' | 'Expiring' | 'Unknown';
}

export interface HostData extends EntityData {
  os_main: string;
  os_version: string;
}
export interface PGData extends EntityData {
  softwareTechnologies: string;
}

export interface BizEvent {
  specversion: string;
  source: string;
  id: string;
  type: string;
  data: EntityData;
}

export interface UploadResult {
  statusCode: number;
  message: string;
}

// Map for well-known technology names
// export const knownTechMap: Record<string, string> = {
//   apache_tomcat: 'tomcat',
//   apache_http_server: 'apache',
//   apache_log4j: 'log4j',
//   iis_app_pool: 'windows-server',
//   java: 'oracle-jdk',
//   jetty: 'eclipse-jetty',
// };

export interface EntityStats {
  total: number;
  matched: number;
  unmatched: number;
  byCategory: Record<string, { total: number; matched: number; unmatched: number; type: 'OS' | 'TECHNOLOGY' }>;
}
