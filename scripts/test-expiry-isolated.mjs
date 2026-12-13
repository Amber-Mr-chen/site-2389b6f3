// Synthetic route-level evidence only: no network, credentials or persistent storage.
import assert from 'node:assert/strict';
import { handleApi } from '../backend/api.mjs';
import { handleMemorialRoute } from '../backend/page-m.mjs';
const RealDate = Date;
const expiry = '2030-02-01T00:00:00.000Z';
let clock = Date.parse(expiry) - 1;
globalThis.Date = class extends RealDate {
  constructor(...args) { super(...(args.length ? args : [clock])); }
  static now() { return clock; }
};
const pages = new Map();
const photos = Array.from({length:11},(_,i)=>({id:`photo${i}`,r2_key:`synthetic/${i}`,position:i}));
const db = {
  prepare(sql) {
    let args=[];
    return {
      bind(...values) { args=values; return this; },
      async first() {
        if(sql.includes('usage_counters')) return {count:1};
        if(sql.includes('FROM shipsite_sessions')) return {user_sub:'fictional',user_email:'isolated@example.invalid'};
        if(sql.includes('FROM orders')) return clock < Date.parse(expiry) ? {tier:'tribute',valid_until:expiry} : null;
        if(sql.includes('SELECT slug FROM memorials')) return null;
        if(sql.includes('FROM memorials')) return pages.get(args[0]) || null;
        if(sql.includes('JOIN memorials')) return {r2_key:'synthetic/0'};
        if(sql.includes('COUNT(*)') && sql.includes('memorial_photos')) return {c:photos.length};
        if(sql.includes('FROM memorial_photos')) return photos.find(p=>p.id===args[1]) || null;
        if(sql.includes('COUNT(*)')) return {c:0};
        throw Error(`Unexpected first: ${sql}`);
      },
      async all() {
        if(sql.includes('pragma_table_info')) return {results:[]};
        if(sql.includes('FROM memorial_photos')) return {results:photos};
        if(/FROM (candles|guestbook)/.test(sql)) return {results:[]};
        throw Error(`Unexpected all: ${sql}`);
      },
      async run() {
        if(sql.includes('INSERT INTO memorials')) {
          const [id,slug,name,birth_date,death_date,story,service,donation_link,privacy,password_hash,manage_token_hash,owner_email]=args;
          pages.set(slug,{id,slug,name,birth_date,death_date,story,service,donation_link,privacy,password_hash,manage_token_hash,owner_email});
          return {};
        }
        if(sql.includes('CREATE ') || sql.includes('ALTER ') || sql.includes('INSERT OR IGNORE')) return {};
        throw Error(`Unexpected run: ${sql}`);
      }
    };
  },
  async batch() { return []; },
  async exec() { return {}; }
};
const env={DB:db,MEDIA:{async get(){return {body:new Uint8Array([1,2,3]),writeHttpMetadata(headers){headers.set('content-type','image/jpeg');}};}}};
const call=async(path,method='GET',body)=> {
 const request=new Request('https://isolated.invalid'+path,{method,headers:{cookie:'shipsite_session=aa',...(body?{'content-type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
 return handleApi(request,env,{},new URL(request.url));
};
try {
  const created=await call('/api/memorials','POST',{name:'Fictional Boundary Test',privacy:'unlisted'});
  assert.equal(created.status,201); const first=await created.json();
  const second=await call('/api/memorials','POST',{name:'Fictional Second Page',privacy:'unlisted'});
  assert.equal(second.status,201);
  console.log('One active synthetic order: two page creations accepted (no order-to-page binding enforced by create route).');
  for(const delta of [-1,0,1]) {
    clock=Date.parse(expiry)+delta;
    const account=await (await call('/api/auth/me')).json();
    assert.equal(account.pass?.tier || null,delta<0?'tribute':null);
    const view=await call(`/api/memorials/${first.slug}`); assert.equal(view.status,200);
    assert.equal((await view.json()).photos.length,11);
    const download=await call(`/api/memorials/${first.slug}/exports`,'POST',{kind:'qr_poster',token:first.manage_token});
    assert.equal(download.status,delta<0?201:402);
    const mediaUrl=new URL(`https://isolated.invalid/m/${first.slug}/media/photo0`);
    const media=await handleMemorialRoute(new Request(mediaUrl),env,{},mediaUrl);
    assert.equal(media.status,200);
    const form=new FormData(); form.set('token',first.manage_token);
    const uploadUrl=new URL(`https://isolated.invalid/api/memorials/${first.slug}/photos`);
    const add=await handleApi(new Request(uploadUrl,{method:'POST',headers:{cookie:'shipsite_session=aa'},body:form}),env,{},uploadUrl);
    assert.equal(add.status,delta<0?400:402); // active pass reaches file validation; expired pass hits free cap
    const remove=await call(`/api/memorials/${first.slug}/photos/photo5`,'DELETE');
    console.log(JSON.stringify({millisecondsFromExpiry:delta,pass:account.pass?.tier||null,view:view.status,existingPhotos:11,media:media.status,download:download.status,add:add.status,delete:remove.status}));
  }
} finally { globalThis.Date=RealDate; }
