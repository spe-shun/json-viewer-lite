function openPanel() {
  chrome.tabs.create({url: chrome.runtime.getURL("panel.html")});
}
chrome.action.onClicked.addListener(openPanel);
chrome.runtime.onMessage.addListener(message => {
  if (message === "open-panel") openPanel();
});
