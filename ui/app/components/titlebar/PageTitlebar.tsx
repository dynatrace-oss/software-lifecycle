import { Button } from '@dynatrace/strato-components/buttons';
import { ProgressBar } from '@dynatrace/strato-components/content';
import { Container, Flex } from '@dynatrace/strato-components/layouts';
import { TitleBar } from '@dynatrace/strato-components-preview/layouts';
import { RefreshIcon, DownloadIcon } from '@dynatrace/strato-icons';
import React, { useEffect, useState, type ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { useEOL } from '../../context/EOLContext';

interface PageTitlebarProps {
  title: string;
  subtitle: string;
  icon: ReactNode;
  processIsLoading?: boolean;
}

export const PageTitlebar: React.FC<PageTitlebarProps> = ({
  title,
  subtitle,
  icon,
  processIsLoading,
}: PageTitlebarProps) => {
  const intl = useIntl();

  const { isLoading, functionLoading, isError, generateEOLRecords } = useEOL();

  const [value, setValue] = useState(0);

  useEffect(() => {
    let progressInterval: ReturnType<typeof setInterval> | undefined;
    let completeTimeout: ReturnType<typeof setTimeout> | undefined;
    let resetTimeout: ReturnType<typeof setTimeout> | undefined;
    if (functionLoading) {
      progressInterval = setInterval(() => {
        setValue((prev) => {
          if (prev >= 80) return 80;
          return prev + 4;
        });
      }, 400);
    } else {
      completeTimeout = setTimeout(() => {
        setValue(100);
        resetTimeout = setTimeout(() => {
          setValue(0);
        }, 3000);
      }, 0);
    }
    return () => {
      if (progressInterval) clearInterval(progressInterval);
      if (completeTimeout) clearTimeout(completeTimeout);
      if (resetTimeout) clearTimeout(resetTimeout);
    };
  }, [functionLoading]);

  const refresh = intl.formatMessage({ id: 'rGrpPE/eSKbAiHPw', defaultMessage: 'Refresh EoL Data' });
  const loadingRefresh = intl.formatMessage({ id: 'W3vbYf28SNV7n0PQ', defaultMessage: 'Refreshing...' });
  const progressBarUpdatingLabel = intl.formatMessage({ id: 'dZM3JEUjtF6AwGhU', defaultMessage: 'Updating EoL Data' });
  const progressBarUpdatedLabel = intl.formatMessage({ id: 'G7i4CxGU2CtIE7/p', defaultMessage: 'Updated EoL Data' });

  return (
    <>
      <TitleBar>
        <TitleBar.Prefix>
          <Container as={Flex}>{icon}</Container>
        </TitleBar.Prefix>
        <TitleBar.Title>{title}</TitleBar.Title>
        <TitleBar.Subtitle>{subtitle}</TitleBar.Subtitle>
        <TitleBar.Suffix style={{ width: 'fit-content' }}>
          {/* Refresh EoL Data Button */}
          <Button
            width='100%'
            color={isError ? 'critical' : 'primary'}
            variant='emphasized'
            disabled={processIsLoading || isLoading}
            onClick={() => {
              void generateEOLRecords();
            }}
          >
            <Button.Prefix>
              <RefreshIcon />
            </Button.Prefix>
            {functionLoading ? loadingRefresh : refresh}
          </Button>
        </TitleBar.Suffix>
      </TitleBar>

      {/* Progress bar */}
      {functionLoading ? (
        <ProgressBar value={value} min={0} max={100}>
          <ProgressBar.Label>{value < 100 ? progressBarUpdatingLabel : progressBarUpdatedLabel}</ProgressBar.Label>
          <ProgressBar.Icon>
            <DownloadIcon />
          </ProgressBar.Icon>
        </ProgressBar>
      ) : null}
    </>
  );
};
