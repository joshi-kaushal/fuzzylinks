/**
 * Fuzzylinks — Background Service Worker
 * Handles popup window creation and message routing.
 */

let popupWindowId = null;

/**
 * Open a centered floating popup window (Raycast-style).
 * Reuses existing window if already open.
 */
async function openPopup() {
  // If popup already exists, focus it
  if (popupWindowId !== null) {
    try {
      await chrome.windows.get(popupWindowId);
      await chrome.windows.update(popupWindowId, { focused: true });
      return;
    } catch {
      popupWindowId = null;
    }
  }

  // Get current window to center the popup relative to it
  let currentWindow;
  try {
    currentWindow = await chrome.windows.getLastFocused({ windowTypes: ['normal'] });
  } catch {
    currentWindow = { left: 100, top: 100, width: 1280, height: 800 };
  }

  const width = 680;
  const height = 520;
  const left = Math.round(currentWindow.left + (currentWindow.width - width) / 2);
  const top = Math.round(currentWindow.top + (currentWindow.height - height) / 3); // slightly above center

  const popup = await chrome.windows.create({
    url: chrome.runtime.getURL('popup/popup.html'),
    type: 'popup',
    width,
    height,
    left,
    top,
    focused: true
  });

  popupWindowId = popup.id;
}

/**
 * Open a link in a new tab in the main browser window.
 */
async function openLinkInTab(url) {
  const windows = await chrome.windows.getAll({ windowTypes: ['normal'] });
  const targetWindow = windows.find(w => w.focused) || windows[0];

  if (targetWindow) {
    await chrome.tabs.create({ url, windowId: targetWindow.id });
    await chrome.windows.update(targetWindow.id, { focused: true });
  } else {
    await chrome.tabs.create({ url });
  }

  // Close popup
  if (popupWindowId) {
    try {
      await chrome.windows.remove(popupWindowId);
    } catch { /* already closed */ }
    popupWindowId = null;
  }
}

/**
 * Open the Manager page in a new tab.
 */
async function openManagerTab() {
  const managerUrl = chrome.runtime.getURL('manager/manager.html');

  // Check if manager is already open
  const windows = await chrome.windows.getAll({ windowTypes: ['normal'] });
  const targetWindow = windows.find(w => w.focused) || windows[0];

  if (targetWindow) {
    // Check for existing manager tab
    const tabs = await chrome.tabs.query({ windowId: targetWindow.id });
    const existingTab = tabs.find(t => t.url === managerUrl);

    if (existingTab) {
      await chrome.tabs.update(existingTab.id, { active: true });
    } else {
      await chrome.tabs.create({ url: managerUrl, windowId: targetWindow.id });
    }
    await chrome.windows.update(targetWindow.id, { focused: true });
  } else {
    await chrome.tabs.create({ url: managerUrl });
  }

  // Close popup
  if (popupWindowId) {
    try {
      await chrome.windows.remove(popupWindowId);
    } catch { /* already closed */ }
    popupWindowId = null;
  }
}

// --- Event Listeners ---

// Toolbar icon click or Ctrl+Shift+Space
chrome.action.onClicked.addListener(() => openPopup());

// Track popup window closure
chrome.windows.onRemoved.addListener((windowId) => {
  if (windowId === popupWindowId) {
    popupWindowId = null;
  }
});

// Message routing from popup/manager pages
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'openLink') {
    openLinkInTab(message.url);
  } else if (message.action === 'openManager') {
    openManagerTab();
  }
  return false;
});
