import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import { installSessionFetchInterceptor } from '../lib/sessionAuth';
import { DeepMapApp } from './DeepMapApp';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { ThemeProvider } from '../context/ThemeProvider';
import { GlobalThemeBackdrop } from '../components/theme/GlobalThemeBackdrop';
import { ThemeStudio } from '../components/theme/ThemeStudio';
import { ThemeFloatingStatus } from '../components/theme/ThemePreview';

installSessionFetchInterceptor();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary fallbackTitle="DeepMap Workspace Error">
      <ThemeProvider>
        <GlobalThemeBackdrop />
        <DeepMapApp standalone={true} />
        <ThemeStudio />
        <ThemeFloatingStatus />
      </ThemeProvider>
    </ErrorBoundary>
  </StrictMode>,
);
