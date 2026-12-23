const j="playtopia_sqlite_v1",Q="https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3";let E=null,K=null;const ee={dashboard:"/app/dashboard",pos_cashier:"/app/pos",orders:"/app/orders",payments:"/app/payments",shifts:"/app/closing",access_scan:"/app/simulator",access_logs:"/app/access/logs",tickets:"/app/visitors",gates:"/app/gates",members:"/app/members",member_cards:"/app/member-cards",membership_plans:"/app/membership-plans",vouchers:"/app/vouchers",bookings:"/app/bookings",registrations:"/app/registrations",products:"/app/products",business_units:"/app/business-units",sales_report:"/app/reports/sales",item_report:"/app/reports/items",closing:"/app/reports/closing",report_schedules:"/app/reports/schedules",backups:"/app/reports/backups",outlets:"/app/system/outlets",users:"/app/system/users",roles:"/app/system/roles",menus:"/app/system/menus",audit_logs:"/app/system/audit-logs",settings:"/app/system/settings"};async function q(a){var r;const d=`playtopia::v1::${a}`;if(typeof window<"u"&&((r=window.crypto)!=null&&r.subtle)){const R=await window.crypto.subtle.digest("SHA-256",new TextEncoder().encode(d));return Array.from(new Uint8Array(R)).map(o=>o.toString(16).padStart(2,"0")).join("")}let m=2166136261;for(let R=0;R<d.length;R++)m^=d.charCodeAt(R),m=Math.imul(m,16777619);return(m>>>0).toString(16).padStart(8,"0")}function ae(a){let d="";for(let r=0;r<a.length;r+=32768)d+=String.fromCharCode.apply(null,Array.from(a.subarray(r,r+32768)));return btoa(d)}function re(a){const d=atob(a),m=new Uint8Array(d.length);for(let r=0;r<d.length;r++)m[r]=d.charCodeAt(r);return m}function ne(){return typeof window.initSqlJs=="function"?Promise.resolve(window.initSqlJs):new Promise((a,d)=>{const m=document.querySelector(`script[src="${Q}/sql-wasm.js"]`);if(m){m.addEventListener("load",()=>a(window.initSqlJs)),m.addEventListener("error",()=>d(new Error("Gagal memuat sql-wasm.js")));return}const r=document.createElement("script");r.src=`${Q}/sql-wasm.js`,r.async=!0,r.onload=()=>a(window.initSqlJs),r.onerror=()=>d(new Error("Gagal memuat engine database lokal.")),document.head.appendChild(r)})}function O(a=new Date){const d=m=>String(m).padStart(2,"0");return`${a.getFullYear()}-${d(a.getMonth()+1)}-${d(a.getDate())} ${d(a.getHours())}:${d(a.getMinutes())}:${d(a.getSeconds())}`}function w(a=new Date){return O(a).slice(0,10)}function ie(){if(!(!E||typeof localStorage>"u"))try{localStorage.setItem(j,ae(E.export()))}catch(a){console.warn("[PlaytopiaDB] Gagal menyimpan SQLite:",a)}}function T(a,d=[]){const m=E.prepare(a),r=[];try{for(m.bind(d);m.step();)r.push(m.getAsObject())}finally{m.free()}return r}function I(a,d=[]){const m=T(a,d);return m.length?m[0]:null}function N(a,d=[]){E.run(a,d),ie()}function v(){var a;return Number(((a=I("SELECT last_insert_rowid() AS id"))==null?void 0:a.id)||0)}function se(){E.run(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      description TEXT DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS outlets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      address TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      timezone TEXT DEFAULT 'Asia/Jakarta',
      is_active INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS business_units (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS menus (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      parent_id INTEGER,
      code TEXT NOT NULL UNIQUE,
      label TEXT NOT NULL,
      icon TEXT DEFAULT 'circle',
      route TEXT DEFAULT '',
      sort_order INTEGER DEFAULT 0,
      is_group INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS role_menu_permissions (
      role_id INTEGER NOT NULL,
      menu_id INTEGER NOT NULL,
      can_read INTEGER DEFAULT 0,
      can_create INTEGER DEFAULT 0,
      can_update INTEGER DEFAULT 0,
      can_delete INTEGER DEFAULT 0,
      PRIMARY KEY (role_id, menu_id)
    );
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      role_id INTEGER NOT NULL,
      outlet_id INTEGER DEFAULT 1,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      last_login_at TEXT
    );
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      business_unit_id INTEGER NOT NULL,
      sku TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      product_type TEXT DEFAULT 'ticket',
      base_price INTEGER NOT NULL DEFAULT 0,
      play_minutes INTEGER,
      covers_children INTEGER DEFAULT 1,
      is_open_play INTEGER DEFAULT 0,
      max_reentry INTEGER DEFAULT 2,
      tolerance_minutes INTEGER DEFAULT 10,
      is_active INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS membership_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      duration_days INTEGER DEFAULT 90,
      price INTEGER NOT NULL DEFAULT 0,
      playground_discount_pct INTEGER DEFAULT 20,
      cafe_discount_pct INTEGER DEFAULT 10,
      is_active INTEGER DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      phone TEXT NOT NULL UNIQUE,
      email TEXT DEFAULT '',
      balance INTEGER DEFAULT 0,
      points INTEGER DEFAULT 0,
      plan_id INTEGER DEFAULT 1,
      expires_on TEXT,
      status TEXT DEFAULT 'active',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS member_children (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      birth_date TEXT,
      gender TEXT DEFAULT 'L'
    );
    CREATE TABLE IF NOT EXISTS member_cards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL,
      card_uid TEXT NOT NULL UNIQUE,
      status TEXT DEFAULT 'active',
      issued_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS vouchers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      discount_type TEXT DEFAULT 'percent',
      discount_value INTEGER NOT NULL DEFAULT 0,
      min_purchase INTEGER DEFAULT 0,
      max_discount INTEGER,
      valid_from TEXT,
      valid_until TEXT,
      usage_limit INTEGER DEFAULT 100,
      used_count INTEGER DEFAULT 0,
      stackable_with_member INTEGER DEFAULT 1,
      is_active INTEGER DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS shifts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      outlet_id INTEGER DEFAULT 1,
      user_id INTEGER NOT NULL,
      opening_cash INTEGER DEFAULT 0,
      closing_cash INTEGER,
      expected_cash INTEGER,
      cash_difference INTEGER,
      status TEXT DEFAULT 'open',
      notes TEXT DEFAULT '',
      opened_at TEXT NOT NULL,
      closed_at TEXT
    );
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_no TEXT NOT NULL UNIQUE,
      outlet_id INTEGER DEFAULT 1,
      shift_id INTEGER,
      cashier_id INTEGER,
      member_id INTEGER,
      voucher_id INTEGER,
      subtotal INTEGER DEFAULT 0,
      member_discount INTEGER DEFAULT 0,
      voucher_discount INTEGER DEFAULT 0,
      total INTEGER DEFAULT 0,
      status TEXT DEFAULT 'paid',
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      unit_price INTEGER NOT NULL,
      qty INTEGER NOT NULL,
      line_total INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      method TEXT NOT NULL,
      amount INTEGER NOT NULL,
      status TEXT DEFAULT 'paid',
      approval_code TEXT,
      card_last4 TEXT,
      midtrans_order_id TEXT,
      paid_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      ticket_code TEXT NOT NULL UNIQUE,
      visitor_name TEXT DEFAULT 'Pengunjung',
      ticket_price INTEGER DEFAULT 0,
      duration_minutes INTEGER,
      is_open_play INTEGER DEFAULT 0,
      max_reentry INTEGER DEFAULT 2,
      reentry_count INTEGER DEFAULT 0,
      status TEXT DEFAULT 'unused',
      start_time TEXT,
      expiry_time TEXT,
      overtime_minutes INTEGER DEFAULT 0,
      overtime_fee INTEGER DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS gate_devices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      outlet_id INTEGER DEFAULT 1,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      direction TEXT DEFAULT 'BOTH',
      api_key TEXT NOT NULL,
      is_active INTEGER DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS gate_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      gate_code TEXT,
      ticket_code TEXT,
      visitor_name TEXT,
      direction TEXT,
      decision TEXT,
      reason TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_no TEXT NOT NULL UNIQUE,
      contact_name TEXT NOT NULL,
      contact_phone TEXT NOT NULL,
      event_date TEXT NOT NULL,
      pax_count INTEGER DEFAULT 10,
      package_product_id INTEGER,
      deposit_amount INTEGER DEFAULT 0,
      status TEXT DEFAULT 'confirmed',
      order_id INTEGER,
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS waivers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      waiver_code TEXT NOT NULL UNIQUE,
      parent_name TEXT NOT NULL,
      parent_phone TEXT NOT NULL,
      parent_email TEXT DEFAULT '',
      children_json TEXT NOT NULL,
      agreed_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_name TEXT,
      action TEXT,
      entity TEXT,
      summary TEXT,
      created_at TEXT NOT NULL
    );
  `)}async function oe(){const a=await q("admin123"),d=await q("kasir123"),m=await q("owner123"),r=new Date,R=O(r),o=w(r);[["enable_time_simulator","1","Aktifkan simulasi percepat waktu gate"],["overtime_grace_minutes","10","Toleransi keterlambatan keluar (menit)"],["tax_pct","0","PPN / PB1 (%)"],["receipt_footer","Terima kasih telah bermain di Playtopia!","Footer struk kasir"],["outlet_name","Playtopia Grand Indonesia","Nama outlet aktif"]].forEach(U=>E.run("INSERT INTO settings (key, value, description) VALUES (?, ?, ?)",U)),E.run("INSERT INTO outlets (id, code, name, address, phone) VALUES (1, ?, ?, ?, ?)",["PT-GI","Playtopia Grand Indonesia","Jl. M.H. Thamrin No.1, Jakarta Pusat","021-23580001"]),E.run("INSERT INTO business_units (id, code, name) VALUES (1, ?, ?)",["PLAYGROUND","Playground"]),E.run("INSERT INTO business_units (id, code, name) VALUES (2, ?, ?)",["CAFE","Cafe & Resto"]),E.run("INSERT INTO business_units (id, code, name) VALUES (3, ?, ?)",["RETAIL","Merchandise & Socks"]),E.run("INSERT INTO roles (id, name, description) VALUES (1, ?, ?)",["Owner","Pemilik — akses dashboard dan laporan"]),E.run("INSERT INTO roles (id, name, description) VALUES (2, ?, ?)",["Admin","Administrator sistem penuh & RBAC"]),E.run("INSERT INTO roles (id, name, description) VALUES (3, ?, ?)",["Kasir","Operasional kasir POS, shift, visitor & gate"]);const h=[[1,null,"dashboard","Dashboard","home","/dashboard",1,0],[10,null,"grp_pos","Point of Sale","shopping-cart","",2,1],[11,10,"pos_cashier","Kasir POS","credit-card","/pos",1,0],[12,10,"orders","Daftar Order","file-text","/orders",2,0],[13,10,"payments","Pembayaran","dollar-sign","/payments",3,0],[14,10,"shifts","Shift & Closing","clock","/closing",4,0],[20,null,"grp_gate","Access Control","shield","",3,1],[21,20,"access_scan","Simulator Gate","cpu","/simulator",1,0],[22,20,"tickets","Pengunjung Aktif","users","/visitors",2,0],[23,20,"access_logs","Log Gate Scan","activity","/access/logs",3,0],[24,20,"gates","Perangkat Gate","hard-drive","/gates",4,0],[30,null,"grp_members","Members & Promo","award","",4,1],[31,30,"members","Direktori Member","user-check","/members",1,0],[32,30,"member_cards","Kartu RFID","credit-card","/member-cards",2,0],[33,30,"membership_plans","Paket Member","star","/membership-plans",3,0],[34,30,"vouchers","Voucher & Promo","tag","/vouchers",4,0],[40,null,"grp_booking","Booking & Online","calendar","",5,1],[41,40,"bookings","Booking Rombongan","calendar","/bookings",1,0],[42,40,"registrations","Waiver Online","clipboard","/registrations",2,0],[50,null,"grp_catalog","Katalog","package","",6,1],[51,50,"products","Produk & Tiket","box","/products",1,0],[52,50,"business_units","Unit Bisnis","layers","/business-units",2,0],[60,null,"grp_reports","Laporan","bar-chart-2","",7,1],[61,60,"sales_report","Penjualan","trending-up","/reports/sales",1,0],[62,60,"item_report","Item Terjual","pie-chart","/reports/items",2,0],[63,60,"closing","Rekap Closing","file-check","/reports/closing",3,0],[64,60,"backups","Backup Data","database","/reports/backups",4,0],[70,null,"grp_system","System Admin","settings","",8,1],[71,70,"outlets","Outlet","map-pin","/system/outlets",1,0],[72,70,"users","Pengguna","users","/system/users",2,0],[73,70,"roles","Role & RBAC","lock","/system/roles",3,0],[74,70,"audit_logs","Audit Logs","list","/system/audit-logs",4,0],[75,70,"settings","Pengaturan","sliders","/system/settings",5,0]];h.forEach(U=>E.run("INSERT INTO menus (id, parent_id, code, label, icon, route, sort_order, is_group) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",U));const b=new Set(["dashboard","pos_cashier","orders","shifts","access_scan","tickets","access_logs","members","member_cards","bookings","registrations"]),e=new Set(["dashboard","orders","payments","sales_report","item_report","closing","members","products","business_units","audit_logs"]);for(const U of h){const F=U[0],M=U[2],P=U[7];E.run("INSERT INTO role_menu_permissions VALUES (2, ?, 1, 1, 1, 1)",[F]),(P||e.has(M))&&E.run("INSERT INTO role_menu_permissions VALUES (1, ?, 1, 0, 0, 0)",[F]),(P||b.has(M))&&E.run("INSERT INTO role_menu_permissions VALUES (3, ?, 1, 1, 1, 0)",[F])}E.run("INSERT INTO users (id, role_id, outlet_id, name, email, password_hash) VALUES (1, 2, 1, ?, ?, ?)",["Admin Playtopia","admin@playtopia.id",a]),E.run("INSERT INTO users (id, role_id, outlet_id, name, email, password_hash) VALUES (2, 3, 1, ?, ?, ?)",["Rina Kasir","kasir@playtopia.id",d]),E.run("INSERT INTO users (id, role_id, outlet_id, name, email, password_hash) VALUES (3, 1, 1, ?, ?, ?)",["Budi Owner","owner@playtopia.id",m]),[[1,1,"PG-1H","Tiket Bermain 1 Jam","ticket",9e4,60,1,0,1,10],[2,1,"PG-2H","Tiket Bermain 2 Jam","ticket",14e4,120,1,0,2,10],[3,1,"PG-DAY","Tiket Open Play (Seharian)","ticket",18e4,null,1,1,4,0],[4,1,"PG-COMP","Tiket Pendamping Tambahan","ticket",5e4,null,0,1,4,0],[5,1,"PG-BDAY","Paket Ulang Tahun (10 Anak)","package",25e5,180,10,0,3,15],[6,2,"CF-FRY","French Fries Crispy","food",35e3,null,0,0,0,0],[7,2,"CF-NUG","Chicken Nugget Basket","food",42e3,null,0,0,0,0],[8,2,"CF-CHOC","Iced Chocolate Latte","beverage",38e3,null,0,0,0,0],[9,2,"CF-WTR","Mineral Water 600ml","beverage",12e3,null,0,0,0,0],[10,3,"RT-SCK","Kaos Kaki Anti Slip Playtopia","retail",2e4,null,0,0,0,0]].forEach(U=>E.run("INSERT INTO products (id, business_unit_id, sku, name, product_type, base_price, play_minutes, covers_children, is_open_play, max_reentry, tolerance_minutes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",U)),E.run("INSERT INTO membership_plans (id, code, name, duration_days, price, playground_discount_pct, cafe_discount_pct) VALUES (1, ?, ?, 90, 250000, 20, 10)",["GOLD-3M","Playtopia Gold 3 Bulan"]),E.run("INSERT INTO membership_plans (id, code, name, duration_days, price, playground_discount_pct, cafe_discount_pct) VALUES (2, ?, ?, 365, 850000, 25, 15)",["PLAT-1Y","Playtopia Platinum 1 Tahun"]);const p=new Date(r.getTime()+75*864e5),S=w(p);E.run("INSERT INTO members (id, member_code, name, phone, email, balance, points, plan_id, expires_on, created_at) VALUES (1, ?, ?, ?, ?, 450000, 240, 1, ?, ?)",["MBR-001","Siti Rahma","081234567890","siti@email.com",S,R]),E.run("INSERT INTO members (id, member_code, name, phone, email, balance, points, plan_id, expires_on, created_at) VALUES (2, ?, ?, ?, ?, 280000, 120, 1, ?, ?)",["MBR-002","Andi Wijaya","081298765432","andi@email.com",S,R]),E.run("INSERT INTO members (id, member_code, name, phone, email, balance, points, plan_id, expires_on, created_at) VALUES (3, ?, ?, ?, ?, 600000, 410, 2, ?, ?)",["MBR-003","Maya Putri","081355551234","maya@email.com",S,R]),E.run("INSERT INTO member_children (member_id, name, birth_date, gender) VALUES (1, ?, ?, ?)",["Arka Pratama","2020-04-12","L"]),E.run("INSERT INTO member_children (member_id, name, birth_date, gender) VALUES (2, ?, ?, ?)",["Nadia Wijaya","2019-09-25","P"]),E.run("INSERT INTO member_children (member_id, name, birth_date, gender) VALUES (3, ?, ?, ?)",["Kenzo Malik","2021-01-08","L"]),E.run("INSERT INTO member_cards (member_id, card_uid, issued_at) VALUES (1, ?, ?)",["RFID-A1B2C3",R]),E.run("INSERT INTO member_cards (member_id, card_uid, issued_at) VALUES (2, ?, ?)",["RFID-D4E5F6",R]),E.run("INSERT INTO member_cards (member_id, card_uid, issued_at) VALUES (3, ?, ?)",["RFID-778899",R]);const C=w(new Date(r.getTime()+45*864e5));E.run("INSERT INTO vouchers (code, name, discount_type, discount_value, min_purchase, max_discount, valid_from, valid_until, usage_limit, used_count) VALUES (?, ?, ?, 20, 100000, 50000, ?, ?, 200, 14)",["PLAY20","Diskon Bermain 20%","percent",o,C]),E.run("INSERT INTO vouchers (code, name, discount_type, discount_value, min_purchase, max_discount, valid_from, valid_until, usage_limit, used_count) VALUES (?, ?, ?, 25000, 150000, 25000, ?, ?, 100, 8)",["HEMAT25K","Potongan Rp 25.000","fixed",o,C]),E.run("INSERT INTO vouchers (code, name, discount_type, discount_value, min_purchase, max_discount, valid_from, valid_until, usage_limit, used_count) VALUES (?, ?, ?, 10, 50000, 20000, ?, ?, 150, 5)",["CAFE10","Promo Cafe 10%","percent",o,C]),E.run("INSERT INTO shifts (id, outlet_id, user_id, opening_cash, status, opened_at) VALUES (1, 1, 1, 500000, ?, ?)",["open",O(new Date(r.getTime()-3*36e5))]);const V=[[1,"INV-PT-0001",1,1,1,2e5,32e3,0,168e3,"qris",-110,[[2,"Tiket Bermain 2 Jam",14e4,1],[10,"Kaos Kaki Anti Slip Playtopia",2e4,1],[8,"Iced Chocolate Latte",38e3,1]]],[2,"INV-PT-0002",1,2,null,215e3,0,0,215e3,"cash",-85,[[3,"Tiket Open Play (Seharian)",18e4,1],[6,"French Fries Crispy",35e3,1]]],[3,"INV-PT-0003",1,1,2,132e3,2e4,0,112e3,"member_balance",-50,[[1,"Tiket Bermain 1 Jam",9e4,1],[7,"Chicken Nugget Basket",42e3,1]]],[4,"INV-PT-0004",1,2,3,27e4,54e3,0,216e3,"card_edc",-25,[[2,"Tiket Bermain 2 Jam",14e4,1],[1,"Tiket Bermain 1 Jam",9e4,1],[10,"Kaos Kaki Anti Slip Playtopia",2e4,2]]]];for(const[U,F,M,P,x,t,i,s,u,L,A,f]of V){const D=O(new Date(r.getTime()+A*6e4));E.run("INSERT INTO orders (id, order_no, outlet_id, shift_id, cashier_id, member_id, subtotal, member_discount, voucher_discount, total, status, created_at) VALUES (?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?)",[U,F,M,P,x,t,i,s,u,"paid",D]),E.run("INSERT INTO payments (order_id, method, amount, status, paid_at) VALUES (?, ?, ?, ?, ?)",[U,L,u,"paid",D]);for(const[y,B,W,G]of f)E.run("INSERT INTO order_items (order_id, product_id, product_name, unit_price, qty, line_total) VALUES (?, ?, ?, ?, ?, ?)",[U,y,B,W,G,W*G])}E.run("INSERT INTO tickets (order_id, product_id, ticket_code, visitor_name, ticket_price, duration_minutes, is_open_play, max_reentry, status, start_time, expiry_time, created_at) VALUES (1, 2, ?, ?, 140000, 120, 0, 2, ?, ?, ?, ?)",["TKT-PT-1001","Arka Pratama","inside",O(new Date(r.getTime()-45*6e4)),O(new Date(r.getTime()+75*6e4)),O(new Date(r.getTime()-46*6e4))]),E.run("INSERT INTO tickets (order_id, product_id, ticket_code, visitor_name, ticket_price, duration_minutes, is_open_play, max_reentry, status, start_time, expiry_time, created_at) VALUES (2, 3, ?, ?, 180000, NULL, 1, 4, ?, ?, NULL, ?)",["TKT-PT-1002","Bintang Kecil","inside",O(new Date(r.getTime()-60*6e4)),O(new Date(r.getTime()-62*6e4))]),E.run("INSERT INTO tickets (order_id, product_id, ticket_code, visitor_name, ticket_price, duration_minutes, is_open_play, max_reentry, status, start_time, expiry_time, created_at) VALUES (3, 1, ?, ?, 90000, 60, 0, 1, ?, ?, ?, ?)",["TKT-PT-1003","Nadia Wijaya","inside",O(new Date(r.getTime()-82*6e4)),O(new Date(r.getTime()-22*6e4)),O(new Date(r.getTime()-84*6e4))]),E.run("INSERT INTO tickets (order_id, product_id, ticket_code, visitor_name, ticket_price, duration_minutes, is_open_play, max_reentry, status, start_time, expiry_time, created_at) VALUES (4, 2, ?, ?, 140000, 120, 0, 2, ?, NULL, NULL, ?)",["TKT-PT-1004","Kenzo Malik","unused",O(new Date(r.getTime()-25*6e4))]),E.run("INSERT INTO gate_devices (code, name, direction, api_key) VALUES (?, ?, ?, ?)",["GATE-IN-1","Turnstile Masuk Utama","IN","gk_demo_in_001"]),E.run("INSERT INTO gate_devices (code, name, direction, api_key) VALUES (?, ?, ?, ?)",["GATE-OUT-1","Turnstile Keluar Utama","OUT","gk_demo_out_001"]),E.run("INSERT INTO gate_logs (gate_code, ticket_code, visitor_name, direction, decision, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",["GATE-IN-1","TKT-PT-1001","Arka Pratama","IN","ALLOW","Tiket valid — timer dimulai (120 menit)",O(new Date(r.getTime()-45*6e4))]),E.run("INSERT INTO gate_logs (gate_code, ticket_code, visitor_name, direction, decision, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",["GATE-IN-1","TKT-PT-1003","Nadia Wijaya","IN","ALLOW","Tiket valid — timer dimulai (60 menit)",O(new Date(r.getTime()-82*6e4))]),E.run("INSERT INTO bookings (booking_no, contact_name, contact_phone, event_date, pax_count, package_product_id, deposit_amount, status, notes, created_at) VALUES (?, ?, ?, ?, 10, 5, 1000000, ?, ?, ?)",["BKG-2026-001","Dian Sari","081211112222",w(new Date(r.getTime()+5*864e5)),"confirmed","Ulang tahun Alif ke-6",R]),E.run("INSERT INTO bookings (booking_no, contact_name, contact_phone, event_date, pax_count, package_product_id, deposit_amount, status, notes, created_at) VALUES (?, ?, ?, ?, 15, 5, 1250000, ?, ?, ?)",["BKG-2026-002","TK Ceria Mandiri","081344445555",w(new Date(r.getTime()+12*864e5)),"pending","Kunjungan field trip sekolah",R]),E.run("INSERT INTO waivers (waiver_code, parent_name, parent_phone, parent_email, children_json, agreed_at) VALUES (?, ?, ?, ?, ?, ?)",["WVR-001","Siti Rahma","081234567890","siti@email.com",JSON.stringify([{name:"Arka Pratama",age:6}]),R]),E.run("INSERT INTO waivers (waiver_code, parent_name, parent_phone, parent_email, children_json, agreed_at) VALUES (?, ?, ?, ?, ?, ?)",["WVR-002","Andi Wijaya","081298765432","andi@email.com",JSON.stringify([{name:"Nadia Wijaya",age:7}]),R]),E.run("INSERT INTO audit_logs (actor_name, action, entity, summary, created_at) VALUES (?, ?, ?, ?, ?)",["Admin Playtopia","SHIFT_OPEN","shifts","Buka shift kasir pagi (modal Rp 500.000)",O(new Date(r.getTime()-3*36e5))]),ie()}function de(){return E?Promise.resolve():K||(K=(async()=>{const d=await(await ne())({locateFile:r=>`${Q}/${r}`}),m=typeof localStorage<"u"?localStorage.getItem(j):null;if(m)try{E=new d.Database(re(m)),I("SELECT COUNT(*) AS c FROM users");return}catch{localStorage.removeItem(j)}E=new d.Database,se(),await oe()})(),K)}function te(a){var b;const d=T("SELECT * FROM menus WHERE is_active = 1 ORDER BY sort_order ASC, id ASC"),m=T("SELECT * FROM role_menu_permissions WHERE role_id = ?",[a]),r=new Map(m.map(e=>[e.menu_id,e])),R={};for(const e of d)if(!e.is_group){const l=r.get(e.id);R[e.code]={can_read:!!(l!=null&&l.can_read),can_create:!!(l!=null&&l.can_create),can_update:!!(l!=null&&l.can_update),can_delete:!!(l!=null&&l.can_delete)}}const o=d.filter(e=>e.parent_id===null),n=new Map;for(const e of d)e.parent_id!==null&&(n.has(e.parent_id)||n.set(e.parent_id,[]),n.get(e.parent_id).push(e));const h=[];for(const e of o)if(e.is_group){const l=(n.get(e.id)||[]).filter(p=>{var S;return(S=r.get(p.id))==null?void 0:S.can_read}).map(p=>({id:p.id,code:p.code,label:p.label,icon:p.icon,path:ee[p.code]||`/app${p.route||""}`,permissions:R[p.code]}));l.length>0&&h.push({id:e.id,code:e.code,label:e.label,icon:e.icon,is_group:!0,items:l})}else(b=r.get(e.id))!=null&&b.can_read&&h.push({id:e.id,code:e.code,label:e.label,icon:e.icon,is_group:!1,items:[{id:e.id,code:e.code,label:e.label,icon:e.icon,path:ee[e.code]||`/app${e.route||""}`,permissions:R[e.code]}]});return{menu_groups:h,permissions:R}}function X(a,d,m,r){N("INSERT INTO audit_logs (actor_name, action, entity, summary, created_at) VALUES (?, ?, ?, ?, ?)",[a||"System",d,m,r,O()])}function ce(a){const d=r=>btoa(JSON.stringify(r)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""),m=Math.floor(Date.now()/1e3)+43200;return{token:`${d({alg:"HS256",typ:"JWT"})}.${d({id:a.id,email:a.email,role:a.role,exp:m})}.demo`,expires_at:new Date(m*1e3).toISOString()}}function Ee(a){if(!a)return null;try{const d=a.split(".");if(d.length<2)return null;const m=JSON.parse(atob(d[1].replace(/-/g,"+").replace(/_/g,"/"))),r=I(`
      SELECT u.*, r.name AS role_name, r.description AS role_description
      FROM users u JOIN roles r ON r.id = u.role_id
      WHERE u.id = ? AND u.is_active = 1 LIMIT 1
    `,[m.id]);return r?{id:r.id,role_id:r.role_id,name:r.name,email:r.email,role:r.role_name,role_name:r.role_name,role_description:r.role_description,outlet_id:r.outlet_id}:null}catch{return null}}function J(a,d=!1){const m=Date.now(),r=!!a.is_open_play||!a.duration_minutes,R={...a,is_open_play:r,product_name:a.product_name||"Tiket Playground",visitor_name:a.visitor_name||"Pengunjung",order_number:a.order_no||a.order_number||"-",status:a.status||"unused"};if(!a.start_time||!a.expiry_time)return{...R,...d?{remaining_seconds:(a.duration_minutes||0)*60}:{},remaining_minutes:a.duration_minutes||0,is_overtime:!1,overtime_due:!1,overtime_paid:0,overtime_fee:0,overtime_total_group_fee:0,calculated_overtime_minutes:0};const n=new Date(String(a.expiry_time).replace(" ","T")).getTime()-m,h=Math.floor(n/1e3),b=Math.round(n/6e4),e=!r&&(d?h<0:b<0),l=e?d?Math.ceil(Math.abs(h)/60):Math.max(1,Math.abs(b)):0,p=Number(a.overtime_minutes)>0&&Number(a.overtime_fee)===0?1:0,S=Math.max(1,Math.ceil(Math.max(1,l)/60)),C=e&&!p?S*Math.max(5e4,Number(a.ticket_price||5e4)):0;return{...R,...d?{remaining_seconds:e?h:Math.max(0,h)}:{},remaining_minutes:e?0:Math.max(0,b),is_overtime:e,overtime_due:e&&!p,overtime_paid:p,overtime_fee:C,overtime_total_group_fee:C,calculated_overtime_minutes:l}}function $(a){const d=T("SELECT * FROM orders WHERE shift_id = ? AND status = 'paid'",[a]);let m=0,r=0,R=0,o=0,n=0,h=0,b=0;for(const e of d){m+=Number(e.total||0);const l=I("SELECT method, amount FROM payments WHERE order_id = ? AND status = 'paid' LIMIT 1",[e.id]);l&&(l.method==="cash"?r+=Number(l.amount||0):l.method==="qris"?R+=Number(l.amount||0):l.method==="card_edc"||l.method==="debit"?o+=Number(l.amount||0):l.method==="member_balance"&&(n+=Number(l.amount||0)));const p=T(`
      SELECT oi.line_total, bu.code AS cat
      FROM order_items oi
      JOIN products p ON p.id = oi.product_id
      JOIN business_units bu ON bu.id = p.business_unit_id
      WHERE oi.order_id = ?
    `,[e.id]);for(const S of p)S.cat==="PLAYGROUND"?h+=Number(S.line_total||0):S.cat==="CAFE"&&(b+=Number(S.line_total||0))}return{total_transactions:d.length,total_revenue:m,cash_total:r,qris_total:R,debit_total:o,member_balance_total:n,playground_sales:h,cafe_sales:b}}function ue(){const a={};return T("SELECT key, value FROM settings").forEach(d=>{a[d.key]=d.value}),a}function g(a,d,m=null){return{ok:!1,status:a,json:{success:!1,code:m,message:d}}}function c(a=null,d={}){return{ok:!0,status:200,json:{success:!0,data:a,...d}}}async function me(a,{method:d="GET",body:m,token:r,auth:R=!0}={}){var x;await de();const o=String(d||"GET").toUpperCase(),[n,h=""]=String(a||"").split("?"),b=new URLSearchParams(h),e=m&&typeof m=="object"?m:{},l=w(),p=O();if(o==="POST"&&n==="/auth/login"){const t=String(e.email||"").trim().toLowerCase(),i=String(e.password||"");if(!t||!i)return g(400,"Email dan password wajib diisi.","VALIDATION");const s=I(`
      SELECT u.*, r.name AS role_name, r.description AS role_description
      FROM users u JOIN roles r ON r.id = u.role_id
      WHERE LOWER(u.email) = ? LIMIT 1
    `,[t]);if(!s||await q(i)!==s.password_hash)return g(401,"Email atau password salah.","INVALID_CREDENTIALS");if(!s.is_active)return g(403,"Akun Anda dinonaktifkan. Hubungi admin.","USER_INACTIVE");N("UPDATE users SET last_login_at = ? WHERE id = ?",[p,s.id]);const u={id:s.id,role_id:s.role_id,name:s.name,email:s.email,role:s.role_name,role_description:s.role_description,outlet_id:s.outlet_id},L=ce(u),{menu_groups:A,permissions:f}=te(u.role_id);return X(u.name,"LOGIN","auth",`Login berhasil (${u.email})`),c({token:L.token,expires_at:L.expires_at,user:u,menu_groups:A,permissions:f})}if(o==="POST"&&n==="/waivers/public"){const t=`WVR-${String(Date.now()).slice(-4)}`;return N("INSERT INTO waivers (waiver_code, parent_name, parent_phone, parent_email, children_json, agreed_at) VALUES (?, ?, ?, ?, ?, ?)",[t,e.parent_name||"Orang Tua",e.parent_phone||"",e.parent_email||"",JSON.stringify(e.children||[]),p]),c({waiver_code:t,parent_name:e.parent_name,agreed_at:p})}if(o==="GET"&&n==="/waivers/public/lookup"){const t=String(b.get("phone")||"").trim(),i=I("SELECT * FROM waivers WHERE parent_phone = ? ORDER BY id DESC LIMIT 1",[t]);return i?c({...i,children:JSON.parse(i.children_json||"[]")}):g(404,"Data waiver tidak ditemukan.")}const S=Ee(r);if(R&&!S)return g(401,"Sesi berakhir. Silakan login kembali.","TOKEN_EXPIRED");if(o==="GET"&&n==="/auth/me"){const{menu_groups:t,permissions:i}=te(S.role_id);return c({user:S,menu_groups:t,permissions:i})}if(o==="GET"&&n==="/admin/dashboard"){const t=T("SELECT * FROM orders WHERE status = 'paid' AND created_at LIKE ?",[`${l}%`]),i=t.reduce((D,y)=>D+Number(y.total||0),0),s=T("SELECT t.*, p.name AS product_name FROM tickets t LEFT JOIN products p ON p.id = t.product_id WHERE t.status = 'inside'").map(D=>J(D)),u=s.filter(D=>D.is_overtime).length,L=T("SELECT balance FROM members WHERE status = 'active'"),A=T(`
      SELECT bu.code, bu.name, COALESCE(SUM(oi.line_total), 0) AS revenue, COALESCE(SUM(oi.qty), 0) AS qty_sold
      FROM business_units bu
      LEFT JOIN products p ON p.business_unit_id = bu.id
      LEFT JOIN order_items oi ON oi.product_id = p.id
      WHERE bu.is_active = 1
      GROUP BY bu.id
      ORDER BY bu.id ASC
    `),f=T(`
      SELECT o.id, o.order_no AS order_number, o.total, o.created_at, u.name AS cashier_name, m.name AS member_name, p.method AS payment_method
      FROM orders o
      LEFT JOIN users u ON u.id = o.cashier_id
      LEFT JOIN members m ON m.id = o.member_id
      LEFT JOIN payments p ON p.order_id = o.id
      ORDER BY o.id DESC LIMIT 8
    `);return c({kpis:{revenue_today:i,orders_today:t.length,active_visitors:s.length,overtime_visitors:u,total_members:L.length,total_member_balance:L.reduce((D,y)=>D+Number(y.balance||0),0)},revenue_by_unit:A,recent_orders:f})}if(o==="GET"&&n==="/admin/runtime-config"){const t=ue();return c({enable_time_simulator:t.enable_time_simulator!=="0",outlet_name:t.outlet_name||"Playtopia"})}if(o==="GET"&&n==="/admin/settings")return c(T("SELECT * FROM settings ORDER BY key"));if((o==="PUT"||o==="POST")&&n==="/admin/settings")return Array.isArray(e.settings)?e.settings.forEach(t=>N("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)",[t.key,String(t.value)])):e.key?N("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)",[e.key,String(e.value)]):Object.entries(e).forEach(([t,i])=>N("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)",[t,String(i)])),c({updated:!0});if(o==="GET"&&n==="/products"){const t=b.get("category");let i=`
      SELECT p.id, p.business_unit_id, p.sku AS code, p.name, bu.code AS category, bu.name AS unit_name,
        p.product_type, p.base_price AS price, p.play_minutes AS duration_minutes, p.covers_children,
        p.is_open_play, p.max_reentry, p.tolerance_minutes, p.is_active
      FROM products p JOIN business_units bu ON p.business_unit_id = bu.id
      WHERE p.is_active = 1 AND bu.is_active = 1
    `;const s=[];t&&t!=="ALL"&&(i+=" AND bu.code = ?",s.push(t)),i+=" ORDER BY bu.id ASC, p.base_price ASC";const u=T(i,s).map(A=>({...A,description:A.is_open_play?"Bermain seharian sepuasnya tanpa batas waktu":A.duration_minutes?`Durasi ${A.duration_minutes} Menit + Toleransi ${A.tolerance_minutes||10} Menit, Maks ${A.max_reentry||2}x Keluar`:`Item ${A.unit_name}`})),L=T("SELECT * FROM business_units WHERE is_active = 1 ORDER BY id");return{ok:!0,status:200,json:{success:!0,data:u,units:L}}}if(o==="GET"&&n==="/admin/catalog"){const t=T("SELECT p.*, bu.name AS unit_name, bu.code AS unit_code FROM products p JOIN business_units bu ON bu.id = p.business_unit_id ORDER BY p.id"),i=T("SELECT * FROM business_units ORDER BY id");return c({products:t,business_units:i})}if(o==="POST"&&n==="/admin/products")return N("INSERT INTO products (business_unit_id, sku, name, product_type, base_price, play_minutes, covers_children, is_open_play, max_reentry, tolerance_minutes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",[Number(e.business_unit_id||1),e.sku||e.code||`SKU-${Date.now().toString().slice(-4)}`,e.name,e.product_type||"ticket",Number(e.base_price??e.price??0),e.play_minutes||e.duration_minutes||null,Number(e.covers_children||1),e.is_open_play?1:0,Number(e.max_reentry||2),Number(e.tolerance_minutes||10)]),c({id:v()});const C=n.match(/^\/admin\/products\/(\d+)$/);if(o==="PUT"&&C)return N("UPDATE products SET name = COALESCE(?, name), base_price = COALESCE(?, base_price), play_minutes = ?, is_open_play = ?, is_active = COALESCE(?, is_active) WHERE id = ?",[e.name,e.base_price??e.price,e.play_minutes??e.duration_minutes??null,e.is_open_play?1:0,e.is_active===void 0?null:e.is_active?1:0,Number(C[1])]),c({updated:!0});if(o==="DELETE"&&C)return N("UPDATE products SET is_active = 0 WHERE id = ?",[Number(C[1])]),c({deleted:!0});if(o==="POST"&&n==="/admin/business-units")return N("INSERT INTO business_units (code, name) VALUES (?, ?)",[String(e.code||"").toUpperCase(),e.name]),c({id:v()});if(o==="GET"&&n==="/shifts/current"){const t=I(`
      SELECT s.*, u.name AS cashier_name FROM shifts s JOIN users u ON s.user_id = u.id
      WHERE s.status = 'open' ORDER BY (s.user_id = ?) DESC, s.id DESC LIMIT 1
    `,[S.id]);if(!t)return c(null,{message:"Tidak ada shift yang sedang buka"});const i=$(t.id);return c({shift:t,stats:{...i,expected_cash_drawer:Number(t.opening_cash||0)+i.cash_total}})}if(o==="POST"&&n==="/shifts/open"){const t=Number(e.opening_cash||0);N("INSERT INTO shifts (outlet_id, user_id, opening_cash, status, opened_at) VALUES (1, ?, ?, 'open', ?)",[S.id,t,p]);const i=I("SELECT s.*, u.name AS cashier_name FROM shifts s JOIN users u ON s.user_id = u.id WHERE s.id = ?",[v()]);return X(S.name,"SHIFT_OPEN","shifts",`Buka shift modal Rp ${t.toLocaleString("id-ID")}`),c({shift:i,stats:{...$(i.id),expected_cash_drawer:t}})}if(o==="POST"&&n==="/shifts/close"){const t=I("SELECT * FROM shifts WHERE status = 'open' ORDER BY id DESC LIMIT 1");if(!t)return g(400,"Tidak ada shift aktif.");const i=$(t.id),s=Number(t.opening_cash||0)+i.cash_total,u=Number(e.closing_cash??s);return N("UPDATE shifts SET status = 'closed', closing_cash = ?, expected_cash = ?, cash_difference = ?, notes = ?, closed_at = ? WHERE id = ?",[u,s,u-s,e.notes||"",p,t.id]),X(S.name,"SHIFT_CLOSE","shifts",`Tutup shift #${t.id} (selisih Rp ${(u-s).toLocaleString("id-ID")})`),c({shift_id:t.id,expected_cash:s,closing_cash:u,cash_difference:u-s,stats:i})}if(o==="GET"&&n==="/shifts/history"){const t=T(`
      SELECT s.*, u.name AS cashier_name, o.name AS outlet_name
      FROM shifts s JOIN users u ON s.user_id = u.id LEFT JOIN outlets o ON o.id = s.outlet_id
      ORDER BY s.id DESC LIMIT 50
    `).map(i=>({...i,...$(i.id)}));return c(t)}if(o==="POST"&&n.match(/^\/shifts\/\d+\/send-email$/))return c({sent:!0,message:"Ringkasan closing siap dikirim."});if(o==="GET"&&n==="/members/vouchers/active")return c(T("SELECT * FROM vouchers WHERE is_active = 1 ORDER BY id DESC"));const V=n.match(/^\/members\/vouchers\/lookup\/(.+)$/);if(o==="GET"&&V){const t=decodeURIComponent(V[1]).trim().toUpperCase(),i=I("SELECT * FROM vouchers WHERE UPPER(code) = ? LIMIT 1",[t]);return i?i.is_active?c(i):g(400,`Voucher "${i.code}" tidak aktif.`):g(404,`Kode voucher "${t}" tidak ditemukan.`)}const U=n.match(/^\/members\/lookup\/(.+)$/);if(o==="GET"&&U){const t=`%${decodeURIComponent(U[1]).trim()}%`,i=I(`
      SELECT m.*, mc.card_uid, 20 AS playground_discount_pct, 10 AS cafe_discount_pct, 20 AS discount_pct, 'MEMBER SWIPE' AS tier
      FROM members m LEFT JOIN member_cards mc ON mc.member_id = m.id AND mc.status = 'active'
      WHERE m.status = 'active' AND (m.phone LIKE ? OR mc.card_uid LIKE ? OR UPPER(m.name) LIKE UPPER(?) OR UPPER(m.member_code) LIKE UPPER(?))
      LIMIT 1
    `,[t,t,t,t]);if(!i)return g(404,"Member tidak ditemukan.");const s=T("SELECT * FROM member_children WHERE member_id = ?",[i.id]);return c({...i,children:s})}if(o==="GET"&&n==="/admin/members-promo"){const t=T(`
      SELECT m.*, mc.card_uid, mp.name AS plan_name
      FROM members m
      LEFT JOIN member_cards mc ON mc.member_id = m.id AND mc.status = 'active'
      LEFT JOIN membership_plans mp ON mp.id = m.plan_id
      ORDER BY m.id DESC
    `).map(L=>({...L,children:T("SELECT * FROM member_children WHERE member_id = ?",[L.id])})),i=T("SELECT mc.*, m.name AS member_name, m.phone AS member_phone, m.balance FROM member_cards mc JOIN members m ON m.id = mc.member_id ORDER BY mc.id DESC"),s=T("SELECT * FROM membership_plans ORDER BY id"),u=T("SELECT * FROM vouchers ORDER BY id DESC");return c({members:t,cards:i,plans:s,vouchers:u})}if(o==="POST"&&n==="/admin/members"){const t=`MBR-${String(Date.now()).slice(-4)}`,i=w(new Date(Date.now()+90*864e5));N("INSERT INTO members (member_code, name, phone, email, balance, plan_id, expires_on, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",[t,e.name,e.phone,e.email||"",Number(e.balance||0),Number(e.plan_id||1),i,p]);const s=v();return e.card_uid&&N("INSERT INTO member_cards (member_id, card_uid, issued_at) VALUES (?, ?, ?)",[s,e.card_uid,p]),c({id:s,member_code:t})}const F=n.match(/^\/admin\/members\/(\d+)\/topup$/);if(o==="POST"&&F){const t=Number(F[1]),i=Number(e.amount||0);return i<=0?g(400,"Nominal top-up harus lebih dari 0."):(N("UPDATE members SET balance = balance + ? WHERE id = ?",[i,t]),X(S.name,"TOPUP","members",`Top-up wallet member #${t} Rp ${i.toLocaleString("id-ID")}`),c(I("SELECT * FROM members WHERE id = ?",[t])))}const M=n.match(/^\/admin\/members\/(\d+)\/children$/);if(o==="POST"&&M)return N("INSERT INTO member_children (member_id, name, birth_date, gender) VALUES (?, ?, ?, ?)",[Number(M[1]),e.name,e.birth_date||null,e.gender||"L"]),c({id:v()});if(o==="GET"&&n==="/admin/member-cards")return c(T("SELECT mc.*, m.name AS member_name, m.balance FROM member_cards mc JOIN members m ON m.id = mc.member_id ORDER BY mc.id DESC"));if(o==="POST"&&n==="/admin/member-cards")return N("INSERT INTO member_cards (member_id, card_uid, issued_at) VALUES (?, ?, ?)",[Number(e.member_id),e.card_uid,p]),c({id:v()});if(o==="GET"&&n==="/admin/membership-plans")return c(T("SELECT * FROM membership_plans ORDER BY id"));if(o==="POST"&&n==="/admin/membership-plans")return N("INSERT INTO membership_plans (code, name, duration_days, price, playground_discount_pct, cafe_discount_pct) VALUES (?, ?, ?, ?, ?, ?)",[e.code||`PLN-${Date.now().toString().slice(-3)}`,e.name,Number(e.duration_days||90),Number(e.price||0),Number(e.playground_discount_pct||20),Number(e.cafe_discount_pct||10)]),c({id:v()});if(o==="POST"&&n==="/admin/vouchers")return N("INSERT INTO vouchers (code, name, discount_type, discount_value, min_purchase, max_discount, usage_limit) VALUES (?, ?, ?, ?, ?, ?, ?)",[String(e.code||"").toUpperCase(),e.name,e.discount_type||"percent",Number(e.discount_value||0),Number(e.min_purchase||0),e.max_discount||null,Number(e.usage_limit||100)]),c({id:v()});if(o==="GET"&&n==="/transactions"){const t=T(`
      SELECT o.*, o.order_no AS invoice_number, o.order_no AS order_number, o.total AS total_amount,
        (COALESCE(o.member_discount, 0) + COALESCE(o.voucher_discount, 0)) AS discount_amount,
        v.code AS voucher_code, p.method AS payment_method, p.paid_at,
        u.name AS cashier_name, m.name AS member_name,
        (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS total_items,
        (SELECT GROUP_CONCAT(product_name, ', ') FROM order_items oi WHERE oi.order_id = o.id) AS items_summary
      FROM orders o
      LEFT JOIN payments p ON p.order_id = o.id
      LEFT JOIN users u ON o.cashier_id = u.id
      LEFT JOIN members m ON o.member_id = m.id
      LEFT JOIN vouchers v ON o.voucher_id = v.id
      ORDER BY o.id DESC LIMIT 100
    `);return c(t)}if(o==="GET"&&n==="/transactions/bookings"){const t=String(b.get("q")||"").trim().toLowerCase(),i=T(`
      SELECT b.*, b.booking_no AS booking_code, b.contact_name AS customer_name, b.contact_phone AS customer_phone,
        b.event_date AS booking_date, b.pax_count AS guest_count, p.name AS package_name, p.base_price AS package_price
      FROM bookings b LEFT JOIN products p ON b.package_product_id = p.id
      WHERE b.status IN ('confirmed', 'pending') AND b.order_id IS NULL
      ORDER BY b.event_date ASC
    `).filter(s=>!t||String(s.booking_code).toLowerCase().includes(t)||String(s.customer_name).toLowerCase().includes(t));return c(i)}if(o==="POST"&&n==="/transactions"){const t=I("SELECT * FROM shifts WHERE status = 'open' ORDER BY id DESC LIMIT 1"),i=Array.isArray(e.items)?e.items:[];if(!i.length)return g(400,"Keranjang belanja kosong.");let s=0;const u=[];for(const _ of i){const k=I("SELECT p.*, bu.code AS cat FROM products p JOIN business_units bu ON bu.id = p.business_unit_id WHERE p.id = ?",[Number(_.product_id||_.id)]);if(!k)continue;const Y=Math.max(1,Number(_.qty||_.quantity||1)),Z=Number(k.base_price)*Y;s+=Z,u.push({p:k,qty:Y,lineTotal:Z,visitor_name:_.visitor_name||e.visitor_name||"Pengunjung"})}const L=e.member_id?I("SELECT * FROM members WHERE id = ?",[Number(e.member_id)]):null,A=L?Math.round(u.reduce((_,k)=>_+(k.p.cat==="PLAYGROUND"?k.lineTotal*.2:k.p.cat==="CAFE"?k.lineTotal*.1:0),0)):0;let f=0,D=null;if(e.voucher_code||e.voucher_id){const _=e.voucher_id?I("SELECT * FROM vouchers WHERE id = ?",[Number(e.voucher_id)]):I("SELECT * FROM vouchers WHERE UPPER(code) = UPPER(?)",[String(e.voucher_code)]);if(_&&_.is_active){D=_.id;const k=Math.max(0,s-A);f=_.discount_type==="percent"?Math.round(k*(Number(_.discount_value)/100)):Number(_.discount_value),_.max_discount&&(f=Math.min(f,Number(_.max_discount))),N("UPDATE vouchers SET used_count = used_count + 1 WHERE id = ?",[_.id])}}const y=Math.max(0,s-A-f),B=String(e.payment_method||"CASH").toLowerCase().replace("debit","card_edc");if(B==="member_balance"){if(!L)return g(400,"Pilih member untuk pembayaran saldo RFID.");if(Number(L.balance)<y)return g(400,"Saldo wallet member tidak mencukupi.");N("UPDATE members SET balance = balance - ? WHERE id = ?",[y,L.id])}const W=Number(((x=I("SELECT COUNT(*) AS c FROM orders"))==null?void 0:x.c)||0)+1,G=`INV-PT-${String(W).padStart(4,"0")}`;N("INSERT INTO orders (order_no, outlet_id, shift_id, cashier_id, member_id, voucher_id, subtotal, member_discount, voucher_discount, total, status, notes, created_at) VALUES (?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",[G,(t==null?void 0:t.id)||null,S.id,(L==null?void 0:L.id)||null,D,s,A,f,y,"paid",e.notes||"",p]);const H=v();N("INSERT INTO payments (order_id, method, amount, status, paid_at) VALUES (?, ?, ?, ?, ?)",[H,B,y,"paid",p]);const z=[];for(const _ of u)if(N("INSERT INTO order_items (order_id, product_id, product_name, unit_price, qty, line_total) VALUES (?, ?, ?, ?, ?, ?)",[H,_.p.id,_.p.name,_.p.base_price,_.qty,_.lineTotal]),_.p.cat==="PLAYGROUND"&&_.p.product_type==="ticket")for(let k=0;k<_.qty;k++){const Y=`TKT-PT-${String(Date.now()).slice(-4)}${k}${Math.floor(Math.random()*9)}`;N("INSERT INTO tickets (order_id, product_id, ticket_code, visitor_name, ticket_price, duration_minutes, is_open_play, max_reentry, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",[H,_.p.id,Y,_.visitor_name,_.p.base_price,_.p.play_minutes,_.p.is_open_play,_.p.max_reentry,"unused",p]),z.push({ticket_code:Y,product_name:_.p.name,visitor_name:_.visitor_name,duration_minutes:_.p.play_minutes,is_open_play:!!_.p.is_open_play})}return X(S.name,"CHECKOUT","orders",`Transaksi ${G} sebesar Rp ${y.toLocaleString("id-ID")}`),c({order_id:H,order_number:G,invoice_number:G,subtotal:s,member_discount:A,voucher_discount:f,total:y,payment_method:B.toUpperCase(),tickets:z,created_at:p})}const P=n.match(/^\/transactions\/([^/]+)$/);if(o==="GET"&&P){const t=decodeURIComponent(P[1]),i=I(`
      SELECT o.*, o.order_no AS order_number, p.method AS payment_method, u.name AS cashier_name, m.name AS member_name
      FROM orders o LEFT JOIN payments p ON p.order_id = o.id LEFT JOIN users u ON u.id = o.cashier_id LEFT JOIN members m ON m.id = o.member_id
      WHERE o.order_no = ? OR o.id = ? LIMIT 1
    `,[t,Number(t)||-1]);if(!i)return g(404,"Transaksi tidak ditemukan.");const s=T("SELECT * FROM order_items WHERE order_id = ?",[i.id]),u=T("SELECT * FROM tickets WHERE order_id = ?",[i.id]);return c({...i,items:s,tickets:u})}if(o==="GET"&&(n==="/gate/active-tickets"||n==="/gate/timer-monitor")){const i=`
      SELECT t.*, p.name AS product_name, o.order_no
      FROM tickets t
      LEFT JOIN products p ON p.id = t.product_id
      LEFT JOIN orders o ON o.id = t.order_id
      WHERE ${b.get("include_unused")==="1"?"t.status IN ('inside', 'outside', 'unused')":"t.status IN ('inside', 'outside')"}
      ORDER BY t.id DESC
    `;return c(T(i).map(s=>J(s,n==="/gate/timer-monitor")))}if(o==="POST"&&n==="/gate/verify-access"){const t=String(e.ticket_code||e.code||"").trim().toUpperCase(),i=String(e.direction||"IN").toUpperCase(),s=e.gate_code||(i==="OUT"?"GATE-OUT-1":"GATE-IN-1"),u=I("SELECT t.*, p.name AS product_name, o.order_no FROM tickets t LEFT JOIN products p ON p.id = t.product_id LEFT JOIN orders o ON o.id = t.order_id WHERE UPPER(t.ticket_code) = ?",[t]);if(!u)return N("INSERT INTO gate_logs (gate_code, ticket_code, visitor_name, direction, decision, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",[s,t,"-",i,"DENY","Tiket tidak ditemukan",p]),g(404,`Tiket "${t}" tidak ditemukan.`,"TICKET_NOT_FOUND");const L=J(u,!0);if(i==="IN"){if(u.status==="inside")return g(409,"Pengunjung masih tercatat di dalam area.","ALREADY_INSIDE");const A=u.start_time||p,f=u.expiry_time||(u.duration_minutes?O(new Date(Date.now()+Number(u.duration_minutes)*6e4)):null);return N("UPDATE tickets SET status = 'inside', start_time = ?, expiry_time = ?, reentry_count = reentry_count + ? WHERE id = ?",[A,f,u.status==="outside"?1:0,u.id]),N("INSERT INTO gate_logs (gate_code, ticket_code, visitor_name, direction, decision, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",[s,u.ticket_code,u.visitor_name,"IN","ALLOW","Akses masuk dibuka (10 detik)",p]),c({decision:"ALLOW",gate_open_ms:1e4,direction:"IN",ticket:J(I("SELECT t.*, p.name AS product_name FROM tickets t LEFT JOIN products p ON p.id = t.product_id WHERE t.id = ?",[u.id]),!0),message:`Silakan masuk, ${u.visitor_name}!`})}return L.overtime_due?(N("INSERT INTO gate_logs (gate_code, ticket_code, visitor_name, direction, decision, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",[s,u.ticket_code,u.visitor_name,"OUT","DENY",`Overtime ${L.calculated_overtime_minutes} mnt (Rp ${L.overtime_fee.toLocaleString("id-ID")})`,p]),g(402,`Overtime ${L.calculated_overtime_minutes} menit. Lunasi Rp ${L.overtime_fee.toLocaleString("id-ID")} terlebih dahulu.`,"OVERTIME_DUE")):(N("UPDATE tickets SET status = 'finished' WHERE id = ?",[u.id]),N("INSERT INTO gate_logs (gate_code, ticket_code, visitor_name, direction, decision, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",[s,u.ticket_code,u.visitor_name,"OUT","ALLOW","Akses keluar selesai",p]),c({decision:"ALLOW",gate_open_ms:1e4,direction:"OUT",message:`Terima kasih telah bermain, ${u.visitor_name}!`}))}if(o==="POST"&&n==="/gate/pay-overtime"){const t=String(e.ticket_code||"").trim().toUpperCase(),i=I("SELECT * FROM tickets WHERE UPPER(ticket_code) = ?",[t]);return i?(N("UPDATE tickets SET overtime_minutes = 60, overtime_fee = 0, expiry_time = ? WHERE id = ?",[O(new Date(Date.now()+15*6e4)),i.id]),X(S.name,"OVERTIME_PAID","tickets",`Pelunasan overtime tiket ${i.ticket_code}`),c({paid:!0,message:`Overtime tiket ${i.ticket_code} telah dilunasi.`})):g(404,"Tiket tidak ditemukan.")}if(o==="GET"&&n==="/simulator/logs")return c(T("SELECT * FROM gate_logs ORDER BY id DESC LIMIT 40"));if(o==="GET"&&n==="/simulator/outbox")return c([]);if(o==="POST"&&n==="/simulator/fast-forward-time"){const t=Number(e.minutes||60),i=e.ticket_code;if(i){const s=I("SELECT * FROM tickets WHERE UPPER(ticket_code) = UPPER(?)",[i]);if(s&&s.expiry_time){const u=O(new Date(new Date(String(s.expiry_time).replace(" ","T")).getTime()-t*6e4));N("UPDATE tickets SET expiry_time = ? WHERE id = ?",[u,s.id])}}return c({fast_forwarded:t,message:`Waktu dipercepat ${t} menit.`})}if(o==="GET"&&(n==="/waivers"||n==="/waivers/search")){const t=String(b.get("q")||"").trim().toLowerCase(),i=T("SELECT * FROM waivers ORDER BY id DESC").map(s=>({...s,children:JSON.parse(s.children_json||"[]")})).filter(s=>!t||String(s.parent_name).toLowerCase().includes(t)||String(s.parent_phone).toLowerCase().includes(t)||String(s.waiver_code).toLowerCase().includes(t));return c(i)}if(o==="GET"&&n==="/admin/bookings")return c(T("SELECT b.*, p.name AS package_name FROM bookings b LEFT JOIN products p ON b.package_product_id = p.id ORDER BY b.id DESC"));if(o==="GET"&&n==="/admin/item-sales")return c(T("SELECT oi.product_name, SUM(oi.qty) AS qty_sold, SUM(oi.line_total) AS revenue FROM order_items oi GROUP BY oi.product_id ORDER BY revenue DESC"));if(o==="GET"&&n==="/admin/system-data"){const t=b.get("section")||"outlets";return c(T(t==="gates"?"SELECT * FROM gate_devices ORDER BY id":t==="access-logs"?"SELECT * FROM gate_logs ORDER BY id DESC LIMIT 100":t==="audit-logs"?"SELECT * FROM audit_logs ORDER BY id DESC LIMIT 100":"SELECT * FROM outlets ORDER BY id"))}if(o==="GET"&&n==="/admin/users")return c(T("SELECT u.id, u.name, u.email, u.is_active, u.last_login_at, u.role_id, u.outlet_id, r.name AS role_name, o.name AS outlet_name FROM users u JOIN roles r ON r.id = u.role_id LEFT JOIN outlets o ON o.id = u.outlet_id ORDER BY u.id"));if(o==="GET"&&n==="/admin/roles")return c(T("SELECT r.*, (SELECT COUNT(*) FROM users u WHERE u.role_id = r.id) AS user_count FROM roles r ORDER BY r.id"));if(o==="GET"&&n==="/admin/roles-matrix"){const t=T("SELECT * FROM roles ORDER BY id"),i=T("SELECT * FROM menus ORDER BY sort_order, id"),s=T("SELECT * FROM role_menu_permissions");return c({roles:t,menus:i,permissions:s})}if(o==="GET"&&n==="/admin/menus")return c(T("SELECT * FROM menus ORDER BY sort_order, id"));if(o==="GET"&&n==="/admin/backups")return c({backups:[],config:{enabled:!1}});if(o==="GET"&&n==="/reports/daily-stats"){const t=T("SELECT * FROM orders WHERE status = 'paid'");return c({total_revenue:t.reduce((i,s)=>i+Number(s.total||0),0),total_orders:t.length,date:l})}return c(o==="GET"&&(n==="/reports/email-config"||n==="/reports/smtp-config")?{enabled:!1,host:"",target_email:""}:[])}export{me as playtopiaDemoRequest};
