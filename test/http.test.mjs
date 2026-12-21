import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { initializeDemo, openInventory } from '../db.mjs';
import { createApp } from '../server.mjs';

test('servidor local entrega a interface e aceita alterações pela API',async t=>{
  const db=openInventory(); initializeDemo(db);
  const server=createApp(db); server.listen(0,'127.0.0.1'); await once(server,'listening');
  t.after(async()=>{await new Promise(resolve=>server.close(resolve));db.close();});
  const base='http://127.0.0.1:'+server.address().port;
  for (const path of ['/','/app.js','/style.css']) {
    const r=await fetch(base+path); assert.equal(r.status,200); assert.ok((await r.text()).length>0);
  }
  const old=await (await fetch(base+'/api/inventory')).json();
  const p=old.products[0];
  const payload={method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({productId:p.id,kind:'exit',quantity:2})};
  const outside=await fetch(base+'/api/movements',{...payload,headers:{...payload.headers,Origin:'https://example.com'}});
  assert.equal(outside.status,403); await outside.text();
  const ok=await fetch(base+'/api/movements',payload);
  assert.equal(ok.status,201);
  assert.equal((await ok.json()).quantity,p.quantity-2);
  const updated=await (await fetch(base+'/api/inventory')).json();
  assert.equal(updated.movements.length,old.movements.length+1);
});
