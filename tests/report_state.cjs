const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const fs = require('node:fs');

for (const file of ['public/app.js','datainsightkit/web_assets/app.js']) {
  test(file + ' only exposes the latest successful profile', async () => {
    const controls = new Map();
    const pending = [];
    const node = () => ({
      value:'', files:[], classList:{add(){},remove(){}}, setAttribute(){}, focus(){},
      append(){}, replaceChildren(){}, addEventListener(event,fn){this[event]=fn;}
    });
    const get = id => {
      if (!controls.has(id)) controls.set(id,node());
      return controls.get(id);
    };
    const ctx = vm.createContext({
      document:{getElementById:get,createElement:node}, AbortController, Blob, TextDecoder,
      fetch:()=>new Promise(done=>pending.push(done))
    });
    vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
    const sample=JSON.parse(fs.readFileSync('public/api/sample.json'));
    const deliver=async (ok,data)=>{
      pending.shift()({ok,json:async()=>data});
      await new Promise(done=>setImmediate(done));
    };
    await deliver(true,sample);
    assert.equal(get('download').disabled,false);
    get('csv').input();
    assert.equal(get('download').hidden,true);
    get('profile').submit({preventDefault(){}});
    await deliver(false,{error:'Bad headers'});
    assert.equal(get('download').disabled,true);
    assert.equal(get('status').textContent,'Bad headers');
    get('sample').click();
    get('csv').input();
    await deliver(true,sample);
    assert.equal(get('overview').hidden,true);
    await get('file').change.call(Object.assign(get('file'),{files:[{size:2097153}]}));
    assert.match(get('status').textContent,/2 MiB/);
    assert.equal(get('download').disabled,true);
    get('sample').click();
    await deliver(true,sample);
    assert.equal(get('download').disabled,false);
  });
}
