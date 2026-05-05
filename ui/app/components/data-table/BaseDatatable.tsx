import { Flex } from '@dynatrace/strato-components/layouts';
import { type FilterFieldSuggestionsCallback } from '@dynatrace/strato-components-preview/filters';
import { Label } from '@dynatrace/strato-components-preview/forms';
import { showToast } from '@dynatrace/strato-components-preview/notifications';
import {
  DataTableV2,
  type DataTableV2ColumnDef,
  type DataTableV2RowThreshold,
} from '@dynatrace/strato-components-preview/tables';
import Colors from '@dynatrace/strato-design-tokens/colors';
import React, { type Dispatch, type ReactNode, type SetStateAction, useState } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { useIntl } from 'react-intl';
import { ErrorBoundaryFallbackComponent } from '../error-handling/ErrorBoundary';
import FilterBarComponent from '../filters/FilterBar';
import FilterFieldComponent from '../filters/FilterFieldComponent';

interface BaseDatatableProps<T extends Record<string, unknown>> {
  data: T[] | null;
  columns: DataTableV2ColumnDef<T>[];
  isLoading?: boolean;
  displayLegend?: boolean;
  emptyStateMessage?: string;
  userActions?: React.JSX.Element[];
  pageSizeValue?: number;
  filterFieldProps?: {
    value: string;
    setValue: (val: string) => void;
    getSuggestions: FilterFieldSuggestionsCallback;
    setSubmittedValue: (val: string) => void;
    submittedValue: string;
    memoizedSuggestions: ReactNode;
  };
}

const BaseDatatable = <T extends Record<string, unknown>>({
  data,
  columns,
  emptyStateMessage,
  userActions,
  isLoading,
  displayLegend,
  pageSizeValue,
  filterFieldProps,
}: BaseDatatableProps<T>) => {
  const [filteredData, setFilteredData] = useState<T[] | null>(data);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(pageSizeValue ?? 20);

  const intl = useIntl();

  const toastMessageText = intl.formatMessage({
    id: 'GK/hAibRCpROz/Fe',
    defaultMessage: 'The data has been successfully downloaded. You can find it in your downloads folder.',
  });

  const eolTableLegendMessage = intl.formatMessage({
    id: 'hCYNeuQMWpjL3yAe',
    defaultMessage: 'End of Life: end of all support, including security fixes.',
  });
  const extendedSupportLegendMessage = intl.formatMessage({
    id: 'Z+gz8Joh3Wb5CRx8',
    defaultMessage: 'End of Extended Support: end of extended commercial support, if any.',
  });

  const thresholds: DataTableV2RowThreshold<T>[] = [
    {
      accessor: 'status',
      value: 'Expiring',
      comparator: 'equal-to',
      color: Colors.Charts.Rainbow.Yellow.Default,
      type: 'pill',
    },
    {
      accessor: 'status',
      value: 'Expired',
      comparator: 'equal-to',
      color: Colors.Charts.Rainbow.Red.Default,
      type: 'pill',
    },
    {
      accessor: 'status',
      value: 'OK',
      comparator: 'equal-to',
      color: Colors.Charts.Loglevel.Notice.Default,
      type: 'pill',
    },
  ];

  return (
    <>
      <Flex
        justifyContent='flex-end'
        style={{
          width: '40%',
          marginLeft: 'auto',
          color: '#b1b2d2',
          height: '0px',
        }}
      >
        {displayLegend ? (
          <Label>
            {eolTableLegendMessage}&nbsp;&nbsp;{extendedSupportLegendMessage}
          </Label>
        ) : null}
      </Flex>
      <ErrorBoundary FallbackComponent={ErrorBoundaryFallbackComponent}>
        <DataTableV2
          columns={columns}
          data={filteredData ?? []}
          resizable
          rowThresholds={thresholds}
          loading={isLoading}
          onDownloadData={(subset) => {
            showToast({
              title: `Successfully Downloaded ${subset} data`,
              message: toastMessageText,
            });
          }}
          variant={{ verticalAlignment: 'center' }}
          defaultLineWrap={false}
          selectableRows
          fullWidth
          sortable
        >
          <DataTableV2.Toolbar>
            <DataTableV2.VisibilitySettings />
            <DataTableV2.DownloadData />
            <DataTableV2.LineWrap />
          </DataTableV2.Toolbar>
          <DataTableV2.EmptyState>{emptyStateMessage}</DataTableV2.EmptyState>
          <DataTableV2.TableActions>
            <FilterBarComponent
              data={data ?? []}
              onFilteredDataChange={setFilteredData as Dispatch<SetStateAction<Record<string, unknown>[]>>}
            />
            {filterFieldProps ? (
              <FilterFieldComponent
                value={filterFieldProps.value}
                setValue={filterFieldProps.setValue}
                getSuggestions={filterFieldProps.getSuggestions}
                setSubmittedValue={filterFieldProps.setSubmittedValue}
                submittedValue={filterFieldProps.submittedValue}
                memoizedSuggestions={filterFieldProps.memoizedSuggestions}
              />
            ) : null}
          </DataTableV2.TableActions>
          {userActions}
          <DataTableV2.Pagination
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
            pageIndex={pageIndex}
            onPageIndexChange={setPageIndex}
          />
        </DataTableV2>
      </ErrorBoundary>
    </>
  );
};

export default BaseDatatable;
