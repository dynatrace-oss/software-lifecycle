import type { QueryStatus, RunQueryButtonStatus } from './types';

export const mapQueryStatus = (status: QueryStatus): RunQueryButtonStatus => {
  switch (status) {
    case 'NOT_STARTED':
      return 'idle';
    case 'RUNNING':
      return 'loading';
    case 'SUCCEEDED':
      return 'success';
    case 'RESULT_GONE':
    case 'CANCELLED':
    case 'FAILED':
      return 'error';
  }
};
