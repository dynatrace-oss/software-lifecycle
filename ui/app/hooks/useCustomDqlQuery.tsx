import { type ErrorResponse, queryExecutionClient, type QueryResult } from '@dynatrace-sdk/client-query';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';

interface CustomDqlHookProps {
  body: {
    query: string;
  };
  queryKeyValue: string;
  enabled?: boolean;
}

const refetchInterval = 4 * 60 * 60 * 1000; // 4 hours in ms

const fetchQueryData = async (query: string): Promise<QueryResult | undefined> => {
  // Added maxResultRecords to allow more records from the DQL call
  const res = await queryExecutionClient.queryExecute({ body: { query, maxResultRecords: 100000 } });
  if (!res.requestToken) {
    return Promise.reject(new Error('No request token received'));
  }
  if (res.requestToken) {
    let queryData: QueryResult | undefined;

    while (!queryData) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      const pollRes = await queryExecutionClient.queryPoll({
        requestToken: res.requestToken,
      });
      queryData = pollRes.result;
    }

    return queryData;
  }
};

const useCustomDqlQuery = ({
  body,
  queryKeyValue,
  enabled = true,
}: CustomDqlHookProps): UseQueryResult<QueryResult | undefined, ErrorResponse> => {
  return useQuery({
    queryKey: [queryKeyValue, body.query],
    queryFn: () => fetchQueryData(body.query),
    enabled,
    refetchInterval, // Refetch every 4 hours
    staleTime: refetchInterval, // Mark the data as stale after 4 minutes
    gcTime: refetchInterval * 2,
    retry: 1,
  });
};

export default useCustomDqlQuery;
