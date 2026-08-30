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
  },

  /**
   * Set intent to auto-calculate when reaching the details page
   * @param {string} username 
   * @param {string} source - Where the calculation was triggered from (e.g., 'main' or 'details')
   */
  async setAutoCalculateIntent(username, source = 'main') {
    return new Promise((resolve) => {
      chrome.storage.local.set({ 
        lec_intent: username,
        lec_intent_source: source
      }, () => resolve());
    });
  },

  /**
   * Check if we should auto-calculate for the given username, then clear the intent
   * @param {string} username 
   * @returns {Object|null} - Returns { source } if intent matches, null otherwise
   */
  async checkAndClearIntent(username) {
    return new Promise((resolve) => {
      chrome.storage.local.get(['lec_intent', 'lec_intent_source'], (result) => {
        const intentMatch = result.lec_intent === username;
        if (intentMatch) {
          const source = result.lec_intent_source || 'main';
          chrome.storage.local.remove(['lec_intent', 'lec_intent_source'], () => resolve({ source }));
        } else {
          resolve(null);
        }
      });
    });
  }
};
