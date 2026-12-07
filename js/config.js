/* 站点配置：如果填了后端地址，就走真实搜歌；留空则为预置数据演示模式 */
(function () {
  var base = '';
  try { base = (localStorage.getItem('cxm:apiBase') || '').trim(); } catch (e) {}
  base = base.replace(/\/+$/, '');
  window.CXM_CONFIG = { apiBase: base, demo: !base };
  window.CXM_DEMO = !base;
  window.CXM_HOT = ['周杰伦', '晴天', '起风了', '孤勇者', '爱人错过', '夜曲', '平凡之路', '稻香', '后来'];
})();
