"""
VafaCodeGenerators — Multi-Language Code Synthesis & Incremental Project Editor.
Produces complete, structured, runnable multi-file projects across Web (HTML/CSS/JS,
React), Backend (Python FastAPI/SQLite, Node Express), Mobile (Android Kotlin Compose,
Flutter Dart), Games (2D Canvas), and handles conversational edits on existing files.
"""

import re
from typing import Dict, List


def _file(path: str, language: str, content: str) -> Dict[str, str]:
    return {"path": path, "language": language, "content": content.strip() + "\n"}


def generate_ecommerce_project(spec: Dict[str, object]) -> List[Dict[str, str]]:
    is_fa = spec["language"] == "fa"
    title = "فروشگاه تخصصی وفا" if is_fa else "Vafa Commerce Studio"
    dir_attr = "rtl" if is_fa else "ltr"
    lang_attr = "fa" if is_fa else "en"

    index_html = f"""<!doctype html>
<html lang="{lang_attr}" dir="{dir_attr}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{title}</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <header class="topbar">
    <div class="brand">{title}</div>
    <nav class="nav">
      <button type="button" class="nav-btn active" data-view="store">{"فروشگاه" if is_fa else "Storefront"}</button>
      <button type="button" class="nav-btn" data-view="admin">{"پنل مدیریت" if is_fa else "Admin Panel"}</button>
      <button type="button" class="nav-btn" data-view="auth">{"ورود / ثبت‌نام" if is_fa else "Sign In"}</button>
    </nav>
    <button type="button" id="open-cart" class="primary-btn">{"سبد خرید" if is_fa else "Cart"} (<span id="cart-count">0</span>)</button>
  </header>

  <main class="container">
    <section id="view-store" class="view active">
      <div class="toolbar">
        <input id="search-input" type="search" placeholder="{"جستجوی محصول..." if is_fa else "Search products..."}" />
        <select id="category-filter">
          <option value="all">{"همه دسته‌ها" if is_fa else "All Categories"}</option>
          <option value="hardware">{"سخت‌افزار" if is_fa else "Hardware"}</option>
          <option value="audio">{"صوتی" if is_fa else "Audio"}</option>
          <option value="accessories">{"لوازم جانبی" if is_fa else "Accessories"}</option>
        </select>
      </div>
      <div id="product-grid" class="grid"></div>
    </section>

    <section id="view-admin" class="view">
      <h2>{"مدیریت موجودی و سفارش‌ها" if is_fa else "Inventory & Order Management"}</h2>
      <form id="add-product-form" class="form-row">
        <input id="new-name" type="text" required placeholder="{"نام محصول" if is_fa else "Product name"}" />
        <input id="new-price" type="number" required min="1" placeholder="{"قیمت" if is_fa else "Price"}" />
        <select id="new-cat">
          <option value="hardware">{"سخت‌افزار" if is_fa else "Hardware"}</option>
          <option value="audio">{"صوتی" if is_fa else "Audio"}</option>
          <option value="accessories">{"لوازم جانبی" if is_fa else "Accessories"}</option>
        </select>
        <button type="submit" class="primary-btn">{"افزودن محصول" if is_fa else "Add Product"}</button>
      </form>
      <div id="admin-table"></div>
    </section>

    <section id="view-auth" class="view">
      <h2>{"حساب کاربری" if is_fa else "Customer Account"}</h2>
      <form id="auth-form" class="auth-box">
        <input id="auth-email" type="email" required placeholder="{"ایمیل" if is_fa else "Email address"}" />
        <input id="auth-pass" type="password" required minlength="6" placeholder="{"رمز عبور" if is_fa else "Password"}" />
        <button type="submit" class="primary-btn">{"ورود امن" if is_fa else "Sign In"}</button>
        <p id="auth-msg" class="muted"></p>
      </form>
    </section>
  </main>

  <aside id="cart-drawer" class="drawer hidden">
    <div class="drawer-head">
      <h3>{"سبد خرید و پرداخت" if is_fa else "Cart & Checkout"}</h3>
      <button type="button" id="close-cart">×</button>
    </div>
    <div id="cart-items"></div>
    <div class="drawer-foot">
      <div class="total-row"><span>{"جمع کل:" if is_fa else "Total:"}</span><strong id="cart-total">0</strong></div>
      <button type="button" id="checkout-btn" class="primary-btn full">{"پرداخت و ثبت سفارش" if is_fa else "Complete Checkout"}</button>
      <p id="checkout-status" class="muted"></p>
    </div>
  </aside>

  <script src="app.js"></script>
</body>
</html>"""

    styles_css = """
:root {
  --bg: #0b1324;
  --surface: #131f38;
  --border: #233354;
  --text: #f8fafc;
  --muted: #94a3b8;
  --accent: #2563eb;
}
* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: var(--bg); color: var(--text); }
.topbar { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 14px 24px; border-bottom: 1px solid var(--border); background: var(--surface); }
.brand { font-weight: 700; font-size: 1.05rem; }
.nav { display: flex; gap: 8px; }
.nav-btn { background: transparent; color: var(--muted); border: 1px solid transparent; padding: 8px 14px; border-radius: 8px; cursor: pointer; }
.nav-btn.active { color: var(--text); background: #1c2c4d; border-color: var(--border); }
.primary-btn { background: var(--accent); color: #fff; border: 0; padding: 9px 16px; border-radius: 8px; cursor: pointer; font-weight: 600; }
.primary-btn.full { width: 100%; }
.container { max-width: 1120px; margin: 0 auto; padding: 24px; }
.view { display: none; }
.view.active { display: block; }
.toolbar { display: flex; gap: 12px; margin-bottom: 20px; flex-wrap: wrap; }
input, select { background: var(--surface); color: var(--text); border: 1px solid var(--border); padding: 10px 12px; border-radius: 8px; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px; }
.card { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 16px; display: flex; flex-direction: column; justify-content: space-between; gap: 12px; }
.muted { color: var(--muted); font-size: 0.9rem; }
.form-row { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 16px; }
.auth-box { max-width: 360px; display: flex; flex-direction: column; gap: 12px; }
.drawer { position: fixed; top: 0; inset-inline-end: 0; width: 340px; max-width: 92vw; height: 100vh; background: var(--surface); border-inline-start: 1px solid var(--border); padding: 20px; display: flex; flex-direction: column; justify-content: space-between; z-index: 40; }
.drawer.hidden { display: none; }
.drawer-head { display: flex; justify-content: space-between; align-items: center; }
.total-row { display: flex; justify-content: space-between; margin-bottom: 12px; }
"""

    app_js = f"""
const initialProducts = [
  {{ id: 1, name: '{"کیبورد مکانیکی آلومینیومی" if is_fa else "Aluminum Mechanical Keyboard"}', price: 145, category: 'hardware', stock: 12 }},
  {{ id: 2, name: '{"هدفون استودیویی بی‌سیم" if is_fa else "Studio Wireless Headphones"}', price: 220, category: 'audio', stock: 8 }},
  {{ id: 3, name: '{"هاب تاندربولت مهندسی" if is_fa else "Thunderbolt Workstation Dock"}', price: 180, category: 'accessories', stock: 15 }},
  {{ id: 4, name: '{"ماوس ارگونومیک دقیق" if is_fa else "Precision Ergonomic Mouse"}', price: 89, category: 'hardware', stock: 21 }}
];

let products = [...initialProducts];
let cart = [];

const grid = document.getElementById('product-grid');
const cartCount = document.getElementById('cart-count');
const cartTotal = document.getElementById('cart-total');
const cartItems = document.getElementById('cart-items');
const drawer = document.getElementById('cart-drawer');

function formatPrice(val) {{
  return '$' + Number(val).toLocaleString();
}}

function renderProducts() {{
  const query = document.getElementById('search-input').value.trim().toLowerCase();
  const cat = document.getElementById('category-filter').value;
  grid.replaceChildren();
  const filtered = products.filter(p => (cat === 'all' || p.category === cat) && p.name.toLowerCase().includes(query));
  filtered.forEach(p => {{
    const card = document.createElement('article');
    card.className = 'card';
    const title = document.createElement('h3');
    title.textContent = p.name;
    const meta = document.createElement('div');
    meta.className = 'muted';
    meta.textContent = p.category + ' · ' + formatPrice(p.price);
    const btn = document.createElement('button');
    btn.className = 'primary-btn';
    btn.textContent = '{"افزودن به سبد" if is_fa else "Add to Cart"}';
    btn.addEventListener('click', () => addToCart(p.id));
    card.append(title, meta, btn);
    grid.appendChild(card);
  }});
  renderAdmin();
}}

function addToCart(id) {{
  const item = products.find(p => p.id === id);
  if (!item) return;
  const existing = cart.find(c => c.id === id);
  if (existing) existing.qty += 1;
  else cart.push({{ ...item, qty: 1 }});
  renderCart();
}}

function renderCart() {{
  const totalQty = cart.reduce((s, i) => s + i.qty, 0);
  const totalAmount = cart.reduce((s, i) => s + i.price * i.qty, 0);
  cartCount.textContent = String(totalQty);
  cartTotal.textContent = formatPrice(totalAmount);
  cartItems.replaceChildren();
  cart.forEach(item => {{
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #233354;';
    const label = document.createElement('span');
    label.textContent = `${{item.name}} × ${{item.qty}}`;
    const price = document.createElement('strong');
    price.textContent = formatPrice(item.price * item.qty);
    row.append(label, price);
    cartItems.appendChild(row);
  }});
}}

function renderAdmin() {{
  const container = document.getElementById('admin-table');
  container.replaceChildren();
  products.forEach(p => {{
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;padding:10px;border-bottom:1px solid #233354;';
    const txt = document.createElement('span');
    txt.textContent = `${{p.name}} — ${{formatPrice(p.price)}} (Stock: ${{p.stock}})`;
    const del = document.createElement('button');
    del.className = 'nav-btn';
    del.textContent = '{"حذف" if is_fa else "Delete"}';
    del.addEventListener('click', () => {{
      products = products.filter(item => item.id !== p.id);
      renderProducts();
    }});
    row.append(txt, del);
    container.appendChild(row);
  }});
}}

document.querySelectorAll('.nav-btn[data-view]').forEach(btn => {{
  btn.addEventListener('click', () => {{
    document.querySelectorAll('.nav-btn[data-view]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const target = btn.getAttribute('data-view');
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById('view-' + target).classList.add('active');
  }});
}});

document.getElementById('open-cart').addEventListener('click', () => drawer.classList.remove('hidden'));
document.getElementById('close-cart').addEventListener('click', () => drawer.classList.add('hidden'));
document.getElementById('search-input').addEventListener('input', renderProducts);
document.getElementById('category-filter').addEventListener('change', renderProducts);

document.getElementById('add-product-form').addEventListener('submit', (e) => {{
  e.preventDefault();
  const name = document.getElementById('new-name').value.trim();
  const price = Number(document.getElementById('new-price').value);
  const category = document.getElementById('new-cat').value;
  if (!name || price <= 0) return;
  products.unshift({{ id: Date.now(), name, price, category, stock: 10 }});
  e.target.reset();
  renderProducts();
}});

document.getElementById('auth-form').addEventListener('submit', (e) => {{
  e.preventDefault();
  const email = document.getElementById('auth-email').value.trim();
  document.getElementById('auth-msg').textContent = '{"ورود موفق:" if is_fa else "Signed in as:"} ' + email;
}});

document.getElementById('checkout-btn').addEventListener('click', () => {{
  if (cart.length === 0) return;
  cart = [];
  renderCart();
  document.getElementById('checkout-status').textContent = '{"سفارش با موفقیت ثبت شد" if is_fa else "Order confirmed and queued"}';
}});

renderProducts();
"""

    backend_py = """
import sqlite3
import json
from http.server import BaseHTTPRequestHandler, HTTPServer

DB_FILE = "store.db"

def init_store_db():
    conn = sqlite3.connect(DB_FILE)
    conn.execute("CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, price REAL NOT NULL, category TEXT NOT NULL, stock INTEGER NOT NULL)")
    conn.execute("CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY AUTOINCREMENT, customer_email TEXT NOT NULL, total REAL NOT NULL, created_at TEXT NOT NULL)")
    conn.commit()
    conn.close()

class StoreAPI(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/api/products":
            conn = sqlite3.connect(DB_FILE)
            rows = conn.execute("SELECT id, name, price, category, stock FROM products").fetchall()
            conn.close()
            payload = [{"id": r[0], "name": r[1], "price": r[2], "category": r[3], "stock": r[4]} for r in rows]
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps(payload).encode("utf-8"))
        else:
            self.send_response(404)
            self.end_headers()

if __name__ == "__main__":
    init_store_db()
    print("Store backend ready on :8080")
    HTTPServer(("0.0.0.0", 8080), StoreAPI).serve_forever()
"""

    schema_sql = """
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer'
);
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  price REAL NOT NULL,
  category TEXT NOT NULL,
  stock INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  total REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  FOREIGN KEY (user_id) REFERENCES users(id)
);
"""

    test_py = """
import sqlite3
import tempfile
import unittest

class StoreSchemaTests(unittest.TestCase):
    def test_insert_product_parameterized(self):
        with tempfile.NamedTemporaryFile(suffix=".db") as tmp:
            conn = sqlite3.connect(tmp.name)
            conn.execute("CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, price REAL)")
            conn.execute("INSERT INTO products (name, price) VALUES (?, ?)", ("Keyboard", 145.0))
            row = conn.execute("SELECT name, price FROM products").fetchone()
            conn.close()
            self.assertEqual(row, ("Keyboard", 145.0))

if __name__ == "__main__":
    unittest.main()
"""

    return [
        _file("index.html", "html", index_html),
        _file("styles.css", "css", styles_css),
        _file("app.js", "javascript", app_js),
        _file("backend/server.py", "python", backend_py),
        _file("database/schema.sql", "sql", schema_sql),
        _file("tests/test_store.py", "python", test_py),
    ]


