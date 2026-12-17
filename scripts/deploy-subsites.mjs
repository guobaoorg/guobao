#!/usr/bin/env node
// ============================================================
// 把 .deploy/subsites/ 下的 8 个分站发布到各自 GitHub Pages 仓库：
//   guobaoorg/{sites,relics,nature,craft,sitesimg,relicsimg,natureimg,craftimg}
// 每个仓库：
//   - 首次自动创建 public 仓库（归属 guobaoorg 账号）
//   - 自动登记 deploy key（优先复用 guobao_deploy_ed25519；若已被占用则为该仓库生成专用 key）
//   - 以单次 commit force-push main（仓库只保留当前产物，避免图片历史膨胀）
//   - 启用 Pages（legacy / main / root）并绑定自定义域名
//
// 用法：
//   node scripts/deploy-subsites.mjs [site ...]     # 不传则发布全部 8 个
//   node scripts/deploy-subsites.mjs --pages-only [site ...]  # 只修复 Pages 绑定，不推送
// 凭据：默认读取 C:\Users\yuyan\Desktop\gh_api_env\guobao.org.env（GH_TOKEN），也可用环境变量
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_ROOT = path.join(ROOT, '.deploy', 'subsites');
const ENV_FILE = process.env.GUOBAO_ENV_FILE || 'C:\\Users\\yuyan\\Desktop\\gh_api_env\\guobao.org.env';
const KEY_DIR = 'C:\\Users\\yuyan\\Desktop\\gh_api_env';
const SHARED_KEY = path.join(KEY_DIR, 'guobao_deploy_ed25519');
const KNOWN_HOSTS = path.join(KEY_DIR, 'guobao_known_hosts');
const GIT = process.env.GIT_BIN || 'C:\\Users\\yuyan\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Git.MinGit_Microsoft.Winget.Source_8wekyb3d8bbwe\\cmd\\git.exe';
const OWNER = 'guobaoorg';

const SITES = [
  { repo: 'sites', host: 'sites.guobao.org', desc: '国宝地图 · 国保建筑分站（5,469 处全国重点文物保护单位）' },
  { repo: 'relics', host: 'relics.guobao.org', desc: '国宝地图 · 国宝文物分站（305 件：国内禁出文物 195 件 + 海外馆藏 110 件）' },
  { repo: 'nature', host: 'nature.guobao.org', desc: '国宝地图 · 国宝自然分站（100 种）' },
  { repo: 'craft', host: 'craft.guobao.org', desc: '国宝地图 · 国宝技艺分站（300 项）' },
  { repo: 'sitesimg', host: 'sitesimg.guobao.org', desc: '国宝地图 · 建筑影像分站' },
  { repo: 'relicsimg', host: 'relicsimg.guobao.org', desc: '国宝地图 · 文物影像分站（305 件馆藏文物官方影像）' },
  { repo: 'natureimg', host: 'natureimg.guobao.org', desc: '国宝地图 · 自然影像分站（100 张）' },
  { repo: 'craftimg', host: 'craftimg.guobao.org', desc: '国宝地图 · 非遗影像分站（299 张）' },
];

