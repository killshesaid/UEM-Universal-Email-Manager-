// Universal Email Manager - Popup Script (Manifest V3)

// Platform configuration
const platforms = {
  'mail.google.com': { name: 'Gmail', icon: '📧', color: '#dc2626' },
  'outlook.live.com': { name: 'Outlook', icon: '📨', color: '#0078d4' },
  'outlook.office.com': { name: 'Outlook', icon: '📨', color: '#0078d4' },
  'outlook.office365.com': { name: 'Outlook', icon: '📨', color: '#0078d4' },
  'outlook.com': { name: 'Outlook', icon: '📨', color: '#0078d4' },
  'mail.yahoo.com': { name: 'Yahoo Mail', icon: '💌', color: '#720e9e' },
  'hotmail.com': { name: 'Hotmail', icon: '📮', color: '#0078d4' }
};

let currentTab = null;
let isActive = false;

// Initialize popup
async function initializePopup() {
  console.log('🚀 Initializing Universal Email Manager popup...');
  
  try {
    // Get current active tab using chrome.tabs API
    console.log('📑 Getting active tab...');
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!tabs || tabs.length === 0) {
      throw new Error('No active tabs found');
    }
    
    currentTab = tabs[0];
    console.log('✅ Active tab:', currentTab.url);
    
    if (!currentTab || !currentTab.url) {
      throw new Error('Unable to access current tab information');
    }
    
    // Update UI based on current tab
    updatePlatformInfo();
    
    // Get current extension status
    await updateStatus();
    
    // Show main content
    const loading = document.getElementById('loading');
    const mainContent = document.getElementById('main-content');
    
    if (loading) loading.style.display = 'none';
    if (mainContent) mainContent.style.display = 'block';
    
    console.log('✅ Popup initialization complete');
    
  } catch (error) {
    console.error('❌ Error initializing popup:', error);
    
    // Show error state
    const loading = document.getElementById('loading');
    const mainContent = document.getElementById('main-content');
    
    if (loading) loading.style.display = 'none';
    if (mainContent) mainContent.style.display = 'block';
    
    showError(`Initialization error: ${error.message}. Please refresh the page and try again.`);
  }
}

// Update platform information display
function updatePlatformInfo() {
  if (!currentTab || !currentTab.url) {
    showError('Unable to detect current tab');
    return;
  }

  try {
    const hostname = new URL(currentTab.url).hostname;
    const platform = findPlatform(hostname);
    
    if (platform) {
      document.getElementById('platform-icon').textContent = platform.icon;
      document.getElementById('platform-name').textContent = platform.name;
      document.getElementById('platform-url').textContent = hostname;
      document.getElementById('platform-logo').textContent = platform.icon;
      document.getElementById('instructions').style.display = 'block';
      document.getElementById('error-section').style.display = 'none';
      
      // Update header gradient based on platform
      document.body.style.background = `linear-gradient(135deg, ${platform.color}, ${darkenColor(platform.color)})`;
    } else {
      showError(`Unsupported platform: ${hostname}`);
    }
  } catch (error) {
    showError('Error parsing current URL');
  }
}

// Find platform configuration
function findPlatform(hostname) {
  for (const [domain, config] of Object.entries(platforms)) {
    if (hostname.includes(domain)) {
      return config;
    }
  }
  return null;
}

