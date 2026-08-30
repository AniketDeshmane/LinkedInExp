(function() {
  'use strict';
  
  const LOG_PREFIX = '[LEC]';
  let currentUsername = null;

  function log(...args) {
    console.log(LOG_PREFIX, ...args);
  }
  
  function getUsernameFromUrl(url) {
    try {
      const urlObj = new URL(url);
      const parts = urlObj.pathname.split('/').filter(p => p.length > 0);
      if (parts[0] === 'in' && parts.length > 1) {
        return parts[1];
      }
    } catch (e) {}
    return null;
  }

  let injectionInterval = null;
  let currentStorageListener = null;

  async function handleMainProfilePage(username) {
    log('On main profile page for:', username);
    
    // Check if we have cached data
    let cachedData = await LecStorage.getExperience(username);
    
    // Listen for storage changes to instantly update UI after a background calculation
    try {
      if (currentStorageListener) {
        chrome.storage.onChanged.removeListener(currentStorageListener);
      }
      
      currentStorageListener = (changes, namespace) => {
        if (namespace === 'local' && changes[`lec_exp_${username}`]) {
          cachedData = changes[`lec_exp_${username}`].newValue;
          log('Cache dynamically updated from background fetch!', cachedData);
          UiRenderer.setupDropdownObserver(username, !!cachedData);
        }
      };
      if (chrome.runtime?.id) {
        chrome.storage.onChanged.addListener(currentStorageListener);
      }
    } catch (e) {
      log('Storage listener error:', e);
    }
    
    // Set up observer to inject into the "More" 3-dot dropdown when it opens
    UiRenderer.setupDropdownObserver(username, !!cachedData);
    
    // Attempt injection persistently because LinkedIn lazy-loads the DOM
    if (injectionInterval) clearInterval(injectionInterval);
    
    injectionInterval = setInterval(() => {
      // Don't error out if context is invalidated
      if (!chrome.runtime?.id) {
        clearInterval(injectionInterval);
        return;
      }
      
      let injected = false;
      if (cachedData) {
        const injectedExp = UiRenderer.injectCachedExperience(username, cachedData);
        const injectedTopCard = UiRenderer.injectTopCardExperience(username, cachedData);
        injected = injectedExp || injectedTopCard;
      } else {
        injected = UiRenderer.injectCalculateButton(username);
      }
    }, 1000);
  }

  async function handleDetailsPage(username) {
    log('On details page for:', username);
    
    // 1. First, setup a UI rendering loop for the details page
    let cachedData = await LecStorage.getExperience(username);
    
    try {
      if (currentStorageListener) {
        chrome.storage.onChanged.removeListener(currentStorageListener);
      }
      
      currentStorageListener = (changes, namespace) => {
        if (namespace === 'local' && changes[`lec_exp_${username}`]) {
          cachedData = changes[`lec_exp_${username}`].newValue;
          log('Cache dynamically updated from background fetch on details page!');
        }
      };
      if (chrome.runtime?.id) {
        chrome.storage.onChanged.addListener(currentStorageListener);
      }
    } catch (e) {
      log('Storage listener error:', e);
    }
    
    const renderUi = () => {
      if (cachedData) {
        UiRenderer.injectCachedExperience(username, cachedData);
      } else {
        UiRenderer.injectCalculateButton(username);
      }
    };
    
    // Initial render
    renderUi();
    
    // Setup interval to keep UI alive (React might overwrite it)
    if (injectionInterval) clearInterval(injectionInterval);
    injectionInterval = setInterval(() => {
      // Don't error out if context is invalidated
      if (!chrome.runtime?.id) {
        clearInterval(injectionInterval);
        return;
      }
      
      if (!document.querySelector(`[data-username="${username}"]`)) {
        renderUi();
      }
    }, 1000);
  }

  async function onUrlChanged() {
    const url = window.location.href;
    const username = getUsernameFromUrl(url);
    
    if (!username) return;
    
    // Don't re-run for identical URL hashes
    if (currentUsername === username && url.includes('#')) return;
    currentUsername = username;
    
    if (url.includes('/details/experience')) {
      if (injectionInterval) clearInterval(injectionInterval);
      handleDetailsPage(username);
    } else {
      handleMainProfilePage(username);
    }
  }

  // Initialize
  log('LinkedIn Experience Calculator v2.0 loaded');
  
  let lastUrl = window.location.href;
  setInterval(() => {
    if (window.location.href !== lastUrl) {
      lastUrl = window.location.href;
      onUrlChanged();
    }
  }, 500);
  
  // Trigger on initial load
  onUrlChanged();
})();
