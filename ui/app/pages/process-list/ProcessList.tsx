/** This component Provides the Software Instance insights by providing the list of process technologies and their EoL data from Bizevents */
import { Button } from '@dynatrace/strato-components/buttons';
import { Flex } from '@dynatrace/strato-components/layouts';
import { Link } from '@dynatrace/strato-components/typography';
import { DataTableV2, TableActionsMenu } from '@dynatrace/strato-components-preview/tables';
import { ExternalLinkIcon, OpenWithIcon, PathIcon } from '@dynatrace/strato-icons';
import { getEnvironmentUrl } from '@dynatrace-sdk/app-environment';
import { sendIntent } from '@dynatrace-sdk/navigation';
import React, { useMemo, useState } from 'react';
import { useIntl } from 'react-intl';
import { InsightsChartsGroup } from '../../components/charts/InsightChartGroup';
import BaseDatatable from '../../components/data-table/BaseDatatable';
import { useProcessListColumns } from '../../components/data-table/TableColumns';
import { PageTitlebar } from '../../components/titlebar/PageTitlebar';
import { APP_ID_INFRA_OPS } from '../../constants/appIds';
import { useFilteredSuggestions } from '../../hooks/useFilteredSuggestions';
import { useProcessTech } from '../../hooks/useProcessTech';
import {
  prepareDataForCategoricalChart,
  filterBySubmittedValue,
  generateValueSuggestions,
} from '../../utils/combined-utils';
import { keySuggestions } from './constants';
import { messages } from './messages';
import type { ResultRecord } from '@dynatrace-sdk/client-query';

const ProcessList = () => {
  const tenantUrl = getEnvironmentUrl();

  const [value, setValue] = useState('');
  const [submittedValue, setSubmittedValue] = useState('');

  const { data: processData, isLoading: processIsLoading, error: processError } = useProcessTech();

  const processGroupRecords = useMemo(() => {
    if (processIsLoading || !processData?.records) return [];
    return processData.records
      .filter((r): r is ResultRecord => !!r)
      .map((r) => ({
        ...r,
        numberOfDays: Number(r.numberOfDays), // Ensure it's always a number
        numberOfDaysExtendedSupport: Number(r.numberOfDaysExtendedSupport),
        finalStatus: r.finalStatus as string,
      }));
  }, [processIsLoading, processData]);

  const columns = useProcessListColumns();

  const intl = useIntl();

  const categoricalChartDataExpired = useMemo(
    () => prepareDataForCategoricalChart(processGroupRecords, (numberOfDays) => numberOfDays < 0),
    [processGroupRecords],
  );

  const categoricalChartData6MonthsExpiration = useMemo(
    () =>
      prepareDataForCategoricalChart(processGroupRecords, (numberOfDays) => numberOfDays >= 0 && numberOfDays <= 180),
    [processGroupRecords],
  );

  const valuePredicates = useMemo(() => generateValueSuggestions(processGroupRecords), [processGroupRecords]);

  const { memoizedSuggestions, getSuggestions } = useFilteredSuggestions(valuePredicates, keySuggestions);

  const filteredDataTmp = useMemo(() => {
    const filtered = processGroupRecords.filter((record) => filterBySubmittedValue(submittedValue, record));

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
  }, [processGroupRecords, submittedValue]);

  const processListTitle = intl.formatMessage(messages.processListTitle);
  const subtitleText = intl.formatMessage(messages.subtitleText);
  const openIntent = intl.formatMessage(messages.openIntent);
  const openVulnerabilitiesLink = intl.formatMessage(messages.openVulnerabilitiesLink);

  const userActions = [
    <DataTableV2.CellActions column='host_name' key='host_name'>
      {({ row }: { row: { host_name: string } }) => (
        <TableActionsMenu.Group>
          <TableActionsMenu.CopyItem value={`${row.host_name}`} />
          <TableActionsMenu.Item
            onSelect={() => {
              sendIntent({ 'dt.entity.host': row.host_name });
            }}
          >
            <TableActionsMenu.ItemIcon>
              <OpenWithIcon />
            </TableActionsMenu.ItemIcon>
            {openIntent}
          </TableActionsMenu.Item>
        </TableActionsMenu.Group>
      )}
    </DataTableV2.CellActions>,

    <DataTableV2.CellActions column='entity_name' key='entity_name'>
      {({ row }: { row: { entity_name: string } }) => (
        <TableActionsMenu.Group>
          <TableActionsMenu.CopyItem value={`${row.entity_name}`} />

          <TableActionsMenu.Item
            onSelect={() => {
              sendIntent({ 'dt.entity.process_group_instance': row.entity_name });
            }}
          >
            <TableActionsMenu.ItemIcon>
              <OpenWithIcon />
            </TableActionsMenu.ItemIcon>
            {openIntent}
          </TableActionsMenu.Item>
        </TableActionsMenu.Group>
      )}
    </DataTableV2.CellActions>,

    <DataTableV2.CellActions column='vulnerability' key='vulnerability'>
      {({ row }: { row: { entityId: string } }) => (
        <TableActionsMenu.Group>
          <Link
            href={`${tenantUrl}/ui/apps/${APP_ID_INFRA_OPS}/explorer/Processes?fullPageId=${row.entityId}&fullPageDrawer=vulnerabilities`}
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
        title={processListTitle}
        subtitle={subtitleText}
        icon={<PathIcon data-testid='process-icon' />}
        processIsLoading={processIsLoading}
      />

      {/* Charts Section */}
      {!processError && (
        <InsightsChartsGroup
          processIsLoading={processIsLoading}
          categoricalChartDataExpired={categoricalChartDataExpired}
          categoricalChartData6MonthsExpiration={categoricalChartData6MonthsExpiration}
          setValue={setValue}
          setSubmittedValue={setSubmittedValue}
        />
      )}

      {/* DataTable Section */}
      <BaseDatatable<Record<string, unknown>>
        data={filteredDataTmp}
        columns={columns}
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
        isLoading={processIsLoading}
      />
    </Flex>
  );
};

export default ProcessList;
