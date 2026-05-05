import { Flex } from '@dynatrace/strato-components/layouts';
import { TechnologiesIcon } from '@dynatrace/strato-icons';
import React, { useMemo } from 'react';
import { useIntl } from 'react-intl';
import eolData from '../../../../assets/eol-data.json';
import BaseDatatable from '../../components/data-table/BaseDatatable';
import { useEndOfLifeListColumns } from '../../components/data-table/TableColumns';
import { type EolListData } from '../../components/data-table/types';
import { PageTitlebar } from '../../components/titlebar/PageTitlebar';
import { messages } from './messages';
import { type EOLTechnologyData } from './types';

const EolData = () => {
  const intl = useIntl();

  const columns = useEndOfLifeListColumns();

  /* Convert nested TechnologyData into flat array of TechData objects
   Example:
     {
       python: {
         "3.10": {...},
         "3.11": {...}
       }
     }
   Becomes:
     [
       { tech: "python", cycle: "3.10", ... },
       { tech: "python", cycle: "3.11", ... }
     ]
*/
  const flattenEolData = (data: EOLTechnologyData): EolListData[] => {
    const list: EolListData[] = [];
    Object.entries(data).forEach(([tech, versions]) => {
      Object.values(versions).forEach((versionData) => {
        list.push({
          tech,
          cycle: versionData.cycle,
          codename: versionData.codename,
          releaseDate: versionData.releaseDate,
          eol: versionData.eol,
          latest: versionData.latest,
          latestReleaseDate: versionData.latestReleaseDate,
          lts: versionData.lts,
          link: versionData.link,
          support: versionData.support,
        });
      });
    });
    return list;
  };

  /* SAFELY MERGE eolData INTO A SINGLE OBJECT
   Why?
   - If eolData comes as an array of objects:
       [ { python: {...} }, { java: {...} } ]
   - But flattenEolData expects ONE SINGLE OBJECT.
   - So we normalize it:
       • If it's an array then merge it into one object
       • If it's already an object then return it directly
   This prevents runtime crashes and will make the structure predictable.
 */
  const mergedData = useMemo(() => {
    // Case: eolData is an array then merge items into one object
    if (Array.isArray(eolData)) {
      return Object.assign({}, ...eolData) as EOLTechnologyData;
    }
    // Case: already a single object then no merging needed
    return eolData as EOLTechnologyData;
  }, []);

  /* Flatten merged data into a simple list */
  const eolDataResult = useMemo(() => flattenEolData(mergedData), [mergedData]);

  const formattedMessages = useMemo(
    () => ({
      title: intl.formatMessage(messages.title),
      subTitle: intl.formatMessage(messages.subTitle),
      searchPlaceholder: intl.formatMessage(messages.searchPlaceholder),
      searchDescription: intl.formatMessage(messages.searchDescription),
      codename: intl.formatMessage(messages.codename),
      tech: intl.formatMessage(messages.tech),
      cycle: intl.formatMessage(messages.cycle),
      releaseLabel: intl.formatMessage(messages.releaseLabel),
      releaseDate: intl.formatMessage(messages.releaseDate),
      eol: intl.formatMessage(messages.eol),
      latest: intl.formatMessage(messages.latest),
      latestReleaseDate: intl.formatMessage(messages.latestReleaseDate),
      lts: intl.formatMessage(messages.lts),
      link: intl.formatMessage(messages.link),
      support: intl.formatMessage(messages.support),
      loading: intl.formatMessage(messages.loading),
    }),
    [intl],
  );

  return (
    <Flex flexDirection='column'>
      <PageTitlebar title={formattedMessages.title} subtitle={formattedMessages.subTitle} icon={<TechnologiesIcon />} />

      <BaseDatatable<EolListData>
        data={eolDataResult}
        columns={columns}
        emptyStateMessage='Data not available.'
        displayLegend={false}
      />
    </Flex>
  );
};

export default EolData;
