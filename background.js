chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "getKekaWeekData") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tabId = tabs[0]?.id;
      if (!tabId) {
        sendResponse({ success: false, message: "No active tab" });
        return;
      }

      chrome.tabs.sendMessage(tabId, request, (res) => {
        if (chrome.runtime.lastError) {
          sendResponse({
            success: false,
            message: chrome.runtime.lastError.message,
          });
        } else {
          sendResponse(res);
        }
      });
    });
    return true; // keep alive for async response
  }
});
