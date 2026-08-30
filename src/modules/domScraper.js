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
  },

  /**
   * Fetches the details page in the background and extracts dates from its HTML.
   * This avoids visible redirection and auto-scrolling.
   */
  async fetchExperienceBackground(username) {
    try {
      console.log(`[LEC] Fetching experience in background for ${username}...`);
      const targetUrl = window.location.origin + '/in/' + username + '/details/experience/';
      const response = await fetch(targetUrl, {
        headers: {
          'accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
          'accept-language': 'en-US,en;q=0.9'
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const html = await response.text();
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      
      const mainContent = doc.querySelector('main') || doc.body;
      const dateRanges = this.extractDateRanges(mainContent);
      
      // Look into code tags for JSON fallback if HTML is sparse
      if (dateRanges.length === 0) {
        console.log('[LEC] HTML fallback: looking into embedded code tags...');
        const codeTags = Array.from(doc.querySelectorAll('code'));
        for (const tag of codeTags) {
          try {
            const text = tag.textContent.trim();
            if (text.includes('urn:li:fsd_profile:') && text.includes('timePeriod')) {
               // We could parse JSON here if needed, but let's stick to regex on the JSON string!
               const jsonDateRanges = this.extractDateRanges({ textContent: text });
               if (jsonDateRanges.length > 0) {
                 return { dateRanges: jsonDateRanges, count: jsonDateRanges.length, source: 'Background-JSON' };
               }
            }
          } catch(e) {}
        }
      }
      
      return { dateRanges, count: dateRanges.length, source: 'Background-HTML' };
    } catch (e) {
      console.error('[LEC] Background fetch failed:', e);
      return { dateRanges: [], count: 0, source: 'Error' };
    }
  }
};