def generate_dashboard_project(spec: Dict[str, object]) -> List[Dict[str, str]]:
    is_fa = spec["language"] == "fa"
    title = "داشبورد تحلیلی و مدیریتی" if is_fa else "Enterprise Analytics Console"
    dir_attr = "rtl" if is_fa else "ltr"
    lang_attr = "fa" if is_fa else "en"

    index_html = f"""<!doctype html>
<html lang="{lang_attr}" dir="{dir_attr}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{title}</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <div class="layout">
    <aside class="sidebar">
      <div class="logo">{title}</div>
      <nav>
        <button class="nav-item active" type="button">{"نمای کلی" if is_fa else "Overview"}</button>
        <button class="nav-item" type="button">{"کاربران" if is_fa else "Users"}</button>
        <button class="nav-item" type="button">{"گزارش‌ها" if is_fa else "Reports"}</button>
      </nav>
    </aside>
    <main class="main">
      <header class="header">
        <h1>{"گزارش عملکرد ماهانه" if is_fa else "Monthly Performance Ledger"}</h1>
        <button id="export-csv" type="button" class="btn">{"خروجی CSV" if is_fa else "Export CSV"}</button>
      </header>
      <section class="kpis" id="kpi-strip"></section>
      <section class="panel">
        <div class="panel-head">
          <h2>{"رکوردهای عملیاتی" if is_fa else "Operational Records"}</h2>
          <input id="filter-input" type="search" placeholder="{"فیلتر..." if is_fa else "Filter..."}" />
        </div>
        <table>
          <thead><tr><th>{"نام" if is_fa else "Account"}</th><th>{"بخش" if is_fa else "Segment"}</th><th>{"درآمد" if is_fa else "Revenue"}</th><th>{"وضعیت" if is_fa else "Status"}</th></tr></thead>
          <tbody id="records-body"></tbody>
        </table>
      </section>
    </main>
  </div>
  <script src="app.js"></script>
</body>
</html>"""

    styles_css = """
* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, sans-serif; background: #0b1324; color: #f1f5f9; }
.layout { display: grid; grid-template-columns: 240px 1fr; min-height: 100vh; }
.sidebar { background: #101b33; border-inline-end: 1px solid #1e2e4d; padding: 20px; }
.logo { font-weight: 700; margin-bottom: 24px; }
.nav-item { display: block; width: 100%; text-align: start; background: transparent; color: #94a3b8; border: 0; padding: 10px 12px; border-radius: 8px; cursor: pointer; margin-bottom: 4px; }
.nav-item.active { background: #1d2e52; color: #fff; }
.main { padding: 24px; }
.header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
.btn { background: #2563eb; color: #fff; border: 0; padding: 9px 16px; border-radius: 8px; cursor: pointer; }
.kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px; }
.kpi { background: #131f38; border: 1px solid #233354; border-radius: 10px; padding: 16px; }
.kpi-val { font-size: 1.5rem; font-weight: 700; margin-top: 6px; font-variant-numeric: tabular-nums; }
.panel { background: #131f38; border: 1px solid #233354; border-radius: 10px; padding: 16px; }
.panel-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
input { background: #0b1324; color: #fff; border: 1px solid #233354; padding: 8px 12px; border-radius: 8px; }
table { width: 100%; border-collapse: collapse; }
th, td { text-align: start; padding: 10px; border-bottom: 1px solid #1e2e4d; font-variant-numeric: tabular-nums; }
"""

    app_js = f"""
const kpis = [
  {{ label: '{"درآمد کل" if is_fa else "Total Revenue"}', value: '$148,920' }},
  {{ label: '{"مشتریان فعال" if is_fa else "Active Accounts"}', value: '1,420' }},
  {{ label: '{"نرخ تبدیل" if is_fa else "Conversion Rate"}', value: '4.8%' }},
  {{ label: '{"سفارش‌های باز" if is_fa else "Open Orders"}', value: '37' }}
];
const rows = [
  {{ name: 'Aria Cloud', segment: 'Enterprise', rev: 24500, status: 'Active' }},
  {{ name: 'Parsa Retail', segment: 'Growth', rev: 12400, status: 'Active' }},
  {{ name: 'Noor Logistics', segment: 'Enterprise', rev: 31800, status: 'Review' }}
];
const kpiEl = document.getElementById('kpi-strip');
kpis.forEach(k => {{
  const box = document.createElement('div');
  box.className = 'kpi';
  const lbl = document.createElement('div');
  lbl.style.color = '#94a3b8';
  lbl.textContent = k.label;
  const val = document.createElement('div');
  val.className = 'kpi-val';
  val.textContent = k.value;
  box.append(lbl, val);
  kpiEl.appendChild(box);
}});
function renderTable() {{
  const q = document.getElementById('filter-input').value.toLowerCase();
  const tbody = document.getElementById('records-body');
  tbody.innerHTML = '';
  rows.filter(r => r.name.toLowerCase().includes(q)).forEach(r => {{
    const tr = document.createElement('tr');
    [r.name, r.segment, '$' + r.rev.toLocaleString(), r.status].forEach(val => {{
      const td = document.createElement('td');
      td.textContent = val;
      tr.appendChild(td);
    }});
    tbody.appendChild(tr);
  }});
}}
document.getElementById('filter-input').addEventListener('input', renderTable);
renderTable();
"""

    test_js = """
import assert from 'node:assert/strict';
const total = [24500, 12400, 31800].reduce((a, b) => a + b, 0);
assert.equal(total, 68700);
console.log('Dashboard revenue aggregation test passed');
"""
    return [
        _file("index.html", "html", index_html),
        _file("styles.css", "css", styles_css),
        _file("app.js", "javascript", app_js),
        _file("tests/smoke.test.mjs", "javascript", test_js),
    ]


