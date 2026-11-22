import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanPortfolioCatalog,refreshPortfolioCatalog} from '../server/portfolio-library.js';

test('new published photos appear without an independently indexed original, and empty publications propagate',async()=>{
 const catalog={collections:[{id:'new-portraits',photos:[{id:'new-client-copy',url:'https://cdn.tevisuals.com/public/portfolio/portraits/new/photo.webp'}]}]};
 const result=await refreshPortfolioCatalog(async()=>catalog);
 assert.equal(result.collections[0].photos[0].id,'new-client-copy');
 assert.equal(result.collections[0].photos[0].originalUrl,undefined);
 assert.equal(result.imageDelivery,'cloudflare-webp');
 assert.equal(result.refreshAfterSeconds,60);
 assert.deepEqual((await refreshPortfolioCatalog(async()=>({collections:[]}))).collections,[]);
 await assert.rejects(refreshPortfolioCatalog(async()=>{throw Error('Feed unavailable')}),/Feed unavailable/);
});

test('every image and album cover uses the unmodified source, with metadata preserved',()=>{
  const photo={id:'lake',url:'/api/photo-preview?id=lake',width:1600,height:1067,techCaption:'Sony',watermarkRequired:true};
  const source={url:'https://cdn.tevisuals.com/public/portfolio/nature/camping/lake.webp',width:2400,height:1600};
  const catalog={collections:[{id:'camping',coverId:'lake',photos:[photo]}]};
  const result=cleanPortfolioCatalog(catalog,new Map([['lake',source]]));
  assert.equal(result.collections[0].coverUrl,source.url);
  assert.equal(result.collections[0].photos[0].thumbnailUrl,source.url);
  assert.equal(result.collections[0].photos[0].width,2400);
  assert.equal(result.collections[0].photos[0].techCaption,'Sony');
  assert.equal(result.collections[0].photos[0].watermarkRequired,false);
  assert.throws(()=>cleanPortfolioCatalog(catalog,new Map()),/no clean public source/);
});


test('a missing live key serves the bundled catalog without network requests', async () => {
 const before = {read:process.env.FOT_PORTFOLIO_READ_KEY,legacy:process.env.FOT_SYNC_API_KEY,fetch:globalThis.fetch};
 delete process.env.FOT_PORTFOLIO_READ_KEY; delete process.env.FOT_SYNC_API_KEY;
 globalThis.fetch = async () => assert.fail('snapshot fallback must stay offline');
 try { assert.ok((await refreshPortfolioCatalog()).collections.length); }
 finally {
   for (const [key,value] of [['FOT_PORTFOLIO_READ_KEY',before.read],['FOT_SYNC_API_KEY',before.legacy]]) if (value !== undefined) process.env[key]=value;
   globalThis.fetch=before.fetch;
 }
});
