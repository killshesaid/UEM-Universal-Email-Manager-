// Universal Email Manager - Platform Adaptive Email Filtering
// Supports Gmail, Outlook, Yahoo Mail, and Hotmail with smart detection

class UniversalEmailManager {
  constructor() {
    this.isActive = false;
    this.currentPlatform = null;
    this.platformAdapter = null;
    this.selectedEmails = new Set();
    this.currentEmails = [];
    this.currentPage = 0;
    this.emailsPerPage = 250;
    this.isFullScreen = false;
    
    this.init();
  }

  init() {
    console.log('Universal Email Manager loaded');
    
    // Detect current platform
    this.detectPlatform();
    
    // Listen for activation toggle
    this.setupToggleListener();
    
    // Check if should auto-activate
    this.checkActivationState();
  }

  detectPlatform() {
    const hostname = window.location.hostname;
    console.log('Detecting email platform...', hostname);

    if (hostname.includes('mail.google.com')) {
      this.currentPlatform = 'gmail';
      this.platformAdapter = new GmailAdapter(this);
    } else if (hostname.includes('outlook.live.com') || 
               hostname.includes('outlook.office.com') || 
               hostname.includes('outlook.office365.com') ||
               hostname.includes('outlook.com')) {
      this.currentPlatform = 'outlook';
      this.platformAdapter = new OutlookAdapter(this);
    } else if (hostname.includes('mail.yahoo.com')) {
      this.currentPlatform = 'yahoo';
      this.platformAdapter = new YahooAdapter(this);
    } else if (hostname.includes('hotmail.com')) {
      this.currentPlatform = 'hotmail';
      this.platformAdapter = new HotmailAdapter(this);
    } else {
      this.currentPlatform = 'unknown';
      console.log('Unknown email platform');
      return;
    }

    console.log(`Platform detected: ${this.currentPlatform}`);
  }

