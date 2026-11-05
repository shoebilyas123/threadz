import { createBrowserRouter } from 'react-router';
import { WorkspacePlaceholder } from './workspace-placeholder';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <WorkspacePlaceholder />,
  },
]);
