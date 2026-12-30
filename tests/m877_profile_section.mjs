import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {profileSectionName} from '../www/html5/m84_profile.js';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../www/html5');
const catalog=JSON.parse(fs.readFileSync(path.join(root,'m84_flow_catalog.json'),'utf8'));

test('profile section names follow active Dark mapping and local source catalog',()=>{
  const assets={flowPresentation:catalog};
  assert.equal(profileSectionName(assets,2),'Đồng II');
  assert.equal(profileSectionName(assets,18),'Thách Đấu');
  assert.equal(profileSectionName(assets,999),'Chưa xếp hạng');
  assert.equal(profileSectionName(assets,0,{LAADER_SECTION_TEXT4:'Không Huy Chương'}),'Không Huy Chương');
});

test('profile section lookup follows the source table fallback',()=>{
  const assets={definitions:{tables:{'PvpSectionTemplate_table.xml':[
    {nSectionMode:0,nSectonId:2,szSectionName:'wrong mode'},
    {nSectionMode:1,nSectonId:2,szSectionName:'Bạc I'}
  ]}}};
  assert.equal(profileSectionName(assets,2),'Bạc I');
});