  setupToggleListener() {
    // Listen for messages from popup/background
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      try {
        if (request.action === 'toggle') {
          this.toggle();
          sendResponse({ active: this.isActive, platform: this.currentPlatform });
        } else if (request.action === 'getStatus') {
          sendResponse({ active: this.isActive, platform: this.currentPlatform });
        } else if (request.action === 'autoActivate') {
          if (!this.isActive) {
            this.activate();
          }
          sendResponse({ activated: true });
        }
      } catch (error) {
        console.error('Error handling message:', error);
        sendResponse({ error: error.message });
      }
      return true; // Keep message channel open
    });

    // Keyboard shortcut listener (Ctrl+Shift+E)
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'E') {
        e.preventDefault();
        this.toggle();
      }
    });
  }

  async checkActivationState() {
    // Check if was previously activated
    try {
      const result = await chrome.storage.local.get(['universalEmailActive']);
      if (result.universalEmailActive) {
        setTimeout(() => this.activate(), 1000);
      }
    } catch (e) {
      console.log('Storage not available, using session state');
    }
  }

  toggle() {
    if (this.isActive) {
      this.deactivate();
    } else {
      this.activate();
    }
  }

  activate() {
    if (!this.platformAdapter) {
      console.log('No platform adapter available');
      return;
    }

    console.log(`Activating Universal Email Manager for ${this.currentPlatform}`);
    this.isActive = true;
    
    // Save state
    try {
      chrome.storage.local.set({ universalEmailActive: true });
    } catch (e) {
      console.log('Could not save activation state');
    }

    // Initialize platform-specific interface
    this.createUniversalInterface();
    this.platformAdapter.initialize();
  }

  deactivate() {
    console.log('Deactivating Universal Email Manager');
    this.isActive = false;
    
    // Save state
    try {
      chrome.storage.local.set({ universalEmailActive: false });
    } catch (e) {
      console.log('Could not save deactivation state');
    }

    // Remove interface
    this.removeUniversalInterface();
    
    if (this.platformAdapter) {
      this.platformAdapter.cleanup();
    }
  }

  createUniversalInterface() {
    // Remove any existing interface
    this.removeUniversalInterface();

    const platformInfo = this.getPlatformInfo();
    
    const container = document.createElement('div');
    container.id = 'universal-email-manager';
    
    // Create header
    const header = document.createElement('div');
    header.className = 'uem-header';
    
    const title = document.createElement('h2');
    title.textContent = `${platformInfo.icon} Universal Email Manager`;
    
    const badge = document.createElement('div');
    badge.className = 'uem-platform-badge';
    badge.textContent = `${platformInfo.name} Mode`;
    
    const controls = document.createElement('div');
    controls.className = 'uem-controls';
    
    const fullscreenBtn = document.createElement('button');
    fullscreenBtn.id = 'uem-fullscreen';
    fullscreenBtn.className = 'uem-btn';
    fullscreenBtn.textContent = '📺';
    
    const refreshBtn = document.createElement('button');
    refreshBtn.id = 'uem-refresh';
    refreshBtn.className = 'uem-btn';
    refreshBtn.textContent = '🔄';
    
    const minimizeBtn = document.createElement('button');
    minimizeBtn.id = 'uem-minimize';
    minimizeBtn.className = 'uem-btn';
    minimizeBtn.textContent = '➖';
    
    const closeBtn = document.createElement('button');
    closeBtn.id = 'uem-close';
    closeBtn.className = 'uem-btn';
    closeBtn.textContent = '❌';
    
    controls.appendChild(fullscreenBtn);
    controls.appendChild(refreshBtn);
    controls.appendChild(minimizeBtn);
    controls.appendChild(closeBtn);
    
    header.appendChild(title);
    header.appendChild(badge);
    header.appendChild(controls);
    
    // Create content area
    const content = document.createElement('div');
    content.className = 'uem-content';
    
    // Create tabs section
    const tabsSection = document.createElement('div');
    tabsSection.className = 'uem-tabs-section';
    
    const tabsHeader = document.createElement('div');
    tabsHeader.className = 'uem-tabs-header';
    
    const tabsTitle = document.createElement('h3');
    tabsTitle.textContent = `📁 ${platformInfo.folderLabel}`;
    
    const tabsContainer = document.createElement('div');
    tabsContainer.id = 'uem-tabs';
    tabsContainer.className = 'uem-tabs';
    
    tabsHeader.appendChild(tabsTitle);
    tabsHeader.appendChild(tabsContainer);
    tabsSection.appendChild(tabsHeader);
    
    // Create main content
    const mainContent = document.createElement('div');
    mainContent.className = 'uem-main-content';
    
    // Email section
    const emailSection = document.createElement('div');
    emailSection.className = 'uem-email-section';
    
    const emailHeader = document.createElement('div');
    emailHeader.className = 'uem-email-header';
    
    const emailTitle = document.createElement('h3');
    emailTitle.innerHTML = '📧 Emails in <span id="uem-current-location">Loading...</span> (<span id="uem-email-count">0</span>)';
    
    const pagination = document.createElement('div');
    pagination.className = 'uem-pagination';
    
    const prevBtn = document.createElement('button');
    prevBtn.id = 'uem-prev';
    prevBtn.className = 'uem-page-btn';
    prevBtn.textContent = '⬅️ Prev 250';
    
    const pageInfo = document.createElement('span');
    pageInfo.id = 'uem-page-info';
    pageInfo.textContent = 'Page 1';
    
    const nextBtn = document.createElement('button');
    nextBtn.id = 'uem-next';
    nextBtn.className = 'uem-page-btn';
    nextBtn.textContent = 'Next 250 ➡️';
    
    pagination.appendChild(prevBtn);
    pagination.appendChild(pageInfo);
    pagination.appendChild(nextBtn);
    
    emailHeader.appendChild(emailTitle);
    emailHeader.appendChild(pagination);
    
    const emailList = document.createElement('div');
    emailList.id = 'uem-email-list';
    emailList.className = 'uem-email-list';
    emailList.innerHTML = '<div class="uem-loading">🔄 Loading emails...</div>';
    
    emailSection.appendChild(emailHeader);
    emailSection.appendChild(emailList);
    
    // Selected section
    const selectedSection = document.createElement('div');
    selectedSection.className = 'uem-selected-section';
    
    const selectedTitle = document.createElement('h3');
    selectedTitle.innerHTML = '✅ Selected for Blocking (<span id="uem-selected-count">0</span>)';
    
    const selectedList = document.createElement('div');
    selectedList.id = 'uem-selected-list';
    selectedList.className = 'uem-selected-list';
    selectedList.innerHTML = '<div class="uem-no-selection">No emails selected</div>';
    
    const createBtn = document.createElement('button');
    createBtn.id = 'uem-create-rules';
    createBtn.className = 'uem-create-btn';
    createBtn.disabled = true;
    createBtn.textContent = `🚫 Create ${platformInfo.ruleType}`;
    
    const clearBtn = document.createElement('button');
    clearBtn.id = 'uem-clear-all';
    clearBtn.className = 'uem-clear-btn';
    clearBtn.textContent = '🗑️ Clear All';
    
    selectedSection.appendChild(selectedTitle);
    selectedSection.appendChild(selectedList);
    selectedSection.appendChild(createBtn);
    selectedSection.appendChild(clearBtn);
    
    // Assemble everything
    mainContent.appendChild(emailSection);
    mainContent.appendChild(selectedSection);
    
    content.appendChild(tabsSection);
    content.appendChild(mainContent);
    
    container.appendChild(header);
    container.appendChild(content);

    // Add styles
    this.addUniversalStyles();
    
    // Add to page
    document.body.appendChild(container);
    
    // Make draggable
    this.makeDraggable(container);
    
    // Setup event listeners
    this.setupInterfaceEvents();
    
    // Initialize platform-specific tabs
    this.initializeTabs();
  }

  removeUniversalInterface() {
    const existing = document.getElementById('universal-email-manager');
    if (existing) {
      existing.remove();
    }
    
    // Remove styles
    const styles = document.getElementById('uem-styles');
    if (styles) {
      styles.remove();
    }
  }

  getPlatformInfo() {
    const platformData = {
      gmail: {
        name: 'Gmail',
        icon: '📧',
        color: '#dc2626',
        folderLabel: 'Gmail Tabs',
        ruleType: 'Gmail Filters'
      },
      outlook: {
        name: 'Outlook',
        icon: '📨',
        color: '#0078d4',
        folderLabel: 'Outlook Folders',
        ruleType: 'Outlook Rules'
      },
      yahoo: {
        name: 'Yahoo Mail',
        icon: '💌',
        color: '#720e9e',
        folderLabel: 'Yahoo Folders',
        ruleType: 'Yahoo Filters'
      },
      hotmail: {
        name: 'Hotmail',
        icon: '📮',
        color: '#0078d4',
        folderLabel: 'Hotmail Folders',
        ruleType: 'Hotmail Rules'
      }
    };

    return platformData[this.currentPlatform] || {
      name: 'Unknown',
      icon: '📧',
      color: '#666666',
      folderLabel: 'Folders',
      ruleType: 'Rules'
    };
  }

  addUniversalStyles() {
    if (document.getElementById('uem-styles')) return;

    const platformInfo = this.getPlatformInfo();
    const style = document.createElement('style');
    style.id = 'uem-styles';
    style.textContent = `
      #universal-email-manager {
        position: fixed;
        top: 60px;
        right: 20px;
        width: 1000px;
        height: 700px;
        background: linear-gradient(135deg, ${platformInfo.color} 0%, ${this.darkenColor(platformInfo.color)} 100%);
        border-radius: 12px;
        box-shadow: 0 20px 40px rgba(0,0,0,0.3);
        z-index: 999999;
        font-family: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif;
        color: white;
        display: flex;
        flex-direction: column;
        transition: all 0.3s ease;
        resize: both;
        overflow: hidden;
        max-height: calc(100vh - 80px);
      }

      #universal-email-manager.fullscreen {
        top: 10px;
        left: 10px;
        right: 10px;
        bottom: 10px;
        width: calc(100vw - 20px);
        height: calc(100vh - 20px);
        border-radius: 8px;
      }

      #universal-email-manager.minimized {
        height: 60px;
        width: 400px;
      }

      .uem-header {
        background: rgba(0,0,0,0.2);
        padding: 15px 20px;
        display: flex;
        align-items: center;
        gap: 15px;
        border-bottom: 1px solid rgba(255,255,255,0.2);
        cursor: move;
        user-select: none;
      }

      .uem-header h2 {
        margin: 0;
        font-size: 18px;
        font-weight: 600;
        flex: 1;
      }

      .uem-platform-badge {
        background: rgba(255,255,255,0.2);
        padding: 4px 12px;
        border-radius: 20px;
        font-size: 12px;
        font-weight: 500;
        border: 1px solid rgba(255,255,255,0.3);
      }

      .uem-controls {
        display: flex;
        gap: 8px;
      }

      .uem-btn, .uem-page-btn, .uem-create-btn, .uem-clear-btn, .uem-tab-btn {
        background: rgba(255,255,255,0.2);
        border: 1px solid rgba(255,255,255,0.3);
        color: white;
        padding: 6px 10px;
        border-radius: 6px;
        cursor: pointer;
        font-size: 11px;
        transition: all 0.2s ease;
        font-family: inherit;
      }

      .uem-btn:hover, .uem-page-btn:hover, .uem-create-btn:hover:not(:disabled), .uem-clear-btn:hover, .uem-tab-btn:hover {
        background: rgba(255,255,255,0.3);
        transform: translateY(-1px);
      }

      .uem-content {
        flex: 1;
        display: flex;
        flex-direction: column;
        background: white;
        color: #333;
        overflow: hidden;
        min-height: 0;
      }

      .uem-content.hidden {
        display: none;
      }

      .uem-tabs-section {
        background: #f8fafc;
        border-bottom: 1px solid #e5e7eb;
        padding: 15px;
      }

      .uem-tabs-header h3 {
        margin: 0 0 10px 0;
        font-size: 14px;
        color: #374151;
      }

      .uem-tabs {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }

      .uem-tab-btn {
        background: #6b7280;
        color: white;
        border: none;
        padding: 6px 12px;
        border-radius: 4px;
        font-size: 11px;
        text-transform: capitalize;
      }

      .uem-tab-btn.active {
        background: ${platformInfo.color};
      }

      .uem-main-content {
        flex: 1;
        display: flex;
        min-height: 0;
        overflow: hidden;
      }

      .uem-email-section {
        flex: 2;
        display: flex;
        flex-direction: column;
        border-right: 1px solid #e5e7eb;
        min-height: 0;
      }

      .uem-email-header {
        background: #f9fafb;
        padding: 15px;
        border-bottom: 1px solid #e5e7eb;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }

      .uem-email-header h3 {
        margin: 0;
        font-size: 16px;
        color: #374151;
      }

      .uem-pagination {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .uem-page-btn {
        background: ${platformInfo.color};
        color: white;
        border: none;
        padding: 6px 12px;
        border-radius: 4px;
        font-size: 11px;
      }

      .uem-page-btn:disabled {
        background: #9ca3af;
        cursor: not-allowed;
        transform: none;
      }

      #uem-page-info {
        font-size: 12px;
        color: #6b7280;
        min-width: 100px;
        text-align: center;
      }

      .uem-email-list {
        flex: 1;
        overflow-y: auto;
        padding: 5px;
        background: white;
      }

      .uem-email-item {
        display: flex;
        align-items: flex-start;
        padding: 4px 8px;
        border: 1px solid #e5e7eb;
        border-radius: 4px;
        margin-bottom: 2px;
        transition: all 0.2s ease;
        background: white;
        min-height: 45px;
      }

      .uem-email-item:hover {
        background: #f8fafc;
        border-color: ${platformInfo.color};
        transform: translateX(2px);
      }

      .uem-email-item.selected {
        background: #eff6ff;
        border-color: ${platformInfo.color};
        border-width: 2px;
      }

      .uem-checkbox {
        width: 14px;
        height: 14px;
        margin-right: 8px;
        margin-top: 1px;
        cursor: pointer;
        accent-color: ${platformInfo.color};
        flex-shrink: 0;
      }

      .uem-email-details {
        flex: 1;
        min-width: 0;
      }

      .uem-email-sender {
        font-weight: 600;
        color: #374151;
        font-size: 11px;
        margin-bottom: 1px;
        word-break: break-all;
        line-height: 1.2;
      }

      .uem-email-subject {
        color: #1f2937;
        font-size: 10px;
        margin-bottom: 2px;
        font-weight: 500;
        line-height: 1.2;
      }

      .uem-email-preview {
        color: #6b7280;
        font-size: 9px;
        line-height: 1.3;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
        text-overflow: ellipsis;
        max-height: 23px;
      }

      .uem-selected-section {
        flex: 1;
        display: flex;
        flex-direction: column;
        background: #f9fafb;
        min-width: 300px;
        max-width: 350px;
        min-height: 0;
      }

      .uem-selected-section h3 {
        margin: 0;
        padding: 15px;
        font-size: 16px;
        color: #374151;
        border-bottom: 1px solid #e5e7eb;
      }

      .uem-selected-list {
        flex: 1;
        overflow-y: auto;
        padding: 5px;
      }

      .uem-selected-item {
        background: white;
        border: 1px solid #e5e7eb;
        border-radius: 4px;
        padding: 6px 8px;
        margin-bottom: 3px;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }

      .uem-selected-info {
        flex: 1;
        min-width: 0;
      }

      .uem-selected-sender {
        font-weight: 600;
        font-size: 10px;
        color: #374151;
        word-break: break-all;
        margin-bottom: 2px;
        line-height: 1.2;
      }

      .uem-selected-subject {
        font-size: 9px;
        color: #6b7280;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        line-height: 1.2;
      }

      .uem-remove-btn {
        background: #ef4444;
        color: white;
        border: none;
        border-radius: 50%;
        width: 18px;
        height: 18px;
        cursor: pointer;
        font-size: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-left: 6px;
        flex-shrink: 0;
      }

      .uem-create-btn {
        margin: 15px;
        background: ${platformInfo.color};
        color: white;
        border: none;
        padding: 15px;
        border-radius: 8px;
        font-weight: 600;
        font-size: 14px;
      }

      .uem-create-btn:disabled {
        background: #9ca3af;
        cursor: not-allowed;
        transform: none;
      }

      .uem-clear-btn {
        margin: 0 15px 15px 15px;
        background: #6b7280;
        color: white;
        border: none;
        padding: 10px;
        border-radius: 6px;
        font-size: 12px;
      }

      .uem-loading, .uem-no-selection {
        text-align: center;
        padding: 20px;
        color: #9ca3af;
        font-size: 12px;
      }

      .uem-loading {
        padding: 40px;
        font-size: 14px;
      }

      /* Scrollbar styling */
      .uem-email-list::-webkit-scrollbar,
      .uem-selected-list::-webkit-scrollbar {
        width: 8px;
      }

      .uem-email-list::-webkit-scrollbar-track,
      .uem-selected-list::-webkit-scrollbar-track {
        background: #f1f5f9;
      }

      .uem-email-list::-webkit-scrollbar-thumb,
      .uem-selected-list::-webkit-scrollbar-thumb {
        background: #cbd5e1;
        border-radius: 4px;
      }

      .uem-email-list::-webkit-scrollbar-thumb:hover,
      .uem-selected-list::-webkit-scrollbar-thumb:hover {
        background: #94a3b8;
      }
    `;

    document.head.appendChild(style);
  }

  darkenColor(color) {
    // Simple color darkening function
    if (color === '#dc2626') return '#b91c1c';
    if (color === '#0078d4') return '#106ebe';
    if (color === '#720e9e') return '#5b0a7a';
    return color;
  }

  makeDraggable(element) {
    let isDragging = false;
    let startX, startY, startLeft, startTop;

    const header = element.querySelector('.uem-header');
    
    header.addEventListener('mousedown', (e) => {
      if (e.target.closest('.uem-controls')) return;
      
      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;
      startLeft = element.offsetLeft;
      startTop = element.offsetTop;
      
      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
      
      e.preventDefault();
    });

    function onMouseMove(e) {
      if (!isDragging) return;
      
      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;
      
      element.style.left = (startLeft + deltaX) + 'px';
      element.style.top = (startTop + deltaY) + 'px';
      element.style.right = 'auto';
      element.style.bottom = 'auto';
    }

    function onMouseUp() {
      isDragging = false;
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    }
  }

  setupInterfaceEvents() {
    // Header controls
    const fullscreenBtn = document.getElementById('uem-fullscreen');
    const minimizeBtn = document.getElementById('uem-minimize');
    const closeBtn = document.getElementById('uem-close');
    const refreshBtn = document.getElementById('uem-refresh');
    
    if (fullscreenBtn) {
      fullscreenBtn.addEventListener('click', () => this.toggleFullscreen());
    }
    
    if (minimizeBtn) {
      minimizeBtn.addEventListener('click', () => this.toggleMinimize());
    }
    
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.deactivate());
    }
    
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => this.refreshEmails());
    }

    // Pagination
    const prevBtn = document.getElementById('uem-prev');
    const nextBtn = document.getElementById('uem-next');
    
    if (prevBtn) {
      prevBtn.addEventListener('click', () => this.previousPage());
    }
    
    if (nextBtn) {
      nextBtn.addEventListener('click', () => this.nextPage());
    }

    // Selection controls
    const clearBtn = document.getElementById('uem-clear-all');
    const createBtn = document.getElementById('uem-create-rules');
    
    if (clearBtn) {
      clearBtn.addEventListener('click', () => this.clearSelection());
    }
    
    if (createBtn) {
      createBtn.addEventListener('click', () => this.createRules());
    }
  }

  initializeTabs() {
    if (this.platformAdapter && this.platformAdapter.createTabs) {
      this.platformAdapter.createTabs();
    }
  }

  toggleFullscreen() {
    const container = document.getElementById('universal-email-manager');
    const btn = document.getElementById('uem-fullscreen');
    
    if (!container || !btn) return;
    
    this.isFullScreen = !this.isFullScreen;
    
    if (this.isFullScreen) {
      container.classList.add('fullscreen');
      btn.textContent = '🪟';
    } else {
      container.classList.remove('fullscreen');
      btn.textContent = '📺';
    }
  }

  toggleMinimize() {
    const container = document.getElementById('universal-email-manager');
    const content = container?.querySelector('.uem-content');
    const btn = document.getElementById('uem-minimize');
    
    if (!container || !content || !btn) return;
    
    if (container.classList.contains('minimized')) {
      container.classList.remove('minimized');
      content.classList.remove('hidden');
      btn.textContent = '➖';
    } else {
      container.classList.add('minimized');
      content.classList.add('hidden');
      btn.textContent = '⬆️';
    }
  }

  refreshEmails() {
    console.log('🔄 Manual refresh requested...');
    
    if (this.platformAdapter && this.platformAdapter.extractEmails) {
      // Force a fresh extraction
      this.platformAdapter.extractEmails();
      
      // For Outlook, also try brute force if normal extraction fails
      if (this.currentPlatform === 'outlook') {
        setTimeout(() => {
          if (this.currentEmails.length === 0) {
            console.log('🔄 No emails found, trying Outlook brute force...');
            if (this.platformAdapter.bruteForceEmailDetection) {
              const bruteForceEmails = this.platformAdapter.bruteForceEmailDetection();
              if (bruteForceEmails.length > 0) {
                console.log(`🎉 Brute force found ${bruteForceEmails.length} emails, processing...`);
                const emails = [];
                bruteForceEmails.forEach(item => {
                  const email = this.platformAdapter.extractOutlookData(item);
                  if (email.sender && email.sender.includes('@')) {
                    emails.push(email);
                  }
                });
                this.setEmails(emails, 'Brute Force Detection');
              }
            }
          }
        }, 2000);
      }
    }
  }

  previousPage() {
    if (this.currentPage > 0) {
      this.currentPage--;
      this.displayCurrentPage();
    }
  }

  nextPage() {
    const totalPages = Math.ceil(this.currentEmails.length / this.emailsPerPage);
    if (this.currentPage < totalPages - 1) {
      this.currentPage++;
      this.displayCurrentPage();
    }
  }

  clearSelection() {
    this.selectedEmails.clear();
    
    // Uncheck all checkboxes
    document.querySelectorAll('.uem-checkbox:checked').forEach(checkbox => {
      checkbox.checked = false;
      const emailItem = checkbox.closest('.uem-email-item');
      if (emailItem) {
        emailItem.classList.remove('selected');
      }
    });

    this.updateSelectedList();
  }

  createRules() {
    if (this.platformAdapter && this.platformAdapter.createRules) {
      const selectedSenders = Array.from(this.selectedEmails).map(email => email.sender);
      this.platformAdapter.createRules(selectedSenders);
    }
  }

  displayCurrentPage() {
    const emailList = document.getElementById('uem-email-list');
    if (!emailList) return;
    
    const startIndex = this.currentPage * this.emailsPerPage;
    const endIndex = Math.min(startIndex + this.emailsPerPage, this.currentEmails.length);
    const pageEmails = this.currentEmails.slice(startIndex, endIndex);

    if (pageEmails.length === 0) {
      emailList.innerHTML = '<div class="uem-loading">No emails found. Try refreshing or switch tabs.</div>';
      return;
    }

    emailList.innerHTML = '';

    pageEmails.forEach((email) => {
      const emailElement = document.createElement('div');
      emailElement.className = 'uem-email-item';
      
      // Check if this email is already selected
      const isSelected = Array.from(this.selectedEmails).some(selected => 
        selected.sender === email.sender && selected.subject === email.subject);
      
      if (isSelected) {
        emailElement.classList.add('selected');
      }

      // Create checkbox
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'uem-checkbox';
      checkbox.checked = isSelected;
      checkbox.setAttribute('data-sender', email.sender || '');
      checkbox.setAttribute('data-subject', email.subject || '');

      // Create details container
      const details = document.createElement('div');
      details.className = 'uem-email-details';

      const sender = document.createElement('div');
      sender.className = 'uem-email-sender';
      sender.textContent = email.sender || 'Unknown Sender';

      const subject = document.createElement('div');
      subject.className = 'uem-email-subject';
      subject.textContent = email.subject || 'No Subject';

      const preview = document.createElement('div');
      preview.className = 'uem-email-preview';
      preview.textContent = email.preview || 'No preview available';

      details.appendChild(sender);
      details.appendChild(subject);
      details.appendChild(preview);

      emailElement.appendChild(checkbox);
      emailElement.appendChild(details);
      emailList.appendChild(emailElement);

      // Add checkbox event listener
      checkbox.addEventListener('change', (e) => {
        this.handleEmailSelection(e, email);
      });
    });

    // Update pagination info
    const totalPages = Math.ceil(this.currentEmails.length / this.emailsPerPage);
    const pageInfo = document.getElementById('uem-page-info');
    if (pageInfo) {
      pageInfo.textContent = `Page ${this.currentPage + 1} of ${totalPages}`;
    }
    
    // Update button states
    const prevBtn = document.getElementById('uem-prev');
    const nextBtn = document.getElementById('uem-next');
    if (prevBtn) prevBtn.disabled = this.currentPage === 0;
    if (nextBtn) nextBtn.disabled = this.currentPage >= totalPages - 1;
  }

  handleEmailSelection(event, email) {
    const checkbox = event.target;
    const emailItem = checkbox.closest('.uem-email-item');

    if (checkbox.checked) {
      this.selectedEmails.add(email);
      if (emailItem) {
        emailItem.classList.add('selected');
      }
    } else {
      // Find and remove the email from selection
      this.selectedEmails.forEach(selectedEmail => {
        if (selectedEmail.sender === email.sender && selectedEmail.subject === email.subject) {
          this.selectedEmails.delete(selectedEmail);
        }
      });
      if (emailItem) {
        emailItem.classList.remove('selected');
      }
    }

    this.updateSelectedList();
  }

  updateSelectedList() {
    const selectedList = document.getElementById('uem-selected-list');
    const selectedCount = document.getElementById('uem-selected-count');
    const createBtn = document.getElementById('uem-create-rules');
    
    if (!selectedList || !selectedCount) return;
    
    selectedCount.textContent = this.selectedEmails.size;
    
    if (this.selectedEmails.size === 0) {
      selectedList.innerHTML = '<div class="uem-no-selection">No emails selected</div>';
      if (createBtn) createBtn.disabled = true;
    } else {
      selectedList.innerHTML = '';
      
      Array.from(this.selectedEmails).forEach(email => {
        const selectedItem = document.createElement('div');
        selectedItem.className = 'uem-selected-item';
        
        const info = document.createElement('div');
        info.className = 'uem-selected-info';
        
        const sender = document.createElement('div');
        sender.className = 'uem-selected-sender';
        sender.textContent = email.sender || 'Unknown Sender';
        
        const subject = document.createElement('div');
        subject.className = 'uem-selected-subject';
        subject.textContent = email.subject || 'No Subject';
        
        info.appendChild(sender);
        info.appendChild(subject);
        
        const removeBtn = document.createElement('button');
        removeBtn.className = 'uem-remove-btn';
        removeBtn.textContent = '×';
        removeBtn.setAttribute('data-sender', email.sender || '');
        removeBtn.setAttribute('data-subject', email.subject || '');
        
        selectedItem.appendChild(info);
        selectedItem.appendChild(removeBtn);
        selectedList.appendChild(selectedItem);
        
        // Add remove button event listener
        removeBtn.addEventListener('click', () => {
          this.removeEmailFromSelection(email);
        });
      });
      
      if (createBtn) createBtn.disabled = false;
    }
  }

  removeEmailFromSelection(emailToRemove) {
    this.selectedEmails.delete(emailToRemove);
    
    // Uncheck corresponding checkbox if visible
    document.querySelectorAll('.uem-checkbox').forEach(checkbox => {
      if (checkbox.getAttribute('data-sender') === emailToRemove.sender && 
          checkbox.getAttribute('data-subject') === emailToRemove.subject) {
        checkbox.checked = false;
        const emailItem = checkbox.closest('.uem-email-item');
        if (emailItem) {
          emailItem.classList.remove('selected');
        }
      }
    });
    
    this.updateSelectedList();
  }

  updateEmailCount(count, location = 'Current View') {
    const countEl = document.getElementById('uem-email-count');
    const locationEl = document.getElementById('uem-current-location');
    
    if (countEl) countEl.textContent = count;
    if (locationEl) locationEl.textContent = location;
  }

  // Public methods for platform adapters
  setEmails(emails, location = 'Current View') {
    this.currentEmails = emails;
    this.currentPage = 0;
    this.updateEmailCount(emails.length, location);
    this.displayCurrentPage();
    
    // Show helpful message if no emails found
    if (emails.length === 0) {
      console.log('📧 No emails found for display');
      
      // Add helpful message to the email list
      const emailList = document.getElementById('uem-email-list');
      if (emailList) {
        emailList.innerHTML = `
          <div class="uem-loading">
            <h4>📧 No emails detected</h4>
            <p>Trying to find emails in ${location}...</p>
            <p><strong>Try these steps:</strong></p>
            <ol style="text-align: left; margin: 10px 0;">
              <li>Wait 10-15 seconds for Outlook to fully load</li>
              <li>Click the "🔄" refresh button above</li>
              <li>Switch to a folder with emails</li>
              <li>Scroll down to load more emails</li>
            </ol>
            <p style="font-size: 11px; color: #666;">
              Extension is active and scanning for emails...
            </p>
          </div>
        `;
      }
    }
  }

  addEmails(emails) {
    this.currentEmails = this.currentEmails.concat(emails);
    this.updateEmailCount(this.currentEmails.length);
    this.displayCurrentPage();
  }
}

