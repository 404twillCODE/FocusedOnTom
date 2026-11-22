import { readFile } from 'node:fs/promises';
import { getLibrary, normalizeStarRating, portfolioReadKey } from './photo-library.js';

let warnedMissingKey = false;
const snapshot = new URL('../new-site/catalog.json', import.meta.url);

export function cleanPortfolioCatalog(catalog,sources){
  const collections=catalog.collections.map(collection=>{
    const photos=collection.photos.map(photo=>{
      const source=sources.get(photo.id);
      if(!source)throw Error('A photograph has no clean public source.');
      return {
        ...photo, url: source.url, thumbnailUrl: source.url,
        width: source.width || photo.width, height: source.height || photo.height,
        starRating: Object.hasOwn(source,'starRating') ? source.starRating : normalizeStarRating(photo.starRating),
        watermarkRequired: false,
      };
    });
    const cover=photos.find(photo=>photo.id===collection.coverId)||photos[0];
    return {...collection,photos,totalPhotos:photos.length,coverUrl:cover.url};
  });
  return {...catalog,collections,imageDelivery:'published-source',watermarkRequired:false};
}

async function refreshPublishedCatalog() {
  if (!portfolioReadKey()) {
    if (!warnedMissingKey) {
      warnedMissingKey = true;
      console.warn('[portfolio] FOT_PORTFOLIO_READ_KEY is unset. Serving the bundled photo catalog.');
    }
    return JSON.parse(await readFile(snapshot, 'utf8'));
  }
  const library = await getLibrary();
  const sources = new Map([...library.records].map(([id, record]) => [id, {
    url: record.source, width: record.photo.width, height: record.photo.height,
  }]));
  return cleanPortfolioCatalog(library.public, sources);
}

export async function refreshPortfolioCatalog(loadPublished=refreshPublishedCatalog){
  // Published WebP records are authoritative. Client-gallery publications need
  // not have a second, independently indexed original to appear here.
  const catalog=await loadPublished();
  return {...catalog,imageDelivery:'cloudflare-webp',refreshAfterSeconds:60};
}

let cached,expires=0,pending;
export async function getPortfolioCatalog(){
  if(cached&&Date.now()<expires)return cached;
  if(!pending)pending=refreshPortfolioCatalog().then(data=>{cached=data;expires=Date.now()+60000;return data}).finally(()=>pending=null);
  return pending;
}
