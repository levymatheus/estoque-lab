import { DatabaseSync } from 'node:sqlite';

const max = 2147483647;
function insist(condition, message) { if (!condition) throw new Error(message); }
function label(value, maxLength = 120) {
  insist(typeof value === 'string' && value.trim().length > 0 && value.trim().length <= maxLength, 'Nome inválido.');
  return value.trim();
}
function slug(value) {
  const s = label(value).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  insist(s.length > 0, 'Identificador inválido.');
  return s;
}
function amount(n, min = 0) {
  insist(Number.isInteger(n) && n >= min && n <= max, 'Quantidade inválida.');
  return n;
}

export function openInventory(path = ':memory:') {
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS categories(id INTEGER PRIMARY KEY, name TEXT NOT NULL COLLATE NOCASE UNIQUE, slug TEXT NOT NULL UNIQUE);
    CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY, name TEXT NOT NULL, category_id INTEGER NOT NULL REFERENCES categories(id), quantity INTEGER NOT NULL DEFAULT 0 CHECK(quantity BETWEEN 0 AND 2147483647));
    CREATE TABLE IF NOT EXISTS movements(id INTEGER PRIMARY KEY, product_id INTEGER NOT NULL REFERENCES products(id), kind TEXT NOT NULL CHECK(kind IN ('entry','exit','adjustment')), quantity INTEGER NOT NULL CHECK(quantity >= 0), old_quantity INTEGER NOT NULL, new_quantity INTEGER NOT NULL);
  `);
  function tx(fn) {
    db.exec('BEGIN IMMEDIATE');
    try { const result = fn(); db.exec('COMMIT'); return result; }
    catch (e) { db.exec('ROLLBACK'); throw e; }
  }
  const category = (id) => db.prepare('SELECT * FROM categories WHERE id=?').get(id);
  const product = (id) => db.prepare('SELECT * FROM products WHERE id=?').get(id);
  function saveCategory({name, identifier}, id) {
    name = label(name,100); identifier = slug(identifier || name);
    try {
      if (id !== undefined) {
        insist(category(id), 'Categoria não encontrada.');
        db.prepare('UPDATE categories SET name=?, slug=? WHERE id=?').run(name,identifier,id);
        return category(id);
      }
      return category(db.prepare('INSERT INTO categories(name,slug) VALUES(?,?)').run(name,identifier).lastInsertRowid);
    } catch (e) {
      if (e.message.includes('UNIQUE constraint')) throw new Error('Nome ou identificador já cadastrado.');
      throw e;
    }
  }
  function applyMovement({productId, kind, quantity}) {
    insist(['entry','exit','adjustment'].includes(kind), 'Tipo de movimento inválido.');
    amount(quantity,kind === 'adjustment' ? 0 : 1);
    const p = product(productId);
    insist(p, 'Produto não encontrado.');
    const next = kind === 'adjustment' ? quantity : p.quantity + (kind === 'entry' ? quantity : -quantity);
    insist(next >= 0, 'Estoque insuficiente para essa saída.');
    amount(next);
    db.prepare('UPDATE products SET quantity=? WHERE id=?').run(next,productId);
    db.prepare('INSERT INTO movements(product_id,kind,quantity,old_quantity,new_quantity) VALUES(?,?,?,?,?)').run(productId,kind,quantity,p.quantity,next);
    return product(productId);
  }
  function addProduct({name, categoryId, initial = 0}) {
    return tx(() => {
      insist(category(categoryId), 'Categoria não encontrada.');
      amount(initial);
      const id = db.prepare('INSERT INTO products(name,category_id) VALUES(?,?)').run(label(name,160),categoryId).lastInsertRowid;
      if (initial) applyMovement({productId:id,kind:'entry',quantity:initial});
      return product(id);
    });
  }
  function seedCategories() {
    return tx(() => {
      if (db.prepare('SELECT 1 FROM categories LIMIT 1').get()) return false;
      for (const name of ['Papelaria','Organização','Limpeza']) saveCategory({name});
      return true;
    });
  }
  function snapshot() {
    return {
      categories:db.prepare('SELECT * FROM categories ORDER BY id').all(),
      products:db.prepare('SELECT p.*, c.name AS category FROM products p JOIN categories c ON c.id=p.category_id ORDER BY p.id').all(),
      movements:db.prepare('SELECT m.*, p.name AS product FROM movements m JOIN products p ON p.id=m.product_id ORDER BY m.id DESC').all()
    };
  }
  return {saveCategory,addProduct,move:(input) => tx(() => applyMovement(input)),seedCategories,snapshot,close:() => db.close()};
}

export function initializeDemo(store) {
  if (!store.seedCategories()) return;
  const [a,b,c] = store.snapshot().categories;
  store.addProduct({name:'Caderno de teste',categoryId:a.id,initial:12});
  store.addProduct({name:'Caixa organizadora de teste',categoryId:b.id,initial:4});
  store.addProduct({name:'Pano multiuso de teste',categoryId:c.id});
}
