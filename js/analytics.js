/* China Sells 第一方访问统计：只上报匿名页面事件，不写 Cookie、不采集 IP/联系方式。 */
(function () {
  'use strict';

  var endpoint = 'https://hyjj.shop/api/track';
  if (location.protocol !== 'https:' && location.protocol !== 'http:') return;

  var sessionId = '';
  try {
    sessionId = sessionStorage.getItem('cs_sid') || '';
    if (!sessionId) {
      sessionId =
        (window.crypto && typeof window.crypto.randomUUID === 'function'
          ? window.crypto.randomUUID()
          : String(Date.now()) + Math.random().toString(36).slice(2)
        ).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);
      sessionStorage.setItem('cs_sid', sessionId);
    }
  } catch (e) {
    return;
  }

  var params = new URLSearchParams(location.search);
  var width = window.innerWidth || 0;
  var payload = {
    event: 'pageview',
    path: location.pathname,
    referrer: document.referrer || '',
    sessionId: sessionId,
    device: width > 0 && width < 768 ? 'mobile' : width < 1024 ? 'tablet' : 'desktop',
    utmSource: params.get('utm_source') || '',
    utmMedium: params.get('utm_medium') || '',
    utmCampaign: params.get('utm_campaign') || ''
  };

  try {
    var body = JSON.stringify(payload);
    if (navigator.sendBeacon) {
      var blob = new Blob([body], { type: 'application/json' });
      if (navigator.sendBeacon(endpoint, blob)) return;
    }
    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body,
      keepalive: true,
      mode: 'cors'
    }).catch(function () {});
  } catch (e) {
    /* 统计失败不影响页面功能 */
  }
})();