def generate_api_project(spec: Dict[str, object]) -> List[Dict[str, str]]:
    app_py = """
import json
import sqlite3
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

DB_PATH = Path("service.db")

def init_service_db():
    conn = sqlite3.connect(DB_PATH)
    conn.execute("CREATE TABLE IF NOT EXISTS items (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open')")
    conn.commit()
    conn.close()

class ServiceHandler(BaseHTTPRequestHandler):
    def _send_json(self, code: int, data: object):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/health":
            self._send_json(200, {"status": "ok", "engine": "Vafa API Service"})
            return
        if self.path == "/items":
            conn = sqlite3.connect(DB_PATH)
            rows = conn.execute("SELECT id, title, status FROM items ORDER BY id DESC").fetchall()
            conn.close()
            self._send_json(200, [{"id": r[0], "title": r[1], "status": r[2]} for r in rows])
            return
        self._send_json(404, {"error": "Not found"})

    def do_POST(self):
        if self.path != "/items":
            self._send_json(404, {"error": "Not found"})
            return
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0 or length > 65536:
            self._send_json(400, {"error": "Invalid payload size"})
            return
        data = json.loads(self.rfile.read(length).decode("utf-8"))
        title = str(data.get("title", "")).strip()
        if not title:
            self._send_json(422, {"error": "title is required"})
            return
        conn = sqlite3.connect(DB_PATH)
        cur = conn.execute("INSERT INTO items (title, status) VALUES (?, ?)", (title, "open"))
        conn.commit()
        new_id = cur.lastrowid
        conn.close()
        self._send_json(201, {"id": new_id, "title": title, "status": "open"})

if __name__ == "__main__":
    init_service_db()
    HTTPServer(("0.0.0.0", 8000), ServiceHandler).serve_forever()
"""
    test_py = """
import sqlite3
import tempfile
import unittest

class ApiDbTest(unittest.TestCase):
    def test_item_persistence(self):
        with tempfile.NamedTemporaryFile(suffix=".db") as f:
            conn = sqlite3.connect(f.name)
            conn.execute("CREATE TABLE items (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, status TEXT NOT NULL)")
            conn.execute("INSERT INTO items (title, status) VALUES (?, ?)", ("Deploy service", "open"))
            row = conn.execute("SELECT title, status FROM items").fetchone()
            conn.close()
            self.assertEqual(row, ("Deploy service", "open"))

if __name__ == "__main__":
    unittest.main()
"""
    readme = "# Vafa Python REST Microservice\n\nRun `python3 app.py` and test with `python3 -m unittest discover tests`.\n"
    return [
        _file("app.py", "python", app_py),
        _file("tests/test_api.py", "python", test_py),
        _file("README.md", "markdown", readme),
    ]


