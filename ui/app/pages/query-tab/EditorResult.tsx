import { Skeleton } from '@dynatrace/strato-components/content';
import { Container, Flex } from '@dynatrace/strato-components/layouts';
import { type DataTableV2ColumnDef } from '@dynatrace/strato-components-preview/tables';
import { type ResultRecord } from '@dynatrace-sdk/client-query';
import React from 'react';
import { FormattedMessage } from 'react-intl';
import BaseDatatable from '../../components/data-table/BaseDatatable';
import { queryWithNoRecordsMessage } from './messages';
import type { QueryStatus } from './types';

export interface EditorResultProps {
  tableV2Columns: DataTableV2ColumnDef<ResultRecord>[];
  queryRecords: (ResultRecord | null)[];
  queryStatus: QueryStatus;
}

const QueryWithZeroRecords: React.FC = () => {
  return (
    <Container>
      <Flex>
        <FormattedMessage {...queryWithNoRecordsMessage} />
      </Flex>
    </Container>
  );
};

const EditorResult = ({ queryRecords, tableV2Columns, queryStatus }: EditorResultProps) => {
  return (
    <Flex flexItem padding={16}>
      {queryStatus === 'RUNNING' ? <Skeleton height={300} /> : null}

      {/* If Table is Suited, and Query Result is greater than 0 */}
      {queryStatus === 'SUCCEEDED' && queryRecords.length > 0 ? (
        <BaseDatatable<ResultRecord>
          columns={tableV2Columns}
          data={queryRecords.filter((r): r is ResultRecord => r !== null)}
          isLoading={false}
          displayLegend={false}
        />
      ) : null}

      {/* If Table is Not Suited, and Query is Success */}
      {queryStatus === 'SUCCEEDED' && queryRecords.length === 0 ? <QueryWithZeroRecords /> : null}
    </Flex>
  );
};

export default EditorResult;
