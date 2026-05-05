import type { TechData } from './types';

export const saveLookupTable = async (
  eolTableData: Record<string, TechData>,
): Promise<{ status: number; message: string }> => {
  // See: https://developer.dynatrace.com/develop/data/store-static-data-in-grail/
  // Add lookup field as needed by the API. Example : { tech: "nodejs", cycle: "20", eol: "2026-04-30", lts: true },

  try {
    const lookupTable: (TechData & { tech: string })[] = Object.entries(eolTableData).map(([tech, value]) => ({
      tech,
      ...value,
    }));

    const eolBlob = new Blob([JSON.stringify(lookupTable)], { type: 'application/json' });
    const eolData = new File([eolBlob], 'eol-data.json', { type: 'application/json' });
    const request = {
      displayName: 'End-of-Life Lookup Table',
      lookupField: 'tech',
      filePath: '/lookups/eol-data',
      overwrite: true,
      skippedRecords: 0,
      autoFlatten: true,
      timezone: 'UTC',
      locale: 'en_US',
      description:
        'End-of-life data for all OS and PG technologies found in the environment, sourced from endoflife.date',
      parsePattern: 'JSON:tech',
    };

    const formData = new FormData();
    formData.append('request', JSON.stringify(request));
    formData.append('content', eolData);
    /**
     * Fetch does not throw or provide error details for 4xx/5xx responses.
     * Failure reasons (e.g. missing storage write permission) are returned in the
     * response body and must be parsed explicitly. In such cases, the API may return "not-requested" instead of a thrown error.
     * It Returns status code, status text(which in 500 case not present) and ok boolean.
     */
    const { status, statusText } = await fetch('/platform/storage/resource-store/v1/files/tabular/lookup:upload', {
      method: 'POST',
      body: formData,
    });

    if (status > 300) {
      throw new Error(`Error uploading lookup data: ${status} - ${statusText}`);
    }
    return { status: status, message: 'Lookup table uploaded successfully.' };
  } catch (err) {
    if (err instanceof Error) {
      return { status: 500, message: err.message };
    }
    return { status: 500, message: 'Unknown error occurred.' };
  }
};
