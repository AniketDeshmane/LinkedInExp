window.DateParser = (function() {
  const shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  
  const monthMap = {
    'jan': 0, 'january': 0,
    'feb': 1, 'february': 1,
    'mar': 2, 'march': 2,
    'apr': 3, 'april': 3,
    'may': 4,
    'jun': 5, 'june': 5,
    'jul': 6, 'july': 6,
    'aug': 7, 'august': 7,
    'sep': 8, 'september': 8,
    'oct': 9, 'october': 9,
    'nov': 10, 'november': 10,
    'dec': 11, 'december': 11
  };

  /**
   * Parses a month string into a 0-indexed month number (0-11).
   * @param {string} monthStr - Month string (e.g., 'Jan', 'January')
   * @returns {number|null} 0-indexed month number, or null if invalid
   */
  function parseMonth(monthStr) {
    if (!monthStr || typeof monthStr !== 'string') return null;
    const key = monthStr.trim().toLowerCase();
    return monthMap[key] !== undefined ? monthMap[key] : null;
  }

  /**
   * Parses a single date string into an object with year and month.
   * @param {string} dateStr - Date string (e.g., 'Jan 2020', '2020', 'Present')
   * @returns {{ year: number, month: number }|null} Parsed date or null if invalid
   */
  function parseDateString(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') return null;
    
    const str = dateStr.trim().toLowerCase();
    
    if (str === 'present') {
      const now = new Date();
      return { year: now.getFullYear(), month: now.getMonth() };
    }
    
    // Check if it's just a year
    if (/^\d{4}$/.test(str)) {
      return { year: parseInt(str, 10), month: 0 };
    }
    
    // Check for 'Month YYYY'
    const parts = str.split(/\s+/);
    if (parts.length === 2) {
      const monthStr = parts[0];
      const yearStr = parts[1];
      
      const month = parseMonth(monthStr);
      const year = parseInt(yearStr, 10);
      
      if (month !== null && !isNaN(year)) {
        return { year, month };
      }
    }
    
    console.debug('DateParser: Could not parse date string', dateStr);
    return null;
  }

  /**
   * Parses a date range string into start and end date objects.
   * @param {string} rangeStr - Range string (e.g., 'Jan 2020 - Present', 'Jan 2020 - Mar 2020 · 3 mos')
   * @returns {{ start: { year: number, month: number }, end: { year: number, month: number } }|null} Parsed range or null
   */
  function parseDateRange(rangeStr) {
    if (!rangeStr || typeof rangeStr !== 'string') return null;
    
    // Strip duration suffix if present
    const durationSplit = rangeStr.split('·');
    let datesPart = durationSplit[0].trim();
    
    // Split by dash or en-dash
    const parts = datesPart.split(/\s+[-–]\s+/);
    
    if (parts.length !== 2) {
      console.debug('DateParser: Could not parse date range', rangeStr);
      return null;
    }
    
    const start = parseDateString(parts[0]);
    const end = parseDateString(parts[1]);
    
    if (start && end) {
      return { start, end };
    }
    
    console.debug('DateParser: Could not parse one or both dates in range', rangeStr);
    return null;
  }

  /**
   * Converts a date object to a Unix timestamp.
   * @param {{ year: number, month: number }} dateObj - Date object
   * @returns {number|null} Unix timestamp (ms) or null if invalid
   */
  function dateToTimestamp(dateObj) {
    if (!dateObj || typeof dateObj.year !== 'number' || typeof dateObj.month !== 'number') return null;
    return Date.UTC(dateObj.year, dateObj.month, 1);
  }

  /**
   * Converts a timestamp back to a date object.
   * @param {number} timestamp - Unix timestamp (ms)
   * @returns {{ year: number, month: number }|null} Date object or null if invalid
   */
  function timestampToDate(timestamp) {
    if (typeof timestamp !== 'number' || isNaN(timestamp)) return null;
    const date = new Date(timestamp);
    if (isNaN(date.getTime())) return null;
    return {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth()
    };
  }

  /**
   * Formats a date object to 'Mon YYYY'.
   * @param {{ year: number, month: number }} dateObj - Date object
   * @returns {string|null} Formatted date string or null if invalid
   */
  function formatMonthYear(dateObj) {
    if (!dateObj || typeof dateObj.year !== 'number' || typeof dateObj.month !== 'number') return null;
    if (dateObj.month < 0 || dateObj.month > 11) return null;
    
    const monthStr = shortMonths[dateObj.month];
    return `${monthStr} ${dateObj.year}`;
  }

  return {
    parseMonth,
    parseDateString,
    parseDateRange,
    dateToTimestamp,
    timestampToDate,
    formatMonthYear
  };
})();
