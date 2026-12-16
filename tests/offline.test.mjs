import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

test('offline app shell is available while private APIs are never cached',async()=>{
  const handlers={},items=new Map([['/',new Response('<html>public app shell</html>',{headers:{'Content-Type':'text/html'}})]]);
  const cache={match:async request=>items.get(typeof request==='string'?request:request.url)?.clone(),put:async(key,value)=>items.set(typeof key==='string'?key:key.url,value)};
  const context={URL,Response,Promise,self:{location:{origin:'https://morwin.test'},addEventListener:(name,handler)=>handlers[name]=handler},caches:{open:async()=>cache,match:cache.match},fetch:async()=>{throw new Error('offline');}};
  vm.runInNewContext(await readFile('public/sw.js','utf8'),context);
  let response;
  handlers.fetch({request:{method:'GET',url:'https://morwin.test/',mode:'navigate'},respondWith:value=>response=value});
  assert.match(await (await response).text(),/public app shell/);
  for(const path of ['/api/workspace','/api/proposals','/auth/v1/token']){
    let intercepted=false;
    handlers.fetch({request:{method:'GET',url:'https://morwin.test'+path,mode:'cors'},respondWith:()=>intercepted=true});
    assert.equal(intercepted,false,path);
  }
});
