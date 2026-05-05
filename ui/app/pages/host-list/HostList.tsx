/** This component provides Operating System Insights by providing list of hosts and their support EOl from Bizevents. */
import { Button } from '@dynatrace/strato-components/buttons';
import { ProgressCircle } from '@dynatrace/strato-components/content';
import { Flex } from '@dynatrace/strato-components/layouts';
import { Link } from '@dynatrace/strato-components/typography';
import { DataTableV2, TableActionsMenu } from '@dynatrace/strato-components-preview/tables';
import { ExternalLinkIcon, HostsIcon, OpenWithIcon } from '@dynatrace/strato-icons';
import { getEnvironmentUrl } from '@dynatrace-sdk/app-environment';
import { sendIntent } from '@dynatrace-sdk/navigation';
import React, { useMemo, useState } from 'react';
import { useIntl } from 'react-intl';
import { InsightsChartsGroup } from '../../components/charts/InsightChartGroup';
import BaseDatatable from '../../components/data-table/BaseDatatable';
import { useHostListColumns } from '../../components/data-table/TableColumns';
import { PageTitlebar } from '../../components/titlebar/PageTitlebar';
import { APP_ID_INFRA_OPS } from '../../constants/appIds';
import { useFilteredSuggestions } from '../../hooks/useFilteredSuggestions';
import { useHostTech } from '../../hooks/useProcessTech';
import {
  filterBySubmittedValue,
  generateValueSuggestions,
  prepareDataForCategoricalChart,
} from '../../utils/combined-utils';
import { keySuggestionsHost } from './constants';
import { messages } from './messages';
import type { ResultRecord } from '@dynatrace-sdk/client-query';

const HostList = () => {
  const tenantUrl = getEnvironmentUrl();

  const [value, setValue] = useState('');
  const [submittedValue, setSubmittedValue] = useState('');

  const intl = useIntl();
  const loading = intl.formatMessage(messages.loading);

  const { data: hostData, isLoading: hostIsLoading, error: hostError } = useHostTech();

  const columns = useHostListColumns();

  const hostRecords = useMemo(() => {
    if (hostIsLoading || !hostData?.records) return [];
    return hostData.records
      .filter((r): r is ResultRecord => !!r)
      .map((r) => ({
        ...r,
        numberOfDays: Number(r.numberOfDays), // Ensure it's always a number
        numberOfDaysExtendedSupport: Number(r.numberOfDaysExtendedSupport),
        finalStatus: r.finalStatus as string,
      }));
  }, [hostIsLoading, hostData]);

  const categoricalChartDataExpired = useMemo(
    () => prepareDataForCategoricalChart(hostRecords, (numberOfDays) => numberOfDays < 0),
    [hostRecords],
  );

  const categoricalChartData6MonthsExpiration = useMemo(
    () => prepareDataForCategoricalChart(hostRecords, (numberOfDays) => numberOfDays >= 0 && numberOfDays <= 180),
    [hostRecords],
  );

  const valuePredicates = useMemo(() => generateValueSuggestions(hostRecords), [hostRecords]);

  const { memoizedSuggestions, getSuggestions } = useFilteredSuggestions(valuePredicates, keySuggestionsHost);

  const filteredDataTmp = useMemo(() => {
    const filtered = hostRecords.filter((record) => filterBySubmittedValue(submittedValue, record));

    // Sort by finalStatus: Expired first, then Expiring, then OK, then Unknown
    return filtered.sort((a, b) => {
      const getStatusOrder = (status: string | undefined): number => {
        if (!status) return 6;

        const statusOrder: Record<string, number> = {
          'Expired': 0,
          'Expiring': 1,
          'Expiring (Ext. Support)': 2,
          'OK (Ext. Support)': 3,
          'OK': 4,
          'Unknown': 5,
        };

        return statusOrder[status] ?? 6;
      };

      const statusA = a.finalStatus;
      const statusB = b.finalStatus;

      return getStatusOrder(statusA) - getStatusOrder(statusB);
    });
  }, [hostRecords, submittedValue]);

  const hostListTitle = intl.formatMessage(messages.hostListTitle);
  const hostListSubtitle = intl.formatMessage(messages.hostListSubtitle);
  const openWithIntent = intl.formatMessage(messages.openWithIntent);
  const openVulnerabilitiesLink = intl.formatMessage(messages.openVulnerabilitiesLink);

  const userActions = [
    <DataTableV2.CellActions column='entity_name' key='entity_name'>
      {({ row }: { row: { entity_name: string } }) => (
        <TableActionsMenu>
          <TableActionsMenu.Item
            onSelect={() => {
              sendIntent({ 'dt.entity.host': row.entity_name });
            }}
          >
            <TableActionsMenu.ItemIcon>
              <OpenWithIcon />
            </TableActionsMenu.ItemIcon>
            {openWithIntent}
          </TableActionsMenu.Item>
        </TableActionsMenu>
      )}
    </DataTableV2.CellActions>,

    <DataTableV2.CellActions column='vulnerability' key='vulnerability'>
      {({ row }: { row: { entityId: string } }) => (
        <TableActionsMenu.Group>
          <Link
            href={`${tenantUrl}/ui/apps/${APP_ID_INFRA_OPS}/explorer/Hosts?fullPageId=${row.entityId}&fullPageDrawer=vulnerabilities`}
            target='_blank'
          >
            <Button variant='emphasized'>
              <Button.Suffix>
                <ExternalLinkIcon />
              </Button.Suffix>
              {openVulnerabilitiesLink}
            </Button>
          </Link>
        </TableActionsMenu.Group>
      )}
    </DataTableV2.CellActions>,
  ];

  return (
    <Flex width='100%' flexDirection='column' justifyContent='center' gap={8}>
      {/* Title bar */}
      <PageTitlebar
        title={hostListTitle}
        subtitle={hostListSubtitle}
        icon={<HostsIcon data-testid='host-icon' />}
        processIsLoading={hostIsLoading}
      />

      {/* Charts Section */}
      {!hostError && (
        <InsightsChartsGroup
          processIsLoading={hostIsLoading}
          categoricalChartDataExpired={categoricalChartDataExpired}
          categoricalChartData6MonthsExpiration={categoricalChartData6MonthsExpiration}
          setValue={setValue}
          setSubmittedValue={setSubmittedValue}
        />
      )}

      {hostIsLoading ? <ProgressCircle aria-label={loading} /> : null}
      {hostData ? (
        <BaseDatatable<Record<string, unknown>>
          data={filteredDataTmp}
          columns={columns}
          isLoading={hostIsLoading}
          emptyStateMessage='Data not available.'
          userActions={userActions}
          displayLegend
          filterFieldProps={{
            value,
            setValue,
            getSuggestions,
            setSubmittedValue,
            submittedValue,
            memoizedSuggestions,
          }}
        />
      ) : null}
    </Flex>
  );
};

export default HostList;
