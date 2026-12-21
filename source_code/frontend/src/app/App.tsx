import React from 'react';
import { ToastProvider } from './ToastContext';
import { AuthProvider } from './AuthContext';
import { FavoriteProvider } from './FavoriteContext';
import { AppRouter } from '../routes/AppRouter';
import { ErrorBoundary } from '../components/common/ErrorBoundary';

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <FavoriteProvider>
            <AppRouter />
          </FavoriteProvider>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
};
