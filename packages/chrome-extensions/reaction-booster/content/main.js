void (async () => {
  const result = await ReactionBooster.dispatch();
  chrome.runtime
    .sendMessage({
      type: 'reaction-booster/result',
      ...result,
    })
    .catch(() => {});
})();