// Platform Adapters

class GmailAdapter {
  constructor(manager) {
    this.manager = manager;
    this.observer = null;
  }

  initialize() {
    this.createTabs();
    this.setupObserver();
    this.extractEmails();
  }

  createTabs() {
    const tabsContainer = document.getElementById('uem-tabs');
    if (!tabsContainer) return;
    
    const tabs = [
      { id: 'inbox', label: '📥 Inbox', selector: 'div[role="main"] table tbody tr' },
      { id: 'promotions', label: '🏷️ Promotions', selector: '[data-category="promotions"] tr' },
      { id: 'social', label: '👥 Social', selector: '[data-category="social"] tr' },
      { id: 'updates', label: '📢 Updates', selector: '[data-category="updates"] tr' },
      { id: 'spam', label: '🗑️ Spam', selector: '[gh="spam"] tr' }
    ];

    tabsContainer.innerHTML = '';
    
    tabs.forEach((tab, index) => {
      const button = document.createElement('button');
      button.className = `uem-tab-btn ${index === 0 ? 'active' : ''}`;
      button.textContent = tab.label;
      button.addEventListener('click', () => {
        this.switchTab(tab, button);
      });
      tabsContainer.appendChild(button);
    });
  }

  switchTab(tab, button) {
    // Update active tab
    document.querySelectorAll('.uem-tab-btn').forEach(btn => btn.classList.remove('active'));
    button.classList.add('active');
    
    // Extract emails for this tab
    this.extractEmails(tab.selector, tab.label);
  }

