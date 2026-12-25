import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ANDROID_APK_URL,
  isValidApkAppId,
  resolveApkDownloadTarget,
  validateExternalHttpsApkUrl,
} from './apkDownload';

test('validateExternalHttpsApkUrl accepts permanent external HTTPS release URLs', () => {
  const urls = [
    'https://github.com/tradewithrose/app/releases/download/v1.0.0/app-release.apk',
    'https://storage.googleapis.com/trade-with-rose-releases/app-release.apk',
    'https://pub-123456.r2.dev/android/app-release.apk',
    'https://firebasestorage.googleapis.com/v0/b/my-app.appspot.com/o/app-release.apk?alt=media',
  ];

  for (const url of urls) {
    const result = validateExternalHttpsApkUrl(url);
    assert.equal(result.valid, true, `Expected valid HTTPS URL: ${url}`);
    assert.equal(result.url, url);
  }
});

test('validateExternalHttpsApkUrl rejects temporary local Cloud Run storage, HTTP, unsafe schemes, and private hosts', () => {
  const rejected = [
    '',
    '/uploads/12345-app-release.apk',
    './uploads/app-release.apk',
    'http://github.com/tradewithrose/app/releases/download/v1.0.0/app-release.apk',
    'javascript:alert(1)',
    'data:application/vnd.android.package-archive;base64,AAAA',
    'file:///tmp/app-release.apk',
    'https://localhost/app-release.apk',
    'https://127.0.0.1/app-release.apk',
    'https://169.254.169.254/latest/meta-data/',
    'https://10.0.0.5/app-release.apk',
    'https://192.168.1.10/app-release.apk',
    'https://user:pass@example.com/app-release.apk',
  ];

  for (const bad of rejected) {
    const result = validateExternalHttpsApkUrl(bad);
    assert.equal(result.valid, false, `Expected URL to be rejected: ${bad}`);
  }
});

test('resolveApkDownloadTarget returns unconfigured status when no external HTTPS URL is set', () => {
  const resolved = resolveApkDownloadTarget('android', { env: {}, snapshotApps: {} });
  assert.equal(resolved.configured, false);
  assert.equal(resolved.ready, false);
  assert.equal(resolved.url, null);
  assert.equal(resolved.source, 'none');
  assert.equal(resolved.filename, 'app-release.apk');
  assert.match(resolved.error || '', /not been uploaded yet/i);
});

test('resolveApkDownloadTarget resolves permanent ANDROID_APK_URL from env for android and signals', () => {
  const permanentUrl = 'https://github.com/rose/mobile/releases/download/v1.0.0/app-release.apk';
  const env = {
    ANDROID_APK_URL: permanentUrl,
    ANDROID_APK_SIZE: '17 MB',
    ANDROID_APK_VERSION: '1.0.0',
  };

  const androidTarget = resolveApkDownloadTarget('android', { env, snapshotApps: {} });
  assert.equal(androidTarget.ready, true);
  assert.equal(androidTarget.source, 'env');
  assert.equal(androidTarget.url, permanentUrl);
  assert.equal(androidTarget.fileSize, '17 MB');
  assert.equal(androidTarget.version, '1.0.0');

  const signalsTarget = resolveApkDownloadTarget('signals', { env, snapshotApps: {} });
  assert.equal(signalsTarget.ready, true);
  assert.equal(signalsTarget.source, 'env');
  assert.equal(signalsTarget.url, permanentUrl);
});

test('resolveApkDownloadTarget rejects temporary /uploads/ paths even when present in CMS snapshot', () => {
  const resolved = resolveApkDownloadTarget('signals', {
    env: {},
    snapshotApps: {
      signals: {
        apkUrl: '/uploads/temp-app-release.apk',
        apkFilename: 'app-release.apk',
        enabled: true,
        comingSoon: false,
      },
    },
  });

  assert.equal(resolved.ready, false);
  assert.equal(resolved.url, null);
  assert.match(resolved.error || '', /local storage/i);
});

