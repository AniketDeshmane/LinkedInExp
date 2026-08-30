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
    // Prevent Extension context invalidated errors if the extension was reloaded
    if (!chrome.runtime?.id) return;
    
    const key = `lec_exp_${username}`;
    return new Promise((resolve) => {
      try {
        chrome.storage.local.set({
          [key]: {
            ...data,
            timestamp: Date.now()
          }
        }, () => {
          if (chrome.runtime.lastError) {
            console.warn('[LEC Storage] Error saving:', chrome.runtime.lastError);
          }
          resolve();
        });
      } catch (e) {
        console.warn('[LEC Storage] Caught exception during save (likely context invalidated):', e);
        resolve();
      }
    });
  },

  /**
   * Retrieve cached experience data for a user
   * @param {string} username 
   * @returns {Object|null}
   */
  async getExperience(username) {
    if (!username) return null;
    // Prevent Extension context invalidated errors if the extension was reloaded
    if (!chrome.runtime?.id) return null;
    
    const key = `lec_exp_${username}`;
    return new Promise((resolve) => {
      try {
        chrome.storage.local.get([key], (result) => {
          if (chrome.runtime.lastError) {
            console.warn('[LEC Storage] Error getting:', chrome.runtime.lastError);
            resolve(null);
            return;
          }
          resolve(result ? result[key] || null : null);
        });
      } catch (e) {
        console.warn('[LEC Storage] Caught exception during get (likely context invalidated):', e);
        resolve(null);
      }
    });
  }
};