  extractEmails(selector = 'div[role="main"] table tbody tr', location = 'Inbox') {
    const emailElements = document.querySelectorAll(selector);
    const emails = [];

    emailElements.forEach(row => {
      if (row.querySelector('[email]') || row.querySelector('span[title*="@"]')) {
        const email = this.extractGmailData(row);
        if (email.sender && email.sender !== 'Unknown') {
          emails.push(email);
        }
      }
    });

    this.manager.setEmails(emails, location);
  }

  extractGmailData(emailRow) {
    let senderEmail = 'Unknown';
    let subject = 'No Subject';
    let preview = 'No preview available';
    
    // Extract sender
    const senderSelectors = [
      '[email]',
      'span[title*="@"]',
      '[data-hovercard-id*="@"]',
      'span[name][email]'
    ];
    
    for (const selector of senderSelectors) {
      const element = emailRow.querySelector(selector);
      if (element) {
        senderEmail = element.getAttribute('email') || 
                     element.getAttribute('title') ||
                     element.getAttribute('data-hovercard-id') ||
                     element.textContent.trim();
        break;
      }
    }
    
    // Extract subject
    const subjectElement = emailRow.querySelector('[data-thread-id] span b') ||
                          emailRow.querySelector('span[id]:not([class])') ||
                          emailRow.querySelector('.bog');
    
    if (subjectElement) {
      subject = subjectElement.textContent.trim();
    }

    // Extract preview text
    const previewElement = emailRow.querySelector('.y2') || 
                          emailRow.querySelector('[data-thread-id] span:not(b)');
    if (previewElement) {
      preview = previewElement.textContent.trim();
    }
    
    // Clean up email address
    const emailMatch = senderEmail.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
    if (emailMatch) {
      senderEmail = emailMatch[1];
    }
    
    return {
      sender: senderEmail,
      subject: subject,
      preview: preview,
      timestamp: Date.now()
    };
  }

