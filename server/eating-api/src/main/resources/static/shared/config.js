/* 部署配置：前端统一的 API 基地址
 * 本地调试（localhost / 127.0.0.1 / file://）指向 http://localhost:8090；
 * 其余环境（后端同源托管、静态站点托管）统一指向生产后端。
 * 如需指向其他后端，直接改 PROD_API 即可。
 */
(function () {
  var PROD_API = 'https://eating-api.nantong519.dpdns.org';
  var host = window.location.hostname;
  var isLocal = window.location.protocol === 'file:' ||
    host === 'localhost' || host === '127.0.0.1' || host === '';
  window.TDGF_API_BASE = isLocal ? 'http://localhost:8090' : PROD_API;
})();
