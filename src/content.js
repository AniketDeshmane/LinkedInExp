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
    
    // Attempt injection persistently because LinkedIn lazy-loads the DOM
    if (injectionInterval) clearInterval(injectionInterval);
    
    injectionInterval = setInterval(() => {
      let injected = false;
      if (cachedData) {
        injected = UiRenderer.injectCachedExperience(username, cachedData);
      } else {
        injected = UiRenderer.injectCalculateButton(username);
      }
      
      if (injected) {
        // We do NOT clear the interval here because LinkedIn React might re-render 
        // the page and destroy our button. Continuing to check ensures it stays.
      }
    }, 1000);
  }

  async function handleDetailsPage(username) {
    log('On details page for:', username);
    
    // Check if the user arrived here by clicking our Calculate button
    const shouldCalculate = await LecStorage.checkAndClearIntent(username);
    if (!shouldCalculate) {
      log('No calculation intent found. Doing nothing.');
      return;
    }
    
    log('Intent found! Starting calculation flow...');
    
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
        
        // 5. Navigate back to the main profile page and set scroll intent
        log('Calculation complete. Redirecting back to main profile...');
        sessionStorage.setItem('lec_scroll_intent', 'true');
        window.location.href = window.location.origin + '/in/' + username + '/';
      }
    } else {
      log('No parseable date ranges found.');
      UiRenderer.showSuccessToast({ display: 'No experience found' });
      // Redirect back even on failure so they don't get stuck
      sessionStorage.setItem('lec_scroll_intent', 'true');
      window.location.href = window.location.origin + '/in/' + username + '/';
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