  setupObserver() {
    this.observer = new MutationObserver(() => {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = setTimeout(() => {
        this.extractEmails();
      }, 2000);
    });
    
    const targetNode = document.querySelector('[role="main"]') || document.body;
    this.observer.observe(targetNode, {
      childList: true,
      subtree: true
    });
  }

  createRules(selectedSenders) {
    const filterQuery = `from:(${selectedSenders.join(' OR ')})`;
    const settingsUrl = `https://mail.google.com/mail/u/0/#settings/filters`;
    const filterUrl = `https://mail.google.com/mail/u/0/#advanced-search/query=${encodeURIComponent(filterQuery)}`;
    
    window.open(settingsUrl, '_blank');
    setTimeout(() => {
      window.open(filterUrl, '_blank');
    }, 1000);

    this.showGmailInstructions(filterQuery);
  }

  showGmailInstructions(query) {
    alert(`Gmail filter will be created!\n\nTwo tabs opened:\n1. Settings tab: Shows your filters\n2. Filter tab: Pre-filled with your selections\n\nIn the filter tab:\n1. Click "Create filter"\n2. Choose "Delete it" (moves to trash)\n3. Click "Create filter" again\n\nFilter Query: ${query}`);
  }

  cleanup() {
    if (this.observer) {
      this.observer.disconnect();
    }
  }
}

