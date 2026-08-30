(function() {
  'use strict';

  function debounce(func, wait) {
    let timeout;
    return function(...args) {
      const context = this;
      clearTimeout(timeout);
      timeout = setTimeout(() => func.apply(context, args), wait);
    };
  }

  const LOG_PREFIX = '[LEC Observer]';

  window.Observer = {
    watchUrlChanges(callback) {
      console.debug(LOG_PREFIX, 'Setting up URL watcher');
      const originalPushState = history.pushState.bind(history);
      history.pushState = function(...args) {
        originalPushState(...args);
        callback(window.location.href);
      };

      const originalReplaceState = history.replaceState.bind(history);
      history.replaceState = function(...args) {
        originalReplaceState(...args);
        callback(window.location.href);
      };

      const popstateHandler = () => {
        callback(window.location.href);
      };

      window.addEventListener('popstate', popstateHandler);

      return () => {
        history.pushState = originalPushState;
        history.replaceState = originalReplaceState;
        window.removeEventListener('popstate', popstateHandler);
      };
    },

    waitForExperienceSection(timeout = 10000) {
      return new Promise((resolve) => {
        if (!window.DomScraper) {
          console.debug(LOG_PREFIX, 'DomScraper not available');
          return resolve(null);
        }

        const existingResult = window.DomScraper.findExperienceSection();
        if (existingResult && existingResult.element) {
          return resolve(existingResult.element);
        }

        let isResolved = false;
        let timeoutId;

        const observer = new MutationObserver((mutations) => {
          if (isResolved) return;
          const result = window.DomScraper.findExperienceSection();
          if (result && result.element) {
            isResolved = true;
            clearTimeout(timeoutId);
            observer.disconnect();
            resolve(result.element);
          }
        });

        observer.observe(document.body, { childList: true, subtree: true });

        timeoutId = setTimeout(() => {
          if (isResolved) return;
          isResolved = true;
          observer.disconnect();
          resolve(null);
        }, timeout);
      });
    },

    observeExperienceChanges(experienceSection, callback) {
      if (!experienceSection) return () => {};

      const debouncedCallback = debounce(callback, 300);

      const observer = new MutationObserver(() => {
        debouncedCallback();
      });

      observer.observe(experienceSection, { childList: true, subtree: true });

      return () => {
        observer.disconnect();
      };
    },

    isLinkedInProfile(url) {
      try {
        const urlObj = new URL(url);
        if (urlObj.hostname !== 'www.linkedin.com' && urlObj.hostname !== 'linkedin.com') {
          return false;
        }
        
        const pathSegments = urlObj.pathname.split('/').filter(s => s.length > 0);
        if (pathSegments.length === 0 || pathSegments[0] !== 'in') {
          return false;
        }
        
        if (pathSegments.length === 1) {
          return false; // Just /in or /in/
        }

        const username = pathSegments[1];
        const excludeList = ['edit', 'settings', 'me'];
        if (excludeList.includes(username)) {
          return false;
        }

        return true;
      } catch (e) {
        return false;
      }
    },

    init(onProfileDetected, onProfileLeft) {
      let currentUrl = window.location.href;
      let isCurrentlyProfile = this.isLinkedInProfile(currentUrl);

      if (isCurrentlyProfile) {
        onProfileDetected();
      }

      const cleanupWatcher = this.watchUrlChanges((newUrl) => {
        if (newUrl === currentUrl) return; // Ignore same URL
        currentUrl = newUrl;
        
        const isNowProfile = this.isLinkedInProfile(newUrl);
        
        if (isNowProfile && !isCurrentlyProfile) {
          isCurrentlyProfile = true;
          onProfileDetected();
        } else if (!isNowProfile && isCurrentlyProfile) {
          isCurrentlyProfile = false;
          onProfileLeft();
        } else if (isNowProfile && isCurrentlyProfile) {
          // Navigated from one profile to another profile
          onProfileLeft();
          onProfileDetected();
        }
      });

      return () => {
        cleanupWatcher();
      };
    }
  };
})();
