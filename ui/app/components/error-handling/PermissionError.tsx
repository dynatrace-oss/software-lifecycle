import { Flex } from '@dynatrace/strato-components/layouts';
import { Paragraph, List, Text } from '@dynatrace/strato-components/typography';
import { MessageContainer } from '@dynatrace/strato-components-preview/content';
import React from 'react';
import { FormattedMessage } from 'react-intl';
import {
  missingPermissionsTitleMessage,
  missingPermissionsDescriptionMessage,
  missingPermissionsContactMessage,
} from './messages';

interface PermissionErrorProps {
  missingPermissions: string[];
}

export const PermissionError = ({ missingPermissions }: PermissionErrorProps) => {
  return (
    <MessageContainer variant='critical'>
      <MessageContainer.Title>
        <FormattedMessage {...missingPermissionsTitleMessage} />
      </MessageContainer.Title>
      <MessageContainer.Description>
        <Flex flexDirection='column' gap={24}>
          <Paragraph>
            <FormattedMessage {...missingPermissionsDescriptionMessage} />
          </Paragraph>
          <List>
            {missingPermissions.map((permission) => (
              <Text key={permission}>{permission}</Text>
            ))}
          </List>
          <Paragraph>
            <FormattedMessage {...missingPermissionsContactMessage} />
          </Paragraph>
        </Flex>
      </MessageContainer.Description>
    </MessageContainer>
  );
};
