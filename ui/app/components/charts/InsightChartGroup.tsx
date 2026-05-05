import { Skeleton } from '@dynatrace/strato-components/content';
import { Flex, Surface } from '@dynatrace/strato-components/layouts';
import { Heading } from '@dynatrace/strato-components/typography';
import {
  CategoricalBarChart,
  ChartSeriesAction,
  type CategoricalBarChartData,
} from '@dynatrace/strato-components-preview/charts';
import { FilterIcon } from '@dynatrace/strato-icons';
import React from 'react';
import { useIntl } from 'react-intl';
import { useLocation } from 'react-router-dom';

type SeriesAction = Record<string, unknown>;

interface InsightsChartSectionProps {
  title: string;
  data: CategoricalBarChartData[];
  setValue: (value: string) => void;
  setSubmittedValue: (value: string) => void;
}

const osVersionsPath = '/os-versions';

const InsightsChartSection: React.FC<InsightsChartSectionProps> = ({ title, data, setValue, setSubmittedValue }) => {
  const location = useLocation();

  const intl = useIntl();

  // Get the current URL path
  const currentPath = location.pathname;

  const valueAxisLabel = currentPath.includes(osVersionsPath) ? 'Number of OS' : 'Number of processes';
  const filterActionText = intl.formatMessage({ id: '197PGqIrAq6Kv5qW', defaultMessage: 'Filter' });

  return (
    <Flex
      flexDirection='column'
      style={{
        flex: '1 1 calc(50% - 16px)',
        maxWidth: 'calc(50% - 16px)',
        marginBottom: '16px',
      }}
    >
      <Surface elevation='raised' style={{ padding: '10px' }}>
        <Heading level={4}>{title}</Heading>
        <CategoricalBarChart
          data={data}
          colorPaletteMode='multi-color'
          layout='horizontal'
          seriesActions={(seriesAction: SeriesAction) => (
            <ChartSeriesAction>
              <ChartSeriesAction.Item
                key={seriesAction.id as string}
                onSelect={() => {
                  setValue(String(seriesAction.name));
                  setSubmittedValue(String(seriesAction.name));
                }}
              >
                <ChartSeriesAction.ItemIcon>
                  <FilterIcon />
                </ChartSeriesAction.ItemIcon>
                {filterActionText}
              </ChartSeriesAction.Item>
            </ChartSeriesAction>
          )}
        >
          <CategoricalBarChart.ValueAxis label={valueAxisLabel} />
        </CategoricalBarChart>
      </Surface>
    </Flex>
  );
};

interface InsightsChartsGroupProps {
  processIsLoading: boolean;
  categoricalChartDataExpired: CategoricalBarChartData[];
  categoricalChartData6MonthsExpiration: CategoricalBarChartData[];
  setValue: (value: string) => void;
  setSubmittedValue: (value: string) => void;
}

export const InsightsChartsGroup: React.FC<InsightsChartsGroupProps> = ({
  processIsLoading,
  categoricalChartDataExpired,
  categoricalChartData6MonthsExpiration,
  setValue,
  setSubmittedValue,
}) => {
  const location = useLocation();

  // Get the current URL path
  const currentPath = location.pathname;

  const outOfSupport = currentPath.includes(osVersionsPath) ? 'OS out of support' : 'Technologies out of support';
  const nearingOutOfSupport = currentPath.includes(osVersionsPath)
    ? 'OS nearing end of support (6 months)'
    : 'Technologies nearing end of support (6 months)';

  const chartSections = [
    { title: outOfSupport, data: categoricalChartDataExpired },
    { title: nearingOutOfSupport, data: categoricalChartData6MonthsExpiration },
  ];

  if (processIsLoading) {
    return (
      <Flex
        flexWrap='wrap'
        gap={16}
        style={{
          justifyContent: 'space-between',
          height: '210px',
          width: '95%',
          padding: '25px',
        }}
      >
        {[0, 1].map((data) => (
          <Skeleton
            key={data}
            style={{
              flex: '1 1 calc(50% - 16px)',
              maxWidth: 'calc(50% - 16px)',
            }}
          />
        ))}
      </Flex>
    );
  }

  return (
    <Flex
      flexWrap='wrap'
      gap={16}
      style={{
        justifyContent: 'space-between',
        padding: '20px',
      }}
    >
      {chartSections.map(({ title, data }) => (
        <InsightsChartSection
          key={title}
          title={title}
          data={data}
          setValue={setValue}
          setSubmittedValue={setSubmittedValue}
        />
      ))}
    </Flex>
  );
};
