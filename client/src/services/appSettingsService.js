import api from './api';

/**
 * App Settings Service
 * Fetches app config/remote flags (enableAI, enableOCR, maintenanceMode) from the backend.
 */
const appSettingsService = {
  getSettings: async () => {
    try {
      const response = await api.get('/app/settings');
      return response.data;
    } catch (err) {
      console.warn('Failed to fetch remote app settings:', err);
      // Fail-safe defaults
      return {
        maintenanceMode: false,
        enableAI: true,
        enableOCR: true,
        supportEmail: '',
        privacyPolicyUrl: '',
        termsUrl: '',
        faqUrl: '',
      };
    }
  },
};

export default appSettingsService;