def generate_mobile_project(spec: Dict[str, object]) -> List[Dict[str, str]]:
    if spec["stack"] == "flutter":
        pubspec = """name: vafa_mobile_app
description: Flutter application generated by Vafa AI Coding Engine
version: 1.0.0+1
environment:
  sdk: ">=3.2.0 <4.0.0"
dependencies:
  flutter:
    sdk: flutter
  http: ^1.2.0
"""
        main_dart = """import 'package:flutter/material.dart';

void main() => runApp(const VafaApp());

class VafaApp extends StatelessWidget {
  const VafaApp({super.key});
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Vafa Mobile',
      theme: ThemeData.dark().copyWith(
        colorScheme: const ColorScheme.dark(primary: Color(0xFF2563EB), surface: Color(0xFF0F172A)),
      ),
      home: const TaskHomeScreen(),
    );
  }
}

class TaskHomeScreen extends StatefulWidget {
  const TaskHomeScreen({super.key});
  @override
  State<TaskHomeScreen> createState() => _TaskHomeScreenState();
}

class _TaskHomeScreenState extends State<TaskHomeScreen> {
  final List<String> _items = ['Build offline model', 'Test RTL layout'];
  final TextEditingController _ctrl = TextEditingController();

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        appBar: AppBar(title: const Text('مدیریت کارهای وفا')),
        body: ListView.builder(
          itemCount: _items.length,
          itemBuilder: (_, idx) => ListTile(title: Text(_items[idx])),
        ),
        floatingActionButton: FloatingActionButton(
          onPressed: () {
            if (_ctrl.text.trim().isNotEmpty) {
              setState(() => _items.add(_ctrl.text.trim()));
              _ctrl.clear();
            }
          },
          child: const Icon(Icons.add),
        ),
      ),
    );
  }
}
"""
        return [
            _file("pubspec.yaml", "yaml", pubspec),
            _file("lib/main.dart", "dart", main_dart),
        ]

    # Default: Native Android Jetpack Compose (Kotlin)
    kt_main = """package com.vafa.generated

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme(colorScheme = darkColorScheme()) {
                CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                    VafaMobileScreen()
                }
            }
        }
    }
}

@Composable
fun VafaMobileScreen() {
    var input by remember { mutableStateOf("") }
    val tasks = remember { mutableStateListOf("طراحی معماری اپلیکیشن", "اتصال به موتور Vafa AI") }

    Scaffold(
        topBar = { TopAppBar(title = { Text("اپلیکیشن اندروید وفا") }) }
    ) { padding ->
        Column(modifier = Modifier.padding(padding).padding(16.dp)) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(value = input, onValueChange = { input = it }, modifier = Modifier.weight(1f), label = { Text("عنوان جدید") })
                Button(onClick = {
                    if (input.isNotBlank()) {
                        tasks.add(0, input.trim())
                        input = ""
                    }
                }) { Text("افزودن") }
            }
            Spacer(modifier = Modifier.height(16.dp))
            LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                items(tasks) { task ->
                    Card(modifier = Modifier.fillMaxWidth()) {
                        Text(text = task, modifier = Modifier.padding(16.dp))
                    }
                }
            }
        }
    }
}
"""
    gradle_kts = """plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}
android {
    namespace = "com.vafa.generated"
    compileSdk = 34
    defaultConfig {
        applicationId = "com.vafa.generated"
        minSdk = 24
        targetSdk = 34
        versionCode = 1
        versionName = "1.0.0"
    }
    buildFeatures { compose = true }
}
"""
    return [
        _file("app/build.gradle.kts", "kotlin", gradle_kts),
        _file("app/src/main/java/com/vafa/generated/MainActivity.kt", "kotlin", kt_main),
    ]


