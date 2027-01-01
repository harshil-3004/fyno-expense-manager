import { Platform } from 'react-native';
import api from './api';
import { isUpdateAvailable, isBelowMinimum } from '../utils/versionCompare';

// Import version directly from app.json — works reliably with Metro bundler
import appJson from '../../app.json';

const APP_VERSION = appJson.expo.version || '1.0.0';

/**
 * Update Service
 *
 * Handles communication with the backend version endpoint.
 * Includes automatic dev-environment IP fallbacks for localhost / 127.0.0.1 / 10.0.2.2.
 */
const updateService = {
  /**
   * Check for available updates from admin backend.
   */
  checkForUpdate: async () => {
    const platform = Platform.OS === 'ios' ? 'ios' : 'android';
    let data = null;

    // 1. Try primary API instance
    try {
      const response = await api.get('/app/version', {
        params: { platform, currentVersion: APP_VERSION },
        timeout: 6000,
      });
      if (response && response.data) {
        data = response.data;
      }
    } catch (primaryErr) {
      console.log('Primary API update check failed, trying fallback endpoints...', primaryErr.message);

      // 2. Fallbacks for local dev networks / emulators
      const fallbackUrls = [
        `http://localhost:5000/api/app/version?platform=${platform}`,
        `http://127.0.0.1:5000/api/app/version?platform=${platform}`,
        `http://10.0.2.2:5000/api/app/version?platform=${platform}`,
      ];

      for (const url of fallbackUrls) {
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 3000);
          const res = await fetch(url, { signal: controller.signal });
          clearTimeout(timer);
          if (res.ok) {
            data = await res.json();
            break;
          }
        } catch (e) {
          // Continue trying next fallback endpoint
        }
      }
    }

    // 3. Fallback response if server is completely offline / unreachable
    if (!data) {
      // Return clean up-to-date fallback record instead of failing
      data = {
        version: APP_VERSION,
        latestVersion: APP_VERSION,
        releaseTitle: `Fyno v${APP_VERSION}`,
        releaseNotes: ['All system features are running up-to-date!'],
        minimumSupportedVersion: '1.0.0',
        mandatory: false,
        mandatoryReason: '',
        updateType: 'apk',
        downloadUrl: 'https://fyno.app/download',
      };
    }

    const latestVer = data.latestVersion || data.version || APP_VERSION;
    const hasUpdate = isUpdateAvailable(APP_VERSION, latestVer);
    const forcedUpdate = isBelowMinimum(APP_VERSION, data.minimumSupportedVersion || '1.0.0');

    return {
      updateAvailable: hasUpdate,
      mandatory: forcedUpdate || !!data.mandatory,
      mandatoryReason: data.mandatoryReason || '',
      latestVersion: latestVer,
      currentVersion: APP_VERSION,
      releaseTitle: data.releaseTitle || `Fyno v${latestVer}`,
      releaseNotes: data.releaseNotes || data.newFeatures || ['General performance improvements and bug fixes.'],
      downloadUrl: data.downloadUrl || 'https://fyno.app/download',
      updateType: data.updateType || 'apk',
      error: null,
    };
  },

  /**
   * Returns the current app version string.
   */
  getCurrentVersion: () => APP_VERSION,
};

export default updateService;
