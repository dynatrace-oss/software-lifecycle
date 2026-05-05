import { effectivePermissionsClient } from "@dynatrace-sdk/client-platform-management-service";
import { useCallback, useEffect, useState } from "react";
import { giveMeaningFullErrorMessage } from "../utils/helpers";
import { type OAuthScope } from 'dt-app';

const GENERAL_APP_SCOPES = [
  // app state
  {
    name: 'state:app-states:read',
    comment: 'Allows reading app states',
  },
  {
    name: 'state:app-states:write',
    comment: 'Allows writing app states',
  },
];

const GRAIL_SCOPES = [
  {
    name: 'storage:entities:read',
    comment: 'Allows to read entities',
  },
  {
    name: 'storage:events:read',
    comment: 'Allows to read events for Hosts Tech Vulnerabilities',
  },
  {
    name: 'storage:events:write',
    comment: 'Allows to write events for Sending bizesvents to grail',
  },
  { name: 'storage:bizevents:read', comment: 'Allows the user to query records from the bizevents table' },
  { name: 'storage:buckets:read', comment: 'Allows the user to query records from Grail buckets' },
  {
    name: 'storage:files:read',
    comment: 'Allows reading the lookup table that stores EoL data for technologies and operating systems',
  },
  {
    name: 'storage:files:write',
    comment: 'Allows creating the lookup table for EoL data for technologies and operating systems',
  },
];

 const APP_SCOPES: OAuthScope[] = [...GENERAL_APP_SCOPES, ...GRAIL_SCOPES];


/**
 * This custom hook is used to check if the user has all required permissions
 * @returns Object containing permission check state and methods
 */
const useCheckPermissions = () => {
  const [missingPermissions, setMissingPermissions] = useState<string[]>([]);
  const [isCheckingPermissions, setIsCheckingPermissions] = useState(true);
  const [authError, setAuthError] = useState(false);
  /**
   * Checks all required permissions from APP_SCOPES
   * @returns Array of missing permission names

   * This function does NOT update React state directly.
   * It is kept pure so it can be reused safely from
   * effects and manual rechecks.
   */
  const checkPermissions = useCallback(async (): Promise<string[]> => {
    try {
      const permissionsToCheck = APP_SCOPES.map((scope) => ({
        permission: scope.name,
      }));

      const result =
        await effectivePermissionsClient.resolveEffectivePermissions({
          body: {
            permissions: permissionsToCheck,
          },
        });
      // Collect all permissions that were NOT granted
      return result
        .map((permissionResult, index) =>
          permissionResult.granted === "false" ? APP_SCOPES[index].name : null,
        )
        .filter(Boolean) as string[];
    } catch (error: unknown) {
      const message = giveMeaningFullErrorMessage(error);
      if (message.includes("Forbidden")) {
        setAuthError(true);
      }
      return [];
    }
  }, []);

  /**
   * Runs permission check when hook is first mounted.
   *
   * This effect is responsible for synchronizing React state with the external permission API.
   *
   * Keeping async logic directly inside the effect
   * avoids React warnings.
   */
  useEffect(() => {
    let isMounted = true;
    const runPermissionCheck = async () => {
      // Loading state
      setIsCheckingPermissions(true);
      // Fetch missing permissions
      const missing = await checkPermissions();
      // Prevent state updates if component unmounted
      if (!isMounted) return;
      // Update state with latest permission info
      setMissingPermissions(missing);
      setIsCheckingPermissions(false);
    };
    void runPermissionCheck();
    // Cleanup to avoid state updates on unmounted component
    return () => {
      isMounted = false;
    };
  }, [checkPermissions]);

  /**
   * Allows consumers of the hook to manually trigger
   * a permission recheck (for example on retry button).
   */
  const recheckPermissions = useCallback(async () => {
    setIsCheckingPermissions(true);
    const missing = await checkPermissions();
    setMissingPermissions(missing);
    setIsCheckingPermissions(false);
  }, [checkPermissions]);

  return {
    missingPermissions,
    isCheckingPermissions,
    authError,
    recheckPermissions,
    hasAllPermissions: missingPermissions.length === 0,
  };
};
export default useCheckPermissions;
