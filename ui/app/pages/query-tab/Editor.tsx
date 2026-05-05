import { Flex } from '@dynatrace/strato-components/layouts';
import { Paragraph } from '@dynatrace/strato-components/typography';
import { RunQueryButton } from '@dynatrace/strato-components-preview/buttons';
import { DQLEditor } from '@dynatrace/strato-components-preview/editors';
import * as Colors from '@dynatrace/strato-design-tokens/colors';
import { CriticalIcon } from '@dynatrace/strato-icons';
import React from 'react';
import { mapQueryStatus } from './constants';
import type { QueryStatus } from './types';

interface EditorProps {
  onClickQuery: VoidFunction;
  queryString: string;
  handleTempQueryStringUpdate: (val: string) => void;
  queryErrorDetails: Error | undefined;
  queryStatus: QueryStatus;
}

const Editor: React.FC<EditorProps> = ({
  onClickQuery,
  queryErrorDetails,
  queryString,
  queryStatus,
  handleTempQueryStringUpdate,
}) => {
  return (
    <Flex flexItem padding={16}>
      <Flex flexDirection='row'>
        {/*  DQL Editor with queryString i.e, main State is passed. OnChange is handled and updated to temp state */}
        <DQLEditor value={queryString} onChange={handleTempQueryStringUpdate} />

        <Flex justifyContent='flex-end'>
          {/* Run Button to re-fetch the query */}
          <RunQueryButton
            onClick={onClickQuery}
            queryState={mapQueryStatus(queryStatus)}
            style={{ width: 'max-content' }}
          />
        </Flex>
      </Flex>

      {/* Display error messages, when query throws error */}
      {queryStatus === 'FAILED' && (
        <Flex alignItems='center' style={{ color: Colors.default.Text.Critical.Default }}>
          <CriticalIcon />
          <Paragraph>{queryErrorDetails?.message}</Paragraph>
        </Flex>
      )}
    </Flex>
  );
};

export default Editor;
