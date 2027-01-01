/**
 * Compares two semantic version strings (e.g. "1.2.3" vs "1.2.10").
 *
 * @param {string} v1 - First version string
 * @param {string} v2 - Second version string
 * @returns {number} -1 if v1 < v2, 0 if equal, 1 if v1 > v2
 *
 * @example
 * compareVersions('1.0.10', '1.0.9');  // 1
 * compareVersions('1.1.0', '1.1.0');   // 0
 * compareVersions('1.0.0', '2.0.0');   // -1
 */
export const compareVersions = (v1, v2) => {
  const parts1 = v1.split('.').map(Number);
  const parts2 = v2.split('.').map(Number);

  const maxLen = Math.max(parts1.length, parts2.length);

  for (let i = 0; i < maxLen; i++) {
    const num1 = parts1[i] || 0;
    const num2 = parts2[i] || 0;

    if (num1 > num2) return 1;
    if (num1 < num2) return -1;
  }

  return 0;
};

/**
 * Checks if a version is below the minimum supported version.
 *
 * @param {string} currentVersion
 * @param {string} minimumVersion
 * @returns {boolean} true if the current version is below the minimum
 */
export const isBelowMinimum = (currentVersion, minimumVersion) => {
  return compareVersions(currentVersion, minimumVersion) < 0;
};

/**
 * Checks if an update is available.
 *
 * @param {string} currentVersion
 * @param {string} latestVersion
 * @returns {boolean} true if a newer version exists
 */
export const isUpdateAvailable = (currentVersion, latestVersion) => {
  return compareVersions(currentVersion, latestVersion) < 0;
};
