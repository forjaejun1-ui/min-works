#!/usr/bin/env node
/* 배포 전 검사: 화면이 불러오는 파일의 ?v= 버전과 서비스워커(sw.js) 저장 목록이 서로 맞는지 확인합니다.
   서비스워커는 ?v= 가 붙은 파일을 저장본부터 쓰므로, 버전이 어긋나면 사용자에게 옛날 화면이 계속 보일 수 있습니다.

   사용법:  node tools/check-versions.mjs [플러스 저장소 경로]
   예)      node tools/check-versions.mjs ../min-works-plus
   문제가 있으면 목록을 보여 주고 1로 끝납니다. */
import {readFileSync, existsSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const plusRoot = process.argv[2] ? resolve(process.argv[2]) : null;
const problems = [];
const read = p => readFileSync(p, 'utf8');
const refRe = /([A-Za-z0-9_.\/-]+\.(?:js|css|html|webmanifest))\?v=([A-Za-z0-9]+)/g;
const name = p => p.replace(/^.*\//, '');

function refs(text) {
  const map = new Map();
  for (const [, file, v] of text.matchAll(refRe)) map.set(name(file), v);
  return map;
}

// 1) 화면(index.html, reader.html)이 부르는 파일이 실제로 있는지
const pages = ['index.html', 'reader.html'];
const pageRefs = new Map();
for (const page of pages) {
  for (const [file, v] of refs(read(join(root, page)))) {
    if (!existsSync(join(root, file))) problems.push(`${page}: ${file} 파일이 없습니다.`);
    const prev = pageRefs.get(file);
    if (prev && prev.v !== v && !file.endsWith('.webmanifest') && file !== 'reader.html')
      problems.push(`${file}: ${prev.page}는 v=${prev.v}, ${page}는 v=${v} 로 서로 다릅니다.`);
    pageRefs.set(file, {v, page});
  }
}

// 2) sw.js 저장 목록의 버전이 화면과 같은지
function checkSw(swPath, label, pageMap) {
  const sw = read(swPath);
  const cache = sw.match(/const CACHE\s*=\s*'([^']+)'/)?.[1];
  if (!cache) problems.push(`${label}: CACHE 이름을 찾지 못했습니다.`);
  for (const [file, v] of refs(sw)) {
    if (file === 'push-sw.js') continue;
    const page = pageMap.get(file);
    if (page && page.v !== v) problems.push(`${label}: ${file} 저장 목록은 v=${v}, ${page.page}는 v=${page.v} 입니다.`);
  }
  for (const [file, page] of pageMap) {
    if (file.endsWith('.webmanifest') || file.endsWith('.html')) continue;
    if (!refs(sw).has(file)) problems.push(`${label}: ${page.page}가 부르는 ${file}?v=${page.v} 가 저장 목록에 없습니다.`);
  }
  return cache;
}
checkSw(join(root, 'sw.js'), 'sw.js', pageRefs);

// 3) 플러스 저장소(선택): index.html·sw.js가 본판 reader.html과 같은 버전을 쓰는지
if (plusRoot) {
  const readerRefs = new Map([...refs(read(join(root, 'reader.html')))].map(([f, v]) => [f, {v, page: 'reader.html(본판)'}]));
  const plusIndex = refs(read(join(plusRoot, 'index.html')));
  for (const [file, v] of plusIndex) {
    if (file.endsWith('.webmanifest')) continue;
    if (!existsSync(join(root, file))) problems.push(`플러스 index.html: 본판에 ${file} 파일이 없습니다.`);
    const r = readerRefs.get(file);
    if (r && r.v !== v) problems.push(`플러스 index.html: ${file} v=${v}, 본판 reader.html은 v=${r.v} 입니다.`);
  }
  const plusMap = new Map([...plusIndex].map(([f, v]) => [f, {v, page: '플러스 index.html'}]));
  checkSw(join(plusRoot, 'sw.js'), '플러스 sw.js', plusMap);
}

if (problems.length) {
  console.error('버전 검사 실패:\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log('버전 검사 통과' + (plusRoot ? ' (본판 + 플러스)' : ' (본판)'));
