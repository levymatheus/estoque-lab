import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openInventory, initializeDemo } from '../db.mjs';

test('categorias: editar identificador e reabrir não reverte nem duplica', (t) => {
  const dir=mkdtempSync(join(tmpdir(),'estoque-lab-')); let a,b; t.after(()=>{a?.close();b?.close();rmSync(dir,{recursive:true,force:true});});
  const file=join(dir,'data.sqlite');
  a=openInventory(file);
  initializeDemo(a);
  const c=a.snapshot().categories[0];
  a.saveCategory({name:c.name,identifier:'material-escolar'},c.id);
  const expected=a.snapshot();
  a.close(); a=undefined;
  b=openInventory(file);
  initializeDemo(b);
  assert.deepEqual(b.snapshot(),expected);
});

test('produto: deve pertencer a categoria existente', t=>{
  const db=openInventory(); t.after(()=>db.close());
  assert.throws(()=>db.addProduct({name:'Inválido',categoryId:777}),/Categoria/);
  assert.equal(db.snapshot().products.length,0);
});

test('movimentos: saldo inicial, entrada, saída e ajuste conservam histórico', t=>{
  const db=openInventory(); t.after(()=>db.close());
  const c=db.saveCategory({name:'Itens'});
  const p=db.addProduct({name:'Item de teste',categoryId:c.id,initial:5});
  for (const [kind,quantity] of [['entry',4],['exit',2],['adjustment',1]]) db.move({productId:p.id,kind,quantity});
  const s=db.snapshot();
  assert.equal(s.products[0].quantity,1);
  assert.deepEqual(s.movements.map(m=>[m.kind,m.old_quantity,m.new_quantity]),[['adjustment',7,1],['exit',9,7],['entry',5,9],['entry',0,5]]);
});

test('saída acima do saldo: não altera o produto nem o histórico', t=>{
  const db=openInventory(); t.after(()=>db.close());
  initializeDemo(db);
  const s=db.snapshot();
  const p=s.products[0];
  assert.throws(()=>db.move({productId:p.id,kind:'exit',quantity:p.quantity+1}),/insuficiente/);
  assert.deepEqual(db.snapshot(),s);
});

test('dados fictícios são reproduzíveis em dois bancos limpos', t=>{
  const a=openInventory(), b=openInventory();
  t.after(()=>{a.close();b.close();});
  initializeDemo(a); initializeDemo(b);
  assert.deepEqual(a.snapshot(),b.snapshot());
});