// Update extension status
async function updateStatus() {
  console.log('🔄 Updating extension status...');
  
  if (!currentTab || !currentTab.id) {
    console.log('❌ No current tab for status update');
    isActive = false;
    updateToggleButton();
    return;
  }

  try {
    // First check storage for last known state
    let storageActive = false;
    try {
      const result = await chrome.storage.local.get(['universalEmailActive']);
      storageActive = result.universalEmailActive || false;
      console.log('📦 Storage state:', storageActive);
    } catch (storageError) {
      console.warn('⚠️ Storage read failed:', storageError);
    }
    
    // Then try to get current state from content script with timeout
    try {
      console.log('📨 Checking content script status...');
      
      const response = await Promise.race([
        chrome.tabs.sendMessage(currentTab.id, { action: 'getStatus' }),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Status check timeout')), 3000)
        )
      ]);
      
      if (response && typeof response.active === 'boolean') {
        isActive = response.active;
        console.log('✅ Content script status:', isActive);
        
        // Sync storage if different
        if (isActive !== storageActive) {
          try {
            await chrome.storage.local.set({ universalEmailActive: isActive });
            console.log('🔄 Synced storage with content script state');
          } catch (syncError) {
            console.warn('⚠️ Failed to sync storage:', syncError);
          }
        }
      } else {
        throw new Error('Invalid content script response');
      }
      
    } catch (contentError) {
      // Content script not available, use storage state
      console.log('⚠️ Content script unavailable, using storage state:', contentError.message);
      isActive = storageActive;
    }
    
    updateToggleButton();
    console.log('✅ Status update complete. Active:', isActive);
    
  } catch (error) {
    console.error('❌ Status update failed:', error);
    // Default to inactive on error
    isActive = false;
    updateToggleButton();
  }
}

// Update toggle button appearance
function updateToggleButton() {
  const button = document.getElementById('toggle-button');
  const indicator = document.getElementById('status-indicator');
  const text = document.getElementById('toggle-text');
  
  console.log('🎨 Updating toggle button, active:', isActive);
  
  if (!button || !indicator || !text) {
    console.warn('⚠️ Toggle button elements not found');
    return;
  }
  
  // Reset disabled state
  button.disabled = false;
  
  if (isActive) {
    button.className = 'toggle-button active';
    indicator.className = 'status-indicator active';
    text.textContent = 'Deactivate Email Manager';
    console.log('✅ Button updated to active state');
  } else {
    button.className = 'toggle-button inactive';
    indicator.className = 'status-indicator inactive';
    text.textContent = 'Activate Email Manager';
    console.log('✅ Button updated to inactive state');
  }
}

// Toggle extension
async function toggleExtension() {
  console.log('🔄 Toggle extension clicked, current state:', isActive);
  
  if (!currentTab || !currentTab.id) {
    console.error('❌ No current tab available');
    showError('No active tab found. Please refresh and try again.');
    return;
  }

  try {
    // Show loading state
    const button = document.getElementById('toggle-button');
    const text = document.getElementById('toggle-text');
    
    if (button && text) {
      button.disabled = true;
      text.textContent = 'Loading...';
    }

    console.log('📨 Sending message to content script...');
    
    // Try to send message to content script with timeout
    const response = await Promise.race([
      chrome.tabs.sendMessage(currentTab.id, { action: 'toggle' }),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Content script timeout')), 5000)
      )
    ]);
    
    console.log('📨 Content script response:', response);
    
    if (response && typeof response.active === 'boolean') {
      // Success: content script responded
      isActive = response.active;
      console.log('✅ Extension state updated via content script:', isActive);
      
      // Update storage to persist state
      try {
        await chrome.storage.local.set({ universalEmailActive: isActive });
        console.log('✅ Storage updated successfully');
      } catch (storageError) {
        console.warn('⚠️ Storage update failed:', storageError);
      }
      
      updateToggleButton();
      
      if (isActive) {
        showSuccess('Universal Email Manager activated!');
      } else {
        showSuccess('Universal Email Manager deactivated.');
      }
      
    } else {
      throw new Error('Invalid response from content script');
    }
    
  } catch (error) {
    console.error('❌ Error communicating with content script:', error);
    
    // Fallback: Update state locally and provide instructions
    try {
      isActive = !isActive;
      console.log('🔄 Fallback: toggling state locally to:', isActive);
      
      // Update storage
      await chrome.storage.local.set({ universalEmailActive: isActive });
      console.log('✅ Fallback: Storage updated');
      
      updateToggleButton();
      
      if (isActive) {
        showError('Extension activated! Please refresh the page if the interface doesn\'t appear.');
      } else {
        showError('Extension deactivated. Refresh the page to ensure it\'s fully removed.');
      }
      
      // Auto-hide error after 4 seconds
      setTimeout(() => {
        const errorSection = document.getElementById('error-section');
        if (errorSection) {
          errorSection.style.display = 'none';
        }
      }, 4000);
      
    } catch (fallbackError) {
      console.error('❌ Fallback also failed:', fallbackError);
      showError('Extension communication failed. Please refresh the page and try again.');
    }
  } finally {
    // Re-enable button
    const button = document.getElementById('toggle-button');
    if (button) {
      button.disabled = false;
    }
  }
}

