/** Calculates coverage for hosts and processes across all records fetched from Grail.
This includes the complete dataset and is not restricted to records within one year. */

import { Flex } from '@dynatrace/strato-components/layouts';
import { PathIcon } from '@dynatrace/strato-icons';
import { type ErrorResponse } from '@dynatrace-sdk/client-query';
import React, { useMemo } from 'react';
import { useIntl } from 'react-intl';
import { ErrorFallbackUIFetchingDQL } from '../../components/error-handling/ErrorBoundary';
import OsCoverageStats from './OsCoverageStats';
import ProcessCoverageStats from './ProcessCoverageStats';
import { PageTitlebar } from '../../components/titlebar/PageTitlebar';
import { useHostCoverageData, useProcessCoverageData } from '../../hooks/useProcessTech';
import { coverageTitle, subtitleText } from './messages';

const Coverage = () => {
  const intl = useIntl();

  const {
    data: hostData,
    isLoading: hostDataLoading,
    isError: isHostDataError,
    error: hostDataError,
  } = useHostCoverageData();

  const {
    data: processData,
    isLoading: processDataLoading,
    isError: isProcessDataError,
    error: processDataError,
  } = useProcessCoverageData();

  const hostRecords = useMemo(() => {
    return (hostData?.records ?? []).filter((record) => record !== null);
  }, [hostData?.records]);

  const processRecords = useMemo(() => {
    return (processData?.records ?? []).filter((record) => record !== null);
  }, [processData?.records]);

  return (
    <Flex flexDirection='column'>
      {/* Title bar */}
      <PageTitlebar
        title={intl.formatMessage(coverageTitle)}
        subtitle={subtitleText.defaultMessage}
        icon={<PathIcon data-testid='coverage-icon' />}
      />

      {/* Coverage Data */}
      <Flex
        flexWrap='wrap'
        gap={16}
        style={{
          justifyContent: 'space-between',
          padding: '20px',
        }}
      >
        <>
          {/* Host OS Coverage Section  */}
          {!isHostDataError && <OsCoverageStats isLoading={hostDataLoading} data={hostRecords} />}
          {isHostDataError ? <ErrorFallbackUIFetchingDQL error={hostDataError as ErrorResponse} /> : null}

          {/* Process Group Coverage Section */}
          {!isProcessDataError && <ProcessCoverageStats isLoading={processDataLoading} data={processRecords} />}
          {isProcessDataError ? <ErrorFallbackUIFetchingDQL error={processDataError as ErrorResponse} /> : null}
        </>
      </Flex>
    </Flex>
  );
};

export default Coverage;
