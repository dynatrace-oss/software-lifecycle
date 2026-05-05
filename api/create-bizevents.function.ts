import { stateClient } from '@dynatrace-sdk/client-state';
import { findBadHosts, findBadTechs } from './utils/find-bad-entities';
import { uploadBizEvents } from './utils/helpers';
import { type UploadResult } from './utils/types';

const BIZEVENTS_CUMULATIVE_KEY = 'bizevents-cumulative-state';

export default async function (): Promise<UploadResult[]> {
  // Fetch bad entities
  const badHosts = await findBadHosts();
  const badTechs = await findBadTechs();

  // Upload events
  const [hostsResult, techsResult] = await Promise.all([uploadBizEvents(badHosts), uploadBizEvents(badTechs)]);

  // Calculate total new events (only count successfully uploaded batches)
  let newEventsCount = 0;
  if (hostsResult.statusCode === 200) {
    newEventsCount += badHosts.length;
  }
  if (techsResult.statusCode === 200) {
    newEventsCount += badTechs.length;
  }

  if (newEventsCount > 0) {
    try {
      // Fetch current cumulative count
      let currentTotal = 0;
      try {
        const state = await stateClient.getAppState({ key: BIZEVENTS_CUMULATIVE_KEY });
        if (state.value) {
          currentTotal = parseInt(state.value, 10) || 0;
        }
      } catch {
        // Ignore errors (e.g. 404), treat as 0
      }

      // Update state with new total
      await stateClient.setAppState({
        key: BIZEVENTS_CUMULATIVE_KEY,
        body: { value: (currentTotal + newEventsCount).toString() },
      });
    } catch (e) {
      console.error('Failed to update cumulative bizevents state', { error: e });
    }
  }

  return [hostsResult, techsResult];
}