class OutlookAdapter {
  constructor(manager) {
    this.manager = manager;
    this.observer = null;
  }

  initialize() {
    console.log('🚀 Outlook: Initializing adapter...');
    this.createTabs();
    this.setupObserver();
    
    // Wait longer for Outlook's slow loading, then try multiple times
    setTimeout(() => {
      console.log('🔍 Outlook: First extraction attempt...');
      this.extractEmails();
    }, 3000);
    
    setTimeout(() => {
      console.log('🔍 Outlook: Second extraction attempt...');
      this.extractEmails();
    }, 6000);
    
    setTimeout(() => {
      console.log('🔍 Outlook: Final extraction attempt...');
      this.extractEmails();
    }, 10000);
  }

  createTabs() {
    const tabsContainer = document.getElementById('uem-tabs');
    if (!tabsContainer) return;
    
    const tabs = [
      { id: 'inbox', label: '📥 Inbox', selector: this.getInboxSelector() },
      { id: 'junk', label: '🗑️ Junk', selector: this.getJunkSelector() },
      { id: 'sent', label: '📤 Sent', selector: this.getSentSelector() },
      { id: 'deleted', label: '🗂️ Deleted', selector: this.getDeletedSelector() }
    ];

    tabsContainer.innerHTML = '';
    
    tabs.forEach((tab, index) => {
      const button = document.createElement('button');
      button.className = `uem-tab-btn ${index === 0 ? 'active' : ''}`;
      button.textContent = tab.label;
      button.addEventListener('click', () => {
        this.switchTab(tab, button);
      });
      tabsContainer.appendChild(button);
    });
  }

  getInboxSelector() {
    // Comprehensive selectors for various Outlook layouts
    return [
      // Modern Outlook selectors
      '[role="listitem"][aria-label*="email" i]',
      '[role="listitem"][aria-label*="message" i]',
      '[role="listitem"] [title*="@"]',
      '[role="row"] [title*="@"]',
      
      // Classic Outlook selectors  
      '[data-convid]',
      '.ms-List-cell[role="listitem"]',
      '.ms-DetailsRow',
      '.ms-FocusZone [role="listitem"]',
      
      // Generic email containers
      'div[role="row"][aria-label*="@"]',
      'div[role="listitem"]:has([title*="@"])',
      '[role="listitem"]:has([aria-label*="@"])',
      
      // Broad selectors
      '[role="listitem"]',
      '[role="row"]',
      '.ms-List-cell',
      'div[data-testid*="message"]',
      
      // Last resort - any clickable email-like elements
      'div[tabindex="0"]:has([title*="@"])',
      'div[aria-describedby]:has([title*="@"])',
      '[role="button"]:has([title*="@"])'
    ].join(', ');
  }

  getJunkSelector() {
    return [
      '[aria-label*="junk" i] [role="listitem"]',
      '[aria-label*="spam" i] [role="listitem"]',
      '.ms-List-cell[role="listitem"]'
    ].join(', ');
  }

  getSentSelector() {
    return [
      '[aria-label*="sent" i] [role="listitem"]',
      '.ms-List-cell[role="listitem"]'
    ].join(', ');
  }

  getDeletedSelector() {
    return [
      '[aria-label*="deleted" i] [role="listitem"]',
      '[aria-label*="trash" i] [role="listitem"]',
      '.ms-List-cell[role="listitem"]'
    ].join(', ');
  }

  switchTab(tab, button) {
    document.querySelectorAll('.uem-tab-btn').forEach(btn => btn.classList.remove('active'));
    button.classList.add('active');
    
    this.extractEmails(tab.selector, tab.label);
  }

