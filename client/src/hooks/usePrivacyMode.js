import { usePrivacyMode } from '../context/PrivacyContext';

/**
 * Reusable hook to access global privacy mode state and controls.
 *
 * @returns {Object} result
 * @returns {boolean} result.hideAmounts - Whether financial amounts are masked
 * @returns {Function} result.togglePrivacyMode - Function to toggle visibility
 */
export { usePrivacyMode };
export default usePrivacyMode;
