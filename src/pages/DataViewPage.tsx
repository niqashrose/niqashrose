import { DataPlatformApp } from '../data-platform/DataPlatformApp';

export function DataViewPage() {
  return (
    <DataPlatformApp
      onBackToMainSite={() => {
        window.history.pushState({}, '', '/');
        window.dispatchEvent(new Event('twr:locationchange'));
      }}
    />
  );
}
