import { Page } from '@dynatrace/strato-components-preview/layouts';
import { ToastContainer } from '@dynatrace/strato-components-preview/notifications';
import React from 'react';
import { Outlet } from 'react-router-dom';
import AppHeader from './components/app-header/AppHeader';
import { PermissionError } from './components/error-handling/PermissionError';
import { EOLProvider } from './context/EOLContext';
import useCheckPermissions from './hooks/useCheckPermissions';

export const App = () => {
  const { isCheckingPermissions, missingPermissions } = useCheckPermissions();

  // block app until permissions are known
  if (isCheckingPermissions) {
    return null;
  }

  // Permissions missing error message
  const hasPermissionError = missingPermissions.length > 0;
  if (hasPermissionError) {
    return <PermissionError missingPermissions={missingPermissions} />;
  }

  return (
    <EOLProvider>
      <Page>
        <Page.Header>
          <AppHeader />
        </Page.Header>
        <Page.Main style={{ overflow: 'hidden' }}>
          <Outlet />
          <ToastContainer />
        </Page.Main>
      </Page>
    </EOLProvider>
  );
};
