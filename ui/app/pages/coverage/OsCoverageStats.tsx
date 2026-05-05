import { Flex, Surface } from '@dynatrace/strato-components/layouts';
import { PieChart, SingleValueGrid, TreeMap, TreeMapData } from '@dynatrace/strato-components-preview/charts';
import React, { useMemo } from 'react';
import { addDaysLeft, asString, buildTreeMapData, generateChartData, generateDatatableData } from '../../utils/helpers';
import BaseDatatable from '../../components/data-table/BaseDatatable';
import type { ResultRecord } from '@dynatrace-sdk/client-query/types/packages/client/query/src';
import { DataTableCoverageInterface } from '../../components/data-table/types';
import { useCoverageListColumns } from '../../components/data-table/TableColumns';
import { Heading } from '@dynatrace/strato-components/typography';
import { useIntl } from 'react-intl';
import { osDataTableTitle, osPiechartTitle, osTreemapTitle } from './messages';

interface OsCoverageStatsProps {
  isLoading: boolean;
  data: ResultRecord[];
}

const OsCoverageStats = ({ isLoading, data }: OsCoverageStatsProps) => {
  const intl = useIntl();

  const columns = useCoverageListColumns();

  /** Datatable Data */
  const datatableHostData = useMemo(() => generateDatatableData(data, 'os_main', 'os_version'), [data]);

  /** Processed items with daysLeft computed */
  const processedRecords = useMemo(() => addDaysLeft(data), [data]);

  /** Host Chart Calculations (SingleValue Grid and Pie Chart) */
  const { chartData: hostChartData, slices: hostSlices } = useMemo(
    () => generateChartData(processedRecords, false),
    [processedRecords],
  );

  /** TreeMap generater helper */
  const toOsTreeMapData = (dataVal: ResultRecord[]): TreeMapData =>
    buildTreeMapData(
      dataVal,
      (item) => asString(item.os_main, 'Unknown'),
      (item) => asString(item.os_version, 'Unknown'),
      (version) => `Version ${version}`,
    );

  return (
    <Flex
      flexDirection='column'
      style={{
        flex: '1 1 calc(50% - 16px)',
        maxWidth: 'calc(50% - 16px)',
        marginBottom: '16px',
      }}
    >
      {/* Pie Chart and Single Value Grid for EoL */}
      <Surface elevation='raised' style={{ padding: '10px' }}>
        <Heading level={4}>{intl.formatMessage(osPiechartTitle)}</Heading>
        <Flex style={{ flexDirection: 'row', width: '100%', alignItems: 'center' }}>
          <div
            style={{
              width: '90%',
              height: 210,
            }}
          >
            <SingleValueGrid data={hostChartData} colorAccessor='color' labelAccessor='label' alignment='center'>
              <SingleValueGrid.Value unit='%' dataAccessor='data'></SingleValueGrid.Value>
            </SingleValueGrid>
          </div>
          <PieChart data={hostSlices} style={{ width: '100%' }} loading={isLoading}>
            <PieChart.Legend position='auto' />
          </PieChart>
        </Flex>
      </Surface>

      {/* Treemap for OS Versions */}
      <Surface elevation='raised' style={{ padding: '10px' }}>
        <Flex flexDirection='column'>
          <Heading level={4}>{intl.formatMessage(osTreemapTitle)}</Heading>
          <TreeMap data={toOsTreeMapData(processedRecords)} labelsDisplay='all' loading={isLoading} />
        </Flex>
      </Surface>

      {/* Datatable for OS Coverage */}
      <Surface style={{ height: '38em' }} elevation='raised'>
        <Heading level={4}>{intl.formatMessage(osDataTableTitle)}</Heading>
        <BaseDatatable<DataTableCoverageInterface>
          data={datatableHostData}
          columns={columns}
          isLoading={isLoading}
          displayLegend={false}
          pageSizeValue={10}
        />
      </Surface>
    </Flex>
  );
};

export default OsCoverageStats;
