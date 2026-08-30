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

  async function handleMainProfilePage(username) {
    log('On main profile page for:', username);
    
    // Check if we have cached data
    const cachedData = await LecStorage.getExperience(username);
    
    // Check if we need to auto-scroll (we just returned from calculating)
    if (sessionStorage.getItem('lec_scroll_intent') === 'true') {
      sessionStorage.removeItem('lec_scroll_intent');
      log('Executing seek-and-scroll to find lazy-loaded sections...');
      
      let scrollAttempts = 0;
      let foundActivity = false;
      const scrollStep = window.innerHeight * 0.3; // Scroll 30% of viewport
      
      const seekInterval = setInterval(() => {
        const headers = Array.from(document.querySelectorAll('h2'));
        
        // 1. Look for the ultimate goal: Experience
        const expH2 = headers.find(el => {
          const text = el.textContent.toLowerCase();
          return text.includes('experience') && !text.includes('volunteering');
        });
        
        if (expH2) {
          // Found Experience! Snap to it and finish.
          clearInterval(seekInterval);
          const rect = expH2.getBoundingClientRect();
          const absoluteY = rect.top + window.scrollY - 150; // 150px offset for sticky header
          window.scrollTo({ top: absoluteY, behavior: 'smooth' });
          log('Seek-and-scroll found the Experience header and aligned it!');
          return;
        }
        
        // 2. If not found, look for Activity as an intermediate waypoint
        if (!foundActivity) {
          const activityH2 = headers.find(el => el.textContent.trim().toLowerCase() === 'activity');
          if (activityH2) {
            foundActivity = true;
            activityH2.scrollIntoView({ behavior: 'smooth', block: 'center' });
            log('Found Activity section, scrolling to it to trigger Experience lazy-load...');
            return; // Give LinkedIn a tick to render Experience before scrolling more
          }
        }
        
        // 3. If neither is found yet (or waiting for Experience to render), scroll 30% down
        window.scrollBy({ top: scrollStep, behavior: 'smooth' });
        scrollAttempts++;
        
        // Failsafe: stop if we can't find it after a long time
        if (scrollAttempts > 40) {
           clearInterval(seekInterval);
           log('Seek-and-scroll gave up.');
        }
      }, 300);
    }
    
    // Set up observer to inject into the "More" 3-dot dropdown when it opens
    UiRenderer.setupDropdownObserver(username, !!cachedData);
    
    // Attempt injection persistently because LinkedIn lazy-loads the DOM
    if (injectionInterval) clearInterval(injectionInterval);
    
    injectionInterval = setInterval(() => {
      let injected = false;
      if (cachedData) {
        const injectedExp = UiRenderer.injectCachedExperience(username, cachedData);
        const injectedTopCard = UiRenderer.injectTopCardExperience(username, cachedData);
        injected = injectedExp || injectedTopCard; // The interval keeps polling to ensure both stay injected if React removes them
      } else {
        injected = UiRenderer.injectCalculateButton(username);
      }
    }, 1000);
  }

  async function handleDetailsPage(username) {
    log('On details page for:', username);
    
    // 1. First, setup a UI rendering loop for the details page
    const renderUi = async () => {
      const cachedData = await LecStorage.getExperience(username);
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
      if (!document.querySelector(`[data-username="${username}"]`)) {
        renderUi();
      }
    }, 1000);
    
    // 2. Check if the user arrived here by clicking our Calculate button
    const intentResult = await LecStorage.checkAndClearIntent(username);
    if (!intentResult) {
      log('No calculation intent found. Just showing UI.');
      return;
    }
    
    log('Intent found! Starting calculation flow...', intentResult.source);
    
    // 1. Auto-scroll to load all DOM nodes
    await DomScraper.autoScrollDetailsPage();
    
    // 2. Scrape
    const scrapeResult = await DomScraper.scrapeExperience();
    log('Scraped dates:', scrapeResult);
    
    // 3. Parse and Calculate
    const parsedRanges = scrapeResult.dateRanges
      .map(r => DateParser.parseDateRange(r))
      .filter(r => r !== null);
      
    if (parsedRanges.length > 0) {
      const result = IntervalEngine.processExperienceRanges(parsedRanges);
      if (result) {
        log('Final Calculation:', result);
        
        // 4. Cache it
        await LecStorage.saveExperience(username, {
          years: result.years,
          display: result.display,
          careerStartFormatted: result.careerStartFormatted,
          totalMonths: result.totalMonths,
          rolesFound: scrapeResult.count
        });
        
        UiRenderer.showSuccessToast(result);
        
        if (intentResult.source === 'main') {
          // Navigate back to the main profile page and set scroll intent
          log('Calculation complete. Redirecting back to main profile...');
          sessionStorage.setItem('lec_scroll_intent', 'true');
          setTimeout(() => {
            window.location.href = window.location.origin + '/in/' + username + '/';
          }, 1500);
        } else {
          // If triggered from details page, just stay here and the interval will render the UI
          log('Calculation complete. Staying on details page.');
        }
      }
    } else {
      log('No parseable date ranges found.');
      UiRenderer.showSuccessToast({ display: 'No experience found' });
      
      if (intentResult.source === 'main') {
        // Redirect back even on failure so they don't get stuck
        sessionStorage.setItem('lec_scroll_intent', 'true');
        setTimeout(() => {
          window.location.href = window.location.origin + '/in/' + username + '/';
        }, 1500);
      }
    }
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
