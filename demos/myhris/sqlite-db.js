/* MyHRIS — Real In-Browser SQLite Engine (sql.js + localStorage binary persistence) */
(function () {
  const DB_KEY = 'myhris_sqlite_v1';
  const SQL_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3';

  let SQL = null;
  let db = null;

  // Deterministic lightweight SHA-256 wrapper (uses Web Crypto on HTTPS/localhost, fallback hash otherwise)
  async function hashPassword(plain) {
    const salted = `myhris::v1::${plain}`;
    if (window.crypto && window.crypto.subtle) {
      const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(salted));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    // Pure JS fallback (DJB2-extended) for non-secure contexts
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < salted.length; i++) {
      const ch = salted.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  }

  function u8ToBase64(u8) {
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < u8.length; i += chunk) {
      bin += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function base64ToU8(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function persist() {
    if (!db) return 0;
    const bytes = db.export();
    try {
      localStorage.setItem(DB_KEY, u8ToBase64(bytes));
    } catch (err) {
      console.warn('[MyHrisDB] Gagal menyimpan SQLite ke localStorage:', err);
    }
    return bytes.length;
  }

  function exec(sql, params = []) {
    db.run(sql, params);
  }

  function queryAll(sql, params = []) {
    const stmt = db.prepare(sql);
    const rows = [];
    try {
      stmt.bind(params);
      while (stmt.step()) rows.push(stmt.getAsObject());
    } finally {
      stmt.free();
    }
    return rows;
  }

  function queryOne(sql, params = []) {
    const rows = queryAll(sql, params);
    return rows.length ? rows[0] : null;
  }

  function run(sql, params = []) {
    db.run(sql, params);
    persist();
  }

  function createSchema() {
    db.run(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS departments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE
      );

      CREATE TABLE IF NOT EXISTS national_holidays (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        name TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS roles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        is_system INTEGER NOT NULL DEFAULT 0,
        gaji_pokok INTEGER NOT NULL DEFAULT 0,
        tunjangan_tetap INTEGER NOT NULL DEFAULT 0,
        description TEXT DEFAULT '',
        permissions_json TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nik TEXT NOT NULL UNIQUE,
        nama TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL,
        dept TEXT NOT NULL,
        atasan_id INTEGER,
        sisa_cuti INTEGER NOT NULL DEFAULT 12,
        status_jp TEXT NOT NULL DEFAULT 'Tidak',
        ptkp TEXT NOT NULL DEFAULT 'TK/0',
        bank TEXT DEFAULT '-',
        rek TEXT DEFAULT '-',
        aktif INTEGER NOT NULL DEFAULT 1,
        kontrak TEXT,
        hadir_bulan INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS attendances (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        tanggal TEXT NOT NULL,
        masuk TEXT NOT NULL,
        pulang TEXT DEFAULT '-',
        tipe TEXT NOT NULL,
        status TEXT NOT NULL,
        note TEXT DEFAULT ''
      );

      CREATE TABLE IF NOT EXISTS requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        atasan_id INTEGER,
        tipe TEXT NOT NULL,
        start_date TEXT NOT NULL,
        end_date TEXT NOT NULL,
        hours REAL NOT NULL DEFAULT 0,
        ket TEXT NOT NULL,
        status TEXT NOT NULL,
        reason TEXT DEFAULT ''
      );

      CREATE TABLE IF NOT EXISTS kpi_evaluations (
        user_id INTEGER PRIMARY KEY,
        att INTEGER NOT NULL DEFAULT 85,
        prod INTEGER NOT NULL DEFAULT 80,
        qual INTEGER NOT NULL DEFAULT 80,
        team INTEGER NOT NULL DEFAULT 80,
        notes TEXT DEFAULT ''
      );

      CREATE TABLE IF NOT EXISTS notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        msg TEXT NOT NULL,
        time_label TEXT NOT NULL,
        is_read INTEGER NOT NULL DEFAULT 0,
        tab TEXT DEFAULT 'dashboard'
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        created_at TEXT NOT NULL,
        actor TEXT NOT NULL,
        role TEXT NOT NULL,
        entity TEXT NOT NULL,
        summary TEXT NOT NULL
      );
    `);
  }

  async function seed() {
    const adminHash = await hashPassword('admin123');
    const userHash = await hashPassword('password123');

    const settingsPairs = [
      ['transport_per_day', '20000'],
      ['comm_allowance', '1000000'],
      ['work_start_time', '08:15'],
      ['office_radius_m', '100'],
      ['kpi_a', '15'],
      ['kpi_b', '10'],
      ['kpi_c', '5'],
      ['kpi_d', '0'],
      ['bpjs_kes_cap', '12000000'],
      ['bpjs_jp_cap', '11086300'],
      ['is_payroll_final', '0'],
    ];
    settingsPairs.forEach(([k, v]) => exec('INSERT INTO settings (key, value) VALUES (?, ?)', [k, v]));

    ['IT', 'HRD', 'Finance', 'Management'].forEach((name) => {
      exec('INSERT INTO departments (name) VALUES (?)', [name]);
    });

    exec('INSERT INTO national_holidays (date, name) VALUES (?, ?)', ['2026-12-25', 'Hari Raya Natal']);
    exec('INSERT INTO national_holidays (date, name) VALUES (?, ?)', ['2026-08-17', 'Hari Kemerdekaan RI']);

    const rolesSeed = [
      [1, 'Admin', 1, 0, 0, 'Kontrol penuh HRIS, Payroll, Master Data & RBAC', JSON.stringify(['dashboard.admin','employees.manage','approvals.view','kpi.team','payroll.manage','reports.view','master.manage','rbac.manage'])],
      [2, 'Direktur', 1, 8500000, 3000000, 'Approval eksekutif & evaluasi KPI Manager', JSON.stringify(['approvals.view','kpi.team','ess.attendance','ess.requests','ess.slip'])],
      [3, 'Manager', 1, 7800000, 2000000, 'Approval tim & evaluasi KPI bawahan langsung', JSON.stringify(['approvals.view','kpi.team','ess.attendance','ess.requests','ess.slip'])],
      [4, 'Officer', 1, 5400000, 1000000, 'Absensi GPS, pengajuan core & slip gaji mandiri', JSON.stringify(['ess.attendance','ess.requests','ess.slip'])],
    ];
    rolesSeed.forEach((r) => exec('INSERT INTO roles (id, name, is_system, gaji_pokok, tunjangan_tetap, description, permissions_json) VALUES (?, ?, ?, ?, ?, ?, ?)', r));

    const usersSeed = [
      [1, 'ADM-001', 'Admin HRIS', 'admin@myhris.id', adminHash, 'Admin', 'HRD', null, 12, 'Tidak', 'TK/0', '-', '-', 1, null, 0],
      [5, 'DR-01', 'Fuad Irwan', 'fuad@myhris.id', userHash, 'Direktur', 'Management', null, 12, 'Ya', 'K/2', 'Mandiri', '12400988712', 1, null, 19],
      [6, 'MN-00', 'Ambalang', 'ambalang@myhris.id', userHash, 'Manager', 'HRD', 5, 11, 'Ya', 'K/1', 'BCA', '1665775276', 1, null, 18],
      [7, 'OFF-01', 'Rusdi Setiawan', 'rusdi@myhris.id', userHash, 'Officer', 'IT', 6, 10, 'Tidak', 'TK/0', 'BCA', '5271009911', 1, '2027-01-12', 17],
      [8, 'OFF-02', 'Rizky Pratama', 'rizky@myhris.id', userHash, 'Officer', 'Finance', 6, 12, 'Tidak', 'TK/1', 'BNI', '0887212233', 1, '2027-01-04', 16],
      [9, 'OFF-03', 'Wandi Aditya', 'wandi@myhris.id', userHash, 'Officer', 'IT', 6, 12, 'Tidak', 'TK/0', 'BCA', '7140883321', 1, null, 20],
    ];
    usersSeed.forEach((u) => exec(
      'INSERT INTO users (id, nik, nama, email, password_hash, role, dept, atasan_id, sisa_cuti, status_jp, ptkp, bank, rek, aktif, kontrak, hadir_bulan) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      u
    ));

    const attSeed = [
      [101, 6, '2026-12-22', '08:12', '17:08', 'Luar Kantor', 'Pending', 'Meeting klien di Jakarta Pusat (-6.1792, 106.8426)'],
      [102, 7, '2026-12-22', '08:05', '17:15', 'On-Site', 'Approved', 'Di dalam radius kantor (28 m)'],
      [103, 9, '2026-12-22', '08:09', '19:02', 'On-Site', 'Approved', 'Di dalam radius kantor (19 m)'],
      [104, 8, '2026-12-22', '08:28', '17:05', 'Work From Home', 'Pending', 'WFH — koneksi VPN aktif'],
    ];
    attSeed.forEach((a) => exec(
      'INSERT INTO attendances (id, user_id, tanggal, masuk, pulang, tipe, status, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      a
    ));

    const reqSeed = [
      [201, 9, 6, 'Lembur', '2026-12-21', '2026-12-21', 3, 'Deploy rilis modul RBAC & Audit Trail', 'Approved', ''],
      [202, 7, 6, 'Izin Sakit', '2026-12-18', '2026-12-18', 0, 'Demam & istirahat dokter (surat terlampir)', 'Approved', ''],
      [203, 8, 5, 'Cuti', '2026-12-29', '2026-12-30', 0, 'Liburan akhir tahun bersama keluarga', 'Pending', ''],
    ];
    reqSeed.forEach((q) => exec(
      'INSERT INTO requests (id, user_id, atasan_id, tipe, start_date, end_date, hours, ket, status, reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      q
    ));

    const kpiSeed = [
      [5, 96, 92, 94, 90, 'Target strategis tercapai'],
      [6, 92, 88, 86, 90, 'Koordinasi lintas tim solid'],
      [7, 88, 84, 85, 82, 'Perlu konsistensi dokumentasi'],
      [8, 82, 78, 80, 84, 'Laporan tepat waktu'],
      [9, 95, 94, 92, 91, 'Eksekusi rework MyHRIS sangat baik'],
    ];
    kpiSeed.forEach((k) => exec(
      'INSERT INTO kpi_evaluations (user_id, att, prod, qual, team, notes) VALUES (?, ?, ?, ?, ?, ?)',
      k
    ));

    const notifSeed = [
      ['Absensi Selfie Menunggu', 'Ambalang mengajukan absensi Luar Kantor.', 'Baru saja', 0, 'approval'],
      ['Pengajuan Cuti Baru', 'Rizky Pratama mengajukan Cuti (29–30 Des).', '12 mnt lalu', 0, 'approval'],
      ['Skema Payroll 2026 Aktif', 'Plafon BPJS Kes Rp 12jt & JP Rp 11.086.300 diterapkan.', '1 jam lalu', 1, 'payroll'],
    ];
    notifSeed.forEach((n) => exec(
      'INSERT INTO notifications (title, msg, time_label, is_read, tab) VALUES (?, ?, ?, ?, ?)',
      n
    ));

    const auditSeed = [
      ['2026-12-23 07:10', 'Admin HRIS', 'Admin', 'payroll', 'Aktifkan kepatuhan BPJS Cap 2026 & Lembur PP 35/2021'],
      ['2026-12-22 19:15', 'Ambalang', 'Manager', 'pengajuan', 'Setujui lembur 3 jam Wandi Aditya (Deploy RBAC)'],
      ['2026-12-22 08:12', 'Admin HRIS', 'Admin', 'role', 'Seed 4 role bawaan Dynamic RBAC (11 permission)'],
    ];
    auditSeed.forEach((a) => exec(
      'INSERT INTO audit_logs (created_at, actor, role, entity, summary) VALUES (?, ?, ?, ?, ?)',
      a
    ));

    persist();
  }

  async function init() {
    if (typeof window.initSqlJs !== 'function') {
      throw new Error('sql.js gagal dimuat dari CDN. Periksa koneksi internet Anda.');
    }
    SQL = await window.initSqlJs({
      locateFile: (file) => `${SQL_CDN}/${file}`,
    });

    const saved = localStorage.getItem(DB_KEY);
    if (saved) {
      try {
        db = new SQL.Database(base64ToU8(saved));
        // Sanity check that core table exists
        queryOne('SELECT COUNT(*) AS cnt FROM users');
        return;
      } catch (err) {
        console.warn('[MyHrisDB] Cache SQLite korup, membuat ulang DB baru:', err);
        localStorage.removeItem(DB_KEY);
      }
    }

    db = new SQL.Database();
    createSchema();
    await seed();
  }

  async function reset() {
    localStorage.removeItem(DB_KEY);
    if (db) {
      try { db.close(); } catch {}
    }
    db = new SQL.Database();
    createSchema();
    await seed();
  }

  function exportFile(filename = 'myhris-local.sqlite') {
    const bytes = db.export();
    const blob = new Blob([bytes], { type: 'application/x-sqlite3' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function getTables() {
    return queryAll("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").map((r) => r.name);
  }

  function getStats() {
    const tables = getTables();
    const sizeBytes = db ? db.export().length : 0;
    const totalRows = tables.reduce((s, t) => {
      const r = queryOne(`SELECT COUNT(*) AS c FROM "${t}"`);
      return s + (r ? Number(r.c) : 0);
    }, 0);
    return { tables, tableCount: tables.length, totalRows, sizeKb: (sizeBytes / 1024).toFixed(1) };
  }

  function runSelect(sql) {
    const trimmed = String(sql || '').trim();
    if (!/^select\b/i.test(trimmed) && !/^pragma\b/i.test(trimmed)) {
      throw new Error('Inspector hanya mengizinkan query SELECT / PRAGMA (read-only).');
    }
    const stmt = db.prepare(trimmed);
    const cols = stmt.getColumnNames();
    const rows = [];
    try {
      while (stmt.step() && rows.length < 100) rows.push(stmt.get());
    } finally {
      stmt.free();
    }
    return { cols, rows };
  }

  window.MyHrisDB = {
    DB_KEY,
    init,
    reset,
    hashPassword,
    queryAll,
    queryOne,
    run,
    persist,
    exportFile,
    getTables,
    getStats,
    runSelect,
  };
})();
