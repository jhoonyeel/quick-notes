const PANEL_PATH = 'panel.html';

function isChatGPT(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.hostname === 'chatgpt.com';
  } catch {
    return false;
  }
}

async function updatePanel(tabId, url) {
  try {
    await chrome.sidePanel.setOptions({
      tabId,
      path: PANEL_PATH,
      enabled: isChatGPT(url),
    });
  } catch (error) {
    // A tab can disappear while its navigation is being processed.
    console.warn('Quick Notes panel update failed:', error);
  }
}

async function initialize() {
  await chrome.sidePanel.setOptions({ enabled: false });
  await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  const tabs = await chrome.tabs.query({});
  await Promise.all(tabs.map(tab => updatePanel(tab.id, tab.url)));
}

chrome.runtime.onInstalled.addListener(() => { initialize(); });
chrome.runtime.onStartup.addListener(() => { initialize(); });
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.url !== undefined) updatePanel(tabId, changeInfo.url);
});
