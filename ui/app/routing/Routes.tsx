import { createBrowserRouter } from 'react-router-dom';
import React from 'react';
import { type RouteObject } from 'react-router-dom';
import { App } from '../App';
import Coverage from '../pages/coverage/Coverage';
import EolData from '../pages/eol-data/EolData';
import HostList from '../pages/host-list/HostList';
import ProcessList from '../pages/process-list/ProcessList';
import QueryTab from '../pages/query-tab/QueryTab';

export const AppRoutes: RouteObject[] = [
  {
    element: <App />,
    path: '/',
    children: [
      {
        element: <Coverage />,
        path: '',
      },
      {
        element: <ProcessList />,
        path: '/process-versions',
      },
      {
        element: <HostList />,
        path: '/os-versions',
      },
      {
        element: <EolData />,
        path: '/eol-data',
      },
      {
        element: <QueryTab />,
        path: '/query',
      },
    ],
  },
];

export const router = createBrowserRouter(AppRoutes, { basename: '/ui' });
