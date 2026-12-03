chrome.action.onClicked.addListener(async (tab) => {
  const tabId = tab?.id;
  if (!tabId) return;

  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['dist/main.js'],
    });
  } catch (err) {
    console.error('[Extract Readable Content]', err);
  }
});