test('resolveApkDownloadTarget accepts enabled external HTTPS URL from CMS when env is unset', () => {
  const cmsUrl = 'https://storage.googleapis.com/tradewithrose-apk/app-release.apk';
  const resolved = resolveApkDownloadTarget('android', {
    env: {},
    snapshotApps: {
      signals: {
        apkUrl: cmsUrl,
        apkFilename: 'app-release.apk',
        apkFileSize: '17 MB',
        enabled: true,
        comingSoon: false,
      },
    },
  });

  assert.equal(resolved.ready, true);
  assert.equal(resolved.source, 'cms');
  assert.equal(resolved.url, cmsUrl);
  assert.equal(resolved.fileSize, '17 MB');
});

test('isValidApkAppId allows all registered ecosystem app IDs only', () => {
  assert.equal(isValidApkAppId('android'), true);
  assert.equal(isValidApkAppId('signals'), true);
  assert.equal(isValidApkAppId('trading-bot'), true);
  assert.equal(isValidApkAppId('academy'), true);
  assert.equal(isValidApkAppId('rose-ai-studio'), true);
  assert.equal(isValidApkAppId('rose-ai-business'), true);
  assert.equal(isValidApkAppId('status'), false);
  assert.equal(isValidApkAppId('../etc/passwd'), false);
});

test('resolveApkDownloadTarget supports rose-ai-studio and rose-ai-business Coming Soon vs CMS HTTPS URL', () => {
  const studioComingSoon = resolveApkDownloadTarget('rose-ai-studio', {
    env: {},
    snapshotApps: {
      'rose-ai-studio': {
        apkUrl: 'https://storage.googleapis.com/tradewithrose-apk/rose-ai-studio.apk',
        enabled: true,
        comingSoon: true,
      },
    },
  });
  assert.equal(studioComingSoon.ready, false);
  assert.equal(studioComingSoon.url, null);
  assert.equal(studioComingSoon.filename, 'rose-ai-studio.apk');

  const studioReady = resolveApkDownloadTarget('rose-ai-studio', {
    env: {},
    snapshotApps: {
      'rose-ai-studio': {
        apkUrl: 'https://storage.googleapis.com/tradewithrose-apk/rose-ai-studio.apk',
        apkFileSize: '42 MB',
        version: '1.1.0',
        enabled: true,
        comingSoon: false,
      },
    },
  });
  assert.equal(studioReady.ready, true);
  assert.equal(studioReady.source, 'cms');
  assert.equal(studioReady.fileSize, '42 MB');
  assert.equal(studioReady.version, '1.1.0');

  const businessReady = resolveApkDownloadTarget('rose-ai-business', {
    env: {
      ROSE_AI_BUSINESS_APK_URL:
        'https://github.com/tradewithrose/releases/download/v1.0.0/rose-ai-business-manager.apk',
    },
    snapshotApps: {},
  });
  assert.equal(businessReady.ready, true);
  assert.equal(businessReady.source, 'env');
  assert.equal(businessReady.filename, 'rose-ai-business-manager.apk');
});

test('DEFAULT_ANDROID_APK_URL is a valid permanent GitHub release HTTPS URL for android and signals', () => {
  const expected =
    'https://github.com/niqashrose/rose-ai-signal/releases/download/v1.0.0/app-release.apk';
  assert.equal(DEFAULT_ANDROID_APK_URL, expected);

  const check = validateExternalHttpsApkUrl(DEFAULT_ANDROID_APK_URL);
  assert.equal(check.valid, true);
  assert.equal(check.url, expected);

  const env = {
    ANDROID_APK_URL: DEFAULT_ANDROID_APK_URL,
    SIGNALS_APK_URL: DEFAULT_ANDROID_APK_URL,
    ACADEMY_APK_URL: DEFAULT_ANDROID_APK_URL,
  };
  const androidTarget = resolveApkDownloadTarget('android', { env, snapshotApps: {} });
  assert.equal(androidTarget.ready, true);
  assert.equal(androidTarget.url, expected);
  assert.equal(androidTarget.source, 'env');

  const signalsTarget = resolveApkDownloadTarget('signals', { env, snapshotApps: {} });
  assert.equal(signalsTarget.ready, true);
  assert.equal(signalsTarget.url, expected);
  assert.equal(signalsTarget.source, 'env');

  const academyTarget = resolveApkDownloadTarget('academy', { env, snapshotApps: {} });
  assert.equal(academyTarget.ready, true);
  assert.equal(academyTarget.url, expected);
  assert.equal(academyTarget.source, 'env');
});
