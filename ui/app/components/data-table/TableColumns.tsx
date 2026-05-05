import { Link } from '@dynatrace/strato-components/typography';
import { DataTableV2, type DataTableV2ColumnDef } from '@dynatrace/strato-components-preview/tables';
import Colors from '@dynatrace/strato-design-tokens/colors';
import {
  CriticalIcon,
  ExternalLinkIcon,
  SuccessIcon,
  TechnologiesIcon,
  UnavailableIcon,
  WarningIcon,
} from '@dynatrace/strato-icons';
import React, { useMemo } from 'react';
import { FormattedMessage } from 'react-intl';
import { HOST_COLUMN_IDS, PROCESS_COLUMN_IDS, COVERAGE_COLUMN_IDS, EOL_COLUMN_IDS, STATUS_PRIORITY } from './constants';
import type { CombinedEolStatus, DataTableCoverageInterface, EolListData, EolStatusRow } from './types';

const getCellValue = (value?: boolean) => <>{value ?? '-'}</>;

/**
 * Generic sorting function for table using EolStatusRow.
 */
const eolStatusSortingFn = (rowA: { original: EolStatusRow }, rowB: { original: EolStatusRow }) => {
  const statusA = rowA.original.status ?? 'Unknown';
  const statusB = rowB.original.status ?? 'Unknown';
  return STATUS_PRIORITY[statusA] - STATUS_PRIORITY[statusB];
};

/**
 * Renders lifecycle status with:
 * - semantic icon
 * - severity-based color
 * - accessible tooltip
 */
const renderCombinedStatusIcon = (
  status: CombinedEolStatus,
  numberOfDays: number | null | undefined,
  numberOfDaysExtendedSupport: number | null | undefined,
) => {
  // Determine icon and color based on status
  let IconComponent = UnavailableIcon;
  let color = Colors.Text.Neutral.Default;

  if (status.includes('Expired')) {
    IconComponent = CriticalIcon;
    color = Colors.Text.Critical.Default;
  } else if (status.includes('Expiring')) {
    IconComponent = WarningIcon;
    color = Colors.Text.Warning.Default;
  } else if (status === 'OK' || status === 'OK (Ext. Support)') {
    IconComponent = SuccessIcon;
    color = Colors.Text.Success.Default;
  }

  // Build tooltip text (human-readable and explicit)
  const standardStatus =
    numberOfDays !== null && numberOfDays !== undefined ? `Standard EoL: ${numberOfDays} days` : 'Standard EoL: N/A';

  const extendedStatusLine =
    numberOfDaysExtendedSupport !== null && numberOfDaysExtendedSupport !== undefined
      ? `\nExtended EoL: ${numberOfDaysExtendedSupport} days`
      : '';

  const tooltipText = `Status: ${status}\n${standardStatus}${extendedStatusLine}`;

  return (
    <div
      title={tooltipText}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        cursor: 'help',
      }}
    >
      <IconComponent style={{ color }} />
      <span style={{ fontSize: '12px', color }}>{status}</span>
    </div>
  );
};

