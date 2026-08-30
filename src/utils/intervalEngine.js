/**
 * IntervalEngine.js
 * A pure mathematical utility module for deduplicating overlapping work experience.
 * Implements the merge-intervals algorithm. Zero DOM dependencies.
 * Requires window.DateParser to be loaded first for formatting.
 */

window.IntervalEngine = {
  /**
   * Converts a { year, month } object to an absolute month index.
   * Month is 0-indexed (0 = January, 11 = December), consistent with dateParser.js.
   * @param {Object} dateObj - The date object containing year and month (0-indexed).
   * @returns {number|null} The absolute month index, or null if invalid.
   */
  dateToMonthIndex: function(dateObj) {
    if (!dateObj || typeof dateObj.year !== 'number' || typeof dateObj.month !== 'number') {
      return null;
    }
    return dateObj.year * 12 + dateObj.month;
  },

  /**
   * Converts an absolute month index back to a { year, month } object.
   * Returns month as 0-indexed (0 = January, 11 = December).
   * @param {number} monthIndex - The absolute month index.
   * @returns {Object|null} The date object, or null if invalid.
   */
  monthIndexToDate: function(monthIndex) {
    if (typeof monthIndex !== 'number' || isNaN(monthIndex)) {
      return null;
    }
    return {
      year: Math.floor(monthIndex / 12),
      month: monthIndex % 12
    };
  },

  /**
   * Merges overlapping or adjacent intervals.
   * @param {Array<Array<number>>} intervals - Array of [startMonthIndex, endMonthIndex] pairs.
   * @returns {Array<Array<number>>} Sorted array of merged non-overlapping intervals.
   */
  mergeIntervals: function(intervals) {
    if (!Array.isArray(intervals) || intervals.length === 0) {
      return [];
    }

    // Filter out invalid intervals and create a copy
    const validIntervals = intervals.filter(i => 
      Array.isArray(i) && i.length === 2 && 
      typeof i[0] === 'number' && typeof i[1] === 'number' &&
      i[0] <= i[1]
    );

    if (validIntervals.length === 0) {
      return [];
    }

    // a. Sort intervals by start time
    validIntervals.sort((a, b) => a[0] - b[0]);
    
    // b. Initialize merged array with first interval
    const merged = [[...validIntervals[0]]];
    
    // c. For each subsequent interval
    for (let i = 1; i < validIntervals.length; i++) {
      const current = validIntervals[i];
      const last = merged[merged.length - 1];
      
      // If it overlaps or is adjacent to the last merged interval
      if (current[0] <= last[1] + 1) {
        last[1] = Math.max(last[1], current[1]);
      } else {
        // Otherwise, push as new interval
        merged.push([...current]);
      }
    }
    
    return merged;
  },

  /**
   * Calculates the total number of months across all merged intervals.
   * Both start and end months are inclusive, so we add 1.
   * @param {Array<Array<number>>} mergedIntervals - Array of merged [start, end] pairs.
   * @returns {number} The total months as an integer.
   */
  calculateTotalMonths: function(mergedIntervals) {
    if (!Array.isArray(mergedIntervals)) {
      return 0;
    }
    
    return mergedIntervals.reduce((total, interval) => {
      if (!Array.isArray(interval) || interval.length !== 2) return total;
      return total + (interval[1] - interval[0] + 1);
    }, 0);
  },

  /**
   * Formats a total month count into a human-readable experience string.
   * @param {number} totalMonths - The total months of experience.
   * @returns {Object} Object containing the float years and display string.
   */
  formatExperience: function(totalMonths) {
    if (typeof totalMonths !== 'number' || totalMonths <= 0) {
      return { years: 0, display: '0 mos' };
    }
    
    const years = parseFloat((totalMonths / 12).toFixed(1));
    const wholeYears = Math.floor(totalMonths / 12);
    const remMonths = totalMonths % 12;
    
    const displayParts = [];
    if (wholeYears > 0) {
      displayParts.push(`${wholeYears} ${wholeYears === 1 ? 'yr' : 'yrs'}`);
    }
    if (remMonths > 0) {
      displayParts.push(`${remMonths} ${remMonths === 1 ? 'mo' : 'mos'}`);
    }
    
    return {
      years,
      display: displayParts.length > 0 ? displayParts.join(' ') : '0 mos'
    };
  },

  /**
   * Main orchestrator function to process date ranges, merge them, and calculate total experience.
   * @param {Array<Object>} dateRanges - Array of objects with { start, end } date objects.
   * @returns {Object|null} The calculated experience details, or null if invalid.
   */
  processExperienceRanges: function(dateRanges) {
    if (!Array.isArray(dateRanges) || dateRanges.length === 0) {
      return null;
    }
    
    // a. Convert each range to [startMonthIndex, endMonthIndex] pair
    const intervals = [];
    for (const range of dateRanges) {
      if (!range || !range.start || !range.end) continue;
      
      const startIdx = this.dateToMonthIndex(range.start);
      const endIdx = this.dateToMonthIndex(range.end);
      
      if (startIdx !== null && endIdx !== null && startIdx <= endIdx) {
        intervals.push([startIdx, endIdx]);
      }
    }
    
    if (intervals.length === 0) {
      return null;
    }
    
    // b. Call mergeIntervals
    const merged = this.mergeIntervals(intervals);
    
    // c. Calculate total months
    const totalMonths = this.calculateTotalMonths(merged);
    if (totalMonths === 0) {
      return null;
    }
    
    // d. Find career start = monthIndexToDate(min start)
    const minStartIdx = merged[0][0]; // merged is sorted by start time
    const careerStart = this.monthIndexToDate(minStartIdx);
    
    // e. Format everything
    const formatted = this.formatExperience(totalMonths);
    
    let careerStartFormatted = '';
    if (careerStart && window.DateParser && typeof window.DateParser.formatMonthYear === 'function') {
      careerStartFormatted = window.DateParser.formatMonthYear(careerStart);
    }
    
    return {
      totalMonths,
      years: formatted.years,
      display: formatted.display,
      careerStart,
      careerStartFormatted
    };
  }
};
