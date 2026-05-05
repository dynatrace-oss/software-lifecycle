import { businessEventsClient } from '@dynatrace-sdk/client-classic-environment-v2';
import { queryExecutionClient, type QueryResult } from '@dynatrace-sdk/client-query';
import * as CryptoJS from 'crypto-js';
import type { UploadResult, BizEvent, EntityData, EolStatus, CombinedEolStatus } from './types';

export const executeDQL = async (query: string): Promise<QueryResult> => {
  const result = await queryExecutionClient.queryExecute({
    body: {
      query,
      requestTimeoutMilliseconds: 5000,
    },
  });

  let queryData;

  if (result.requestToken) {
    // We have to poll periodically until the data is ready.
    while (!queryData) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      const poll = await queryExecutionClient.queryPoll({
        requestToken: result.requestToken,
      });
      queryData = poll.result;
    }
  } else {
    // The data is ready.
    queryData = result.result as QueryResult;
  }

  // eslint-disable-next-line @typescript-eslint/no-unsafe-return
  return queryData;
};

export const uploadBizEvents = async (bizEvents: BizEvent[]): Promise<UploadResult> => {
  try {
    await (businessEventsClient.ingest({
      body: bizEvents,
      type: 'application/cloudevent-batch+json',
    }) as Promise<unknown>);

    return {
      statusCode: 200,
      message: 'BizEvents ingested successfully.',
    };
  } catch (ex: unknown) {
    const eventType = bizEvents[0]?.type ?? 'unknown';
    const getMessage = (prefix: string, err: unknown): string => {
      if (err instanceof Error) return `${prefix}: ${err.message} (${eventType})`;
      return `${prefix}: ${JSON.stringify(err)} (${eventType})`;
    };

    if (ex instanceof Error) {
      return {
        statusCode: 502, // Internal Server Error, generic failure
        message: getMessage('Unknown error', ex),
      };
    }
    return {
      statusCode: 502, // Unknown Error
      message: getMessage('Failed to ingest event', ex),
    };
  }
};

/**
 * Compute the final combined status based on standard and extended support status.
 * Returns a unified status that represents the overall EOL situation.
 */
function getFinalStatus(status: EolStatus, extendedStatus: EolStatus): CombinedEolStatus {
  // If both are unknown, return unknown
  if (status === 'Unknown' && extendedStatus === 'Unknown') {
    return 'Unknown';
  }

  // If standard is OK, return OK (regardless of extended)
  if (status === 'OK') {
    return 'OK';
  }

  // Standard expired but extended is OK
  if (status === 'Expired' && extendedStatus === 'OK') {
    return 'OK (Ext. Support)';
  }

  // Standard expired and extended is expiring
  if (status === 'Expired' && extendedStatus === 'Expiring') {
    return 'Expiring (Ext. Support)';
  }

  // Standard expiring (extended doesn't matter here)
  if (status === 'Expiring') {
    return 'Expiring';
  }

  // Both expired or standard expired with unknown/expired extended
  if (status === 'Expired') {
    return 'Expired';
  }

  // Fallback to Unknown
  return 'Unknown';
}

export const isBadEntity = (entity: EntityData): boolean => {
  // ---- calculate days ----
  const numberOfDays = calculateNumberOfDays(entity.eolDate);
  const numberOfDaysExtendedSupport = entity.extendedSupportDate
    ? calculateNumberOfDays(entity.extendedSupportDate)
    : null;
  entity.numberOfDays = numberOfDays;
  entity.numberOfDaysExtendedSupport = numberOfDaysExtendedSupport;
  // ---- derive base statuses ----
  let status: EolStatus = 'Unknown';
  let extendedStatus: EolStatus = 'Unknown';
  // Standard EOL status
  if (numberOfDays !== null) {
    if (numberOfDays < 0) {
      status = 'Expired';
    } else if (numberOfDays <= 180) {
      status = 'Expiring';
    } else {
      status = 'OK';
    }
  }
  // Extended support status (only if date exists)
  if (entity.extendedSupportDate && numberOfDaysExtendedSupport !== null) {
    if (numberOfDaysExtendedSupport < 0) {
      extendedStatus = 'Expired';
    } else if (numberOfDaysExtendedSupport <= 180) {
      extendedStatus = 'Expiring';
    } else {
      extendedStatus = 'OK';
    }
  }
  // ---- assign back to entity (explicit side-effects) ----
  entity.status = status;
  entity.extendedStatus = extendedStatus;
  entity.finalStatus = getFinalStatus(status, extendedStatus);
  // ---- boolean decision (same intent as before) ----
  if (numberOfDays === null) return false;
  if (numberOfDays > 180) return false;
  return (
    entity.finalStatus === 'Expired' ||
    entity.finalStatus === 'Expiring' ||
    entity.finalStatus === 'Expiring (Ext. Support)'
  );
};

export const calculateNumberOfDays = (eolDate: string | Date | null | undefined): number | null => {
  // Handle null, undefined, empty string, or invalid values
  if (!eolDate || eolDate === '' || typeof eolDate === 'boolean') {
    return null;
  }

  // Handle string boolean values
  if (typeof eolDate === 'string' && (eolDate === 'false' || eolDate === 'true')) {
    return null;
  }

  const today = new Date();
  const eolDateConverted = new Date(eolDate);

  // Ensure eolDateConverted is a valid date
  if (isNaN(eolDateConverted.getTime())) {
    return null;
  }

  today.setHours(0, 0, 0, 0);
  eolDateConverted.setHours(0, 0, 0, 0);

  // Calculate the difference in time (in milliseconds)
  const diffInTime = eolDateConverted.getTime() - today.getTime();
  const diffInDays = diffInTime / (1000 * 3600 * 24);
  return Math.floor(diffInDays);
};

export const generateId = (
  entityId: string,
  entityName: string,
  technology: string | null,
  version: string | null,
): string => {
  const tech = technology ?? '';
  const vers = version ?? '';
  const fullString = entityId + entityName + tech + vers;
  // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
  const hash = CryptoJS.SHA256(fullString);

  // eslint-disable-next-line @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-member-access
  return hash.toString(CryptoJS.enc.Hex);
};

export const toStringOrDash = (value: unknown) => (value != null && value !== '' ? String(value) : '-');
