import { Flex, Surface } from '@dynatrace/strato-components/layouts';
import { PieChart, SingleValueGrid, TreeMap, TreeMapData } from '@dynatrace/strato-components-preview/charts';
import { type ResultRecord } from '@dynatrace-sdk/client-query/types/packages/client/query/src';
import React, { useMemo } from 'react';
import { addDaysLeft, asString, buildTreeMapData, generateChartData, generateDatatableData } from '../../utils/helpers';
import BaseDatatable from '../../components/data-table/BaseDatatable';
import { DataTableCoverageInterface } from '../../components/data-table/types';
import { useCoverageListColumns } from '../../components/data-table/TableColumns';
import { Heading } from '@dynatrace/strato-components/typography';
import { useIntl } from 'react-intl';
import { softwareDataTableTitle, softwarePiechartTitle, softwareTreemapTitle } from './messages';

interface ProcessCoverageStatsProps {
  isLoading: boolean;
  data: ResultRecord[];
}

const ProcessCoverageStats = ({ isLoading, data }: ProcessCoverageStatsProps) => {
  const intl = useIntl();

  const columns = useCoverageListColumns();

  /** Datatable Data */
  const processDatatableData = useMemo(() => generateDatatableData(data, 'technology', 'technology_version'), [data]);

  /** Processed items with daysLeft computed */
  const processedRecords = useMemo(() => addDaysLeft(data), [data]);

  /** Process Chart Calculations (SingleValue Grid and Pie Chart) */
  const { chartData: processChartData, slices: processSlices } = useMemo(
    () => generateChartData(processedRecords, true),
    [processedRecords],
  );

  /** TreeMap generater helper */
  const toTechnologyTreeMapData = (dataVal: ResultRecord[]): TreeMapData =>
    buildTreeMapData(
      dataVal,
      (item) => asString(item.technology, 'Unknown'),
      (item) => asString(item.technology_version, 'Unknown'),
      (version) => version,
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
        <Heading level={4}>{intl.formatMessage(softwarePiechartTitle)}</Heading>
        <Flex style={{ flexDirection: 'row', width: '100%', alignItems: 'center' }}>
          <div
            style={{
              width: '90%',
              height: 210,
            }}
          >
            <SingleValueGrid data={processChartData} colorAccessor='color' labelAccessor='label' alignment='center'>
              <SingleValueGrid.Value unit='%' dataAccessor='data'></SingleValueGrid.Value>
            </SingleValueGrid>
          </div>
          <PieChart data={processSlices} style={{ width: '100%' }} loading={isLoading}>
            <PieChart.Legend position='auto' />
          </PieChart>
        </Flex>
      </Surface>

      {/* Treemap for Software Versions */}
      <Surface elevation='raised' style={{ padding: '10px' }}>
        <Flex flexDirection='column'>
          <Heading level={4}>{intl.formatMessage(softwareTreemapTitle)}</Heading>
          <TreeMap data={toTechnologyTreeMapData(processedRecords)} labelsDisplay='all' loading={isLoading} />
        </Flex>
      </Surface>

      {/* Datatable for Software Coverage */}
      <Surface style={{ height: '38em' }} elevation='raised'>
        <Heading level={4}>{intl.formatMessage(softwareDataTableTitle)}</Heading>
        <BaseDatatable<DataTableCoverageInterface>
          data={processDatatableData}
          columns={columns}
          isLoading={isLoading}
          displayLegend={false}
          pageSizeValue={10}
        />
      </Surface>
    </Flex>
  );
};

export default ProcessCoverageStats;