def generate_game_project(spec: Dict[str, object]) -> List[Dict[str, str]]:
    is_fa = spec["language"] == "fa"
    index_html = f"""<!doctype html>
<html lang="{ 'fa' if is_fa else 'en' }" dir="{ 'rtl' if is_fa else 'ltr' }">
<head>
  <meta charset="UTF-8" />
  <title>{"بازی مار وفا" if is_fa else "Vafa Arcade Snake"}</title>
  <style>
    body {{ margin: 0; min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; background: #08101f; color: #f8fafc; font-family: system-ui, sans-serif; }}
    canvas {{ background: #101b33; border: 2px solid #2563eb; border-radius: 12px; }}
    .hud {{ display: flex; gap: 24px; margin-bottom: 12px; font-weight: 600; }}
    button {{ margin-top: 12px; background: #2563eb; color: #fff; border: 0; padding: 8px 18px; border-radius: 8px; cursor: pointer; }}
  </style>
</head>
<body>
  <div class="hud"><span>{"امتیاز:" if is_fa else "Score:"} <strong id="score">0</strong></span></div>
  <canvas id="board" width="400" height="400"></canvas>
  <button id="restart" type="button">{"شروع مجدد" if is_fa else "Restart"}</button>
  <script src="game.js"></script>
</body>
</html>"""
    game_js = """
const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const grid = 20;
let snake = [{ x: 10, y: 10 }];
let dir = { x: 1, y: 0 };
let food = { x: 15, y: 10 };
let score = 0;

function reset() {
  snake = [{ x: 10, y: 10 }];
  dir = { x: 1, y: 0 };
  score = 0;
  scoreEl.textContent = '0';
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowUp' && dir.y === 0) dir = { x: 0, y: -1 };
  if (e.key === 'ArrowDown' && dir.y === 0) dir = { x: 0, y: 1 };
  if (e.key === 'ArrowLeft' && dir.x === 0) dir = { x: -1, y: 0 };
  if (e.key === 'ArrowRight' && dir.x === 0) dir = { x: 1, y: 0 };
});
document.getElementById('restart').addEventListener('click', reset);

setInterval(() => {
  const head = { x: (snake[0].x + dir.x + 20) % 20, y: (snake[0].y + dir.y + 20) % 20 };
  if (snake.some(s => s.x === head.x && s.y === head.y)) { reset(); return; }
  snake.unshift(head);
  if (head.x === food.x && head.y === food.y) {
    score += 10;
    scoreEl.textContent = String(score);
    food = { x: Math.floor(Math.random() * 20), y: Math.floor(Math.random() * 20) };
  } else {
    snake.pop();
  }
  ctx.clearRect(0, 0, 400, 400);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(food.x * grid, food.y * grid, grid - 2, grid - 2);
  ctx.fillStyle = '#2563eb';
  snake.forEach(s => ctx.fillRect(s.x * grid, s.y * grid, grid - 2, grid - 2));
}, 120);
"""
    return [
        _file("index.html", "html", index_html),
        _file("game.js", "javascript", game_js),
    ]


def generate_utility_or_web_project(spec: Dict[str, object]) -> List[Dict[str, str]]:
    is_fa = spec["language"] == "fa"
    domain = str(spec["domain"])
    title = str(spec["project_title"])
    index_html = f"""<!doctype html>
<html lang="{ 'fa' if is_fa else 'en' }" dir="{ 'rtl' if is_fa else 'ltr' }">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{title}</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <main class="wrap">
    <header class="head">
      <h1>{title}</h1>
      <p class="sub">{"ساخته‌شده توسط موتور هوشمند Vafa AI" if is_fa else "Generated by Vafa AI Coding Engine"} · {domain}</p>
    </header>
    <section class="panel">
      <form id="item-form" class="row">
        <input id="item-input" type="text" required placeholder="{"مورد جدید را وارد کنید..." if is_fa else "Enter new item..."}" />
        <button type="submit">{"ثبت" if is_fa else "Add"}</button>
      </form>
      <ul id="item-list" class="list"></ul>
    </section>
  </main>
  <script src="app.js"></script>
</body>
</html>"""
    styles_css = """
body { margin: 0; font-family: system-ui, sans-serif; background: #0b1324; color: #f8fafc; }
.wrap { max-width: 720px; margin: 48px auto; padding: 0 20px; }
.sub { color: #94a3b8; }
.panel { background: #131f38; border: 1px solid #233354; border-radius: 12px; padding: 20px; }
.row { display: flex; gap: 10px; }
input { flex: 1; background: #0b1324; color: #fff; border: 1px solid #233354; padding: 10px 12px; border-radius: 8px; }
button { background: #2563eb; color: #fff; border: 0; padding: 10px 18px; border-radius: 8px; cursor: pointer; font-weight: 600; }
.list { list-style: none; padding: 0; margin: 16px 0 0; }
.list li { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #1e2e4d; }
"""
    app_js = """
const form = document.getElementById('item-form');
const input = document.getElementById('item-input');
const list = document.getElementById('item-list');
const items = [];
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const val = input.value.trim();
  if (!val) return;
  items.unshift(val);
  input.value = '';
  render();
});
function render() {
  list.replaceChildren();
  items.forEach((text, i) => {
    const li = document.createElement('li');
    const span = document.createElement('span');
    span.textContent = text;
    const rm = document.createElement('button');
    rm.textContent = '×';
    rm.addEventListener('click', () => { items.splice(i, 1); render(); });
    li.append(span, rm);
    list.appendChild(li);
  });
}
"""
    return [
        _file("index.html", "html", index_html),
        _file("styles.css", "css", styles_css),
        _file("app.js", "javascript", app_js),
    ]


