import { useMemo } from 'react';
import {
  GET_HOST_COVERAGE_DATA,
  GET_HOST_DATA_BIZEVENTS,
  GET_PROCESS_COVERAGE_DATA,
  GET_PROCESS_GROUP_DATA_BIZEVENTS,
} from '../queries/queries';
import useCustomDqlQuery from './useCustomDqlQuery';

export const useProcessTech = () => {
  // Call useDql to fetch data
  const {
    data,
    isLoading,
    isError: error,
  } = useCustomDqlQuery({
    body: { query: GET_PROCESS_GROUP_DATA_BIZEVENTS },
    queryKeyValue: 'process-list-data',
  });

  // Memoize the data to avoid unnecessary re-calculations
  const processedData = useMemo(() => data, [data]);

  // Return the processed data along with loading and error states
  return { data: processedData, isLoading, error };
};

export const useHostTech = () => {
  const {
    data,
    isLoading,
    isError: error,
  } = useCustomDqlQuery({
    body: { query: GET_HOST_DATA_BIZEVENTS },
    queryKeyValue: 'os-versions-data',
  });

  const processedData = useMemo(() => data, [data]);
  return { data: processedData, isLoading, error };
};

export const useHostCoverageData = () => {
  const { data, isLoading, isError, error } = useCustomDqlQuery({
    body: { query: GET_HOST_COVERAGE_DATA },
    queryKeyValue: 'host-coverage',
  });

  const processedData = useMemo(() => data, [data]);
  return { data: processedData, isLoading, isError, error };
};

export const useProcessCoverageData = () => {
  const { data, isLoading, isError, error } = useCustomDqlQuery({
    body: { query: GET_PROCESS_COVERAGE_DATA },
    queryKeyValue: 'process-coverage',
  });

  const processedData = useMemo(() => data, [data]);
  return { data: processedData, isLoading, isError, error };
};