  extractEmails(selector = null, location = 'Inbox') {
    if (!selector) {
      selector = this.getInboxSelector();
    }

    console.log('🔍 Outlook: Starting email extraction...');
    console.log('🔍 Outlook: Using selector:', selector);
    console.log('🔍 Outlook: Page readyState:', document.readyState);
    console.log('🔍 Outlook: URL:', window.location.href);
    
    // Check if page seems loaded
    const mainContent = document.querySelector('[role="main"]');
    const listItems = document.querySelectorAll('[role="listitem"]');
    console.log('🔍 Outlook: Main content found:', !!mainContent);
    console.log('🔍 Outlook: Total list items on page:', listItems.length);
    
    // Try multiple approaches to find emails
    let emailElements = [];
    
    // First try the provided selector
    try {
      emailElements = Array.from(document.querySelectorAll(selector));
      console.log('🔍 Outlook: Primary selector found:', emailElements.length, 'elements');
    } catch (e) {
      console.log('❌ Outlook: Primary selector failed:', e.message);
    }

    // Fallback selectors if primary fails
    if (emailElements.length === 0) {
      console.log('🔄 Outlook: Trying fallback selectors...');
      
      const fallbackSelectors = [
        '[role="listitem"]',
        '.ms-List-cell',
        '[data-testid*="message"]',
        '[aria-label*="@"]',
        'div[role="row"]',
        '.ms-DetailsRow'
      ];

      for (const fallback of fallbackSelectors) {
        try {
          const elements = document.querySelectorAll(fallback);
          console.log(`🔍 Outlook: Fallback "${fallback}" found:`, elements.length, 'elements');
          
          // Filter to only email-like elements
          emailElements = Array.from(elements).filter(el => {
            const text = el.textContent || '';
            const hasEmail = text.includes('@') || 
                           el.querySelector('[title*="@"]') ||
                           el.querySelector('[aria-label*="@"]');
            const hasContent = text.length > 10;
            return hasEmail && hasContent;
          });
          
          console.log(`🔍 Outlook: After filtering "${fallback}":`, emailElements.length, 'email-like elements');
          
          if (emailElements.length > 0) {
            console.log(`✅ Outlook: Success with fallback: ${fallback}`);
            break;
          }
        } catch (e) {
          console.log(`❌ Outlook: Fallback "${fallback}" failed:`, e.message);
          continue;
        }
      }
    }

    // If still no emails, try brute force approach
    if (emailElements.length === 0) {
      console.log('🔨 Outlook: Trying brute force email detection...');
      emailElements = this.bruteForceEmailDetection();
    }

    console.log(`📊 Outlook: Final count: ${emailElements.length} email elements found`);

    // If still no emails, provide diagnostic info
    if (emailElements.length === 0) {
      console.log('⚠️ Outlook: No emails found. Diagnostic info:');
      console.log('   - Page title:', document.title);
      console.log('   - Body classes:', document.body.className);
      console.log('   - All role=listitem:', document.querySelectorAll('[role="listitem"]').length);
      console.log('   - Elements with @:', document.querySelectorAll('*').length, 'total elements');
      
      // Search for any email addresses in page
      const pageText = document.body.textContent || '';
      const emailMatches = pageText.match(/[\w\.-]+@[\w\.-]+\.\w+/g);
      console.log('   - Email addresses found in page text:', emailMatches ? emailMatches.length : 0);
      if (emailMatches) {
        console.log('   - Sample emails:', emailMatches.slice(0, 5));
      }
    }

    const emails = [];
    emailElements.forEach((item, index) => {
      try {
        console.log(`📧 Outlook: Processing email ${index + 1}/${emailElements.length}`);
        const email = this.extractOutlookData(item);
        if (email.sender && email.sender !== 'Unknown' && email.sender.includes('@')) {
          emails.push(email);
          console.log(`✅ Outlook: Extracted: ${email.sender} - ${email.subject}`);
        } else {
          console.log(`❌ Outlook: Skipped invalid email:`, email);
        }
      } catch (e) {
        console.log(`❌ Outlook: Error extracting email ${index}:`, e);
      }
    });

    console.log(`🎉 Outlook: Successfully extracted ${emails.length} valid emails`);
    this.manager.setEmails(emails, location);
    
    // Send status update
    if (emails.length === 0) {
      console.log('💡 Outlook: No emails found. Suggestions:');
      console.log('   1. Wait for Outlook to fully load (10-15 seconds)');
      console.log('   2. Refresh the page (F5)');
      console.log('   3. Try switching folders in Outlook');
      console.log('   4. Check if you are logged in properly');
    }
  }

  extractOutlookData(emailItem) {
    let senderEmail = 'Unknown';
    let subject = 'No Subject';
    let preview = 'No preview available';

    try {
      // Multiple strategies to extract sender email
      const senderSelectors = [
        '[title*="@"]',
        '[aria-label*="@"]',
        '[data-testid*="sender"]',
        '.ms-Persona-primaryText',
        '.ms-Persona-secondaryText',
        '[role="heading"] + * [title*="@"]',
        'span[title*="@"]',
        'div[title*="@"]'
      ];

      for (const selector of senderSelectors) {
        const element = emailItem.querySelector(selector);
        if (element) {
          const potentialEmail = element.title || element.textContent || element.getAttribute('aria-label') || '';
          if (potentialEmail.includes('@')) {
            senderEmail = potentialEmail.trim();
            break;
          }
        }
      }

      // If still no email found, search text content
      if (senderEmail === 'Unknown') {
        const text = emailItem.textContent || '';
        const emailMatch = text.match(/[\w\.-]+@[\w\.-]+\.\w+/);
        if (emailMatch) {
          senderEmail = emailMatch[0];
        }
      }

      // Extract subject
      const subjectSelectors = [
        '[role="heading"]',
        '.ms-DetailsRow-cell:nth-child(2)',
        '[data-testid*="subject"]',
        '.ms-List-cell span[title]:not([title*="@"])',
        'span[title]:not([title*="@"])'
      ];

      for (const selector of subjectSelectors) {
        const element = emailItem.querySelector(selector);
        if (element && element.textContent && element.textContent.trim()) {
          const potentialSubject = element.textContent.trim();
          // Make sure it's not an email address
          if (!potentialSubject.includes('@') && potentialSubject.length > 0) {
            subject = potentialSubject;
            break;
          }
        }
      }

      // Extract preview if available
      const previewSelectors = [
        '.ms-DetailsRow-cell:nth-child(3)',
        '[data-testid*="preview"]',
        '.ms-List-cell .ms-TooltipHost:last-child'
      ];

      for (const selector of previewSelectors) {
        const element = emailItem.querySelector(selector);
        if (element && element.textContent && element.textContent.trim()) {
          preview = element.textContent.trim();
          break;
        }
      }

      // Clean up email address
      const emailMatch = senderEmail.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
      if (emailMatch) {
        senderEmail = emailMatch[1];
      }

      // Clean up subject (remove extra whitespace, limit length)
      subject = subject.replace(/\s+/g, ' ').substring(0, 100);
      preview = preview.replace(/\s+/g, ' ').substring(0, 200);

    } catch (error) {
      console.log('Error extracting Outlook email data:', error);
    }

    return {
      sender: senderEmail,
      subject: subject,
      preview: preview,
      timestamp: Date.now()
    };
  }

  setupObserver() {
    // More aggressive observer for Outlook's dynamic content
    this.observer = new MutationObserver((mutations) => {
      let shouldUpdate = false;
      
      mutations.forEach(mutation => {
        // Check if email list content changed
        if (mutation.type === 'childList') {
          const target = mutation.target;
          if (target.querySelector && (
              target.querySelector('[role="listitem"]') ||
              target.querySelector('.ms-List-cell') ||
              target.querySelector('[data-convid]')
            )) {
            shouldUpdate = true;
          }
        }
      });

      if (shouldUpdate) {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => {
          console.log('Outlook: Observer triggered email refresh');
          this.extractEmails();
        }, 2000);
      }
    });
    
    // Observe the main content area
    const targets = [
      document.querySelector('[role="main"]'),
      document.querySelector('.ms-FocusZone'),
      document.querySelector('.ms-List'),
      document.body
    ].filter(Boolean);

