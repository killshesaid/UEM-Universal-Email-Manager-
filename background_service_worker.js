// Universal Email Manager - Service Worker (Manifest V3)

// Installation listener
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Universal Email Manager installed:', details.reason);
  
  // Set default storage values
  chrome.storage.local.set({
    universalEmailActive: false,
    version: '1.0'
  });
});

// Handle messages from popup and content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Service worker received message:', request);
  
  switch (request.action) {
    case 'getActiveTab':
      handleGetActiveTab(sendResponse);
      return true; // Keep message channel open for async response
      
    case 'checkPlatform':
      handleCheckPlatform(request.url, sendResponse);
      return true;
      
    case 'storageGet':
      chrome.storage.local.get(request.keys, sendResponse);
      return true;
      
    case 'storageSet':
      chrome.storage.local.set(request.data, () => {
        sendResponse({ success: true });
      });
      return true;
      
    default:
      sendResponse({ error: 'Unknown action' });
  }
});

// Get active tab information
async function handleGetActiveTab(sendResponse) {
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    sendResponse({ 
      success: true, 
      tab: tabs[0] 
    });
  } catch (error) {
    sendResponse({ 
      success: false, 
      error: error.message 
    });
  }
}

// Check if URL is supported platform
function handleCheckPlatform(url, sendResponse) {
  const supportedPlatforms = [
    'mail.google.com',
    'outlook.live.com',
    'outlook.office.com',
    'outlook.office365.com',
    'outlook.com',
    'mail.yahoo.com',
    'hotmail.com'
  ];
  
  try {
    const hostname = new URL(url).hostname;
    const isSupported = supportedPlatforms.some(platform => hostname.includes(platform));
    
    sendResponse({
      success: true,
      supported: isSupported,
      hostname: hostname
    });
  } catch (error) {
    sendResponse({
      success: false,
      error: 'Invalid URL'
    });
  }
}

// Handle tab updates to refresh content scripts if needed
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    const supportedPlatforms = [
      'mail.google.com',
      'outlook.live.com', 
      'outlook.office.com',
      'outlook.office365.com',
      'outlook.com',
      'mail.yahoo.com',
      'hotmail.com'
    ];
    
    const isEmailPlatform = supportedPlatforms.some(platform => 
      tab.url.includes(platform)
    );
    
    if (isEmailPlatform) {
      // Check if extension should be auto-activated
      chrome.storage.local.get(['universalEmailActive'], (result) => {
        if (result.universalEmailActive) {
          // Send activation message to content script
          chrome.tabs.sendMessage(tabId, { 
            action: 'autoActivate' 
          }).catch(() => {
            // Ignore errors if content script not ready
          });
        }
      });
    }
  }
});

// Handle extension icon click (if popup fails)
chrome.action.onClicked.addListener((tab) => {
  // Fallback activation via content script
  chrome.tabs.sendMessage(tab.id, { 
    action: 'toggle' 
  }).catch(() => {
    console.log('Could not send message to content script');
  });
});

// Keyboard shortcut handler (if defined in manifest)
chrome.commands?.onCommand.addListener((command) => {
  if (command === 'toggle-email-manager') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'toggle' });
      }
    });
  }
});

// Storage change listener
chrome.storage.onChanged.addListener((changes, namespace) => {
  console.log('Storage changed:', changes, namespace);
  
  // Notify all email platform tabs of storage changes
  if (changes.universalEmailActive) {
    chrome.tabs.query({}, (tabs) => {
      tabs.forEach(tab => {
        if (tab.url && isEmailPlatform(tab.url)) {
          chrome.tabs.sendMessage(tab.id, {
            action: 'storageChanged',
            changes: changes
          }).catch(() => {
            // Ignore errors for tabs without content script
          });
        }
      });
    });
  }
});

// Helper function to check if URL is email platform
function isEmailPlatform(url) {
  const platforms = [
    'mail.google.com',
    'outlook.live.com',
    'outlook.office.com', 
    'outlook.office365.com',
    'outlook.com',
    'mail.yahoo.com',
    'hotmail.com'
  ];
  
  return platforms.some(platform => url.includes(platform));
}

// Keep service worker alive
chrome.runtime.onStartup.addListener(() => {
  console.log('Universal Email Manager service worker started');
});

// Alarm to keep service worker active if needed
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'keepAlive') {
    console.log('Service worker keep-alive alarm');
  }
});

// Set up keep-alive alarm
chrome.alarms.create('keepAlive', { 
  delayInMinutes: 1, 
  periodInMinutes: 1 
});
