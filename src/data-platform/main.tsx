import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import { installSessionFetchInterceptor } from '../lib/sessionAuth';
import { DataPlatformApp } from './DataPlatformApp';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { ThemeProvider } from '../context/ThemeProvider';
import { GlobalThemeBackdrop } from '../components/theme/GlobalThemeBackdrop';
import { ThemeStudio } from '../components/theme/ThemeStudio';
import { ThemeFloatingStatus } from '../components/theme/ThemePreview';

installSessionFetchInterceptor();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary fallbackTitle="Data Intelligence Workspace Error">
      <ThemeProvider>
        <GlobalThemeBackdrop />
        <DataPlatformApp standalone={true} />
        <ThemeStudio />
        <ThemeFloatingStatus />
      </ThemeProvider>
    </ErrorBoundary>
  </StrictMode>,
);
