/* PNIC 服务页交互：RSS 实时解析 / 状态监测 / 资助与联系起草 */
(function () {
  'use strict';
  var BASE = /\/notices\//.test(location.pathname) ? '../' : '';
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- 统一 RSS：实时解析 feed.xml ---------- */
  var rssBox = document.getElementById('rss-preview');
  if (rssBox) {
    var rssStatus = document.getElementById('rss-status');
    function loadRss() {
      rssStatus.textContent = '解析中…';
      fetch(BASE + 'feed.xml').then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (txt) {
        var doc = new DOMParser().parseFromString(txt, 'text/xml');
        var items = [...doc.querySelectorAll('item')].slice(0, 5);
        if (!items.length) throw new Error('empty');
        rssBox.innerHTML = '<ul class="newsbox" style="margin:0">' + items.map(function (it) {
          var t = it.querySelector('title').textContent;
          var l = it.querySelector('link').textContent;
          var d = (it.querySelector('pubDate') || {}).textContent || '';
          var rel = l.replace(/^https?:\/\/nic\.livewith\.cc\//, '');
          return '<li><span class="nd">[' + esc(d.slice(5, 16)) + ']</span><a href="' + esc(rel) + '">' + esc(t) + '</a></li>';
        }).join('') + '</ul>';
        rssStatus.textContent = '✓ 已解析 ' + items.length + ' 条 · ' + new Date().toLocaleTimeString('zh-CN', { hour12: false });
        rssStatus.className = 'field-ok';
      }).catch(function () {
        rssBox.innerHTML = '<p style="font-size:12px;color:#666;margin:0">无法解析订阅源：file:// 下浏览器禁止本地 fetch，请经本地服务器预览；或直接在阅读器中订阅 feed.xml。</p>';
        rssStatus.textContent = '✗ 解析失败（环境限制）';
        rssStatus.className = 'field-bad';
      });
    }
    document.getElementById('rss-refresh').addEventListener('click', loadRss);
    loadRss();
  }

  /* ---------- 状态监测：同步 status.livewith.cc 的 Upptime 汇总 ---------- */
  var svcTable = document.getElementById('svc-table');
  if (svcTable) {
    var SUMMARY_URL = 'https://raw.githubusercontent.com/livewithchilichill/status/main/history/summary.json';
    var svcChecked = document.getElementById('status-checked');
    var svcCount = document.getElementById('status-count');
    function svcBadge(st) {
      if (st === 'up') return '<span class="badge-ok">operational</span>';
      if (st === 'degraded') return '<span class="badge-upd">degraded</span>';
      if (st === 'down') return '<span style="color:var(--red);font-weight:bold">outage</span>';
      return '<span style="color:var(--steel);font-weight:bold">' + esc(st || 'unknown') + '</span>';
    }
    function svcMs(v) { return typeof v === 'number' ? Math.round(v) + ' ms' : '—'; }
    function svcPct(v) { return v ? esc(v) : '—'; }
    function svcTime(d) { function p(n) { return n < 10 ? '0' + n : n; } return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()); }
    function svcDayKey(d) { function p(n) { return n < 10 ? '0' + n : n; } return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
    var svcSince = new Date((svcTable.getAttribute('data-since') || '2026-12-06') + 'T00:00:00');
    function svcElapsed() {
      var today = new Date(); today.setHours(0, 0, 0, 0);
      return Math.max(1, Math.floor((today - svcSince) / 86400000) + 1);
    }
    function svcStrip(s) {
      var elapsed = svcElapsed();
      var today = new Date(); today.setHours(0, 0, 0, 0);
      var cells = '';
      for (var i = 0; i < 90; i++) {
        var day = new Date(today.getTime() - (89 - i) * 86400000);
        var key = svcDayKey(day);
        if (elapsed < 90) {
          cells += '<span class="off" title="监测未满 90 天（第 ' + elapsed + ' 天），进度条置灰"></span>';
        } else {
          var down = Number((s.dailyMinutesDown || {})[key]) || 0;
          var cls = down >= 60 ? 'bad' : down > 0 ? 'warn' : '';
          cells += '<span class="' + cls + '" title="' + key + '：' + (down ? down + ' 分钟不可用' : '无故障记录') + '"></span>';
        }
      }
      return '<span class="svc-strip">' + cells + '</span>';
    }
    function svcUptime(s) {
      if (svcElapsed() < 90) return svcPct(s.uptime);
      var today = new Date(); today.setHours(0, 0, 0, 0);
      var down = 0;
      for (var i = 0; i < 90; i++) {
        var key = svcDayKey(new Date(today.getTime() - i * 86400000));
        down += Number((s.dailyMinutesDown || {})[key]) || 0;
      }
      return ((90 * 1440 - down) / (90 * 1440) * 100).toFixed(2) + '%';
    }
    function svcRender(list) {
      svcTable.innerHTML = '<tr><th>服务</th><th>状态</th><th>延迟</th><th>九十日可用率</th></tr>' +
        list.map(function (s) {
          var host = String(s.url || '').replace(/^https?:\/\//, '').replace(/\/.*$/, '');
          return '<tr><td><a href="https://status.livewith.cc/" target="_blank" rel="noopener">' + esc(s.name) + '</a><br><span class="svc-host">' + esc(host) + '</span></td>' +
            '<td>' + svcBadge(s.status) + '</td>' +
            '<td class="num">' + svcMs(s.timeDay) + '</td>' +
            '<td class="svc-avail">' + svcStrip(s) + ' <span class="num">' + svcUptime(s) + '</span></td></tr>';
        }).join('');
      svcCount.textContent = '· ' + list.length + ' 项服务 · 每 5 分钟一轮 · 监测第 ' + svcElapsed() + ' 天';
    }
    function svcLoad() {
      svcChecked.textContent = '同步中…';
      fetch(SUMMARY_URL + '?t=' + Date.now()).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      }).then(function (list) {
        if (!Array.isArray(list) || !list.length) throw new Error('empty');
        svcRender(list);
        svcChecked.textContent = '最近同步：' + svcTime(new Date());
      }).catch(function () {
        svcChecked.textContent = '无法连接数据源 · 显示 2026-12-06 快照';
      });
    }
    document.getElementById('status-refresh').addEventListener('click', svcLoad);
    svcLoad();
  }

  /* ---------- 资助起草 ---------- */
  var fundTier = document.getElementById('fund-tier');
  if (fundTier) {
    var fundSend = document.getElementById('fund-send');
    function fundHref() {
      var t = fundTier.value;
      fundSend.href = 'mailto:registry@livewith.cc?subject=' + encodeURIComponent('[donation] ' + t) + '&body=' + encodeURIComponent('层级：' + t + '\n金额/形式：\n联系方式：\n是否匿名入榜：');
    }
    fundTier.addEventListener('change', fundHref);
    fundHref();
  }

  /* ---------- 联系起草 ---------- */
  var cSub = document.getElementById('contact-subject');
  if (cSub) {
    var cSend = document.getElementById('contact-send');
    var ADDR = { registry: 'registry', tech: 'tech', abuse: 'abuse', funding: 'registry', press: 'webmaster' };
    function cHref() {
      var k = cSub.value;
      cSend.href = 'mailto:' + ADDR[k] + '@livewith.cc?subject=' + encodeURIComponent('[' + (k === 'funding' ? 'donation' : k) + '] ') + '&body=' + encodeURIComponent('事务：' + k + '\n摘要：\n联系方式：');
    }
    cSub.addEventListener('change', cHref);
    cHref();
  }
})();