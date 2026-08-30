/**
 * storage.js
 * Handles saving and retrieving experience data using chrome.storage.local
 */

window.LecStorage = {
  /**
   * Save calculated experience data for a user
   * @param {string} username 
   * @param {Object} data 
   */
  async saveExperience(username, data) {
    if (!username) return;
    const key = `lec_exp_${username}`;
    return new Promise((resolve) => {
      chrome.storage.local.set({
        [key]: {
          ...data,
          timestamp: Date.now()
        }
      }, () => resolve());
    });
  },

  /**
   * Retrieve cached experience data for a user
   * @param {string} username 
   * @returns {Object|null}
   */
  async getExperience(username) {
    if (!username) return null;
    const key = `lec_exp_${username}`;
    return new Promise((resolve) => {
      chrome.storage.local.get([key], (result) => {
        resolve(result[key] || null);
      });
    });
  }
};