export const useProcessListColumns = (): DataTableV2ColumnDef<Record<string, unknown>[][number]>[] =>
  useMemo(
    () => [
      {
        id: PROCESS_COLUMN_IDS.FINAL_STATUS,
        header: () => (
          <DataTableV2.DefaultCell style={{ alignItems: 'center' }}>
            <TechnologiesIcon size='small' /> &nbsp;
            <FormattedMessage id='uufVvnCCDtVkZ72a' defaultMessage='Status' />
          </DataTableV2.DefaultCell>
        ),
        accessor: PROCESS_COLUMN_IDS.FINAL_STATUS,
        alignment: 'center',
        cell: ({ rowData }: { rowData: EolStatusRow }) =>
          renderCombinedStatusIcon(
            rowData.finalStatus ?? 'Unknown',
            rowData.numberOfDays,
            rowData.numberOfDaysExtendedSupport,
          ),
        sortingFn: eolStatusSortingFn,
      },
      {
        id: PROCESS_COLUMN_IDS.TECHNOLOGY,
        header: 'Process technology',
        accessor: PROCESS_COLUMN_IDS.TECHNOLOGY,
      },
      {
        id: PROCESS_COLUMN_IDS.TECHNOLOGY_EDITION,
        header: 'Process Edition',
        accessor: PROCESS_COLUMN_IDS.TECHNOLOGY_EDITION,
        alignment: 'center',
        cell: ({ value }: { value: string }) => <>{value === 'null' ? 'N/A' : value}</>,
      },
      {
        id: PROCESS_COLUMN_IDS.TECHNOLOGY_VERSION,
        header: 'Technology version',
        accessor: PROCESS_COLUMN_IDS.TECHNOLOGY_VERSION,
        alignment: 'center',
      },
      {
        id: PROCESS_COLUMN_IDS.ENTITY_NAME,
        header: 'Process Name',
        accessor: PROCESS_COLUMN_IDS.ENTITY_NAME,
      },
      {
        id: PROCESS_COLUMN_IDS.HOST_NAME,
        header: 'Host Name',
        accessor: PROCESS_COLUMN_IDS.HOST_NAME,
      },
      {
        id: PROCESS_COLUMN_IDS.EOL_CYCLE,
        header: 'EoL Cycle',
        accessor: PROCESS_COLUMN_IDS.EOL_CYCLE,
        alignment: 'center',
        cell: ({ value }: { value: string }) => <>{value || 'N/A'}</>,
      },
      {
        id: PROCESS_COLUMN_IDS.EOL_LATEST,
        header: 'Latest Release',
        accessor: PROCESS_COLUMN_IDS.EOL_LATEST,
        alignment: 'center',
        cell: ({ value }: { value: string }) => <>{value || 'N/A'}</>,
      },
      {
        id: PROCESS_COLUMN_IDS.EOL_RELEASE_DATE,
        header: 'Release Date',
        accessor: PROCESS_COLUMN_IDS.EOL_RELEASE_DATE,
        alignment: 'center',
        cell: ({ value }: { value: string }) => <>{value || 'N/A'}</>,
      },
      {
        id: PROCESS_COLUMN_IDS.EOL,
        header: 'End of Life',
        accessor: PROCESS_COLUMN_IDS.EOL,
        cell: ({ value }: { value: boolean }) => getCellValue(value),
        alignment: 'center',
      },
      {
        id: PROCESS_COLUMN_IDS.SUPPORT,
        header: 'Support',
        accessor: PROCESS_COLUMN_IDS.SUPPORT,
        cell: ({ value }: { value: boolean }) => getCellValue(value),
        alignment: 'center',
      },
      {
        id: PROCESS_COLUMN_IDS.EXTENDED_SUPPORT_DATE,
        header: 'Extended support',
        accessor: PROCESS_COLUMN_IDS.EXTENDED_SUPPORT_DATE,
        cell: ({ value }: { value: boolean }) => getCellValue(value),
        alignment: 'center',
      },
      {
        id: PROCESS_COLUMN_IDS.NUMBER_OF_DAYS,
        header: 'Days to Std. EoL',
        accessor: PROCESS_COLUMN_IDS.NUMBER_OF_DAYS,
        thresholds: [
          {
            accessor: PROCESS_COLUMN_IDS.NUMBER_OF_DAYS,
            value: 180,
            comparator: 'greater-than',
            color: Colors.Text.Success.Default, // OK
          },
          {
            accessor: PROCESS_COLUMN_IDS.NUMBER_OF_DAYS,
            value: 180,
            comparator: 'less-than-or-equal-to', // includes 0 to 180
            color: Colors.Text.Warning.Default, // Expiring
          },
          {
            accessor: PROCESS_COLUMN_IDS.NUMBER_OF_DAYS,
            value: 0,
            comparator: 'less-than', // strictly < 0
            color: Colors.Text.Critical.Default, // Expired
          },
        ],
        alignment: 'center',
        cell: ({ value }: { value: number }) => <>{value || 'N/A'}</>,
      },
      {
        id: PROCESS_COLUMN_IDS.NUMBER_OF_EXTENDED_SUPPORT_DAYS,
        header: 'Days to Ext. EoL',
        accessor: PROCESS_COLUMN_IDS.NUMBER_OF_EXTENDED_SUPPORT_DAYS,
        thresholds: [
          {
            accessor: PROCESS_COLUMN_IDS.NUMBER_OF_EXTENDED_SUPPORT_DAYS,
            value: 180,
            comparator: 'greater-than',
            color: Colors.Text.Success.Default, // OK
          },
          {
            accessor: PROCESS_COLUMN_IDS.NUMBER_OF_EXTENDED_SUPPORT_DAYS,
            value: 180,
            comparator: 'less-than-or-equal-to', // includes 0 to 180
            color: Colors.Text.Warning.Default, // Expiring
          },
          {
            accessor: PROCESS_COLUMN_IDS.NUMBER_OF_EXTENDED_SUPPORT_DAYS,
            value: 0,
            comparator: 'less-than', // strictly < 0
            color: Colors.Text.Critical.Default, // Expired
          },
        ],
        alignment: 'center',
        cell: ({ value }: { value: number }) => <>{value || 'N/A'}</>,
      },
      {
        id: PROCESS_COLUMN_IDS.VULNERABILITIES,
        header: 'Vulnerabilities',
        accessor: PROCESS_COLUMN_IDS.VULNERABILITIES,
        cell: ({ value }: { value: string }) => <>{Number(value).toString() || 'N/A'}</>,
        alignment: 'center',
      },
    ],
    [],
  );

