type VersionData = {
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
export type EOLTechnologyData = Record<string, Record<string, VersionData>>;