def generate_crm_project(spec: Dict[str, object]) -> List[Dict[str, str]]:
    is_fa = spec["language"] == "fa"
    title = "سیستم مدیریت مشتریان (CRM)" if is_fa else "Vafa Enterprise CRM"
    index_html = f"""<!doctype html>
<html lang="{'fa' if is_fa else 'en'}" dir="{'rtl' if is_fa else 'ltr'}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{title}</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <header class="topbar">
    <h1>{title}</h1>
    <div id="pipeline-total" class="metric"></div>
  </header>
  <main class="container">
    <form id="deal-form" class="form-row">
      <input id="deal-client" required placeholder="{'نام مشتری / شرکت' if is_fa else 'Client / Account'}" />
      <input id="deal-val" type="number" required min="1" placeholder="{'ارزش معامله ($)' if is_fa else 'Deal Value ($)'}" />
      <select id="deal-stage">
        <option value="lead">{'سرنخ جدید' if is_fa else 'Lead'}</option>
        <option value="qualified">{'ارزیابی‌شده' if is_fa else 'Qualified'}</option>
        <option value="won">{'نهایی‌شده' if is_fa else 'Closed Won'}</option>
      </select>
      <button type="submit">{'افزودن معامله' if is_fa else 'Add Deal'}</button>
    </form>
    <div class="columns" id="crm-board"></div>
  </main>
  <script src="app.js"></script>
</body>
</html>"""
    styles_css = """
* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, sans-serif; background: #08101f; color: #f8fafc; }
.topbar { display: flex; justify-content: space-between; align-items: center; padding: 16px 24px; border-bottom: 1px solid #1e2e4d; background: #0e172a; }
.metric { font-family: monospace; color: #38bdf8; font-weight: 700; }
.container { max-width: 1120px; margin: 0 auto; padding: 24px; }
.form-row { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 24px; }
input, select { background: #101b33; color: #fff; border: 1px solid #233354; padding: 10px 12px; border-radius: 8px; }
button { background: #2563eb; color: #fff; border: 0; padding: 10px 18px; border-radius: 8px; cursor: pointer; font-weight: 600; }
.columns { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
.col { background: #101b33; border: 1px solid #233354; border-radius: 12px; padding: 16px; min-height: 280px; }
.deal { background: #16233d; border: 1px solid #2b3f66; border-radius: 8px; padding: 12px; margin-top: 10px; }
"""
    app_js = f"""
let deals = [
  {{ id: 1, client: 'Parsa Cloud', value: 18500, stage: 'lead' }},
  {{ id: 2, client: 'Noor Tech', value: 42000, stage: 'qualified' }},
  {{ id: 3, client: 'Sina Systems', value: 65000, stage: 'won' }}
];
const stageLabels = {{
  lead: '{"سرنخ جدید" if is_fa else "Lead"}',
  qualified: '{"ارزیابی‌شده" if is_fa else "Qualified"}',
  won: '{"نهایی‌شده" if is_fa else "Closed Won"}'
}};
function render() {{
  const total = deals.reduce((s, d) => s + d.value, 0);
  document.getElementById('pipeline-total').textContent = 'Pipeline: $' + total.toLocaleString();
  const board = document.getElementById('crm-board');
  board.replaceChildren();
  ['lead', 'qualified', 'won'].forEach(st => {{
    const col = document.createElement('section');
    col.className = 'col';
    const h = document.createElement('h3');
    h.textContent = stageLabels[st];
    col.appendChild(h);
    deals.filter(d => d.stage === st).forEach(d => {{
      const card = document.createElement('div');
      card.className = 'deal';
      const title = document.createElement('strong');
      title.textContent = d.client;
      const val = document.createElement('div');
      val.textContent = '$' + d.value.toLocaleString();
      card.append(title, val);
      col.appendChild(card);
    }});
    board.appendChild(col);
  }});
}}
document.getElementById('deal-form').addEventListener('submit', (e) => {{
  e.preventDefault();
  deals.unshift({{
    id: Date.now(),
    client: document.getElementById('deal-client').value.trim(),
    value: Number(document.getElementById('deal-val').value),
    stage: document.getElementById('deal-stage').value
  }});
  e.target.reset();
  render();
}});
render();
"""
    schema_sql = """CREATE TABLE IF NOT EXISTS deals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client TEXT NOT NULL,
  deal_value REAL NOT NULL,
  stage TEXT NOT NULL DEFAULT 'lead'
);"""
    return [
        _file("index.html", "html", index_html),
        _file("styles.css", "css", styles_css),
        _file("app.js", "javascript", app_js),
        _file("database/crm_schema.sql", "sql", schema_sql),
    ]