export const useHostListColumns = (): DataTableV2ColumnDef<Record<string, unknown>[][number]>[] =>
  useMemo(
    () => [
      {
        id: HOST_COLUMN_IDS.FINAL_STATUS,
        header: () => (
          <DataTableV2.DefaultCell style={{ alignItems: 'center' }}>
            <TechnologiesIcon size='small' /> &nbsp;
            <FormattedMessage id='uufVvnCCDtVkZ72a' defaultMessage='Status' />
          </DataTableV2.DefaultCell>
        ),
        accessor: HOST_COLUMN_IDS.FINAL_STATUS,
        alignment: 'center',
        cell: ({ rowData }: { rowData: EolStatusRow }) =>
          renderCombinedStatusIcon(
            rowData.finalStatus ?? 'Unknown',
            rowData.numberOfDays,
            rowData.numberOfDaysExtendedSupport,
          ),
        sortingFn: eolStatusSortingFn,
      },
      {
        id: HOST_COLUMN_IDS.OS_MAIN,
        header: 'OS type',
        accessor: HOST_COLUMN_IDS.OS_MAIN,
      },
      {
        id: HOST_COLUMN_IDS.OS_VERSION,
        header: 'OS version',
        accessor: HOST_COLUMN_IDS.OS_VERSION,
        alignment: 'center',
      },
      {
        id: HOST_COLUMN_IDS.ENTITY_NAME,
        header: 'Host Name',
        accessor: HOST_COLUMN_IDS.ENTITY_NAME,
      },
      {
        id: HOST_COLUMN_IDS.OS_VERSION_STRING,
        header: 'Host OS all',
        accessor: HOST_COLUMN_IDS.OS_VERSION_STRING,
      },
      {
        id: HOST_COLUMN_IDS.EOL_CYCLE,
        header: 'EoL Cycle',
        accessor: HOST_COLUMN_IDS.EOL_CYCLE,
        alignment: 'center',
        cell: ({ value }: { value: string }) => <>{value || 'N/A'}</>,
      },
      {
        id: HOST_COLUMN_IDS.EOL_LATEST,
        header: 'Latest Release',
        accessor: HOST_COLUMN_IDS.EOL_LATEST,
        alignment: 'center',
        cell: ({ value }: { value: string }) => <>{value || 'N/A'}</>,
      },
      {
        id: HOST_COLUMN_IDS.EOL_RELEASE_DATE,
        header: 'Release Date',
        accessor: HOST_COLUMN_IDS.EOL_RELEASE_DATE,
        alignment: 'center',
        cell: ({ value }: { value: string }) => <>{value || 'N/A'}</>,
      },
      {
        id: HOST_COLUMN_IDS.EOL,
        header: 'End of Life',
        accessor: HOST_COLUMN_IDS.EOL,
        cell: ({ value }: { value: boolean }) => getCellValue(value),
        alignment: 'center',
      },
      {
        id: HOST_COLUMN_IDS.SUPPORT,
        header: 'Support',
        accessor: HOST_COLUMN_IDS.SUPPORT,
        cell: ({ value }: { value: boolean }) => getCellValue(value),
        alignment: 'center',
      },
      {
        id: HOST_COLUMN_IDS.EXTENDED_SUPPORT_DATE,
        header: 'Extended support',
        accessor: HOST_COLUMN_IDS.EXTENDED_SUPPORT_DATE,
        cell: ({ value }: { value: boolean }) => getCellValue(value),
        alignment: 'center',
      },
      {
        id: HOST_COLUMN_IDS.NUMBER_OF_DAYS,
        header: 'Days to Std. EoL',
        accessor: HOST_COLUMN_IDS.NUMBER_OF_DAYS,
        alignment: 'center',
        thresholds: [
          {
            accessor: HOST_COLUMN_IDS.NUMBER_OF_DAYS,
            value: 180,
            comparator: 'greater-than',
            color: Colors.Text.Success.Default, // OK
          },
          {
            accessor: HOST_COLUMN_IDS.NUMBER_OF_DAYS,
            value: 180,
            comparator: 'less-than-or-equal-to', // includes 0 to 180
            color: Colors.Text.Warning.Default, // Expiring
          },
          {
            accessor: HOST_COLUMN_IDS.NUMBER_OF_DAYS,
            value: 0,
            comparator: 'less-than', // strictly < 0
            color: Colors.Text.Critical.Default, // Expired
          },
        ],
        cell: ({ value }: { value: number }) => <>{value || 'N/A'}</>,
      },
      {
        id: HOST_COLUMN_IDS.NUMBER_OF_EXTENDED_SUPPORT_DAYS,
        header: 'Days to Ext. EoL',
        accessor: HOST_COLUMN_IDS.NUMBER_OF_EXTENDED_SUPPORT_DAYS,
        thresholds: [
          {
            accessor: HOST_COLUMN_IDS.NUMBER_OF_EXTENDED_SUPPORT_DAYS,
            value: 180,
            comparator: 'greater-than',
            color: Colors.Text.Success.Default, // OK
          },
          {
            accessor: HOST_COLUMN_IDS.NUMBER_OF_EXTENDED_SUPPORT_DAYS,
            value: 180,
            comparator: 'less-than-or-equal-to', // includes 0 to 180
            color: Colors.Text.Warning.Default, // Expiring
          },
          {
            accessor: HOST_COLUMN_IDS.NUMBER_OF_EXTENDED_SUPPORT_DAYS,
            value: 0,
            comparator: 'less-than', // strictly < 0
            color: Colors.Text.Critical.Default, // Expired
          },
        ],
        alignment: 'center',
        cell: ({ value }: { value: number }) => <>{value || 'N/A'}</>,
      },
      {
        id: HOST_COLUMN_IDS.VULNERABILITIES,
        header: 'Vulnerabilities',
        accessor: HOST_COLUMN_IDS.VULNERABILITIES,
        cell: ({ value }: { value: string }) => <>{Number(value).toString() || 'N/A'}</>,
        alignment: 'center',
      },
    ],
    [],
  );

