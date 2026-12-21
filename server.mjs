import { createServer } from 'node:http';
import { readFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { initializeDemo, openInventory } from './db.mjs';

const staticRoutes = new Map([
  ['/',['index.html','text/html; charset=utf-8']],
  ['/app.js',['app.js','text/javascript; charset=utf-8']],
  ['/style.css',['style.css','text/css; charset=utf-8']],
]);
export function createApp(store) {
  return createServer(async (req,res) => {
    const reply = (status, data) => {
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
      res.end(JSON.stringify(data));
    };
    try {
      const host = req.headers.host ?? '';
      if (!/^127\.0\.0\.1:\d+$/.test(host)) return reply(403,{error:'Acesso apenas local.'});
      if (req.method === 'GET' && staticRoutes.has(req.url)) {
        const [file,type] = staticRoutes.get(req.url);
        const data = readFileSync(new URL('./public/'+file,import.meta.url));
        res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'"});
        return res.end(data);
      }
      if (req.method === 'GET' && req.url === '/api/inventory') return reply(200,store.snapshot());
      const updating = req.method === 'PATCH' && /^\/api\/categories\/\d+$/.test(req.url);
      if (!updating && !(req.method === 'POST' && ['/api/categories','/api/products','/api/movements'].includes(req.url))) return reply(404,{error:'Rota não encontrada.'});
      if (req.headers.origin && req.headers.origin !== 'http://'+host) return reply(403,{error:'Origem inválida.'});
      if (req.headers['content-type'] !== 'application/json') return reply(415,{error:'Envie JSON.'});
      let size = 0, parts = [];
      for await (const chunk of req) {
        size += chunk.length;
        if (size <= 8192) parts.push(chunk);
      }
      if (size > 8192) return reply(413,{error:'Solicitação muito grande.'});
      let body;
      try { body = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { return reply(400,{error:'JSON inválido.'}); }
      if (!body || typeof body !== 'object' || Array.isArray(body)) return reply(400,{error:'Dados inválidos.'});
      if (updating) return reply(200,store.saveCategory(body,Number(req.url.split('/').pop())));
      const result = req.url === '/api/categories' ? store.saveCategory(body) : req.url === '/api/products' ? store.addProduct(body) : store.move(body);
      reply(201,result);
    } catch(e) { reply(400,{error:e.code ? 'Dados inválidos.' : e.message}); }
  });
}
if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  const dir = new URL('./data/',import.meta.url);
  mkdirSync(dir,{recursive:true});
  const store = openInventory(fileURLToPath(new URL('estoque-lab.sqlite',dir)));
  initializeDemo(store);
  const port = Number(process.env.PORT || 4178);
  createApp(store).listen(port,'127.0.0.1',() => console.log('Estoque Lab: http://127.0.0.1:'+port));
}