// Show error message
function showError(message) {
  const errorMessage = document.getElementById('error-message');
  const errorSection = document.getElementById('error-section');
  const instructions = document.getElementById('instructions');
  
  if (errorMessage) errorMessage.textContent = message;
  if (errorSection) errorSection.style.display = 'block';
  if (instructions) instructions.style.display = 'none';
}

// Show success message
function showSuccess(message) {
  const errorMessage = document.getElementById('error-message');
  const errorSection = document.getElementById('error-section');
  const instructions = document.getElementById('instructions');
  
  if (errorMessage) {
    errorMessage.textContent = message;
    errorMessage.style.color = '#28a745';
    errorMessage.style.backgroundColor = '#d4edda';
    errorMessage.style.borderColor = '#c3e6cb';
  }
  if (errorSection) errorSection.style.display = 'block';
  if (instructions) instructions.style.display = 'block';
  
  // Auto-hide success message after 3 seconds
  setTimeout(() => {
    if (errorSection) errorSection.style.display = 'none';
    if (errorMessage) {
      // Reset error styling
      errorMessage.style.color = '';
      errorMessage.style.backgroundColor = '';
      errorMessage.style.borderColor = '';
    }
  }, 3000);
}

// Darken color utility
function darkenColor(color) {
  if (color === '#dc2626') return '#b91c1c';
  if (color === '#0078d4') return '#106ebe';
  if (color === '#720e9e') return '#5b0a7a';
  return color;
}

// Storage change listener
if (chrome.storage && chrome.storage.onChanged) {
  chrome.storage.onChanged.addListener((changes, namespace) => {
    console.log('📦 Storage changed:', changes, namespace);
    
    if (changes.universalEmailActive) {
      const newValue = changes.universalEmailActive.newValue;
      const oldValue = changes.universalEmailActive.oldValue;
      
      console.log(`📦 Extension state changed: ${oldValue} → ${newValue}`);
      
      isActive = newValue;
      updateToggleButton();
    }
  });
}

// Event listeners
document.addEventListener('DOMContentLoaded', () => {
  console.log('📄 DOM Content Loaded, setting up popup...');
  
  // Initialize popup
  initializePopup().catch(error => {
    console.error('❌ Failed to initialize popup:', error);
  });
  
  // Setup toggle button listener
  const toggleButton = document.getElementById('toggle-button');
  if (toggleButton) {
    toggleButton.addEventListener('click', (e) => {
      e.preventDefault();
      console.log('🖱️ Toggle button clicked');
      toggleExtension().catch(error => {
        console.error('❌ Toggle failed:', error);
      });
    });
    console.log('✅ Toggle button listener attached');
  } else {
    console.warn('⚠️ Toggle button not found during setup');
  }
});

// Storage change listener
if (chrome.storage && chrome.storage.onChanged) {
  chrome.storage.onChanged.addListener((changes, namespace) => {
    console.log('📦 Storage changed:', changes, namespace);
    
    if (changes.universalEmailActive) {
      const newValue = changes.universalEmailActive.newValue;
      const oldValue = changes.universalEmailActive.oldValue;
      
      console.log(`📦 Extension state changed: ${oldValue} → ${newValue}`);
      
      isActive = newValue;
      updateToggleButton();
    }
  });
}

// Auto-refresh status every 3 seconds when popup is open
let statusInterval;

// Start status monitoring
function startStatusMonitoring() {
  if (statusInterval) {
    clearInterval(statusInterval);
  }
  
  statusInterval = setInterval(() => {
    if (currentTab) {
      updateStatus().catch(error => {
        console.warn('⚠️ Status update failed:', error);
      });
    }
  }, 3000);
  
  console.log('⏱️ Status monitoring started');
}

// Stop status monitoring when popup closes
window.addEventListener('beforeunload', () => {
  if (statusInterval) {
    clearInterval(statusInterval);
    console.log('⏱️ Status monitoring stopped');
  }
});

// Start monitoring after DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(startStatusMonitoring, 1000);
});