function loadEnv() {
  if (process.env.GH_TOKEN) return process.env.GH_TOKEN;
  const map = {};
  for (const line of fs.readFileSync(ENV_FILE, 'utf8').split(/\r?\n/)) {
    const i = line.indexOf('=');
    if (i > 0) map[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  if (!map.GH_TOKEN) throw new Error('未找到 GH_TOKEN');
  return map.GH_TOKEN;
}
const TOKEN = loadEnv();

async function api(method, urlPath, body) {
  const res = await fetch(`https://api.github.com${urlPath}`, {
    method,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'guobao-subsites-deploy',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const err = new Error(`${method} ${urlPath} -> ${res.status} ${data?.message || text.slice(0, 200)}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

function run(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, {
    cwd: opts.cwd,
    encoding: 'utf8',
    timeout: opts.timeout || 1200000,
    maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, ...(opts.env || {}) },
  });
  if (res.status !== 0) {
    const out = `${res.stdout || ''}\n${res.stderr || ''}`.trim().slice(-2500);
    throw new Error(`命令失败（${res.status}）：${cmd} ${args.slice(0, 4).join(' ')}\n${out}`);
  }
  return res.stdout || '';
}

async function ensureRepo(site) {
  try {
    const repo = await api('GET', `/repos/${OWNER}/${site.repo}`);
    console.log(`  · 仓库已存在 ${repo.full_name}`);
    return repo;
  } catch (e) {
    if (e.status !== 404) throw e;
  }
  const repo = await api('POST', '/user/repos', {
    name: site.repo,
    description: site.desc,
    homepage: `https://${site.host}`,
    private: false,
    has_issues: false,
    has_wiki: false,
    has_projects: false,
    has_discussions: false,
    auto_init: false,
  });
  console.log(`  · 已创建仓库 ${repo.full_name}`);
  return repo;
}

async function ensureDeployKey(site) {
  // 专用 key 优先
  const specific = path.join(KEY_DIR, 'subsites_deploy', `${site.repo}_ed25519`);
  let priv = fs.existsSync(specific) ? specific : SHARED_KEY;
  let pub = `${priv}.pub`;
  if (!fs.existsSync(pub)) throw new Error(`缺少公钥：${pub}`);
  let pubText = fs.readFileSync(pub, 'utf8').trim();

  const keys = await api('GET', `/repos/${OWNER}/${site.repo}/keys`);
  const normKey = (s) => String(s || '').trim().split(/\s+/).slice(0, 2).join(' ');
  const found = keys.find((k) => normKey(k.key) === normKey(pubText));
  if (found) {
    console.log(`  · deploy key 已存在（${found.title}）`);
    return priv;
  }
  try {
    await api('POST', `/repos/${OWNER}/${site.repo}/keys`, { title: `guobao-deploy-${site.repo}`, key: pubText, read_only: false });
    console.log('  · 已登记 deploy key');
    return priv;
  } catch (e) {
    if (e.status !== 422 || !/already in use/i.test(JSON.stringify(e.data || e.message))) throw e;
  }
  // 共享 key 已被占用：为该仓库生成独立 key
  fs.mkdirSync(path.dirname(specific), { recursive: true });
  if (!fs.existsSync(specific)) {
    run('ssh-keygen', ['-t', 'ed25519', '-N', '', '-C', `guobao-deploy-${site.repo}`, '-f', specific]);
    try {
      fs.chmodSync(specific, 0o600);
    } catch {}
  }
  priv = specific;
  pub = `${specific}.pub`;
  pubText = fs.readFileSync(pub, 'utf8').trim();
  await api('POST', `/repos/${OWNER}/${site.repo}/keys`, { title: `guobao-deploy-${site.repo}`, key: pubText, read_only: false });
  console.log('  · 共享 key 已被占用，已生成并登记该仓库专用 deploy key');
  return priv;
}

function gitPush(site, privKey) {
  const dir = path.join(OUT_ROOT, site.repo);
  if (!fs.existsSync(path.join(dir, 'index.html'))) throw new Error(`缺少构建产物：${dir}`);
  fs.rmSync(path.join(dir, '.git'), { recursive: true, force: true });
  const env = {
    GIT_SSH_COMMAND: `ssh -i "${privKey}" -o IdentitiesOnly=yes -o UserKnownHostsFile="${KNOWN_HOSTS}" -o StrictHostKeyChecking=yes`,
  };
  const g = (args, timeout) => run(GIT, args, { cwd: dir, env, timeout });
  g(['init', '-b', 'main']);
  g(['config', 'user.name', 'guobaoorg']);
  g(['config', 'user.email', 'guobaoorg@users.noreply.github.com']);
  g(['config', 'core.autocrlf', 'false']);
  g(['config', 'core.safecrlf', 'false']);
  g(['config', 'core.filemode', 'false']);
  g(['config', 'gc.auto', '0']);
  console.log('  · git add ...');
  g(['add', '-A'], 600000);
  console.log('  · git commit ...');
  g(['commit', '-q', '-m', `deploy: ${site.host} ${new Date().toISOString().slice(0, 10)}`], 600000);
  g(['remote', 'add', 'ssh-origin', `ssh://git@ssh.github.com:443/${OWNER}/${site.repo}.git`]);
  console.log('  · git push（可能耗时较长）...');
  g(['push', '--force', 'ssh-origin', 'main'], 1500000);
  console.log('  · 推送完成');
}

async function ensurePages(site) {
  let pages = null;
  try {
    pages = await api('GET', `/repos/${OWNER}/${site.repo}/pages`);
  } catch (e) {
    if (e.status !== 404) throw e;
  }
  if (!pages) {
    try {
      await api('POST', `/repos/${OWNER}/${site.repo}/pages`, {
        build_type: 'legacy',
        source: { branch: 'main', path: '/' },
      });
      console.log('  · 已启用 GitHub Pages（main / root）');
    } catch (e) {
      if (e.status !== 409 && e.status !== 422) throw e;
      console.log(`  · Pages 已存在或正在创建（${e.status}），继续绑定域名`);
    }
  }
  // 绑定自定义域名 + 强制 HTTPS（证书未就绪时先绑定域名）
  try {
    await api('PUT', `/repos/${OWNER}/${site.repo}/pages`, { cname: site.host, https_enforced: true });
    console.log(`  · 已绑定 ${site.host}（HTTPS enforced）`);
  } catch (e) {
    if (e.status !== 400 && e.status !== 404 && e.status !== 422) throw e;
    await api('PUT', `/repos/${OWNER}/${site.repo}/pages`, { cname: site.host });
    console.log(`  · 已绑定 ${site.host}（HTTPS 证书就绪后再强制）`);
  }
  const after = await api('GET', `/repos/${OWNER}/${site.repo}/pages`);
  console.log(`  · Pages 状态：${after.status || 'pending'}  url=${after.html_url || ''}`);
}

async function main() {
  const args = process.argv.slice(2);
  const pagesOnly = args.includes('--pages-only');
  const filter = args.filter((a) => !a.startsWith('--'));
  const sites = filter.length ? SITES.filter((s) => filter.includes(s.repo)) : SITES;
  if (!sites.length) throw new Error(`未知站点：${filter.join(', ')}`);
  for (const site of sites) {
    console.log(`\n=== ${site.host} (${site.repo}) ===`);
    await ensureRepo(site);
    if (pagesOnly) {
      await ensurePages(site);
      continue;
    }
    const priv = await ensureDeployKey(site);
    gitPush(site, priv);
    await ensurePages(site);
  }
  console.log('\n全部分站处理完成。');
}
main().catch((e) => {
  console.error(e.stack || e.message);
  process.exit(1);
});