import { Button } from '@dynatrace/strato-components/buttons';
import { FilterField, type FilterFieldSuggestionsCallback } from '@dynatrace/strato-components-preview/filters';
import { FormFieldMessages } from '@dynatrace/strato-components-preview/forms';
import { PlayIcon, RefreshIcon } from '@dynatrace/strato-icons';
import React from 'react';
import { useIntl } from 'react-intl';
import type CSS from 'csstype';

// Define styled properties with proper type annotation
const filterFieldStyle: CSS.Properties = {
  width: '40%',
  marginLeft: '7px',
};

// Interface for component props with explicit types
interface FilterFieldComponentProps {
  value: string;
  setValue: (value: string) => void;
  getSuggestions: FilterFieldSuggestionsCallback;
  setSubmittedValue: (value: string) => void;
  submittedValue: string;
  memoizedSuggestions: React.ReactNode;
}

// Main functional component
const FilterFieldComponent: React.FC<FilterFieldComponentProps> = ({
  value, // Value for the filter ( whats displayed in the input ) -> "Technology = NODE_JS" (this is updated on every word selected)
  setValue,
  getSuggestions,
  setSubmittedValue, // filters the tabel value with added filter, this is not displayed in the input box, works internally
  submittedValue, // it is the final value, this is updated after we click on update button(filter button), will be updated with what's present in "value" state
  memoizedSuggestions, // has all the array value suggestions => "Technology =" in value -> will give you all the technology suggestions[NODE_JS, APACHE, etc]
}) => {
  const intl = useIntl();

  const handleFilterChange = (newValue: string) => {
    setValue(newValue);
  };

  const handleFilterSubmit = () => {
    setSubmittedValue(value);
  };

  const refresh = intl.formatMessage({ id: 'VuO63E5sXMleDqWp', defaultMessage: 'Refresh' });
  const update = intl.formatMessage({ id: '+5HiT6UtjSsyk3vw', defaultMessage: 'Update' });
  return (
    <>
      {/* FilterField with suggestions */}
      <FilterField
        value={value}
        onSuggest={getSuggestions}
        onChange={handleFilterChange}
        onFilter={handleFilterSubmit}
        style={filterFieldStyle}
      >
        <FilterField.Suggestions>{memoizedSuggestions}</FilterField.Suggestions>
        <FormFieldMessages />
      </FilterField>

      {/* Dynamic button with proper state handling */}
      <Button variant='accent' color={value === submittedValue ? 'neutral' : 'primary'} onClick={handleFilterSubmit}>
        <Button.Prefix>{value === submittedValue ? <RefreshIcon /> : <PlayIcon />}</Button.Prefix>
        {value === submittedValue ? refresh : update}
      </Button>
    </>
  );
};

export default React.memo(FilterFieldComponent);
