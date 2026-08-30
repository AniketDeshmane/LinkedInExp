/**
 * domScraper.js
 * Handles extracting dates from the DOM and auto-scrolling on the details page.
 */

window.DomScraper = {
  isDetailsExperiencePage() {
    return window.location.pathname.includes('/details/experience');
  },

  extractDateRanges(experienceSection) {
    try {
      const text = experienceSection.innerText || experienceSection.textContent || '';
      
      const dateRegex = /(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+)?\d{4}\s*[-–—−]\s*(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+)?(?:\d{4}|Present)/gi;
      
      const matches = text.match(dateRegex);
      
      if (!matches) {
        return [];
      }
      
      const uniqueDateRanges = [...new Set(matches.map(d => d.trim()))];
      return uniqueDateRanges;

    } catch (e) {
      console.error('[LEC] Error extracting date ranges:', e);
      return [];
    }
  },

  /**
   * Auto-scrolls the details page to force LinkedIn to load all experiences
   */
  async autoScrollDetailsPage() {
    return new Promise((resolve) => {
      console.log('[LEC] Starting auto-scroll...');
      let lastHeight = document.body.scrollHeight;
      let unchangedCount = 0;
      
      const timer = setInterval(() => {
        window.scrollBy(0, 800);
        
        const newHeight = document.body.scrollHeight;
        if (newHeight === lastHeight) {
          unchangedCount++;
        } else {
          unchangedCount = 0;
          lastHeight = newHeight;
        }
        
        // Wait for 4 consecutive intervals without height change to declare end of page
        if (unchangedCount >= 4) {
          clearInterval(timer);
          console.log('[LEC] Auto-scroll complete.');
          window.scrollTo(0, 0); // Scroll back to top
          resolve();
        }
      }, 500); // 500ms between scrolls to allow DOM rendering
    });
  },

  async scrapeExperience() {
    const mainContent = document.querySelector('main') 
      || document.querySelector('.scaffold-layout__main')
      || document.body;
      
    const dateRanges = this.extractDateRanges(mainContent);
    return { dateRanges, count: dateRanges.length, source: 'DOM' };
  }
};
