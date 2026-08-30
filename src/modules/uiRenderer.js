/**
 * uiRenderer.js
 * Injects UI elements into the LinkedIn profile.
 */

window.UiRenderer = {
  getInjectionAnchors() {
    const isDetails = window.location.pathname.includes('/details/experience');
    
    if (isDetails) {
      const container = document.querySelector('main .pvs-header__container') || document.querySelector('.pvs-list__container .pvs-header__container') || document.querySelector('main header');
      if (container) {
        return {
          btnContainer: container.querySelector('.pvs-header__left-v2') || container,
          rowContainer: container.parentElement,
          rowInsertBefore: container.nextSibling
        };
      }
    } else {
      const headers = Array.from(document.querySelectorAll('h2, h1'));
      for (const header of headers) {
        const text = header.textContent.replace(/\d+ yrs?.*mos?/g, '').trim().toLowerCase();
        if (text.includes('experience') && !text.includes('volunteering')) {
          const btnContainer = header.parentElement;
          const mainHeaderContainer = btnContainer.closest('.pvs-header__container') || btnContainer.parentElement;
          return {
            btnContainer: btnContainer,
            rowContainer: mainHeaderContainer.parentElement,
            rowInsertBefore: mainHeaderContainer.nextSibling
          };
        }
      }
    }
    return null;
  },

  seekAndScrollToExperience() {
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
        clearInterval(seekInterval);
        const rect = expH2.getBoundingClientRect();
        const absoluteY = rect.top + window.scrollY - 150; // 150px offset for sticky header
        window.scrollTo({ top: absoluteY, behavior: 'smooth' });
        console.log('[LEC UI]', 'Seek-and-scroll found the Experience header and aligned it!');
        return;
      }
      
      // 2. If not found, look for Activity as an intermediate waypoint
      if (!foundActivity) {
        const activityH2 = headers.find(el => el.textContent.trim().toLowerCase() === 'activity');
        if (activityH2) {
          foundActivity = true;
          activityH2.scrollIntoView({ behavior: 'smooth', block: 'center' });
          console.log('[LEC UI]', 'Found Activity section, scrolling to it to trigger Experience lazy-load...');
          return; 
        }
      }
      
      // 3. If neither is found yet, scroll 30% down
      window.scrollBy({ top: scrollStep, behavior: 'smooth' });
      scrollAttempts++;
      
      if (scrollAttempts > 40) {
         clearInterval(seekInterval);
         console.log('[LEC UI]', 'Seek-and-scroll gave up.');
      }
    }, 300);
  },

  injectCalculateButton(username) {
    let injected = false;
    
    // Find the Experience section anchors
    const anchors = this.getInjectionAnchors();
    
    if (anchors) {
      const { btnContainer, rowContainer } = anchors;
      
      let existingBtn = btnContainer.querySelector('.lec-action-btn-exp');
      if (existingBtn) {
        if (existingBtn.dataset.username === username && existingBtn.dataset.type === 'calculate') {
          return true; // Already injected for THIS user and in correct state
        }
        // Cleanup old state or old user's UI
        existingBtn.remove();
        const oldRow = rowContainer.querySelector('.lec-total-row');
        if (oldRow) oldRow.remove();
      }
      
      console.log('[LEC UI]', 'Found Experience section, injecting calculate button...');
      
      const btn = document.createElement('button');
      btn.className = 'lec-action-btn-exp';
      btn.dataset.username = username;
      btn.dataset.type = 'calculate';
      btn.style.cssText = 'display: flex; align-items: center; gap: 4px; padding: 6px 16px; border-radius: 9999px; border: 1px solid #0a66c2; color: #0a66c2; font-weight: 600; font-size: 14px; background: transparent; cursor: pointer; margin-left: 12px; transition: background-color 0.2s; margin-left: auto;';
      
      btn.addEventListener('mouseenter', () => btn.style.backgroundColor = '#f0f7fe');
      btn.addEventListener('mouseleave', () => btn.style.backgroundColor = 'transparent');
      
      btn.innerHTML = `
        <svg style="width:16px;height:16px;" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
          <path d="M18 13c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zm1.65 7.35l-2.15-2.15V14h1v1.79l1.85 1.85-.7.71zM18 11c1.49 0 2.87.47 4 1.26V8c0-1.11-.89-2-2-2h-4V4c0-1.11-.89-2-2-2h-4c-1.11 0-2 .89-2 2v2H4c-1.11 0-1.99.89-1.99 2v11c0 1.11.89 2 2 2h8.15c-.09-.32-.15-.65-.15-1 0-3.87 3.13-7 7-7zm-8-7h4v2h-4V4z"></path>
        </svg>
        <span>Calculate experience</span>
      `;
      
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        btn.querySelector('span').textContent = 'Loading...';
        btn.disabled = true;
        
        try {
          const isDetailsPage = window.location.pathname.includes('/details/experience');
          let scrapeResult;
          
          if (isDetailsPage) {
            // Wait a moment for DOM to settle if needed, then just scrape what's already here!
            scrapeResult = await window.DomScraper.scrapeExperience();
          } else {
            // We are on the main profile. Fetch the details page in the background!
            scrapeResult = await window.DomScraper.fetchExperienceBackground(username);
          }
          
          if (scrapeResult && scrapeResult.dateRanges) {
            const parsedRanges = scrapeResult.dateRanges
              .map(r => window.DateParser.parseDateRange(r))
              .filter(r => r !== null);
              
            if (parsedRanges.length > 0) {
              const result = window.IntervalEngine.processExperienceRanges(parsedRanges);
              if (result) {
                await window.LecStorage.saveExperience(username, {
                  years: result.years,
                  display: result.display,
                  careerStartFormatted: result.careerStartFormatted,
                  totalMonths: result.totalMonths,
                  rolesFound: scrapeResult.count
                });
                if (!isDetailsPage) {
                   window.UiRenderer.seekAndScrollToExperience();
                }
              }
            } else {
              // Handle no experience found if needed
            }
          }
        } catch (err) {
           console.error('[LEC UI] Error calculating:', err);
        } finally {
           btn.querySelector('span').textContent = 'Recalculate';
           btn.disabled = false;
        }
      });
      
      btnContainer.appendChild(btn);
      injected = true;
    }
    return injected;
  },

  injectCachedExperience(username, data) {
    let injected = false;
    const anchors = this.getInjectionAnchors();
    if (anchors) {
      const { btnContainer, rowContainer, rowInsertBefore } = anchors;
      
      const existingRow = rowContainer.querySelector('.lec-total-row');
      if (existingRow) {
        if (existingRow.dataset.username === username) return true; // Already injected
        existingRow.remove(); // Cleanup old user's UI
      }
      
      // Cleanup UI from previous profiles (SPA navigations) or old states
      let existingBtn = btnContainer.querySelector('.lec-action-btn-exp');
      if (existingBtn && (existingBtn.dataset.username !== username || existingBtn.dataset.type !== 'recalculate')) {
        existingBtn.remove();
        existingBtn = null;
      }
      
      // 1. Inject the button if not present
      if (!existingBtn) {
        const btn = document.createElement('button');
        btn.className = 'lec-action-btn-exp';
        btn.dataset.username = username;
        btn.dataset.type = 'recalculate';
        btn.style.cssText = 'display: flex; align-items: center; gap: 4px; padding: 6px 16px; border-radius: 9999px; border: 1px solid #0a66c2; color: #0a66c2; font-weight: 600; font-size: 14px; background: transparent; cursor: pointer; margin-left: 12px; transition: background-color 0.2s; margin-left: auto;';
        
        btn.addEventListener('mouseenter', () => btn.style.backgroundColor = '#f0f7fe');
        btn.addEventListener('mouseleave', () => btn.style.backgroundColor = 'transparent');
        
        btn.innerHTML = `
          <svg style="width:16px;height:16px;" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
            <path d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"></path>
          </svg>
          <span>Recalculate</span>
        `;
        
        btn.addEventListener('click', async (e) => {
          e.preventDefault();
          btn.querySelector('span').textContent = 'Loading...';
          btn.disabled = true;
          
          try {
            const isDetailsPage = window.location.pathname.includes('/details/experience');
            let scrapeResult;
            
            if (isDetailsPage) {
              scrapeResult = await window.DomScraper.scrapeExperience();
            } else {
              scrapeResult = await window.DomScraper.fetchExperienceBackground(username);
            }
            
            if (scrapeResult && scrapeResult.dateRanges) {
              const parsedRanges = scrapeResult.dateRanges
                .map(r => window.DateParser.parseDateRange(r))
                .filter(r => r !== null);
                
              if (parsedRanges.length > 0) {
                const result = window.IntervalEngine.processExperienceRanges(parsedRanges);
                if (result) {
                  await window.LecStorage.saveExperience(username, {
                    years: result.years,
                    display: result.display,
                    careerStartFormatted: result.careerStartFormatted,
                    totalMonths: result.totalMonths,
                    rolesFound: scrapeResult.count
                  });
                  if (!isDetailsPage) {
                     window.UiRenderer.seekAndScrollToExperience();
                  }
                }
              } else {
                // Handle no experience found if needed
              }
            }
          } catch (err) {
             console.error('[LEC UI] Error calculating:', err);
          } finally {
             btn.querySelector('span').textContent = 'Recalculate';
             btn.disabled = false;
          }
        });
        
        btnContainer.appendChild(btn);
      }
      
      // 2. Inject the "Total experience: X" row
      
      if (!rowContainer.querySelector('.lec-total-row')) {
        const totalRow = document.createElement('div');
        totalRow.className = 'lec-total-row';
        totalRow.dataset.username = username;
        totalRow.style.cssText = 'background-color: #f3f2ef; padding: 12px 24px; border-top: 1px solid #e0e0e0; border-bottom: 1px solid #e0e0e0; display: flex; align-items: center; margin: 0; width: 100%; box-sizing: border-box;';
        
        const totalText = document.createElement('p');
        totalText.style.cssText = 'font-size: 14px; color: rgba(0, 0, 0, 0.6); margin: 0; font-weight: 400;';
        totalText.textContent = 'Total experience: ' + data.display;
        
        totalRow.appendChild(totalText);
        
        rowContainer.insertBefore(totalRow, rowInsertBefore);
        console.log('[LEC UI]', 'Injected total experience row after header');
      }
      
      injected = true;
    }
    
    return injected;
  },

  injectTopCardExperience(username, data) {
    if (!data) return false;
    
    // Find the Contact info link which is predictably present in the Top Card
    const contactInfoLinks = Array.from(document.querySelectorAll('a')).filter(a => a.textContent.includes('Contact info'));
    if (!contactInfoLinks.length) return false;
    
    // Usually the first one is the main top card contact info
    const contactInfoLink = contactInfoLinks[0];
    const container = contactInfoLink.closest('div'); // This div holds the location span and the contact info a tag
    if (!container) return false;
    
    // Check if we already injected our custom div next to this container
    const nextSibling = container.nextElementSibling;
    if (nextSibling && nextSibling.classList.contains('lec-top-card-exp')) {
      if (nextSibling.dataset.username === username) return true;
      nextSibling.remove();
    }
    
    const expDiv = document.createElement('div');
    expDiv.className = 'lec-top-card-exp';
    expDiv.dataset.username = username;
    
    // Match LinkedIn's native font styles for the top card (1.4rem = 14px, typically t-black--light)
    expDiv.style.cssText = 'display: flex; align-items: center; padding-top: 4px; color: rgba(0,0,0,0.6); font-size: 1.4rem;';
    
    const svgIcon = `<svg style="width:16px;height:16px;margin-right:4px;color:rgba(0,0,0,0.6);" viewBox="0 0 24 24" fill="currentColor"><path d="M18 13c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zm1.65 7.35l-2.15-2.15V14h1v1.79l1.85 1.85-.7.71zM18 11c1.49 0 2.87.47 4 1.26V8c0-1.11-.89-2-2-2h-4V4c0-1.11-.89-2-2-2h-4c-1.11 0-2 .89-2 2v2H4c-1.11 0-1.99.89-1.99 2v11c0 1.11.89 2 2 2h8.15c-.09-.32-.15-.65-.15-1 0-3.87 3.13-7 7-7zm-8-7h4v2h-4V4z"></path></svg>`;
    
    let formattedText = 'Total Experience: ';
    if (data.totalMonths) {
        const wholeYears = Math.floor(data.totalMonths / 12);
        const remMonths = data.totalMonths % 12;
        const parts = [];
        if (wholeYears > 0) parts.push(`${wholeYears} ${wholeYears === 1 ? 'year' : 'years'}`);
        if (remMonths > 0) parts.push(`${remMonths} ${remMonths === 1 ? 'month' : 'months'}`);
        if (parts.length === 0) parts.push('0 months');
        formattedText += parts.join(' ');
    } else if (data.display) {
        // Fallback for older cache formats (e.g., "18 yrs 10 mos" -> "18 years 10 months")
        formattedText += data.display.replace(/yrs?/g, 'years').replace(/mos?/g, 'months');
    } else {
        // Absolute fallback
        formattedText += `${data.years} years`;
    }
    
    expDiv.innerHTML = `${svgIcon}<span style="font-weight: 400; line-height: 1.5;">${formattedText}</span><span aria-hidden="true" style="margin-left: 4px;">·</span>`;
    
    container.after(expDiv);
    return true;
  },
  
  showSuccessToast(data) {
    let toast = document.getElementById('lec-toast');
    if (toast) toast.remove();
    
    toast = document.createElement('div');
    toast.id = 'lec-toast';
    document.body.appendChild(toast);
    
    toast.style.cssText = "position: fixed !important; bottom: 50px !important; right: 50px !important; background-color: #0a66c2 !important; color: #ffffff !important; padding: 20px 30px !important; border-radius: 12px !important; font-size: 20px !important; font-weight: bold !important; z-index: 2147483647 !important; box-shadow: 0 10px 40px rgba(0,0,0,0.5) !important; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important; display: flex !important; align-items: center !important; gap: 12px !important; pointer-events: none !important;";
    toast.innerHTML = '<span>💼</span> <span>Total Experience: ' + data.display + '</span>';
    
    setTimeout(() => {
      if (toast) toast.remove();
    }, 8000);
  },
  
  setupDropdownObserver(username, hasCache) {
    if (this._dropdownObserver) {
      this._dropdownObserver.disconnect();
    }
    
    console.log('[LEC UI] Setting up dropdown observer for:', username);
    
    this._dropdownObserver = new MutationObserver(() => {
      // Find the 'Save to PDF' text element. It's universally present in the profile 3-dot dropdown.
      const elements = Array.from(document.querySelectorAll('span, div')).filter(el => el.textContent.trim() === 'Save to PDF');
      
      for (const el of elements) {
        // Trace up to the list item container (li or div)
        const listItem = el.closest('li') || el.closest('.artdeco-dropdown__item') || el.closest('[role="menuitem"]') || el.parentElement;
        if (!listItem) continue;
        
        const listContainer = listItem.parentElement;
        if (!listContainer) continue;
        
        const existingLi = listContainer.querySelector('.lec-dropdown-item');
        if (existingLi) {
          if (existingLi.dataset.username === username) continue;
          existingLi.remove(); // Remove old profile's button
        }
        
        console.log('[LEC UI] Found profile dropdown via text match, injecting menu item!');
        
        // Create a wrapper that matches LinkedIn's items
        const li = document.createElement('div');
        li.className = 'lec-dropdown-item artdeco-dropdown__item artdeco-dropdown__item--is-dropdown ember-view';
        li.dataset.username = username;
        li.setAttribute('role', 'menuitem');
        
        const buttonText = hasCache ? 'Recalculate total experience' : 'Calculate total experience';
        const svgPath = hasCache 
          ? '<path d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"></path>'
          : '<path d="M18 13c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zm1.65 7.35l-2.15-2.15V14h1v1.79l1.85 1.85-.7.71zM18 11c1.49 0 2.87.47 4 1.26V8c0-1.11-.89-2-2-2h-4V4c0-1.11-.89-2-2-2h-4c-1.11 0-2 .89-2 2v2H4c-1.11 0-1.99.89-1.99 2v11c0 1.11.89 2 2 2h8.15c-.09-.32-.15-.65-.15-1 0-3.87 3.13-7 7-7zm-8-7h4v2h-4V4z"></path>';
        
        // Replicate LinkedIn's exact item styling. Updated color to 0.75 to match native options.
        li.style.cssText = 'display: flex; align-items: center; cursor: pointer; padding: 10px 16px; color: rgba(0,0,0,0.75); font-weight: 600; font-size: 1.4rem; transition: background-color 0.15s; width: 100%; box-sizing: border-box;';
        li.addEventListener('mouseenter', () => {
           li.style.backgroundColor = '#f3f6f8';
           li.style.color = 'rgba(0,0,0,0.9)';
           const iconDiv = li.querySelector('.lec-dropdown-icon');
           if (iconDiv) iconDiv.style.color = 'rgba(0,0,0,0.9)';
        });
        li.addEventListener('mouseleave', () => {
           li.style.backgroundColor = 'transparent';
           li.style.color = 'rgba(0,0,0,0.75)';
           const iconDiv = li.querySelector('.lec-dropdown-icon');
           if (iconDiv) iconDiv.style.color = 'rgba(0,0,0,0.75)';
        });
        
        li.innerHTML = `
          <div class="lec-dropdown-icon" style="display: flex; align-items: center; justify-content: center; width: 24px; height: 24px; margin-right: 12px; color: rgba(0,0,0,0.75); transition: color 0.15s;">
            <svg viewBox="0 0 24 24" fill="currentColor" style="width: 24px; height: 24px;">
              ${svgPath}
            </svg>
          </div>
          <span style="font-size: 1.4rem; font-weight: 600;">${buttonText}</span>
        `;
        
        li.addEventListener('click', async (e) => {
          e.preventDefault();
          e.stopPropagation();
          li.querySelector('span').textContent = 'Loading...';
          await LecStorage.setAutoCalculateIntent(username, 'main');
          window.location.href = window.location.origin + '/in/' + username + '/details/experience/';
        });
        
        // User requested to add it to the FIRST position
        if (listContainer.tagName.toLowerCase() === 'ul') {
            const newLi = document.createElement('li');
            newLi.className = 'lec-dropdown-item';
            newLi.dataset.username = username;
            newLi.appendChild(li);
            listContainer.insertBefore(newLi, listContainer.firstChild);
        } else {
            listContainer.insertBefore(li, listContainer.firstChild);
        }
      }
    });
    
    this._dropdownObserver.observe(document.body, { childList: true, subtree: true });
  }
};
