/* 站点配置：优先用本机保存的后端地址，否则用默认在线后端；都连不上时会自动回退演示数据 */
(function () {
  var DEFAULT_BASE = 'https://cuddly-space-happiness-q7r6w9x67r9w247v6-9100.app.github.dev';
  var override = '';
  try { override = (localStorage.getItem('cxm:apiBase') || '').trim(); } catch (e) {}
  var base = (override || DEFAULT_BASE).replace(/\/+$/, '');
  window.CXM_CONFIG = { apiBase: base, demo: !base, defaultBase: DEFAULT_BASE };
  window.CXM_DEMO = !base;
  window.CXM_HOT = ['周杰伦', '晴天', '起风了', '孤勇者', '爱人错过', '夜曲', '平凡之路', '稻香', '后来'];
})();
