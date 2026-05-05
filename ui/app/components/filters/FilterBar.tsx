import { FilterBar, type FilterItemValues } from '@dynatrace/strato-components-preview/filters';
import { TextInput } from '@dynatrace/strato-components-preview/forms';
import { useFilteredData } from '@dynatrace/strato-components-preview/tables';
import * as React from 'react';
import { useIntl } from 'react-intl';
import type * as CSS from 'csstype';

// Define styled properties with proper type annotation
const filterBarStyle: CSS.Properties = {
  width: '20%',
};

// Interface for component props with explicit types
interface FilterBarProps<T extends Record<string, unknown>> {
  data: T[];
  onFilteredDataChange: React.Dispatch<React.SetStateAction<T[]>>;
}

const FilterBarComponent = <T extends Record<string, unknown>>({ data, onFilteredDataChange }: FilterBarProps<T>) => {
  const filterFn = (filters: FilterItemValues, entry: T): boolean => {
    return Object.keys(filters).every((filterName) =>
      Object.values(entry)
        .join()
        .toLowerCase()
        .includes((filters[filterName].value as string).toLowerCase()),
    );
  };

  const { onChange, filteredData } = useFilteredData(data, filterFn);
  const intl = useIntl();

  React.useEffect(() => {
    onFilteredDataChange(filteredData);
  }, [filteredData, onFilteredDataChange]);

  const handleFilterChange = (filters: FilterItemValues) => {
    onChange(filters);
  };

  const textInputPlaceholder = intl.formatMessage({ id: 'LU1Wkus6J3/66yp4', defaultMessage: 'Search in results' });

  return (
    <FilterBar onFilterChange={handleFilterChange} style={filterBarStyle}>
      <FilterBar.Item name='text-filter' label='Search' style={{ width: '100%' }}>
        <TextInput placeholder={textInputPlaceholder} />
      </FilterBar.Item>
    </FilterBar>
  );
};

export default React.memo(FilterBarComponent);
