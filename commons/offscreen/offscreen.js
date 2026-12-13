// Chrome's service worker can't play audio, so it opens this hidden page to ring the timer.
chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg?.type !== "offscreen-ring") return;
  CommonsChime.play().then((seconds) => reply({ ok: true, seconds }), (e) => reply({ ok: false, error: e.message }));
  return true;
});
