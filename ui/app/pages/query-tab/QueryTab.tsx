import { Flex } from '@dynatrace/strato-components/layouts';
import { type QueryResult } from '@dynatrace-sdk/client-query';
import { useDql } from '@dynatrace-sdk/react-hooks';
import React, { useMemo, useState } from 'react';
import { showErrorToast } from '../../components/toasts/CustomToasts';
import { GET_BUSINESS_EVENTS_INITIAL_QUERY, GET_BUSINESS_EVENTS_WITH_TIMEFRAME } from '../../queries/queries';
import { extractColumnsAndTableDataFroDataTableV2 } from '../../utils/helpers';
import Editor from './Editor';
import EditorResult from './EditorResult';

const QueryTab = () => {
  const [tempQueryString, setTempQueryString] = useState(GET_BUSINESS_EVENTS_WITH_TIMEFRAME);
  const [queryString, setQueryString] = useState(GET_BUSINESS_EVENTS_WITH_TIMEFRAME);

  const {
    cancel: cancelQueryCall,
    refetch: refetchQuery,
    data: bizEventsQueryResult,
    isLoading: isQueryLoading,
    state: queryStatus,
    error: errorDetails,
  } = useDql({ query: queryString });

  const { columnsV2 } = useMemo(
    () => extractColumnsAndTableDataFroDataTableV2(bizEventsQueryResult as QueryResult),
    [bizEventsQueryResult],
  );

  const handleTempQueryStringUpdate = (val: string) => setTempQueryString(val);

  const onClickQuery = () => {
    if (isQueryLoading) {
      void cancelQueryCall();
    }

    if (tempQueryString.includes(GET_BUSINESS_EVENTS_INITIAL_QUERY)) {
      if (tempQueryString !== queryString) {
        setQueryString(tempQueryString);
        void refetchQuery();
      }
    } else {
      showErrorToast({ title: `Error!`, message: `Cannot Query Other than BizEvents!` });
    }
  };

  return (
    <Flex width='100%' flexDirection='column' justifyContent='center' gap={16}>
      <Editor
        queryString={queryString}
        queryStatus={queryStatus}
        handleTempQueryStringUpdate={handleTempQueryStringUpdate}
        onClickQuery={onClickQuery}
        queryErrorDetails={errorDetails as Error}
      />

      <EditorResult
        tableV2Columns={columnsV2}
        queryRecords={bizEventsQueryResult?.records ?? []}
        queryStatus={queryStatus}
      />
    </Flex>
  );
};

export default QueryTab;