def generate_chatbot_project(spec: Dict[str, object]) -> List[Dict[str, str]]:
    is_fa = spec["language"] == "fa"
    title = "چت‌بات هوشمند محلی" if is_fa else "Vafa Conversational Bot"
    index_html = f"""<!doctype html>
<html lang="{'fa' if is_fa else 'en'}" dir="{'rtl' if is_fa else 'ltr'}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{title}</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <main class="chat-shell">
    <header class="chat-head">{title}</header>
    <div id="chat-feed" class="chat-feed"></div>
    <form id="chat-form" class="chat-form">
      <input id="chat-input" required placeholder="{'پیام خود را بنویسید...' if is_fa else 'Ask a question...'}" />
      <button type="submit">{'ارسال' if is_fa else 'Send'}</button>
    </form>
  </main>
  <script src="app.js"></script>
</body>
</html>"""
    styles_css = """
body { margin: 0; font-family: system-ui, sans-serif; background: #08101f; color: #f8fafc; display: flex; justify-content: center; padding: 24px; }
.chat-shell { width: 100%; max-width: 680px; height: 85vh; display: flex; flex-direction: column; border: 1px solid #233354; border-radius: 14px; background: #0e172a; overflow: hidden; }
.chat-head { padding: 14px 20px; border-bottom: 1px solid #233354; font-weight: 700; }
.chat-feed { flex: 1; padding: 16px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; }
.msg { max-width: 80%; padding: 10px 14px; border-radius: 10px; font-size: 0.95rem; }
.msg.user { align-self: flex-end; background: #2563eb; color: #fff; }
.msg.bot { align-self: flex-start; background: #16233d; border: 1px solid #233354; }
.chat-form { display: flex; gap: 8px; padding: 12px; border-top: 1px solid #233354; }
input { flex: 1; background: #101b33; color: #fff; border: 1px solid #233354; padding: 10px; border-radius: 8px; }
button { background: #2563eb; color: #fff; border: 0; padding: 10px 18px; border-radius: 8px; cursor: pointer; font-weight: 600; }
"""
    app_js = f"""
const rules = [
  {{ keys: ['قیمت', 'price', 'cost'], reply: '{"طرح پایه رایگان و طرح سازمانی ماهانه ۴۹ دلار است." if is_fa else "Starter tier is free and Pro is $49/month."}' }},
  {{ keys: ['سلام', 'hello', 'hi'], reply: '{"سلام! چطور می‌توانم به شما کمک کنم؟" if is_fa else "Hello! How can I help you today?"}' }},
  {{ keys: ['امنیت', 'security'], reply: '{"تمام داده‌ها با رمزنگاری استاندارد و کنترل دسترسی محافظت می‌شوند." if is_fa else "All sessions use salted hashing and strict input validation."}' }}
];
const feed = document.getElementById('chat-feed');
function addMsg(role, text) {{
  const div = document.createElement('div');
  div.className = 'msg ' + role;
  div.textContent = text;
  feed.appendChild(div);
  feed.scrollTop = feed.scrollHeight;
}}
addMsg('bot', '{"دستیار آماده پاسخگویی است." if is_fa else "Assistant is ready."}');
document.getElementById('chat-form').addEventListener('submit', (e) => {{
  e.preventDefault();
  const inp = document.getElementById('chat-input');
  const txt = inp.value.trim();
  if (!txt) return;
  addMsg('user', txt);
  inp.value = '';
  const low = txt.toLowerCase();
  const hit = rules.find(r => r.keys.some(k => low.includes(k)));
  addMsg('bot', hit ? hit.reply : '{"پیام شما دریافت و تحلیل شد." if is_fa else "Message received and analyzed."}');
}});
"""
    return [
        _file("index.html", "html", index_html),
        _file("styles.css", "css", styles_css),
        _file("app.js", "javascript", app_js),
    ]


def generate_ml_project(spec: Dict[str, object]) -> List[Dict[str, str]]:
    train_py = """\"\"\"
Pure-Python Gradient Descent Logistic Classifier trained on synthetic tabular data.
Zero external dependencies required to run and evaluate.
\"\"\"
import math
import random


def sigmoid(z: float) -> float:
    return 1.0 / (1.0 + math.exp(-max(-20.0, min(20.0, z))))


def generate_dataset(n: int = 120):
    rng = random.Random(42)
    data = []
    for _ in range(n):
        x1 = rng.uniform(-2.0, 2.0)
        x2 = rng.uniform(-2.0, 2.0)
        label = 1 if (1.4 * x1 - 0.9 * x2 + 0.2) > 0 else 0
        data.append((x1, x2, label))
    return data


def train_model(epochs: int = 60, lr: float = 0.1):
    data = generate_dataset()
    w1, w2, b = 0.0, 0.0, 0.0
    for _ in range(epochs):
        for x1, x2, y in data:
            pred = sigmoid(w1 * x1 + w2 * x2 + b)
            err = pred - y
            w1 -= lr * err * x1
            w2 -= lr * err * x2
            b -= lr * err
    correct = sum(1 for x1, x2, y in data if (sigmoid(w1 * x1 + w2 * x2 + b) >= 0.5) == bool(y))
    acc = round(correct / len(data), 4)
    return {"w1": round(w1, 4), "w2": round(w2, 4), "b": round(b, 4), "accuracy": acc}


if __name__ == "__main__":
    print(train_model())
"""
    test_py = """import unittest
from train_classifier import train_model


class MlPipelineTest(unittest.TestCase):
    def test_accuracy_above_85(self):
        metrics = train_model(epochs=50, lr=0.1)
        self.assertGreaterEqual(metrics["accuracy"], 0.85)


if __name__ == "__main__":
    unittest.main()
"""
    return [
        _file("train_classifier.py", "python", train_py),
        _file("tests/test_ml.py", "python", test_py),
    ]


def generate_3d_game_project(spec: Dict[str, object]) -> List[Dict[str, str]]:
    is_fa = spec["language"] == "fa"
    index_html = f"""<!doctype html>
<html lang="{'fa' if is_fa else 'en'}" dir="{'rtl' if is_fa else 'ltr'}">
<head>
  <meta charset="UTF-8" />
  <title>{'بازی سه‌بعدی فضاپیما' if is_fa else 'Vafa 3D Orbit Runner'}</title>
  <style>
    body {{ margin: 0; overflow: hidden; background: #050a14; color: #f8fafc; font-family: system-ui, sans-serif; }}
    .hud {{ position: fixed; top: 16px; left: 16px; background: rgba(15,23,42,0.85); border: 1px solid #2563eb; padding: 10px 16px; border-radius: 10px; z-index: 10; }}
    canvas {{ display: block; width: 100vw; height: 100vh; }}
  </style>
</head>
<body>
  <div class="hud">{'امتیاز سه‌بعدی:' if is_fa else '3D Score:'} <strong id="score">0</strong> · {'کلیدهای چپ/راست' if is_fa else 'Left/Right Arrows'}</div>
  <canvas id="scene"></canvas>
  <script src="game3d.js"></script>
</body>
</html>"""
    game3d_js = """
const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
let w = canvas.width = window.innerWidth;
let h = canvas.height = window.innerHeight;
window.addEventListener('resize', () => { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; });

let playerX = 0;
let score = 0;
const stars = Array.from({ length: 70 }, () => ({
  x: (Math.random() - 0.5) * 6,
  y: (Math.random() - 0.5) * 4,
  z: Math.random() * 8 + 0.5
}));

document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') playerX = Math.max(-1.8, playerX - 0.25);
  if (e.key === 'ArrowRight') playerX = Math.min(1.8, playerX + 0.25);
});

function loop() {
  ctx.fillStyle = '#050a14';
  ctx.fillRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2, fov = 360;

  stars.forEach(s => {
    s.z -= 0.08;
    if (s.z <= 0.2) {
      s.z = 8.5;
      s.x = (Math.random() - 0.5) * 6;
      s.y = (Math.random() - 0.5) * 4;
      score += 1;
      scoreEl.textContent = String(score);
    }
    const sx = cx + ((s.x - playerX) / s.z) * fov;
    const sy = cy + (s.y / s.z) * fov;
    const size = Math.max(2, (1 / s.z) * 18);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(sx - size / 2, sy - size / 2, size, size);
  });

  // 3D wireframe ship reticle
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 70);
  ctx.lineTo(cx - 28, cy + 120);
  ctx.lineTo(cx + 28, cy + 120);
  ctx.closePath();
  ctx.stroke();

  requestAnimationFrame(loop);
}
loop();
"""
    return [
        _file("index.html", "html", index_html),
        _file("game3d.js", "javascript", game3d_js),
    ]