export const useCoverageListColumns = (): DataTableV2ColumnDef<DataTableCoverageInterface[][number]>[] =>
  useMemo(
    () => [
      {
        header: 'Name',
        accessor: COVERAGE_COLUMN_IDS.NAME,
        id: COVERAGE_COLUMN_IDS.NAME,
        alignment: 'center',
      },
      {
        header: 'Version',
        id: COVERAGE_COLUMN_IDS.VERSION,
        accessor: COVERAGE_COLUMN_IDS.VERSION,
      },
      {
        header: 'Count',
        id: COVERAGE_COLUMN_IDS.COUNT,
        accessor: COVERAGE_COLUMN_IDS.COUNT,
      },
    ],
    [],
  );

export const useEndOfLifeListColumns = (): DataTableV2ColumnDef<EolListData[][number]>[] =>
  useMemo(
    () => [
      {
        id: EOL_COLUMN_IDS.TECH,
        header: 'Technology',
        accessor: EOL_COLUMN_IDS.TECH,
      },
      {
        id: EOL_COLUMN_IDS.CYCLE,
        header: 'Cycle',
        accessor: EOL_COLUMN_IDS.CYCLE,
      },
      {
        id: EOL_COLUMN_IDS.CODENAME,
        header: 'Codename',
        accessor: EOL_COLUMN_IDS.CODENAME,
        cell: ({ value }: { value: string }) => <>{value || 'N/A'}</>,
      },
      {
        id: EOL_COLUMN_IDS.RELEASE_DATE,
        header: 'Release Date',
        accessor: EOL_COLUMN_IDS.RELEASE_DATE,
      },
      {
        id: EOL_COLUMN_IDS.LATEST,
        header: 'Latest Version',
        accessor: EOL_COLUMN_IDS.LATEST,
      },
      {
        id: EOL_COLUMN_IDS.LATEST_RELEASE_DATE,
        header: 'Latest Release Date',
        accessor: EOL_COLUMN_IDS.LATEST_RELEASE_DATE,
        cell: ({ value }: { value: string | boolean }) => <>{value || 'N/A'}</>,
      },
      {
        id: EOL_COLUMN_IDS.SUPPORT,
        header: 'Support Until',
        accessor: EOL_COLUMN_IDS.SUPPORT,
        cell: ({ value }: { value: string | boolean }) => <>{value || 'N/A'}</>,
      },
      {
        id: EOL_COLUMN_IDS.EOL,
        header: 'EoL',
        accessor: EOL_COLUMN_IDS.EOL,
      },
      {
        id: EOL_COLUMN_IDS.LTS,
        header: 'LTS',
        accessor: EOL_COLUMN_IDS.LTS,
      },
      {
        id: EOL_COLUMN_IDS.LINK,
        header: 'Docs',
        accessor: EOL_COLUMN_IDS.LINK,
        cell: ({ value }: { value: string }) => (
          <>
            {value ? (
              <Link href={value} target='_blank' style={{ display: 'flex' }}>
                <FormattedMessage id='ab1O+fvQiUoidZw3' defaultMessage='View' />
                <ExternalLinkIcon />
              </Link>
            ) : (
              '-'
            )}
          </>
        ),
      },
    ],
    [],
  );
