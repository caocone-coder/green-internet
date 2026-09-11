const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const repoRoot = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(repoRoot, 'index.html'), 'utf8');

function loadAccessRequestController() {
  const match = html.match(/\/\/ ACCESS_REQUEST_LOGIC_START([\s\S]*?)\/\/ ACCESS_REQUEST_LOGIC_END/);
  assert.ok(match, 'index.html exposes access request logic markers');

  const sandbox = {
    module: { exports: {} },
    console,
    URL,
  };

  vm.runInNewContext(`${match[1]}\nmodule.exports = createAccessRequestController;`, sandbox);
  assert.equal(typeof sandbox.module.exports, 'function');
  return sandbox.module.exports;
}

test('classifies third-party and high-risk domains with high-risk priority', () => {
  const createAccessRequestController = loadAccessRequestController();
  const controller = createAccessRequestController();

  const thirdParty = controller.classifyBlockedUrl({
    url: 'https://pan.baidu.com/share/init?surl=study-file',
    sourceApp: '百度网盘',
    sourcePackage: 'com.baidu.netdisk',
  });

  assert.equal(thirdParty.domain, 'pan.baidu.com');
  assert.equal(thirdParty.domain_type, 'third_party_app_domain');
  assert.equal(thirdParty.target.route, 'device.url_guardian.third_party_app_domain_settings');

  const highRisk = controller.classifyBlockedUrl({
    url: 'https://pan.baidu.com/s/unsafe-share?pwd=abcd',
    sourceApp: '百度网盘',
    sourcePackage: 'com.baidu.netdisk',
  });

  assert.equal(highRisk.domain, 'pan.baidu.com');
  assert.equal(highRisk.domain_type, 'high_risk_url');
  assert.equal(highRisk.target.route, 'device.url_guardian.high_risk_block_page');
  assert.equal(highRisk.allow_single_domain_release, false);
});

test('builds parent message payload with explicit domain_type and landing page params', () => {
  const createAccessRequestController = loadAccessRequestController();
  const controller = createAccessRequestController();
  const blocked = controller.classifyBlockedUrl({
    url: 'https://pan.baidu.com/disk/main#/index?category=all',
    sourceApp: '百度网盘',
    sourcePackage: 'com.baidu.netdisk',
  });
  const record = controller.buildAccessRequestRecord(blocked, {
    now: new Date('2026-06-21T12:30:00+08:00'),
  });
  const message = controller.buildParentMessagePayload(record);

  assert.equal(message.title, '孩子申请访问百度网盘相关网址');
  assert.equal(message.payload.domain_type, 'third_party_app_domain');
  assert.equal(message.payload.landing_page.route, 'device.url_guardian.third_party_app_domain_settings');
  assert.equal(message.payload.landing_page.params.domain, 'pan.baidu.com');
  assert.equal(message.payload.landing_page.params.source_app, '百度网盘');
  assert.ok(!message.display_url.includes('?'), 'message strips query strings from displayed URL');
});

test('dedupes repeated requests for child, domain, and source app during the request window', () => {
  const createAccessRequestController = loadAccessRequestController();
  const controller = createAccessRequestController();
  const blocked = controller.classifyBlockedUrl({
    url: 'https://pan.baidu.com/share/init?surl=study-file',
    sourceApp: '百度网盘',
    sourcePackage: 'com.baidu.netdisk',
  });

  const first = controller.submitAccessRequest(blocked, {
    now: new Date('2026-06-21T12:30:00+08:00'),
  });
  const second = controller.submitAccessRequest(blocked, {
    now: new Date('2026-06-21T12:31:00+08:00'),
  });

  assert.equal(first.ok, true);
  assert.equal(first.deduped, false);
  assert.equal(first.record.request_status, 'notified');
  assert.equal(second.ok, true);
  assert.equal(second.deduped, true);
  assert.equal(second.record.request_id, first.record.request_id);
  assert.equal(controller.getParentMessages().length, 1);
});

test('renders child request modal and parent message landing surfaces', () => {
  assert.match(html, /网站访问申请/);
  assert.match(html, /申请家长处理/);
  assert.match(html, /提醒家长查看/);
  assert.match(html, /家长端消息/);
  assert.match(html, /三方网址守护/);
  assert.match(html, /高危网址拦截/);
});