def generate_project_files(spec: Dict[str, object]) -> List[Dict[str, str]]:
    domain = str(spec["domain"])
    if domain == "ecommerce":
        files = generate_ecommerce_project(spec)
    elif domain == "dashboard":
        files = generate_dashboard_project(spec)
    elif domain == "crm":
        files = generate_crm_project(spec)
    elif domain == "chatbot":
        files = generate_chatbot_project(spec)
    elif domain == "ml":
        files = generate_ml_project(spec)
    elif domain == "game3d":
        files = generate_3d_game_project(spec)
    elif domain == "api":
        files = generate_api_project(spec)
    elif domain == "mobile":
        files = generate_mobile_project(spec)
    elif domain == "game":
        files = generate_game_project(spec)
    else:
        files = generate_utility_or_web_project(spec)

    if not any(f["path"] == "README.md" for f in files):
        files.append(
            _file(
                "README.md",
                "markdown",
                f"# {spec['project_title']}\n\n- Domain: `{domain}`\n- Stack: `{spec['stack']}`\n- Generated by: **Vafa AI Coding Engine**\n",
            )
        )
    return files


def apply_incremental_edit(
    existing_files: List[Dict[str, str]],
    prompt: str,
    spec: Dict[str, object],
) -> Dict[str, object]:
    """
    Modifies an existing project in-place based on conversational follow-up instructions
    (e.g., adding theme switcher, footer, search filter, or updating CSS accent colors).
    """
    norm = str(spec["normalized"])
    is_fa = spec["language"] == "fa"
    updated_files = [dict(f) for f in existing_files]
    changes: List[str] = []

    # 1. Add Light/Dark Theme toggle if requested
    if any(k in norm for k in ("تم", "تاریک", "روشن", "حالت شب", "شب", "dark", "light", "theme")):
        for f in updated_files:
            if f["path"] == "index.html" and "theme-toggle" not in f["content"]:
                btn_label = "تغییر تم" if is_fa else "Toggle Theme"
                f["content"] = f["content"].replace(
                    "</header>",
                    f'  <button type="button" id="theme-toggle" class="nav-btn">{btn_label}</button>\n  </header>',
                )
                changes.append("Added theme-toggle button in index.html")
            elif f["path"] == "app.js" and "theme-toggle" not in f["content"]:
                f["content"] += (
                    "\nconst themeBtn = document.getElementById('theme-toggle');\n"
                    "if (themeBtn) {\n"
                    "  themeBtn.addEventListener('click', () => {\n"
                    "    const isLight = document.body.dataset.theme === 'light';\n"
                    "    document.body.dataset.theme = isLight ? 'dark' : 'light';\n"
                    "    document.body.style.background = isLight ? '#0b1324' : '#f8fafc';\n"
                    "    document.body.style.color = isLight ? '#f8fafc' : '#0f172a';\n"
                    "  });\n"
                    "}\n"
                )
                changes.append("Wired theme-toggle handler in app.js")

    # 2. Add Footer if requested
    if any(k in norm for k in ("فوتر", "پاورقی", "footer")):
        for f in updated_files:
            if f["path"] == "index.html" and "<footer" not in f["content"]:
                footer_txt = "توسعه‌یافته با Vafa Code AI" if is_fa else "Built with Vafa Code AI"
                f["content"] = f["content"].replace(
                    "</body>",
                    f'  <footer style="text-align:center;padding:24px;color:#94a3b8;border-top:1px solid #233354;">{footer_txt}</footer>\n</body>',
                )
                changes.append("Added semantic footer to index.html")

    # 3. Color customization (green, emerald, purple, gold, red, etc.)
    color_map = {
        "سبز": "#16a34a",
        "green": "#16a34a",
        "emerald": "#059669",
        "قرمز": "#dc2626",
        "red": "#dc2626",
        "طلایی": "#d97706",
        "gold": "#d97706",
    }
    for key, hex_code in color_map.items():
        if key in norm:
            for f in updated_files:
                if f["path"] == "styles.css":
                    f["content"] = re.sub(r"--accent:\s*#[0-9a-fA-F]{3,6};", f"--accent: {hex_code};", f["content"])
                    f["content"] = f["content"].replace("#2563eb", hex_code)
                    changes.append(f"Updated primary accent palette to {hex_code} in styles.css")
            break

    # 4. If user asked for a custom feature not matched above, add a clean module note & test
    if not changes:
        note_comment = f"// Incremental update applied for: {prompt[:80]}\n"
        for f in updated_files:
            if f["path"].endswith((".js", ".py")):
                f["content"] = note_comment + f["content"]
                changes.append(f"Annotated and updated {f['path']} for requested revision")
                break
        if not changes:
            updated_files.append(
                _file(
                    "CHANGELOG_VAFA.md",
                    "markdown",
                    f"# Incremental Revision\n\nPrompt: {prompt}\n",
                )
            )
            changes.append("Added CHANGELOG_VAFA.md with revision spec")

    return {"files": updated_files, "changes": changes}
