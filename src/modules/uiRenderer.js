/**
 * uiRenderer.js
 * Injects UI elements into the LinkedIn profile.
 */

window.UiRenderer = {
  findExperienceHeader() {
    const headers = Array.from(document.querySelectorAll('h2'));
    for (const h2 of headers) {
      const text = h2.textContent.replace(/\d+ yrs?.*mos?/g, '').trim().toLowerCase();
      if (text.includes('experience') && !text.includes('volunteering')) {
        return h2;
      }
    }
    return null;
  },

  injectCalculateButton(username) {
    let injected = false;
    
    // Find the Experience section header
    const h2 = this.findExperienceHeader();
    
    if (h2) {
      const headerContainer = h2.parentElement;
      const flexRow = headerContainer;
      
      const existingBtn = headerContainer.querySelector('.lec-action-btn-exp');
      if (existingBtn) {
        if (existingBtn.dataset.username === username) {
          return true; // Already injected for THIS user
        }
        // Cleanup old user's UI
        existingBtn.remove();
        const oldRow = flexRow.parentNode.querySelector('.lec-total-row');
        if (oldRow) oldRow.remove();
      }
      
      console.log('[LEC UI]', 'Found Experience section, injecting calculate button...');
      
      const btn = document.createElement('button');
      btn.className = 'lec-action-btn-exp';
      btn.dataset.username = username;
      btn.style.cssText = 'display: flex; align-items: center; gap: 4px; padding: 6px 16px; border-radius: 9999px; border: 1px solid #0a66c2; color: #0a66c2; font-weight: 600; font-size: 14px; background: transparent; cursor: pointer; margin-left: 12px; transition: background-color 0.2s; margin-left: auto;';
      
      btn.addEventListener('mouseenter', () => btn.style.backgroundColor = '#f0f7fe');
      btn.addEventListener('mouseleave', () => btn.style.backgroundColor = 'transparent');
      
      btn.innerHTML = `
        <svg style="width:16px;height:16px;" viewBox="0 0 16 16" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
          <path d="M14 9H9v5H7V9H2V7h5V2h2v5h5z"></path>
        </svg>
        <span>Calculate experience</span>
      `;
      
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        btn.querySelector('span').textContent = 'Loading...';
        btn.disabled = true;
        await LecStorage.setAutoCalculateIntent(username);
        window.location.href = window.location.origin + '/in/' + username + '/details/experience/';
      });
      
      headerContainer.appendChild(btn);
      injected = true;
    }
    return injected;
  },

  injectCachedExperience(username, data) {
    let injected = false;
    const h2 = this.findExperienceHeader();
    if (h2) {
      const headerContainer = h2.parentElement;
      const flexRow = headerContainer;
      
      // Cleanup UI from previous profiles (SPA navigations)
      const existingBtn = headerContainer.querySelector('.lec-action-btn-exp');
      if (existingBtn && existingBtn.dataset.username !== username) {
        existingBtn.remove();
        const oldRow = flexRow.parentNode.querySelector('.lec-total-row');
        if (oldRow) oldRow.remove();
      }
      
      // 1. Inject the button if not present
      if (!headerContainer.querySelector('.lec-action-btn-exp')) {
        const btn = document.createElement('button');
        btn.className = 'lec-action-btn-exp';
        btn.dataset.username = username;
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
          await LecStorage.setAutoCalculateIntent(username);
          window.location.href = window.location.origin + '/in/' + username + '/details/experience/';
        });
        
        headerContainer.appendChild(btn);
      }
      
      // 2. Inject the "Total experience: X" row
      // We insert it immediately after the flex container that holds the header.
      
      if (flexRow && !flexRow.parentNode.querySelector('.lec-total-row')) {
        const totalRow = document.createElement('div');
        totalRow.className = 'lec-total-row';
        totalRow.style.cssText = 'background-color: #f3f2ef; padding: 12px 24px; border-top: 1px solid #e0e0e0; border-bottom: 1px solid #e0e0e0; display: flex; align-items: center; margin: 0; width: 100%; box-sizing: border-box;';
        
        const totalText = document.createElement('p');
        totalText.style.cssText = 'font-size: 14px; color: rgba(0, 0, 0, 0.6); margin: 0; font-weight: 400;';
        totalText.textContent = 'Total experience: ' + data.display;
        
        totalRow.appendChild(totalText);
        
        flexRow.parentNode.insertBefore(totalRow, flexRow.nextSibling);
      console.log('[LEC UI]', 'Injected total experience row after flex row');
      }
      
      injected = true;
    }
    
    return injected;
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
  
  setupDropdownObserver(username) {
    if (this._dropdownObserver) {
      this._dropdownObserver.disconnect();
    }
    
    this._dropdownObserver = new MutationObserver(() => {
      // Find the active dropdowns
      const dropdowns = document.querySelectorAll('.artdeco-dropdown__content, .artdeco-dropdown-content');
      for (const dropdown of dropdowns) {
        const text = dropdown.textContent || '';
        // Identify the profile action dropdown by looking for 'Save to PDF' or 'About this member'
        if (text.includes('Save to PDF') || text.includes('About this member')) {
          const ul = dropdown.querySelector('ul');
          if (ul) {
            const existingLi = ul.querySelector('.lec-dropdown-item');
            if (existingLi) {
              if (existingLi.dataset.username === username) continue;
              existingLi.remove(); // Remove old profile's button
            }
            
            const li = document.createElement('li');
            li.className = 'lec-dropdown-item';
            li.dataset.username = username;
            
            // Replicate LinkedIn's exact item styling
            li.style.cssText = 'display: flex; align-items: center; cursor: pointer; padding: 10px 16px; color: rgba(0,0,0,0.6); font-weight: 600; font-size: 1.4rem; transition: background-color 0.15s;';
            li.addEventListener('mouseenter', () => li.style.backgroundColor = '#f3f6f8');
            li.addEventListener('mouseleave', () => li.style.backgroundColor = 'transparent');
            
            li.innerHTML = `
              <div style="display: flex; align-items: center; justify-content: center; width: 24px; height: 24px; margin-right: 12px; color: rgba(0,0,0,0.6);">
                <svg viewBox="0 0 24 24" fill="currentColor" style="width: 24px; height: 24px;">
                  <path d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"></path>
                </svg>
              </div>
              <span>Calculate total experience</span>
            `;
            
            li.addEventListener('click', async (e) => {
              e.preventDefault();
              e.stopPropagation();
              li.querySelector('span').textContent = 'Loading...';
              await LecStorage.setAutoCalculateIntent(username);
              window.location.href = window.location.origin + '/in/' + username + '/details/experience/';
            });
            
            // User requested to add it to the FIRST position
            ul.insertBefore(li, ul.firstChild);
          }
        }
      }
    });
    
    this._dropdownObserver.observe(document.body, { childList: true, subtree: true });
  }
};
