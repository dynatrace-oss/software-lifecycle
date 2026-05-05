export interface DataTableCoverageInterface {
  name: string;
  version: string;
  count: number;
  [key: string]: unknown;
}

/** End of Life Data List */
export type EolListData = {
  tech: string;
  cycle: string;
  codename?: string;
  releaseDate: string;
  eol: string | false;
  latest: string;
  latestReleaseDate: string;
  lts: boolean;
  link?: string;
  support?: string;
};

export type CombinedEolStatus =
  | 'OK'
  | 'OK (Ext. Support)'
  | 'Expiring'
  | 'Expiring (Ext. Support)'
  | 'Expired'
  | 'Unknown';

/** Row shape used by all tables that display EoL / lifecycle status. */
export type EolStatusRow = {
  status?: CombinedEolStatus;
  numberOfDays?: number | null;
  numberOfDaysExtendedSupport?: number | null;
  finalStatus?: CombinedEolStatus;
};