    targets.forEach(target => {
      this.observer.observe(target, {
        childList: true,
        subtree: true,
        attributes: false
      });
    });
  }

  createRules(selectedSenders) {
    const ruleInstructions = `Create Outlook Rules for:\n${selectedSenders.map(sender => `• ${sender}`).join('\n')}\n\nTo create rules:\n1. Go to Settings (gear icon) > View all Outlook settings\n2. Mail > Rules\n3. Add new rule\n4. Condition: "From" contains "${selectedSenders[0]}"\n5. Action: "Delete message"\n6. Save rule\n7. Repeat for other senders`;
    
    alert(ruleInstructions);
    
    // Try to open Outlook settings
    const settingsUrl = 'https://outlook.live.com/mail/options/mail/rules';
    window.open(settingsUrl, '_blank');
  }

  bruteForceEmailDetection() {
    console.log('🔨 Outlook: Starting brute force email detection...');
    
    // Find all elements with email addresses
    const allElements = document.querySelectorAll('*');
    const emailContainers = [];
    const emailPattern = /[\w\.-]+@[\w\.-]+\.\w+/;
    
    console.log(`🔍 Outlook: Scanning ${allElements.length} elements for emails...`);
    
    allElements.forEach((element, index) => {
      if (index % 1000 === 0) {
        console.log(`🔍 Outlook: Scanned ${index}/${allElements.length} elements...`);
      }
      
      try {
        // Check title attribute
        const title = element.getAttribute('title') || '';
        if (emailPattern.test(title)) {
          const container = this.findEmailContainer(element);
          if (container && !emailContainers.includes(container)) {
            emailContainers.push(container);
            console.log(`✅ Outlook: Found email container via title: ${title}`);
          }
        }
        
        // Check aria-label
        const ariaLabel = element.getAttribute('aria-label') || '';
        if (emailPattern.test(ariaLabel)) {
          const container = this.findEmailContainer(element);
          if (container && !emailContainers.includes(container)) {
            emailContainers.push(container);
            console.log(`✅ Outlook: Found email container via aria-label: ${ariaLabel.substring(0, 50)}`);
          }
        }
        
        // Check text content (but avoid scanning huge text blocks)
        const textContent = element.textContent || '';
        if (textContent.length < 500 && emailPattern.test(textContent)) {
          const container = this.findEmailContainer(element);
          if (container && !emailContainers.includes(container)) {
            emailContainers.push(container);
            console.log(`✅ Outlook: Found email container via text: ${textContent.substring(0, 50)}`);
          }
        }
      } catch (e) {
        // Skip elements that cause errors
      }
    });
    
    console.log(`🔨 Outlook: Brute force found ${emailContainers.length} potential email containers`);
    return emailContainers;
  }

  cleanup() {
    console.log('🧹 Outlook: Cleaning up adapter...');
    if (this.observer) {
      this.observer.disconnect();
    }
    clearTimeout(this.debounceTimer);
  }
}
}

class YahooAdapter {
  constructor(manager) {
    this.manager = manager;
    this.observer = null;
  }

  initialize() {
    this.createTabs();
    this.setupObserver();
    this.extractEmails();
  }

  createTabs() {
    const tabsContainer = document.getElementById('uem-tabs');
    if (!tabsContainer) return;
    
    const tabs = [
      { id: 'inbox', label: '📥 Inbox', selector: '[data-test-id="message-list"] [data-test-id="message-item"]' },
      { id: 'spam', label: '🗑️ Spam', selector: '[data-test-folder="Bulk"] [data-test-id="message-item"]' },
      { id: 'sent', label: '📤 Sent', selector: '[data-test-folder="Sent"] [data-test-id="message-item"]' },
      { id: 'trash', label: '🗂️ Trash', selector: '[data-test-folder="Trash"] [data-test-id="message-item"]' }
    ];

    tabsContainer.innerHTML = '';
    
    tabs.forEach((tab, index) => {
      const button = document.createElement('button');
      button.className = `uem-tab-btn ${index === 0 ? 'active' : ''}`;
      button.textContent = tab.label;
      button.addEventListener('click', () => {
        this.switchTab(tab, button);
      });
      tabsContainer.appendChild(button);
    });
  }

  switchTab(tab, button) {
    document.querySelectorAll('.uem-tab-btn').forEach(btn => btn.classList.remove('active'));
    button.classList.add('active');
    
    this.extractEmails(tab.selector, tab.label);
  }

  extractEmails(selector = '[data-test-id="message-list"] [data-test-id="message-item"]', location = 'Inbox') {
    const emailElements = document.querySelectorAll(selector);
    const emails = [];

    emailElements.forEach(item => {
      const email = this.extractYahooData(item);
      if (email.sender && email.sender !== 'Unknown') {
        emails.push(email);
      }
    });

    this.manager.setEmails(emails, location);
  }

  extractYahooData(emailItem) {
    let senderEmail = 'Unknown';
    let subject = 'No Subject';
    let preview = 'No preview available';

    // Extract sender
    const senderElement = emailItem.querySelector('[data-test-id="sender"]') ||
                         emailItem.querySelector('[title*="@"]');
    
    if (senderElement) {
      senderEmail = senderElement.textContent.trim() || senderElement.title;
    }

    // Extract subject
    const subjectElement = emailItem.querySelector('[data-test-id="subject"]');
    
    if (subjectElement) {
      subject = subjectElement.textContent.trim();
    }

    // Extract preview
    const previewElement = emailItem.querySelector('[data-test-id="preview"]');
    
    if (previewElement) {
      preview = previewElement.textContent.trim();
    }

    // Clean email
    const emailMatch = senderEmail.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
    if (emailMatch) {
      senderEmail = emailMatch[1];
    }

    return {
      sender: senderEmail,
      subject: subject,
      preview: preview,
      timestamp: Date.now()
    };
  }

  setupObserver() {
    this.observer = new MutationObserver(() => {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = setTimeout(() => {
        this.extractEmails();
      }, 2000);
    });
    
    const targetNode = document.querySelector('[data-test-id="message-list"]') || document.body;
    this.observer.observe(targetNode, {
      childList: true,
      subtree: true
    });
  }

  createRules(selectedSenders) {
    const filterInstructions = `Create Yahoo Mail Filters for:\n${selectedSenders.map(sender => `• ${sender}`).join('\n')}\n\nTo create filters:\n1. Go to Settings > More Settings > Filters\n2. Add new filter\n3. Set "From" field to "${selectedSenders[0]}"\n4. Set action to "Delete"\n5. Repeat for other senders`;
    
    alert(filterInstructions);
    
    // Try to open Yahoo settings
    const settingsUrl = 'https://mail.yahoo.com/d/settings/filters';
    window.open(settingsUrl, '_blank');
  }

  cleanup() {
    if (this.observer) {
      this.observer.disconnect();
    }
  }
}

class HotmailAdapter extends OutlookAdapter {
  // HotmailAdapter extends OutlookAdapter since they use similar structure
  constructor(manager) {
    super(manager);
  }

  createRules(selectedSenders) {
    const ruleInstructions = `Create Hotmail Rules for:\n${selectedSenders.map(sender => `• ${sender}`).join('\n')}\n\nTo create rules:\n1. Go to Settings > View all Outlook settings > Mail > Rules\n2. Add new rule\n3. Condition: From contains "${selectedSenders[0]}"\n4. Action: Delete message\n5. Repeat for other senders`;
    
    alert(ruleInstructions);
    
    // Try to open Hotmail/Outlook settings
    const settingsUrl = 'https://outlook.live.com/mail/options/mail/rules';
    window.open(settingsUrl, '_blank');
  }
}

// Initialize when page loads
let universalEmailManager;

function initializeUniversalEmailManager() {
  if (!universalEmailManager) {
    universalEmailManager = new UniversalEmailManager();
  }
}

// Multiple initialization strategies
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeUniversalEmailManager);
} else {
  setTimeout(initializeUniversalEmailManager, 1000);
}

// Handle navigation changes (for SPAs)
let lastUrl = location.href;
new MutationObserver(() => {
  const url = location.href;
  if (url !== lastUrl) {
    lastUrl = url;
    setTimeout(initializeUniversalEmailManager, 2000);
  }
}).observe(document, { subtree: true, childList: true });
