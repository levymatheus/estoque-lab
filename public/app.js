const $ = (id) => document.getElementById(id);
const names = {entry:'Entrada',exit:'Saída',adjustment:'Ajuste'};
const status = (msg,error=false) => { $('status').textContent = msg; $('status').className = error?'error':''; };
let editing;
async function api(path, method='GET', data) {
  const res = await fetch('/api/'+path,{method,...(data?{headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})});
  const result = await res.json();
  if (!res.ok) throw new Error(result.error);
  return result;
}
function rows(id, data) {
  $(id).replaceChildren(...data.map(cells => {
    const tr = document.createElement('tr');
    for (const text of cells) { const td=document.createElement('td'); td.textContent=text; tr.append(td); }
    return tr;
  }));
}
function options(select, data) {
  const previous=select.value;
  select.replaceChildren(...data.map(item=>new Option(item.name,item.id)));
  if (data.some(item=>String(item.id)===previous)) select.value=previous;
}
function finishEditing() { editing=undefined; $('category').reset(); $('cancel').hidden=true; }
$('cancel').addEventListener('click',finishEditing);
async function refresh() {
  const {categories,products,movements}=await api('inventory');
  options($('product').elements.categoryId,categories);
  options($('movement').elements.productId,products);
  $('summary').textContent=products.length+' produtos • '+products.reduce((n,p)=>n+p.quantity,0)+' unidades em estoque';
  $('categories').replaceChildren(...categories.map(c=>{
    const li=document.createElement('li');
    li.textContent=c.name+' ('+c.slug+')';
    const edit=document.createElement('button'); edit.type='button'; edit.textContent='Editar';
    edit.addEventListener('click',()=>{ editing=c.id; $('category').elements.name.value=c.name; $('category').elements.identifier.value=c.slug; $('cancel').hidden=false; $('category').elements.name.focus(); });
    li.append(edit); return li;
  }));
  rows('products',products.map(p=>[p.name,p.category,p.quantity]));
  rows('movements',movements.map(m=>[m.product,names[m.kind],m.quantity,m.old_quantity,m.new_quantity]));
}
function submit(id, handler) {
  const form=$(id),button=form.querySelector('button');
  form.addEventListener('submit',async ev=>{
    ev.preventDefault(); button.disabled=true;
    try { await handler(Object.fromEntries(new FormData(form))); form.reset(); await refresh(); status('Alteração salva.'); }
    catch(e) { status(e.message,true); }
    finally { button.disabled=false; }
  });
}
submit('category',async data=>{ await api(editing?'categories/'+editing:'categories',editing?'PATCH':'POST',data); finishEditing(); });
submit('product',data=>api('products','POST',{...data,categoryId:Number(data.categoryId),initial:Number(data.initial)}));
submit('movement',data=>api('movements','POST',{...data,productId:Number(data.productId),quantity:Number(data.quantity)}));
refresh().catch(e=>status(e.message,true));
