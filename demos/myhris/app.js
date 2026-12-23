/* MyHRIS — HR & Payroll Management */
(function () {
  const SESSION_KEY = 'myhris_session_v1';
  const DB = window.MyHrisDB;

  const LOGO_SVG = `
    <svg width="32" height="32" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M 27 33 A 43 43 0 0 1 93 33" stroke="#B06A3E" stroke-width="6.2" stroke-linecap="round"/>
      <path d="M 93 87 A 43 43 0 0 1 27 87" stroke="#6F442C" stroke-width="6.2" stroke-linecap="round"/>
      <path d="M 22 73 V 48 L 42 64 L 62 48 V 73" stroke="#2C1A12" stroke-width="10.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 62 60.5 H 95" stroke="#2C1A12" stroke-width="10.4" stroke-linecap="round"/>
      <path d="M 95 48 V 73" stroke="#2C1A12" stroke-width="10.8" stroke-linecap="round"/>
    </svg>`;

  const PERMISSIONS = [
    { key: 'dashboard.admin', label: 'Admin Dashboard', group: 'Manajemen & Admin' },
    { key: 'employees.manage', label: 'Kelola Karyawan', group: 'Manajemen & Admin' },
    { key: 'approvals.view', label: 'Menu Approval', group: 'Manajemen & Admin' },
    { key: 'kpi.team', label: 'Evaluasi KPI Tim', group: 'Manajemen & Admin' },
    { key: 'payroll.manage', label: 'Kelola Payroll', group: 'Manajemen & Admin' },
    { key: 'reports.view', label: 'Laporan & Export', group: 'Manajemen & Admin' },
    { key: 'master.manage', label: 'Master & Audit', group: 'Manajemen & Admin' },
    { key: 'rbac.manage', label: 'RBAC Role', group: 'Manajemen & Admin' },
    { key: 'ess.attendance', label: 'Absensi Mandiri', group: 'Self-Service' },
    { key: 'ess.requests', label: 'Pengajuan Mandiri', group: 'Self-Service' },
    { key: 'ess.slip', label: 'KPI & Slip Pribadi', group: 'Self-Service' },
  ];

  const ui = {
    activeTab: 'dashboard',
    reportTab: 'Absensi',
    empSearch: '',
    empRoleFilter: 'Semua',
    empDeptFilter: 'Semua',
    geoMode: 'outside',
    reqType: 'Cuti',
    cutiSub: 'Tahunan',
    reqApproverId: 6,
    reqStart: '2026-12-28',
    reqEnd: '2026-12-29',
    reqJamMulai: '18:00',
    reqJamSelesai: '20:00',
    reqNote: '',
    attPhotoData: '',
    reqPhotoData: '',
    loginError: '',
    loginId: 'ADM-001',
    loginPass: 'admin123',
    showPass: false,
  };

  const esc = (s) => String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const rp = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Math.round(Number(n) || 0));
  const nowStr = () => new Date().toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  const todayIso = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  /* ---------------- DB HELPERS ---------------- */
  const getSettings = () => {
    const map = {};
    DB.queryAll('SELECT key, value FROM settings').forEach((r) => { map[r.key] = r.value; });
    return {
      transport_per_day: Number(map.transport_per_day ?? 20000),
      comm_allowance: Number(map.comm_allowance ?? 1000000),
      work_start_time: map.work_start_time || '08:15',
      office_radius_m: Number(map.office_radius_m ?? 100),
      kpi_a: Number(map.kpi_a ?? 15),
      kpi_b: Number(map.kpi_b ?? 10),
      kpi_c: Number(map.kpi_c ?? 5),
      kpi_d: Number(map.kpi_d ?? 0),
      bpjs_kes_cap: Number(map.bpjs_kes_cap ?? 12000000),
      bpjs_jp_cap: Number(map.bpjs_jp_cap ?? 11086300),
      is_payroll_final: map.is_payroll_final === '1',
    };
  };

  const setSetting = (k, v) => DB.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [k, String(v)]);

  const getRoles = () => DB.queryAll('SELECT * FROM roles ORDER BY id').map((r) => ({
    ...r,
    is_system: r.is_system === 1,
    permissions: JSON.parse(r.permissions_json || '[]'),
  }));

  const getRoleDef = (name) => {
    const roles = getRoles();
    return roles.find((r) => r.name === name) || roles[roles.length - 1];
  };

  const getUsers = () => DB.queryAll('SELECT id, nik, nama, email, role, dept, atasan_id, sisa_cuti, status_jp, ptkp, bank, rek, aktif, kontrak, hadir_bulan FROM users ORDER BY id').map((u) => ({
    ...u,
    aktif: u.aktif === 1,
  }));

  const getUser = (id) => {
    if (!id) return null;
    const u = DB.queryOne('SELECT id, nik, nama, email, role, dept, atasan_id, sisa_cuti, status_jp, ptkp, bank, rek, aktif, kontrak, hadir_bulan FROM users WHERE id = ?', [id]);
    return u ? { ...u, aktif: u.aktif === 1 } : null;
  };

  const getDepartments = () => DB.queryAll('SELECT * FROM departments ORDER BY name');
  const getHolidays = () => DB.queryAll('SELECT * FROM national_holidays ORDER BY date');
  const getAttendance = () => DB.queryAll('SELECT * FROM attendances ORDER BY id DESC');
  const getRequests = () => DB.queryAll('SELECT * FROM requests ORDER BY id DESC');
  const getNotifications = () => DB.queryAll('SELECT * FROM notifications ORDER BY id DESC LIMIT 20');
  const getAudit = (limit = 12) => DB.queryAll('SELECT * FROM audit_logs ORDER BY id DESC LIMIT ?', [limit]);
  const getKpiRaw = (uid) => DB.queryOne('SELECT * FROM kpi_evaluations WHERE user_id = ?', [uid]) || { user_id: uid, att: 85, prod: 80, qual: 80, team: 80, notes: '-' };

  /* ---------------- SESSION ---------------- */
  const getSessionUser = () => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const sess = JSON.parse(raw);
      const u = getUser(sess.id);
      if (!u || !u.aktif) {
        localStorage.removeItem(SESSION_KEY);
        return null;
      }
      return u;
    } catch {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
  };

  const saveSession = (u) => {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ id: u.id, nik: u.nik, nama: u.nama, role: u.role, loginAt: Date.now() }));
  };

  const clearSession = () => {
    localStorage.removeItem(SESSION_KEY);
  };

  const hasPerm = (perm, u = getSessionUser()) => {
    if (!u) return false;
    return u.role === 'Admin' || getRoleDef(u.role).permissions.includes(perm);
  };

  const isAdminShell = (u = getSessionUser()) => {
    if (!u) return false;
    return ['dashboard.admin', 'employees.manage', 'payroll.manage', 'reports.view', 'master.manage', 'rbac.manage'].some((p) => hasPerm(p, u));
  };

  const addAudit = (entity, summary, actorOverride = null) => {
    const u = actorOverride || getSessionUser();
    if (!u) return;
    DB.run(
      'INSERT INTO audit_logs (created_at, actor, role, entity, summary) VALUES (?, ?, ?, ?, ?)',
      [nowStr(), u.nama, u.role, entity, summary]
    );
  };

  const addNotif = (title, msg, tab = 'dashboard') => {
    DB.run(
      'INSERT INTO notifications (title, msg, time_label, is_read, tab) VALUES (?, ?, ?, 0, ?)',
      [title, msg, 'Baru saja', tab]
    );
  };

  /* ---------------- CALCULATIONS ---------------- */
  const calcBpjs = (basis, statusJp, st = getSettings()) => {
    const kesB = Math.min(basis, st.bpjs_kes_cap);
    const jpB = statusJp === 'Ya' ? Math.min(basis, st.bpjs_jp_cap) : 0;
    const kes_pt = Math.round(kesB * 0.04), kes_kar = Math.round(kesB * 0.01);
    const jht_pt = Math.round(basis * 0.037), jht_kar = Math.round(basis * 0.02);
    const jkk = Math.round(basis * 0.0024), jkm = Math.round(basis * 0.003);
    const jp_pt = Math.round(jpB * 0.02), jp_kar = Math.round(jpB * 0.01);
    return { basis, kes_pt, kes_kar, jht_pt, jht_kar, jkk, jkm, jp_pt, jp_kar, total_kar: kes_kar + jht_kar + jp_kar, total_all: kes_pt + kes_kar + jht_pt + jht_kar + jkk + jkm + jp_pt + jp_kar };
  };

  const calcLembur = (hourly, hours) => {
    if (!hours || hours <= 0) return 0;
    const h1 = Math.min(hours, 1), h2 = Math.max(0, hours - 1);
    return Math.round(hourly * (h1 * 1.5 + h2 * 2));
  };

  const calcKpi = (u, st = getSettings()) => {
    const k = getKpiRaw(u.id);
    const r = getRoleDef(u.role);
    const total = Number((k.att * 0.25 + k.prod * 0.35 + k.qual * 0.25 + k.team * 0.15).toFixed(2));
    const grade = total >= 90 ? 'A' : total >= 80 ? 'B' : total >= 70 ? 'C' : 'D';
    const pct = grade === 'A' ? st.kpi_a : grade === 'B' ? st.kpi_b : grade === 'C' ? st.kpi_c : st.kpi_d;
    const inc = Math.round(r.gaji_pokok * (pct / 100));
    return { ...k, total, grade, pct, inc };
  };

  const calcPayrollRow = (u, st = getSettings()) => {
    const r = getRoleDef(u.role);
    const hadir = Number(u.hadir_bulan) || 0;
    const tunjTrans = hadir * st.transport_per_day;
    const tunjKom = st.comm_allowance;
    const otRow = DB.queryOne("SELECT COALESCE(SUM(hours), 0) AS h FROM requests WHERE user_id = ? AND tipe = 'Lembur' AND status = 'Approved'", [u.id]);
    const otHours = Number(otRow?.h || 0);
    const lembur = calcLembur((r.gaji_pokok + r.tunjangan_tetap) / 173, otHours);
    const kpi = calcKpi(u, st);
    const bpjs = calcBpjs(r.gaji_pokok + r.tunjangan_tetap, u.status_jp, st);
    const bruto = r.gaji_pokok + r.tunjangan_tetap + tunjKom + tunjTrans + lembur + kpi.inc;
    const brutoPajak = bruto + bpjs.kes_pt + bpjs.jkk + bpjs.jkm;
    const terPct = brutoPajak > 11000000 ? 2 : brutoPajak > 8500000 ? 1.5 : brutoPajak > 6300000 ? 1 : 0;
    const pph21 = Math.round(brutoPajak * (terPct / 100));
    const totalPot = bpjs.total_kar + pph21;
    return { u, r, hadir, tunjTrans, tunjKom, otHours, lembur, kpi, bpjs, bruto, brutoPajak, terPct, terCode: terPct === 2 ? 'TER B7' : terPct === 1.5 ? 'TER A7' : 'TER A4', pph21, totalPot, thp: bruto - totalPot };
  };

  const getPendingFor = (viewer = getSessionUser()) => {
    if (!viewer) return { reqs: [], atts: [], total: 0 };
    const reqs = getRequests().filter((q) => q.status === 'Pending' && (viewer.role === 'Admin' || q.atasan_id === viewer.id));
    const atts = getAttendance().filter((a) => a.status === 'Pending' && (viewer.role === 'Admin' || (getUser(a.user_id)?.atasan_id === viewer.id)));
    return { reqs, atts, total: reqs.length + atts.length };
  };

  const toast = (msg, type = '') => {
    const el = document.getElementById('toastRoot');
    el.innerHTML = `<div class="toast ${type}">${esc(msg)}</div>`;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { el.innerHTML = ''; }, 2800);
  };

  const closeModal = () => { document.getElementById('modalRoot').innerHTML = ''; };
  const openModal = ({ title, sub = '', body, foot = '' }) => {
    document.getElementById('modalRoot').innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-head">
            <div><div class="modal-title">${esc(title)}</div>${sub ? `<div class="modal-sub">${esc(sub)}</div>` : ''}</div>
            <button class="icon-btn" onclick="MyHRIS.closeModal()" aria-label="Tutup">&times;</button>
          </div>
          <div class="modal-body">${body}</div>
          ${foot ? `<div class="modal-foot">${foot}</div>` : ''}
        </div>
      </div>`;
  };

  const getNavItems = (u) => {
    const pend = getPendingFor(u).total;
    if (isAdminShell(u)) {
      const list = [];
      if (hasPerm('dashboard.admin', u)) list.push({ key: 'dashboard', label: 'Dashboard', icon: 'fa-chart-pie' });
      if (hasPerm('employees.manage', u)) list.push({ key: 'karyawan', label: 'Karyawan', icon: 'fa-users' });
      if (hasPerm('approvals.view', u)) list.push({ key: 'approval', label: 'Approval', icon: 'fa-check-double', badge: pend });
      if (hasPerm('kpi.team', u)) list.push({ key: 'kpi', label: 'KPI', icon: 'fa-bullseye' });
      if (hasPerm('payroll.manage', u)) list.push({ key: 'payroll', label: 'Payroll', icon: 'fa-wallet' });
      if (hasPerm('reports.view', u)) list.push({ key: 'laporan', label: 'Laporan', icon: 'fa-file-excel' });
      if (hasPerm('master.manage', u) || hasPerm('rbac.manage', u)) list.push({ key: 'master', label: 'Master & RBAC', icon: 'fa-shield-halved' });
      list.push({ key: 'akun', label: 'Akun Saya', icon: 'fa-user-circle' });
      return list;
    }
    const list = [{ key: 'home', label: 'Home', icon: 'fa-house' }];
    if (hasPerm('ess.attendance', u)) list.push({ key: 'absensi', label: 'Absensi', icon: 'fa-location-dot' });
    if (hasPerm('ess.requests', u)) list.push({ key: 'pengajuan', label: 'Pengajuan', icon: 'fa-file-signature' });
    if (hasPerm('approvals.view', u)) list.push({ key: 'approval', label: 'Approval', icon: 'fa-check-double', badge: pend });
    if (hasPerm('kpi.team', u)) list.push({ key: 'kpi', label: 'KPI Tim', icon: 'fa-bullseye' });
    if (hasPerm('ess.slip', u)) list.push({ key: 'slip', label: 'KPI & Gaji', icon: 'fa-receipt' });
    list.push({ key: 'akun', label: 'Profil', icon: 'fa-user-circle' });
    return list;
  };

  /* ---------------- AUTH LOGIN ---------------- */
  const renderLogin = () => {
    const accounts = [
      { role: 'Admin', nik: 'ADM-001', pass: 'admin123', nama: 'Admin HRIS' },
      { role: 'Direktur', nik: 'DR-01', pass: 'password123', nama: 'Fuad Irwan' },
      { role: 'Manager', nik: 'MN-00', pass: 'password123', nama: 'Ambalang' },
      { role: 'Officer', nik: 'OFF-03', pass: 'password123', nama: 'Wandi Aditya' },
    ];

    document.getElementById('root').innerHTML = `
      <div class="auth-page">
        <div class="auth-shell">
          <div class="auth-hero">
            <div>
              <div class="auth-brand">
                <div class="brand-badge">${LOGO_SVG}</div>
                <div>
                  <div class="brand-title" style="font-size:21px">MyHRIS</div>
                  <div class="brand-sub">Workspace &amp; Payroll</div>
                </div>
              </div>
              <h1>Sistem Informasi<br/>HR &amp; Payroll</h1>
              <p>Kelola absensi, pengajuan izin, evaluasi KPI, penggajian bulanan, dan hak akses karyawan dalam satu tempat.</p>
            </div>
            <a href="/" style="color:var(--gold);font-size:12.5px;font-weight:800;text-decoration:none;width:fit-content"><i class="fa-solid fa-arrow-left"></i> Kembali ke Portofolio</a>
          </div>

          <div class="auth-form-pane">
            <div>
              <div style="font-size:22px;font-weight:900">Masuk</div>
              <div class="card-sub">Gunakan NIK atau email perusahaan Anda.</div>
            </div>

            ${ui.loginError ? `<div class="auth-alert"><i class="fa-solid fa-circle-exclamation"></i> ${esc(ui.loginError)}</div>` : ''}

            <form id="loginForm" onsubmit="MyHRIS.handleLogin(event)">
              <div class="field">
                <label for="loginId">NIK atau Email</label>
                <input id="loginId" class="input" type="text" value="${esc(ui.loginId)}" placeholder="ADM-001 atau admin@myhris.id" required autocomplete="username" />
              </div>
              <div class="field">
                <label for="loginPass">Password</label>
                <div class="pass-wrap">
                  <input id="loginPass" class="input" type="${ui.showPass ? 'text' : 'password'}" value="${esc(ui.loginPass)}" placeholder="Masukkan password" required autocomplete="current-password" />
                  <button type="button" class="pass-toggle" onclick="MyHRIS.toggleShowPass()" aria-label="Tampilkan password">
                    <i class="fa-regular ${ui.showPass ? 'fa-eye-slash' : 'fa-eye'}"></i>
                  </button>
                </div>
              </div>
              <button type="submit" class="btn btn-primary" style="width:100%;justify-content:center;padding:12px;margin-top:4px">
                Masuk
              </button>
            </form>

            <div class="demo-accounts-box">
              <div class="demo-accounts-title">
                <span>Akun Demo</span>
              </div>
              <div class="demo-grid">
                ${accounts.map((a) => `
                  <button type="button" class="demo-acct" onclick="MyHRIS.fillAccount('${a.nik}','${a.pass}')">
                    <strong>${a.role} — ${a.nama}</strong>
                    <span>${a.nik} • ${a.pass}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          </div>
        </div>
      </div>`;
  };

  /* ---------------- VIEWS ---------------- */
  const renderAdminDashboard = () => {
    const st = getSettings();
    const emps = getUsers().filter((u) => u.role !== 'Admin' && u.aktif);
    const pend = getPendingFor();
    const payrollRows = emps.map((e) => calcPayrollRow(e, st));
    const totalThp = payrollRows.reduce((s, r) => s + r.thp, 0);
    const expiring = emps.filter((u) => u.kontrak);
    const attToday = getAttendance().filter((a) => a.status === 'Approved').length;
    return `
      <div class="hero-card">
        <div>
          <div class="hero-eyebrow">MYHRIS CONTROL CENTER</div>
          <div class="hero-title">Ringkasan Operasional HRIS</div>
          <div class="hero-sub">Absensi, Pengajuan, KPI, Payroll, dan hak akses karyawan terintegrasi otomatis.</div>
        </div>
        <button class="btn btn-caramel" onclick="MyHRIS.go('payroll')"><i class="fa-solid fa-calculator"></i> Buka Payroll</button>
      </div>
      <div class="grid-5">
        <div class="stat-card" onclick="MyHRIS.go('karyawan')"><div class="stat-icon" style="background:var(--latte);color:var(--chestnut)"><i class="fa-solid fa-users"></i></div><div class="stat-val">${emps.length}</div><div class="stat-label">Total Karyawan</div><div class="stat-sub">Aktif non-Admin</div></div>
        <div class="stat-card" onclick="MyHRIS.go('laporan')"><div class="stat-icon" style="background:var(--sage-bg);color:var(--sage)"><i class="fa-solid fa-location-dot"></i></div><div class="stat-val">${attToday}</div><div class="stat-label">Absen Approved</div><div class="stat-sub">On-Site &amp; Remote</div></div>
        <div class="stat-card" onclick="MyHRIS.go('approval')"><div class="stat-icon" style="background:var(--amber-bg);color:var(--amber)"><i class="fa-solid fa-check-double"></i></div><div class="stat-val">${pend.total}</div><div class="stat-label">Antrean Approval</div><div class="stat-sub">${pend.reqs.length} Pengajuan • ${pend.atts.length} Absen</div></div>
        <div class="stat-card" onclick="MyHRIS.go('kpi')"><div class="stat-icon" style="background:var(--latte);color:var(--caramel)"><i class="fa-solid fa-bullseye"></i></div><div class="stat-val">${emps.length} / ${emps.length}</div><div class="stat-label">KPI Bulan Ini</div><div class="stat-sub">Tersinkron</div></div>
        <div class="stat-card" onclick="MyHRIS.go('payroll')"><div class="stat-icon" style="background:var(--sage-bg);color:var(--sage)"><i class="fa-solid fa-wallet"></i></div><div class="stat-val" style="font-size:16px">${rp(totalThp)}</div><div class="stat-label">Estimasi THP</div><div class="stat-sub">${st.is_payroll_final ? 'FINAL' : 'Draft Otomatis'}</div></div>
      </div>
      <div class="card">
        <div class="card-title" style="margin-bottom:12px">Progres Operasional Bulan Ini</div>
        <div class="grid-3">
          ${[
            ['Kehadiran GPS', '80%', 80, 'var(--sage)'],
            ['Evaluasi KPI', '100%', 100, 'var(--chestnut)'],
            [st.is_payroll_final ? 'Payroll Final' : 'Payroll Draft', st.is_payroll_final ? '100%' : '65%', st.is_payroll_final ? 100 : 65, 'var(--caramel)'],
          ].map(([l, v, p, c]) => `<div style="background:var(--oat);padding:14px;border-radius:18px"><div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;margin-bottom:8px"><span>${l}</span><span style="color:${c}">${v}</span></div><div class="bar-track"><div class="bar-fill" style="width:${p}%;background:${c}"></div></div></div>`).join('')}
        </div>
      </div>
      ${expiring.length ? `<div class="card" style="background:var(--amber-bg);border-color:#F0CFA0">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><div class="card-title" style="color:var(--amber-fg)">Reminder Kontrak Berakhir (${expiring.length})</div><button class="btn btn-sm btn-outline" onclick="MyHRIS.go('karyawan')">Kelola</button></div>
        ${expiring.map((c) => {
          const today = new Date(); today.setHours(0, 0, 0, 0);
          const daysLeft = Math.ceil((new Date(`${c.kontrak}T00:00:00`) - today) / 86400000);
          const label = daysLeft > 0 ? `H-${daysLeft} lagi` : daysLeft === 0 ? 'Hari ini' : `Lewat ${Math.abs(daysLeft)} hr`;
          return `<div class="list-row" style="border-top-color:#F0CFA0"><div><strong>${esc(c.nama)}</strong><div class="card-sub" style="color:var(--amber-fg)">NIK ${esc(c.nik)} • Akhir Kontrak: ${esc(c.kontrak)}</div></div><span class="badge b-warn">${label}</span></div>`;
        }).join('')}
      </div>` : ''}
      <div class="card">
        <div class="card-title" style="margin-bottom:6px">Aktivitas Terbaru</div>
        ${getAudit(5).map((a) => `<div class="list-row"><div><strong style="font-size:13px">${esc(a.summary)}</strong><div class="card-sub">${esc(a.actor)} (${esc(a.role)}) • ${esc(a.created_at)}</div></div><span class="badge b-neutral">${esc(a.entity)}</span></div>`).join('')}
      </div>`;
  };

  const renderEmployeeHome = () => {
    const u = getSessionUser(), st = getSettings();
    const k = calcKpi(u, st);
    const pr = calcPayrollRow(u, st);
    const pend = getPendingFor(u);
    const myReqs = getRequests().filter((q) => q.user_id === u.id);
    return `
      <div class="hero-card">
        <div>
          <div class="hero-eyebrow">${new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase()}</div>
          <div class="hero-title">Halo, ${esc(u.nama)}</div>
          <div class="hero-sub">${esc(u.role)} • ${esc(u.dept)} • Atasan: ${esc(getUser(u.atasan_id)?.nama || 'Admin Override')}</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn btn-sage" onclick="MyHRIS.go('absensi')"><i class="fa-solid fa-fingerprint"></i> Absensi GPS</button>
          ${hasPerm('approvals.view', u) && pend.total > 0 ? `<button class="btn btn-caramel" onclick="MyHRIS.go('approval')">${pend.total} Menunggu Approval</button>` : ''}
        </div>
      </div>
      <div class="grid-4">
        <div class="stat-card" onclick="MyHRIS.go('slip')"><div class="stat-icon" style="background:var(--sage-bg);color:var(--sage)"><i class="fa-solid fa-wallet"></i></div><div class="stat-val" style="font-size:16px">${rp(pr.thp)}</div><div class="stat-label">Estimasi THP</div><div class="stat-sub">${st.is_payroll_final ? 'Siap Diunduh' : 'Draft Otomatis'}</div></div>
        <div class="stat-card" onclick="MyHRIS.go('slip')"><div class="stat-icon" style="background:var(--latte);color:var(--chestnut)"><i class="fa-solid fa-bullseye"></i></div><div class="stat-val">${k.total} (${k.grade})</div><div class="stat-label">Skor KPI Bulan Ini</div><div class="stat-sub">Insentif ${rp(k.inc)}</div></div>
        <div class="stat-card" onclick="MyHRIS.go('pengajuan')"><div class="stat-icon" style="background:var(--latte);color:var(--caramel)"><i class="fa-solid fa-clock"></i></div><div class="stat-val">${pr.otHours} jam</div><div class="stat-label">Lembur Approved</div><div class="stat-sub">Otomatis ke Payroll</div></div>
        <div class="stat-card" onclick="MyHRIS.go('pengajuan')"><div class="stat-icon" style="background:var(--amber-bg);color:var(--amber)"><i class="fa-solid fa-calendar-check"></i></div><div class="stat-val">${u.sisa_cuti} hr</div><div class="stat-label">Sisa Cuti Tahunan</div><div class="stat-sub">Skip weekend &amp; libur</div></div>
      </div>
      <div class="card">
        <div class="card-title" style="margin-bottom:6px">Riwayat Pengajuan Saya</div>
        ${myReqs.length === 0 ? `<div class="card-sub">Belum ada pengajuan pribadi.</div>` :
          myReqs.map((q) => `<div class="list-row"><div><strong>${esc(q.tipe)}</strong> <span class="card-sub">(${esc(q.start_date)}${q.end_date !== q.start_date ? ' s/d ' + esc(q.end_date) : ''}${q.hours ? ' • ' + q.hours + ' jam' : ''})</span><div class="card-sub">${esc(q.ket)} • Approver: ${esc(getUser(q.atasan_id)?.nama || 'Admin')}</div></div><div style="display:flex;gap:6px;align-items:center">${q.photo_data ? `<button class="btn btn-sm btn-outline" onclick="MyHRIS.previewReqPhoto(${q.id})"><i class="fa-solid fa-image"></i></button>` : ''}<span class="badge ${q.status === 'Approved' ? 'b-success' : q.status === 'Rejected' ? 'b-danger' : 'b-warn'}">${esc(q.status)}</span></div></div>`).join('')}
      </div>`;
  };

  const renderKaryawan = () => {
    const q = ui.empSearch.toLowerCase();
    const roles = getRoles();
    const depts = getDepartments();
    const list = getUsers().filter((u) => u.role !== 'Admin'
      && (u.nama.toLowerCase().includes(q) || u.nik.toLowerCase().includes(q))
      && (ui.empRoleFilter === 'Semua' || u.role === ui.empRoleFilter)
      && (ui.empDeptFilter === 'Semua' || u.dept === ui.empDeptFilter));
    return `
      <div class="card" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
        <input class="input" style="flex:1;min-width:200px" placeholder="Cari nama atau NIK..." value="${esc(ui.empSearch)}" oninput="MyHRIS.setSearch(this.value)" />
        <button class="btn btn-outline" onclick="MyHRIS.openBulkParent()"><i class="fa-solid fa-people-arrows"></i> Atur 1 Parent</button>
        <button class="btn btn-primary" onclick="MyHRIS.openAddEmp()"><i class="fa-solid fa-plus"></i> Tambah Karyawan</button>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        ${['Semua', ...roles.filter((r) => r.name !== 'Admin').map((r) => r.name)].map((rf) => `<button class="chip ${ui.empRoleFilter === rf ? 'active' : ''}" onclick="MyHRIS.setEmpFilter('role','${esc(rf)}')">${esc(rf)}</button>`).join('')}
        ${['Semua', ...depts.map((d) => d.name)].map((df) => `<button class="chip sage ${ui.empDeptFilter === df ? 'active' : ''}" onclick="MyHRIS.setEmpFilter('dept','${esc(df)}')">${df === 'Semua' ? 'Semua Dept' : esc(df)}</button>`).join('')}
      </div>
      <div class="card">
        ${list.map((u) => `<div class="list-row">
          <div style="display:flex;align-items:center;gap:12px">
            <div class="avatar" style="background:${u.role === 'Direktur' ? 'var(--espresso)' : u.role === 'Manager' ? 'var(--chestnut)' : 'var(--sage)'}">${esc(u.nama[0])}</div>
            <div>
              <strong>${esc(u.nama)}</strong> <span class="badge ${u.aktif ? 'b-info' : 'b-danger'}">${u.aktif ? esc(u.role) : 'Nonaktif'}</span>
              <div class="card-sub">NIK ${esc(u.nik)} • ${esc(u.dept)} • Atasan: ${esc(getUser(u.atasan_id)?.nama || 'Admin Override')}</div>
            </div>
          </div>
          <div style="display:flex;gap:6px">
            <button class="btn btn-sm btn-outline" onclick="MyHRIS.toggleActive(${u.id})">${u.aktif ? 'Nonaktifkan' : 'Aktifkan'}</button>
          </div>
        </div>`).join('') || '<div class="card-sub">Tidak ada karyawan cocok.</div>'}
      </div>`;
  };

  const renderApproval = () => {
    const viewer = getSessionUser();
    const pend = getPendingFor(viewer);
    return `
      <div class="banner"><span><i class="fa-solid fa-circle-info"></i> ${viewer.role === 'Admin' ? 'Menampilkan semua antrean pending.' : 'Menampilkan antrean pengajuan &amp; absensi bawahan langsung Anda.'}</span><span class="badge b-warn">${pend.total} Pending</span></div>
      ${pend.total === 0 ? `<div class="card" style="text-align:center;padding:42px"><i class="fa-solid fa-check-double" style="font-size:32px;color:var(--sage)"></i><div class="card-title" style="margin-top:10px">Antrean Approval Bersih</div><div class="card-sub">Semua pengajuan &amp; absensi luar kantor sudah diproses.</div></div>` : ''}
      ${pend.reqs.map((q) => {
        const emp = getUser(q.user_id) || { nama: 'User', nik: '-', role: '-' };
        return `<div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div><strong>${esc(emp.nama)}</strong> <span class="badge b-info">${esc(q.tipe)}</span><div class="card-sub">NIK ${esc(emp.nik)} • ${esc(emp.role)} • ${esc(q.start_date)}${q.end_date !== q.start_date ? ' s/d ' + esc(q.end_date) : ''}</div></div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              ${q.photo_data ? `<button class="btn btn-sm btn-outline" onclick="MyHRIS.previewReqPhoto(${q.id})"><i class="fa-solid fa-image"></i> Lihat Lampiran</button>` : ''}
              <button class="btn btn-sm btn-danger-outline" onclick="MyHRIS.rejectReq(${q.id})">Tolak</button>
              <button class="btn btn-sm btn-sage" onclick="MyHRIS.approveReq(${q.id})">Setujui</button>
            </div>
          </div>
          <div style="margin-top:10px;background:var(--oat);padding:11px 14px;border-radius:14px;font-size:13px">${esc(q.ket)}</div>
        </div>`;
      }).join('')}
      ${pend.atts.map((a) => {
        const emp = getUser(a.user_id) || { nama: 'User' };
        return `<div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div><strong>${esc(emp.nama)}</strong> <span class="badge b-warn">Absensi ${esc(a.tipe)}</span><div class="card-sub">${esc(a.tanggal)} pukul ${esc(a.masuk)} • ${esc(a.note)}</div></div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button class="btn btn-sm btn-outline" onclick="MyHRIS.previewSelfie(${a.id})"><i class="fa-solid fa-image"></i> Lihat Selfie</button>
              <button class="btn btn-sm btn-danger-outline" onclick="MyHRIS.rejectAtt(${a.id})">Tolak</button>
              <button class="btn btn-sm btn-sage" onclick="MyHRIS.approveAtt(${a.id})">Setujui</button>
            </div>
          </div>
        </div>`;
      }).join('')}`;
  };

  const renderKpi = () => {
    const viewer = getSessionUser(), st = getSettings();
    const list = getUsers().filter((u) => u.role !== 'Admin' && (viewer.role === 'Admin' || u.atasan_id === viewer.id || u.id === viewer.id));
    return `
      <div class="banner"><span><strong>Bobot KPI:</strong> Kehadiran 25% • Produktivitas 35% • Kualitas 25% • Teamwork 15%.</span><span class="badge b-success">Sync ke Payroll</span></div>
      <div class="grid-2">
        ${list.map((u) => {
          const k = calcKpi(u, st);
          const canEdit = viewer.role === 'Admin' || u.atasan_id === viewer.id;
          return `<div class="card">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
              <div><strong>${esc(u.nama)}</strong><div class="card-sub">${esc(u.role)} • ${esc(u.dept)}</div></div>
              <span class="badge ${k.grade === 'A' ? 'b-success' : k.grade === 'B' ? 'b-warn' : 'b-info'}">Grade ${k.grade}</span>
            </div>
            <div class="grid-3" style="margin:12px 0;background:var(--oat);padding:12px;border-radius:16px">
              <div><div class="card-sub">Absensi</div><strong>${k.att}</strong></div>
              <div><div class="card-sub">Total Skor</div><strong style="color:var(--chestnut)">${k.total}</strong></div>
              <div><div class="card-sub">Insentif (${k.pct}%)</div><strong style="color:var(--sage)">${rp(k.inc)}</strong></div>
            </div>
            ${canEdit ? `<button class="btn btn-sm btn-primary" onclick="MyHRIS.openEvalKpi(${u.id})"><i class="fa-solid fa-pen"></i> Perbarui Nilai KPI</button>` : `<div class="card-sub">Evaluasi dilakukan oleh atasan / Admin HR.</div>`}
          </div>`;
        }).join('')}
      </div>`;
  };

  const renderPayroll = () => {
    const st = getSettings();
    const rows = getUsers().filter((u) => u.role !== 'Admin' && u.aktif).map((u) => calcPayrollRow(u, st));
    const totalThp = rows.reduce((s, r) => s + r.thp, 0);
    const totalOt = rows.reduce((s, r) => s + r.lembur, 0);
    const totalKpi = rows.reduce((s, r) => s + r.kpi.inc, 0);
    return `
      <div class="card" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
        <div style="font-weight:900;font-size:15px">Periode: 12 / 2026 <span class="badge ${st.is_payroll_final ? 'b-success' : 'b-warn'}" style="margin-left:8px">${st.is_payroll_final ? 'FINAL' : 'DRAFT OTOMATIS'}</span></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn btn-sm btn-outline" onclick="MyHRIS.openSettings()"><i class="fa-solid fa-sliders"></i> Ubah Skema</button>
          <button class="btn btn-sm ${st.is_payroll_final ? 'btn-clay' : 'btn-sage'}" onclick="MyHRIS.toggleFinalize()">${st.is_payroll_final ? 'Reset Final' : 'Finalisasi Slip'}</button>
        </div>
      </div>
      <div class="banner"><div><strong>Skema Auto-Calculate Aktif:</strong> Lembur PP 35/2021 (1.5x jam-1, 2x dst) • BPJS Cap Kes ${rp(st.bpjs_kes_cap)} / JP ${rp(st.bpjs_jp_cap)} • PPh 21 PMK 168/2023.</div></div>
      <div class="grid-3">
        <div class="stat-card"><div class="stat-val" style="color:var(--sage)">${rp(totalThp)}</div><div class="stat-label">Total THP Bersih</div></div>
        <div class="stat-card"><div class="stat-val" style="color:var(--chestnut)">${rp(totalOt)}</div><div class="stat-label">Total Lembur Approved</div></div>
        <div class="stat-card"><div class="stat-val" style="color:var(--caramel)">${rp(totalKpi)}</div><div class="stat-label">Total Insentif KPI</div></div>
      </div>
      ${rows.map((r) => `<div class="card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap">
          <div><strong>${esc(r.u.nama)}</strong><div class="card-sub">NIK ${esc(r.u.nik)} • ${esc(r.u.role)} • Hadir: ${r.hadir} hari</div></div>
          <div style="text-align:right"><div class="card-sub">THP Bersih</div><strong style="font-size:18px;color:var(--sage)">${rp(r.thp)}</strong></div>
        </div>
        <div class="grid-4" style="margin-top:12px;background:var(--oat);padding:12px;border-radius:16px">
          <div><div class="card-sub">Gaji + Tunj.</div><strong>${rp(r.r.gaji_pokok + r.r.tunjangan_tetap + r.tunjKom + r.tunjTrans)}</strong></div>
          <div><div class="card-sub">Lembur (${r.otHours}j)</div><strong style="color:var(--chestnut)">${rp(r.lembur)}</strong></div>
          <div><div class="card-sub">KPI (Grade ${r.kpi.grade})</div><strong style="color:var(--sage)">${rp(r.kpi.inc)}</strong></div>
          <div><div class="card-sub">BPJS + PPh21</div><strong style="color:var(--clay)">-${rp(r.totalPot)}</strong></div>
        </div>
      </div>`).join('')}`;
  };

  const renderLaporan = () => {
    const st = getSettings();
    const rows = getUsers().filter((u) => u.role !== 'Admin' && u.aktif).map((u) => calcPayrollRow(u, st));
    let tableHtml = '';
    if (ui.reportTab === 'Absensi') {
      tableHtml = `<table><thead><tr><th>Nama</th><th class="num">Hadir</th><th class="num">Terlambat</th><th class="num">Sakit</th><th class="num">Izin</th><th class="num">Alpha</th></tr></thead><tbody>
        ${rows.map((r) => `<tr><td>${esc(r.u.nama)}</td><td class="num">${r.hadir}</td><td class="num">${r.u.id === 8 ? 1 : 0}</td><td class="num">${r.u.id === 7 ? 1 : 0}</td><td class="num">0</td><td class="num">${Math.max(0, 20 - r.hadir - (r.u.id === 7 ? 1 : 0))}</td></tr>`).join('')}
      </tbody></table>`;
    } else if (ui.reportTab === 'BPJS') {
      tableHtml = `<table><thead><tr><th>Nama</th><th class="num">Basis</th><th class="num">Kes PT</th><th class="num">Kes Kar</th><th class="num">JHT PT</th><th class="num">JHT Kar</th><th class="num">JKK</th><th class="num">JKM</th><th class="num">JP PT</th><th class="num">JP Kar</th><th class="num">Total</th></tr></thead><tbody>
        ${rows.map((r) => `<tr><td>${esc(r.u.nama)}</td><td class="num">${rp(r.bpjs.basis)}</td><td class="num">${rp(r.bpjs.kes_pt)}</td><td class="num">${rp(r.bpjs.kes_kar)}</td><td class="num">${rp(r.bpjs.jht_pt)}</td><td class="num">${rp(r.bpjs.jht_kar)}</td><td class="num">${rp(r.bpjs.jkk)}</td><td class="num">${rp(r.bpjs.jkm)}</td><td class="num">${rp(r.bpjs.jp_pt)}</td><td class="num">${rp(r.bpjs.jp_kar)}</td><td class="num"><strong>${rp(r.bpjs.total_all)}</strong></td></tr>`).join('')}
        <tr class="total-row"><td>TOTAL</td><td colspan="9"></td><td class="num">${rp(rows.reduce((s, r) => s + r.bpjs.total_all, 0))}</td></tr>
      </tbody></table>`;
    } else if (ui.reportTab === 'Pajak') {
      tableHtml = `<table><thead><tr><th>Nama</th><th>PTKP</th><th class="num">Bruto Pajak</th><th>TER</th><th class="num">Tarif</th><th>Metode</th><th class="num">PPh 21</th></tr></thead><tbody>
        ${rows.map((r) => `<tr><td>${esc(r.u.nama)}</td><td>${esc(r.u.ptkp)}</td><td class="num">${rp(r.brutoPajak)}</td><td>${r.terCode}</td><td class="num">${r.terPct}%</td><td>TER Bulanan</td><td class="num" style="color:var(--clay);font-weight:800">${rp(r.pph21)}</td></tr>`).join('')}
        <tr class="total-row"><td>TOTAL</td><td></td><td class="num">${rp(rows.reduce((s, r) => s + r.brutoPajak, 0))}</td><td colspan="3"></td><td class="num" style="color:var(--clay)">${rp(rows.reduce((s, r) => s + r.pph21, 0))}</td></tr>
      </tbody></table>`;
    } else {
      tableHtml = `<table><thead><tr><th>Nama</th><th class="num">Hadir</th><th class="num">Lembur</th><th class="num">KPI</th><th class="num">Bruto</th><th class="num">Potongan</th><th class="num">THP Bersih</th></tr></thead><tbody>
        ${rows.map((r) => `<tr><td>${esc(r.u.nama)}</td><td class="num">${r.hadir}</td><td class="num">${rp(r.lembur)}</td><td class="num">${rp(r.kpi.inc)}</td><td class="num">${rp(r.bruto)}</td><td class="num" style="color:var(--clay)">-${rp(r.totalPot)}</td><td class="num" style="color:var(--sage);font-weight:800">${rp(r.thp)}</td></tr>`).join('')}
        <tr class="total-row"><td>TOTAL</td><td></td><td class="num">${rp(rows.reduce((s, r) => s + r.lembur, 0))}</td><td class="num">${rp(rows.reduce((s, r) => s + r.kpi.inc, 0))}</td><td class="num">${rp(rows.reduce((s, r) => s + r.bruto, 0))}</td><td class="num" style="color:var(--clay)">-${rp(rows.reduce((s, r) => s + r.totalPot, 0))}</td><td class="num" style="color:var(--sage)">${rp(rows.reduce((s, r) => s + r.thp, 0))}</td></tr>
      </tbody></table>`;
    }
    return `
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;align-items:center">
        <div style="display:flex;gap:6px;flex-wrap:wrap">${['Absensi','BPJS','Pajak','Payroll'].map((t) => `<button class="chip ${ui.reportTab === t ? 'active' : ''}" onclick="MyHRIS.setReportTab('${t}')">${t}</button>`).join('')}</div>
        <button class="btn btn-sage btn-sm" onclick="MyHRIS.exportReportCsv()"><i class="fa-solid fa-file-excel"></i> Export CSV</button>
      </div>
      <div class="card"><div class="table-wrap">${tableHtml}</div></div>`;
  };

  const renderMaster = () => {
    const depts = getDepartments();
    const holidays = getHolidays();
    const roles = getRoles();
    const users = getUsers();
    return `
    <div class="grid-2">
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><div class="card-title">Departemen / Divisi</div><button class="btn btn-sm btn-primary" onclick="MyHRIS.openAddDept()">+ Tambah</button></div>
        ${depts.map((d) => `<div class="list-row"><strong>${esc(d.name)}</strong><span class="badge b-info">${users.filter((u) => u.dept === d.name && u.role !== 'Admin').length} org</span></div>`).join('')}
      </div>
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><div class="card-title">Hari Libur Nasional</div><button class="btn btn-sm btn-primary" onclick="MyHRIS.openAddHoliday()">+ Tambah</button></div>
        ${holidays.map((h) => `<div class="list-row"><div><strong>${esc(h.name)}</strong><div class="card-sub">${esc(h.date)}</div></div><span class="badge b-neutral">Skip Cuti</span></div>`).join('')}
      </div>
    </div>
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px">
        <div><div class="card-title">Manajemen Role &amp; Hak Akses (RBAC)</div><div class="card-sub">Atur permission matrix dan gaji pokok per role.</div></div>
        <button class="btn btn-sm btn-primary" onclick="MyHRIS.openCreateRole()"><i class="fa-solid fa-shield-halved"></i> Buat Role</button>
      </div>
      ${roles.map((r) => `<div class="list-row"><div><strong>${esc(r.name)}</strong> <span class="badge b-info">${r.permissions.length} izin</span> ${r.is_system ? '<span class="badge b-warn">Bawaan</span>' : ''}<div class="card-sub">${esc(r.description || '-')} ${r.name !== 'Admin' ? `• Gaji Pokok: ${rp(r.gaji_pokok)}` : ''}</div></div><button class="btn btn-sm btn-outline" onclick="MyHRIS.openEditRole(${r.id})">Atur Izin</button></div>`).join('')}
    </div>
    <div class="card">
      <div class="card-title" style="margin-bottom:8px">Audit Trail</div>
      ${getAudit(10).map((a) => `<div class="list-row"><div><strong style="font-size:13px">${esc(a.summary)}</strong><div class="card-sub">${esc(a.actor)} (${esc(a.role)}) • ${esc(a.created_at)}</div></div><span class="badge b-neutral">${esc(a.entity)}</span></div>`).join('')}
    </div>`;
  };

  const renderAbsensi = () => {
    const inside = ui.geoMode === 'inside';
    const u = getSessionUser();
    const myAtt = getAttendance().filter((a) => a.user_id === u.id);
    return `
      <div class="grid-2">
        <div class="card">
          <div class="card-title" style="margin-bottom:10px">Lokasi Geofence Kantor</div>
          <div class="geo-map">
            <div class="map-pin" style="left:46%;top:48%"><div class="map-dot-office"><i class="fa-solid fa-building"></i></div><div class="map-label">Kantor MyHRIS (100 m)</div></div>
            <div class="map-pin" style="left:${inside ? '52%' : '76%'};top:${inside ? '42%' : '26%'}"><div class="map-dot-user"></div><div class="map-label">${inside ? 'Anda (24 m)' : 'Anda (1,4 km)'}</div></div>
          </div>
          <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
            <button class="chip ${inside ? 'sage active' : ''}" onclick="MyHRIS.setGeo('inside')">Dalam Radius</button>
            <button class="chip ${!inside ? 'active' : ''}" onclick="MyHRIS.setGeo('outside')">Luar Radius (WFH)</button>
          </div>
        </div>
        <div class="card">
          <div class="card-title">Status Absensi Hari Ini</div>
          <div class="banner ${inside ? 'banner-sage' : 'banner-warn'}" style="margin:14px 0">
            <div><strong>${inside ? 'Di Dalam Radius Kantor (24 m)' : 'Di Luar Radius Kantor (1,4 km)'}</strong><div style="font-size:12px;margin-top:2px">${inside ? 'Clock-In On-Site langsung disetujui otomatis.' : 'Wajib pilih foto selfie untuk approval atasan.'}</div></div>
          </div>
          ${!inside ? `
            <div class="field">
              <label>Foto Selfie Absensi</label>
              <input id="attPhotoInput" type="file" accept="image/*" capture="user" style="display:none" onchange="MyHRIS.handleAttPhoto(this)" />
              ${ui.attPhotoData
                ? `<div style="position:relative;border-radius:16px;overflow:hidden;border:1px solid var(--sand);background:var(--oat)">
                     <img src="${ui.attPhotoData}" alt="Preview selfie" style="width:100%;max-height:190px;object-fit:cover;display:block" />
                     <div style="display:flex;gap:6px;padding:8px;justify-content:flex-end;background:var(--ivory)">
                       <button type="button" class="btn btn-sm btn-outline" onclick="document.getElementById('attPhotoInput').click()"><i class="fa-solid fa-camera"></i> Ganti Foto</button>
                       <button type="button" class="btn btn-sm btn-danger-outline" onclick="MyHRIS.clearAttPhoto()">Hapus</button>
                     </div>
                   </div>`
                : `<button type="button" class="btn btn-outline" style="width:100%;justify-content:center;padding:18px;border-style:dashed;border-radius:16px" onclick="document.getElementById('attPhotoInput').click()"><i class="fa-solid fa-camera"></i> Ambil / Pilih Foto Selfie</button>`}
            </div>` : ''}
          <button class="btn ${inside ? 'btn-sage' : 'btn-caramel'}" style="width:100%;justify-content:center;padding:13px" onclick="MyHRIS.doClockIn()">
            <i class="fa-solid ${inside ? 'fa-fingerprint' : 'fa-camera'}"></i> ${inside ? 'Clock In (On-Site)' : 'Clock In + Selfie (WFH)'}
          </button>
          <div style="margin-top:14px">
            <div class="card-sub" style="font-weight:800;margin-bottom:6px">Riwayat Absensi Saya (${myAtt.length})</div>
            ${myAtt.slice(0, 4).map((a) => `<div class="list-row"><div><strong>${esc(a.tanggal)} • ${esc(a.masuk)}</strong><div class="card-sub">${esc(a.tipe)}</div></div><div style="display:flex;gap:6px;align-items:center">${a.photo_data ? `<button class="btn btn-sm btn-outline" onclick="MyHRIS.previewSelfie(${a.id})"><i class="fa-solid fa-image"></i></button>` : ''}<span class="badge ${a.status === 'Approved' ? 'b-success' : a.status === 'Rejected' ? 'b-danger' : 'b-warn'}">${esc(a.status)}</span></div></div>`).join('') || '<div class="card-sub">Belum ada absensi tercatat.</div>'}
          </div>
        </div>
      </div>`;
  };

  const renderPengajuan = () => {
    const u = getSessionUser();
    const approvers = getUsers().filter((x) => x.aktif && x.id !== u.id && x.role !== 'Admin' && (x.role === 'Manager' || x.role === 'Direktur' || getRoleDef(x.role).permissions.includes('approvals.view')));
    if (approvers.length && !approvers.some((a) => a.id === ui.reqApproverId)) ui.reqApproverId = approvers[0].id;
    const myReqs = getRequests().filter((q) => q.user_id === u.id);
    return `
      <div class="grid-2">
        <div class="card">
          <div class="banner" style="margin-bottom:12px"><span><strong>Sisa Cuti Tahunan:</strong> ${u.sisa_cuti} hari</span><span class="badge b-info">4 Tipe Core</span></div>
          <div class="field"><label>Jenis Pengajuan</label><div style="display:flex;gap:6px;flex-wrap:wrap">
            ${[['Cuti','Cuti'],['Izin Sakit','Sakit'],['Izin Biasa','Izin'],['Lembur','Lembur']].map(([k,l]) => `<button class="chip ${ui.reqType === k ? 'active' : ''}" onclick="MyHRIS.setReqType('${k}')">${l}</button>`).join('')}
          </div></div>
          ${ui.reqType === 'Cuti' ? `<div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap">
            <button class="chip ${ui.cutiSub === 'Tahunan' ? 'sage active' : ''}" onclick="MyHRIS.setCutiSub('Tahunan')">Tahunan (Potong Kuota)</button>
            <button class="chip ${ui.cutiSub === 'Khusus' ? 'sage active' : ''}" onclick="MyHRIS.setCutiSub('Khusus')">Khusus (Bebas Kuota)</button>
          </div>` : ''}
          <div class="banner banner-warn" style="margin-bottom:12px;font-size:11.5px">WFH / Kerja Luar Kantor diajukan melalui menu <strong>Absensi</strong> (di luar radius dengan foto selfie).</div>
          <div class="field"><label>Kirim Approval Ke</label><div style="display:flex;gap:6px;flex-wrap:wrap">
            ${approvers.map((ap) => `<button class="chip ${ui.reqApproverId === ap.id ? 'sage active' : ''}" onclick="MyHRIS.setApprover(${ap.id})">${esc(ap.nama)} (${esc(ap.role)})</button>`).join('')}
          </div></div>
          <div class="grid-2" style="gap:8px">
            <div class="field"><label>Tanggal Mulai</label><input type="date" class="input" value="${esc(ui.reqStart)}" onchange="MyHRIS.ui.reqStart=this.value" /></div>
            <div class="field"><label>Tanggal Selesai</label><input type="date" class="input" value="${esc(ui.reqEnd)}" onchange="MyHRIS.ui.reqEnd=this.value" /></div>
          </div>
          ${ui.reqType === 'Lembur' ? `<div class="grid-2" style="gap:8px"><div class="field"><label>Jam Mulai</label><input type="time" class="input" value="${esc(ui.reqJamMulai)}" onchange="MyHRIS.ui.reqJamMulai=this.value" /></div><div class="field"><label>Jam Selesai</label><input type="time" class="input" value="${esc(ui.reqJamSelesai)}" onchange="MyHRIS.ui.reqJamSelesai=this.value" /></div></div>` : ''}
          <div class="field"><label>Keterangan</label><textarea class="input" rows="2" placeholder="Tulis alasan pengajuan..." oninput="MyHRIS.ui.reqNote=this.value">${esc(ui.reqNote)}</textarea></div>
          <div class="field">
            <label>Lampiran Foto / Surat (Opsional)</label>
            <input id="reqPhotoInput" type="file" accept="image/*" style="display:none" onchange="MyHRIS.handleReqPhoto(this)" />
            ${ui.reqPhotoData
              ? `<div style="position:relative;border-radius:14px;overflow:hidden;border:1px solid var(--sand);background:var(--oat)">
                   <img src="${ui.reqPhotoData}" alt="Lampiran" style="width:100%;max-height:150px;object-fit:contain;display:block;background:#fff" />
                   <div style="display:flex;gap:6px;padding:7px;justify-content:flex-end;background:var(--ivory)">
                     <button type="button" class="btn btn-sm btn-outline" onclick="document.getElementById('reqPhotoInput').click()">Ganti</button>
                     <button type="button" class="btn btn-sm btn-danger-outline" onclick="MyHRIS.clearReqPhoto()">Hapus</button>
                   </div>
                 </div>`
              : `<button type="button" class="btn btn-outline btn-sm" style="width:fit-content" onclick="document.getElementById('reqPhotoInput').click()"><i class="fa-solid fa-paperclip"></i> Upload Foto / Surat Dokter</button>`}
          </div>
          <button class="btn btn-primary" style="width:100%;justify-content:center" onclick="MyHRIS.submitReq()"><i class="fa-solid fa-paper-plane"></i> Kirim Pengajuan</button>
        </div>
        <div class="card">
          <div class="card-title" style="margin-bottom:8px">Riwayat Pengajuan Saya</div>
          ${myReqs.map((q) => `<div class="list-row">
            <div><strong>${esc(q.tipe)}</strong><div class="card-sub">${esc(q.start_date)} • ${esc(q.ket)} • Approver: ${esc(getUser(q.atasan_id)?.nama || 'Admin')}</div></div>
            <div style="display:flex;gap:6px;align-items:center">
              ${q.photo_data ? `<button class="btn btn-sm btn-outline" onclick="MyHRIS.previewReqPhoto(${q.id})"><i class="fa-solid fa-image"></i></button>` : ''}
              <span class="badge ${q.status === 'Approved' ? 'b-success' : q.status === 'Rejected' ? 'b-danger' : 'b-warn'}">${esc(q.status)}</span>
              ${q.status === 'Pending' ? `<button class="btn btn-sm btn-danger-outline" onclick="MyHRIS.cancelReq(${q.id})">Batal</button>` : ''}
            </div>
          </div>`).join('') || '<div class="card-sub">Belum ada pengajuan.</div>'}
        </div>
      </div>`;
  };

  const renderSlip = () => {
    const u = getSessionUser(), st = getSettings(), k = calcKpi(u, st), pr = calcPayrollRow(u, st);
    return `<div class="grid-2">
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center"><div><div class="card-title">KPI &amp; Insentif Kinerja</div><div class="card-sub">Otomatis terhubung ke Payroll</div></div><span class="badge b-success">Grade ${k.grade}</span></div>
        <div style="display:flex;justify-content:space-between;background:var(--oat);padding:14px;border-radius:18px;margin:14px 0">
          <div><div class="card-sub">Total Skor</div><strong style="font-size:24px;color:var(--chestnut)">${k.total} / 100</strong></div>
          <div style="text-align:right"><div class="card-sub">Insentif (${k.pct}%)</div><strong style="font-size:19px;color:var(--sage)">${rp(k.inc)}</strong></div>
        </div>
        ${[['Kehadiran (25%)', k.att, 'var(--sage)'], ['Produktivitas (35%)', k.prod, 'var(--caramel)'], ['Kualitas (25%)', k.qual, 'var(--chestnut)'], ['Teamwork (15%)', k.team, 'var(--amber)']].map(([l, v, c]) => `<div style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-bottom:4px"><span>${l}</span><span>${v}</span></div><div class="bar-track"><div class="bar-fill" style="width:${v}%;background:${c}"></div></div></div>`).join('')}
      </div>
      <div class="card">
        <div class="card-title">Slip Gaji Digital (12 / 2026)</div>
        <div style="background:var(--espresso);color:#fff;padding:18px;border-radius:20px;margin:14px 0">
          <div style="font-size:11.5px;color:#C8B29F">Take Home Pay</div>
          <div style="font-size:26px;font-weight:900;color:var(--gold);margin-top:4px">${rp(pr.thp)}</div>
          <div style="font-size:12px;color:#E6D6C6;margin-top:4px">Hadir ${pr.hadir} hari • Lembur ${pr.otHours} jam (${rp(pr.lembur)})</div>
        </div>
        <div class="list-row"><span>Gaji Pokok + Tunj. Tetap</span><strong style="color:var(--sage)">+${rp(pr.r.gaji_pokok + pr.r.tunjangan_tetap)}</strong></div>
        <div class="list-row"><span>Tunj. Komunikasi &amp; Transport</span><strong style="color:var(--sage)">+${rp(pr.tunjKom + pr.tunjTrans)}</strong></div>
        <div class="list-row"><span>Lembur &amp; Insentif KPI</span><strong style="color:var(--sage)">+${rp(pr.lembur + pr.kpi.inc)}</strong></div>
        <div class="list-row"><span>Potongan BPJS &amp; PPh 21</span><strong style="color:var(--clay)">-${rp(pr.totalPot)}</strong></div>
      </div>
    </div>`;
  };

  const renderAkun = () => {
    const u = getSessionUser();
    return `<div class="hero-card">
      <div style="display:flex;align-items:center;gap:16px">
        <div class="avatar" style="width:62px;height:62px;font-size:26px">${esc(u.nama[0])}</div>
        <div><div class="hero-title" style="font-size:21px">${esc(u.nama)}</div><div class="hero-sub">${esc(u.role)} • ${esc(u.dept)} • NIK ${esc(u.nik)}</div></div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-outline" style="color:#fff;border-color:rgba(255,255,255,0.28)" onclick="MyHRIS.openChangePass()"><i class="fa-solid fa-key"></i> Ganti Password</button>
        <button class="btn btn-caramel" onclick="MyHRIS.logout()"><i class="fa-solid fa-right-from-bracket"></i> Keluar</button>
      </div>
    </div>
    <div class="card">
      <div class="list-row"><span>Email Login</span><strong>${esc(u.email)}</strong></div>
      <div class="list-row"><span>PTKP / Jaminan Pensiun</span><strong>${esc(u.ptkp)} • JP: ${esc(u.status_jp)}</strong></div>
      <div class="list-row"><span>Rekening Payroll</span><strong>${u.bank && u.bank !== '-' ? `${esc(u.bank)} • ${esc(u.rek)}` : 'Belum diatur'}</strong></div>
      <div class="list-row"><span>Hak Akses Aktif</span><div style="display:flex;gap:5px;flex-wrap:wrap">${getRoleDef(u.role).permissions.map((p) => `<span class="badge b-info">${esc(p)}</span>`).join('')}</div></div>
    </div>`;
  };

  const renderContent = () => {
    switch (ui.activeTab) {
      case 'dashboard': return renderAdminDashboard();
      case 'home': return renderEmployeeHome();
      case 'karyawan': return renderKaryawan();
      case 'approval': return renderApproval();
      case 'kpi': return renderKpi();
      case 'payroll': return renderPayroll();
      case 'laporan': return renderLaporan();
      case 'master': return renderMaster();
      case 'absensi': return renderAbsensi();
      case 'pengajuan': return renderPengajuan();
      case 'slip': return renderSlip();
      case 'akun': return renderAkun();
      default: return isAdminShell() ? renderAdminDashboard() : renderEmployeeHome();
    }
  };

  const render = () => {
    const u = getSessionUser();
    if (!u) return renderLogin();

    const nav = getNavItems(u);
    if (!nav.some((n) => n.key === ui.activeTab)) ui.activeTab = nav[0].key;
    const activeItem = nav.find((n) => n.key === ui.activeTab) || nav[0];
    const unread = getNotifications().filter((n) => n.is_read === 0).length;

    document.getElementById('root').innerHTML = `
      <div class="app-shell">
        <aside class="sidebar">
          <div class="brand">
            <div class="brand-badge">${LOGO_SVG}</div>
            <div><div class="brand-title">MyHRIS</div><div class="brand-sub">Workspace &amp; Payroll</div></div>
          </div>
          <div class="user-pill">
            <div class="avatar">${esc(u.nama[0])}</div>
            <div style="min-width:0"><div class="user-name">${esc(u.nama)}</div><div class="user-role">${esc(u.role)} • ${esc(u.dept)}</div></div>
          </div>
          <nav class="nav-list">
            ${nav.map((n) => `<button class="nav-btn ${ui.activeTab === n.key ? 'active' : ''}" onclick="MyHRIS.go('${n.key}')"><i class="fa-solid ${n.icon}" style="width:18px;text-align:center"></i><span>${n.label}</span>${n.badge ? `<span class="nav-badge">${n.badge}</span>` : ''}</button>`).join('')}
          </nav>
          <button class="logout-btn" onclick="MyHRIS.logout()"><i class="fa-solid fa-right-from-bracket"></i> Keluar</button>
          <a class="back-link" href="/"><i class="fa-solid fa-arrow-left"></i> Portofolio</a>
        </aside>
        <main class="main">
          <header class="topbar">
            <h1 class="page-title">${activeItem.label}</h1>
            <button class="icon-btn" onclick="MyHRIS.openNotifs()" aria-label="Notifikasi"><i class="fa-regular fa-bell"></i>${unread ? `<span class="bell-dot">${unread}</span>` : ''}</button>
            <button class="btn btn-sm btn-outline" onclick="MyHRIS.logout()"><i class="fa-solid fa-right-from-bracket"></i> Keluar</button>
          </header>
          ${renderContent()}
        </main>
        <nav class="mobile-nav">
          ${nav.slice(0, 5).map((n) => `<button class="mnav-btn ${ui.activeTab === n.key ? 'active' : ''}" onclick="MyHRIS.go('${n.key}')"><i class="fa-solid ${n.icon}"></i><span>${n.label.split(' ')[0]}</span></button>`).join('')}
        </nav>
      </div>`;
  };

  const compressImage = (file, maxW = 540, quality = 0.72) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid.'));
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  /* ---------------- ACTIONS ---------------- */
  window.MyHRIS = {
    ui, closeModal, toast,
    go(tab) { ui.activeTab = tab; render(); },
    toggleShowPass() {
      const idEl = document.getElementById('loginId');
      const pwEl = document.getElementById('loginPass');
      if (idEl) ui.loginId = idEl.value;
      if (pwEl) ui.loginPass = pwEl.value;
      ui.showPass = !ui.showPass;
      renderLogin();
    },
    fillAccount(nik, pass) {
      ui.loginId = nik;
      ui.loginPass = pass;
      ui.loginError = '';
      renderLogin();
    },
    async handleLogin(e) {
      e.preventDefault();
      const rawId = document.getElementById('loginId').value.trim();
      const rawPass = document.getElementById('loginPass').value;
      ui.loginId = rawId;
      ui.loginPass = rawPass;

      const uRow = DB.queryOne(
        'SELECT * FROM users WHERE LOWER(email) = LOWER(?) OR UPPER(nik) = UPPER(?)',
        [rawId, rawId]
      );
      if (!uRow) {
        ui.loginError = 'NIK atau email tidak terdaftar.';
        return renderLogin();
      }
      if (uRow.aktif !== 1) {
        ui.loginError = 'Akun ini telah dinonaktifkan. Hubungi Admin HRIS.';
        return renderLogin();
      }
      const hashed = await DB.hashPassword(rawPass);
      if (uRow.password_hash !== hashed) {
        ui.loginError = 'Password salah.';
        return renderLogin();
      }

      ui.loginError = '';
      saveSession(uRow);
      addAudit('auth', `Login berhasil (${uRow.nik})`, { nama: uRow.nama, role: uRow.role });
      ui.activeTab = isAdminShell(getSessionUser()) ? 'dashboard' : 'home';
      toast(`Selamat datang, ${uRow.nama}!`, 'success');
      render();
    },
    logout() {
      const u = getSessionUser();
      if (u) addAudit('auth', `Logout (${u.nik})`, u);
      clearSession();
      ui.loginError = '';
      renderLogin();
    },
    openChangePass() {
      openModal({
        title: 'Ganti Password',
        body: `<div class="field"><label>Password Lama</label><input id="pwOld" type="password" class="input" /></div>
               <div class="field"><label>Password Baru (min. 6 karakter)</label><input id="pwNew" type="password" class="input" /></div>`,
        foot: `<button class="btn btn-outline" onclick="MyHRIS.closeModal()">Batal</button><button class="btn btn-primary" onclick="MyHRIS.saveChangePass()">Simpan</button>`,
      });
    },
    async saveChangePass() {
      const u = getSessionUser();
      const oldPw = document.getElementById('pwOld').value;
      const newPw = document.getElementById('pwNew').value;
      if (newPw.length < 6) return toast('Password baru minimal 6 karakter.', 'error');
      const row = DB.queryOne('SELECT password_hash FROM users WHERE id = ?', [u.id]);
      if ((await DB.hashPassword(oldPw)) !== row.password_hash) return toast('Password lama tidak sesuai.', 'error');
      DB.run('UPDATE users SET password_hash = ? WHERE id = ?', [await DB.hashPassword(newPw), u.id]);
      addAudit('auth', `Ubah password akun ${u.nik}`);
      closeModal();
      toast('Password berhasil diperbarui!', 'success');
    },
    exportReportCsv() {
      const st = getSettings();
      const rows = getUsers().filter((u) => u.role !== 'Admin' && u.aktif).map((u) => calcPayrollRow(u, st));
      let lines = [];
      if (ui.reportTab === 'Absensi') {
        lines = [['Nama', 'Hadir', 'Terlambat', 'Sakit', 'Izin', 'Alpha'], ...rows.map((r) => [r.u.nama, r.hadir, r.u.id === 8 ? 1 : 0, r.u.id === 7 ? 1 : 0, 0, Math.max(0, 20 - r.hadir - (r.u.id === 7 ? 1 : 0))])];
      } else if (ui.reportTab === 'BPJS') {
        lines = [['Nama', 'Basis', 'Kes PT', 'Kes Kar', 'JHT PT', 'JHT Kar', 'JKK', 'JKM', 'JP PT', 'JP Kar', 'Total'], ...rows.map((r) => [r.u.nama, r.bpjs.basis, r.bpjs.kes_pt, r.bpjs.kes_kar, r.bpjs.jht_pt, r.bpjs.jht_kar, r.bpjs.jkk, r.bpjs.jkm, r.bpjs.jp_pt, r.bpjs.jp_kar, r.bpjs.total_all])];
      } else if (ui.reportTab === 'Pajak') {
        lines = [['Nama', 'PTKP', 'Bruto Pajak', 'TER', 'Tarif %', 'PPh 21'], ...rows.map((r) => [r.u.nama, r.u.ptkp, r.brutoPajak, r.terCode, r.terPct, r.pph21])];
      } else {
        lines = [['Nama', 'Hadir', 'Lembur', 'KPI', 'Bruto', 'Potongan', 'THP Bersih'], ...rows.map((r) => [r.u.nama, r.hadir, r.lembur, r.kpi.inc, r.bruto, r.totalPot, r.thp])];
      }
      const csv = lines.map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Laporan_${ui.reportTab}_MyHRIS.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast(`Laporan ${ui.reportTab} berhasil diunduh.`, 'success');
    },
    setSearch(v) { ui.empSearch = v; render(); },
    setEmpFilter(k, v) { if (k === 'role') ui.empRoleFilter = v; else ui.empDeptFilter = v; render(); },
    setReportTab(t) { ui.reportTab = t; render(); },
    setGeo(m) { ui.geoMode = m; render(); },
    setReqType(t) { ui.reqType = t; render(); },
    setCutiSub(s) { ui.cutiSub = s; render(); },
    setApprover(id) { ui.reqApproverId = id; render(); },
    toggleActive(id) {
      const u = getUser(id); if (!u) return;
      const next = u.aktif ? 0 : 1;
      DB.run('UPDATE users SET aktif = ? WHERE id = ?', [next, id]);
      addAudit('user', `${next ? 'Aktifkan' : 'Nonaktifkan'} ${u.nama}`);
      toast(`${u.nama} ditandai ${next ? 'Aktif' : 'Nonaktif'}.`, 'success'); render();
    },
    async handleAttPhoto(input) {
      const file = input.files && input.files[0];
      if (!file) return;
      try {
        ui.attPhotoData = await compressImage(file, 520, 0.7);
        render();
      } catch (err) {
        toast(err.message, 'error');
      }
    },
    clearAttPhoto() { ui.attPhotoData = ''; render(); },
    async handleReqPhoto(input) {
      const file = input.files && input.files[0];
      if (!file) return;
      try {
        ui.reqPhotoData = await compressImage(file, 640, 0.75);
        render();
      } catch (err) {
        toast(err.message, 'error');
      }
    },
    clearReqPhoto() { ui.reqPhotoData = ''; render(); },
    doClockIn() {
      const u = getSessionUser(), inside = ui.geoMode === 'inside';
      if (!inside && !ui.attPhotoData) {
        return toast('Ambil atau pilih foto selfie terlebih dahulu.', 'error');
      }
      const nowTime = new Date().toTimeString().slice(0, 5);
      DB.run(
        'INSERT INTO attendances (user_id, tanggal, masuk, pulang, tipe, status, note, photo_data) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [u.id, todayIso(), nowTime, '-', inside ? 'On-Site' : 'Work From Home', inside ? 'Approved' : 'Pending', inside ? 'Dalam radius kantor (24 m)' : 'Luar radius (1,4 km) — Selfie', inside ? '' : ui.attPhotoData]
      );
      ui.attPhotoData = '';
      if (inside) DB.run('UPDATE users SET hadir_bulan = hadir_bulan + 1 WHERE id = ?', [u.id]);
      else addNotif('Absensi Selfie Baru', `${u.nama} absen Work From Home (menunggu approval).`, 'approval');
      addAudit('attendance', `${u.nama} Clock In (${inside ? 'On-Site' : 'WFH + Selfie'})`);
      toast(inside ? 'Clock In On-Site berhasil!' : 'Clock In WFH terkirim ke atasan.', 'success'); render();
    },
    submitReq() {
      const u = getSessionUser();
      if (!ui.reqNote.trim()) return toast('Keterangan wajib diisi.', 'error');
      const finalType = ui.reqType === 'Cuti' && ui.cutiSub === 'Khusus' ? 'Cuti Khusus' : ui.reqType;
      let hrs = 0;
      if (finalType === 'Lembur') {
        const [h1, m1] = ui.reqJamMulai.split(':').map(Number);
        const [h2, m2] = ui.reqJamSelesai.split(':').map(Number);
        hrs = Math.max(0.5, Number((((h2 * 60 + m2) - (h1 * 60 + m1)) / 60).toFixed(1)));
      }
      if (finalType === 'Cuti') {
        if (u.sisa_cuti < 1) return toast('Sisa cuti tidak cukup.', 'error');
        DB.run('UPDATE users SET sisa_cuti = MAX(0, sisa_cuti - 1) WHERE id = ?', [u.id]);
      }
      const ap = getUser(ui.reqApproverId);
      DB.run(
        'INSERT INTO requests (user_id, atasan_id, tipe, start_date, end_date, hours, ket, status, reason, photo_data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [u.id, ui.reqApproverId, finalType, ui.reqStart, ui.reqEnd, hrs, ui.reqNote.trim(), 'Pending', '', ui.reqPhotoData]
      );
      addNotif(`Pengajuan Baru: ${finalType}`, `${u.nama} mengirim ke ${ap?.nama || 'Admin'}.`, 'approval');
      addAudit('pengajuan', `${u.nama} mengajukan ${finalType} ke ${ap?.nama || 'Admin'}`);
      ui.reqNote = ''; ui.reqPhotoData = ''; toast('Pengajuan terkirim ke approver!', 'success'); render();
    },
    cancelReq(id) {
      const q = DB.queryOne('SELECT * FROM requests WHERE id = ?', [id]);
      if (!q || q.status !== 'Pending') return;
      if (q.tipe === 'Cuti') DB.run('UPDATE users SET sisa_cuti = sisa_cuti + 1 WHERE id = ?', [q.user_id]);
      DB.run('DELETE FROM requests WHERE id = ?', [id]);
      addAudit('pengajuan', `Batalkan ${q.tipe} #${id}`);
      toast('Pengajuan dibatalkan.', 'success'); render();
    },
    approveReq(id) {
      const q = DB.queryOne('SELECT * FROM requests WHERE id = ?', [id]); if (!q) return;
      DB.run("UPDATE requests SET status = 'Approved' WHERE id = ?", [id]);
      addAudit('pengajuan', `Setujui ${q.tipe} dari ${getUser(q.user_id)?.nama || '-'}`);
      toast('Pengajuan disetujui!', 'success'); render();
    },
    rejectReq(id) {
      const q = DB.queryOne('SELECT * FROM requests WHERE id = ?', [id]); if (!q) return;
      DB.run("UPDATE requests SET status = 'Rejected' WHERE id = ?", [id]);
      if (q.tipe === 'Cuti') DB.run('UPDATE users SET sisa_cuti = sisa_cuti + 1 WHERE id = ?', [q.user_id]);
      addAudit('pengajuan', `Tolak ${q.tipe} dari ${getUser(q.user_id)?.nama || '-'}`);
      toast('Pengajuan ditolak.'); render();
    },
    approveAtt(id) {
      const a = DB.queryOne('SELECT * FROM attendances WHERE id = ?', [id]); if (!a) return;
      DB.run("UPDATE attendances SET status = 'Approved' WHERE id = ?", [id]);
      DB.run('UPDATE users SET hadir_bulan = hadir_bulan + 1 WHERE id = ?', [a.user_id]);
      addAudit('attendance', `Setujui absensi ${a.tipe} ${getUser(a.user_id)?.nama || '-'}`);
      toast('Absensi disetujui!', 'success'); render();
    },
    rejectAtt(id) {
      const a = DB.queryOne('SELECT * FROM attendances WHERE id = ?', [id]); if (!a) return;
      DB.run("UPDATE attendances SET status = 'Rejected' WHERE id = ?", [id]);
      addAudit('attendance', `Tolak absensi ${a.tipe} ${getUser(a.user_id)?.nama || '-'}`);
      toast('Absensi ditolak.'); render();
    },
    previewSelfie(id) {
      const a = DB.queryOne('SELECT * FROM attendances WHERE id = ?', [id]); if (!a) return;
      const emp = getUser(a.user_id);
      const body = a.photo_data
        ? `<div style="border-radius:18px;overflow:hidden;border:1px solid var(--sand);background:#1b120d"><img src="${a.photo_data}" alt="Selfie ${esc(emp?.nama || '')}" style="width:100%;max-height:360px;object-fit:contain;display:block" /></div><div class="card-sub" style="margin-top:10px">${esc(a.note)}</div>`
        : `<div style="background:var(--oat);border:1px solid var(--sand);border-radius:18px;padding:34px;text-align:center"><i class="fa-regular fa-image" style="font-size:48px;color:var(--subtle)"></i><div style="margin-top:10px;font-weight:800">Tidak ada foto selfie terlampir.</div><div class="card-sub">${esc(a.note)}</div></div>`;
      openModal({
        title: `Foto Verifikasi — ${emp?.nama || 'Karyawan'}`,
        sub: `${a.tipe} • ${a.tanggal} pukul ${a.masuk} WIB`,
        body,
        foot: `<button class="btn btn-primary" onclick="MyHRIS.closeModal()">Tutup</button>`,
      });
    },
    previewReqPhoto(id) {
      const q = DB.queryOne('SELECT * FROM requests WHERE id = ?', [id]); if (!q) return;
      const emp = getUser(q.user_id);
      const body = q.photo_data
        ? `<div style="border-radius:18px;overflow:hidden;border:1px solid var(--sand);background:#fff"><img src="${q.photo_data}" alt="Lampiran ${esc(q.tipe)}" style="width:100%;max-height:380px;object-fit:contain;display:block" /></div><div class="card-sub" style="margin-top:10px">${esc(q.ket)}</div>`
        : `<div style="background:var(--oat);border:1px solid var(--sand);border-radius:18px;padding:34px;text-align:center"><div class="card-sub">Tidak ada lampiran.</div></div>`;
      openModal({
        title: `Lampiran ${q.tipe} — ${emp?.nama || 'Karyawan'}`,
        sub: `${q.start_date}${q.end_date !== q.start_date ? ' s/d ' + q.end_date : ''}`,
        body,
        foot: `<button class="btn btn-primary" onclick="MyHRIS.closeModal()">Tutup</button>`,
      });
    },
    openEvalKpi(uid) {
      const u = getUser(uid), k = getKpiRaw(uid);
      openModal({
        title: `Evaluasi KPI — ${u.nama}`,
        sub: `Kehadiran Otomatis (25%): ${k.att} / 100`,
        body: `<div class="field"><label>Produktivitas (35%)</label><input id="kp" type="number" class="input" value="${k.prod}" /></div>
               <div class="field"><label>Kualitas (25%)</label><input id="kq" type="number" class="input" value="${k.qual}" /></div>
               <div class="field"><label>Teamwork (15%)</label><input id="kt" type="number" class="input" value="${k.team}" /></div>`,
        foot: `<button class="btn btn-outline" onclick="MyHRIS.closeModal()">Batal</button><button class="btn btn-primary" onclick="MyHRIS.saveKpi(${uid})">Simpan KPI</button>`,
      });
    },
    saveKpi(uid) {
      const cur = getKpiRaw(uid);
      DB.run(
        'INSERT OR REPLACE INTO kpi_evaluations (user_id, att, prod, qual, team, notes) VALUES (?, ?, ?, ?, ?, ?)',
        [uid, cur.att, Number(document.getElementById('kp').value) || 0, Number(document.getElementById('kq').value) || 0, Number(document.getElementById('kt').value) || 0, cur.notes || '']
      );
      addAudit('kpi', `Perbarui nilai KPI ${getUser(uid)?.nama || '-'}`); closeModal();
      toast('Nilai KPI diperbarui!', 'success'); render();
    },
    toggleFinalize() {
      const next = !getSettings().is_payroll_final;
      setSetting('is_payroll_final', next ? '1' : '0');
      addAudit('payroll', next ? 'Finalisasi payroll periode 12/2026' : 'Reset status final payroll');
      toast(next ? 'Payroll difinalisasi!' : 'Status final di-reset.', 'success'); render();
    },
    openSettings() {
      const st = getSettings();
      openModal({
        title: 'Ubah Skema Auto-Calculate',
        body: `<div class="field"><label>Transport / Hari (Rp)</label><input id="stTrans" type="number" class="input" value="${st.transport_per_day}" /></div>
               <div class="field"><label>Tunj. Komunikasi (Rp)</label><input id="stKom" type="number" class="input" value="${st.comm_allowance}" /></div>
               <div class="field"><label>Insentif KPI Grade A (%)</label><input id="stKA" type="number" class="input" value="${st.kpi_a}" /></div>`,
        foot: `<button class="btn btn-outline" onclick="MyHRIS.closeModal()">Batal</button><button class="btn btn-primary" onclick="MyHRIS.saveSettings()">Simpan</button>`,
      });
    },
    saveSettings() {
      setSetting('transport_per_day', Number(document.getElementById('stTrans').value) || 0);
      setSetting('comm_allowance', Number(document.getElementById('stKom').value) || 0);
      setSetting('kpi_a', Number(document.getElementById('stKA').value) || 0);
      addAudit('payroll', 'Perbarui rumus otomatis payroll'); closeModal();
      toast('Skema payroll diperbarui!', 'success'); render();
    },
    openAddEmp() {
      openModal({
        title: 'Tambah Karyawan Baru',
        sub: 'Password default: password123',
        body: `<div class="field"><label>Nama Lengkap</label><input id="eNama" class="input" placeholder="Contoh: Nadia Putri" /></div>
               <div class="field"><label>NIK</label><input id="eNik" class="input" placeholder="OFF-04" /></div>
               <div class="field"><label>Role</label><select id="eRole" class="input">${getRoles().filter((r) => r.name !== 'Admin').map((r) => `<option>${esc(r.name)}</option>`).join('')}</select></div>
               <div class="field"><label>Departemen</label><select id="eDept" class="input">${getDepartments().map((d) => `<option>${esc(d.name)}</option>`).join('')}</select></div>`,
        foot: `<button class="btn btn-outline" onclick="MyHRIS.closeModal()">Batal</button><button class="btn btn-sage" onclick="MyHRIS.saveEmp()">Simpan</button>`,
      });
    },
    async saveEmp() {
      const nama = document.getElementById('eNama').value.trim();
      const nik = document.getElementById('eNik').value.trim().toUpperCase();
      if (!nama || !nik) return toast('Nama & NIK wajib diisi.', 'error');
      try {
        const pwHash = await DB.hashPassword('password123');
        DB.run(
          'INSERT INTO users (nik, nama, email, password_hash, role, dept, atasan_id, sisa_cuti, status_jp, ptkp, bank, rek, aktif, kontrak, hadir_bulan) VALUES (?, ?, ?, ?, ?, ?, ?, 12, ?, ?, ?, ?, 1, NULL, 18)',
          [nik, nama, `${nik.toLowerCase()}@myhris.id`, pwHash, document.getElementById('eRole').value, document.getElementById('eDept').value, 6, 'Tidak', 'TK/0', '-', '-']
        );
        addAudit('user', `Tambah karyawan ${nama} (${nik})`);
        closeModal();
        toast(`${nama} berhasil ditambahkan!`, 'success'); render();
      } catch (err) {
        toast(`Gagal menambah: ${err.message}`, 'error');
      }
    },
    openBulkParent() {
      const eligible = getUsers().filter((u) => u.aktif && u.role !== 'Admin' && (u.role === 'Manager' || u.role === 'Direktur' || getRoleDef(u.role).permissions.includes('approvals.view')));
      openModal({
        title: 'Atur 1 Parent Atasan',
        sub: 'Admin & Officer tidak dapat ditargetkan sebagai parent.',
        body: eligible.map((u) => `<div class="list-row"><div><strong>${esc(u.nama)}</strong><div class="card-sub">${esc(u.role)} • ${esc(u.dept)}</div></div><button class="btn btn-sm btn-primary" onclick="MyHRIS.applyBulkParent(${u.id})">Pilih</button></div>`).join(''),
      });
    },
    applyBulkParent(aid) {
      DB.run("UPDATE users SET atasan_id = ? WHERE role != 'Admin' AND role != 'Direktur' AND id != ?", [aid, aid]);
      addAudit('user', `Atur 1 parent approver ke ${getUser(aid)?.nama || '-'}`); closeModal();
      toast(`Karyawan diarahkan ke ${getUser(aid)?.nama || '-'}.`, 'success'); render();
    },
    openAddDept() {
      openModal({
        title: 'Tambah Departemen',
        body: `<div class="field"><label>Nama Departemen</label><input id="dName" class="input" placeholder="Marketing" /></div>`,
        foot: `<button class="btn btn-outline" onclick="MyHRIS.closeModal()">Batal</button><button class="btn btn-primary" onclick="MyHRIS.saveDept()">Simpan</button>`,
      });
    },
    saveDept() {
      const n = document.getElementById('dName').value.trim(); if (!n) return;
      try {
        DB.run('INSERT INTO departments (name) VALUES (?)', [n]);
        addAudit('department', `Tambah departemen ${n}`);
        closeModal(); toast('Departemen ditambahkan!', 'success'); render();
      } catch (err) {
        toast(`Departemen sudah ada.`, 'error');
      }
    },
    openAddHoliday() {
      openModal({
        title: 'Tambah Hari Libur Nasional',
        body: `<div class="field"><label>Tanggal</label><input id="hDate" type="date" class="input" value="2027-01-01" /></div><div class="field"><label>Nama Hari Libur</label><input id="hName" class="input" placeholder="Tahun Baru Masehi" /></div>`,
        foot: `<button class="btn btn-outline" onclick="MyHRIS.closeModal()">Batal</button><button class="btn btn-primary" onclick="MyHRIS.saveHoliday()">Simpan</button>`,
      });
    },
    saveHoliday() {
      const d = document.getElementById('hDate').value, n = document.getElementById('hName').value.trim(); if (!d || !n) return;
      DB.run('INSERT INTO national_holidays (date, name) VALUES (?, ?)', [d, n]);
      addAudit('holiday', `Tambah libur ${n} (${d})`);
      closeModal(); toast('Hari libur ditambahkan!', 'success'); render();
    },
    openCreateRole() {
      openModal({
        title: 'Buat Role Baru',
        body: `<div class="field"><label>Nama Role</label><input id="rName" class="input" placeholder="Contoh: HR Generalist / Finance" /></div>
               <div class="field"><label>Gaji Pokok (Rp)</label><input id="rGaji" type="number" class="input" value="6000000" /></div>
               <div class="field"><label>Hak Akses</label><div style="display:flex;gap:6px;flex-wrap:wrap">
                 ${PERMISSIONS.map((p) => `<label class="chip" style="display:inline-flex;gap:5px;align-items:center"><input type="checkbox" class="rperm" value="${p.key}" ${p.group === 'Self-Service' ? 'checked' : ''} /> ${p.label}</label>`).join('')}
               </div></div>`,
        foot: `<button class="btn btn-outline" onclick="MyHRIS.closeModal()">Batal</button><button class="btn btn-primary" onclick="MyHRIS.saveRole(null)">Buat Role</button>`,
      });
    },
    openEditRole(rid) {
      const r = getRoles().find((x) => x.id === rid); if (!r) return;
      openModal({
        title: `Edit Role — ${r.name}`,
        body: `<div class="field"><label>Gaji Pokok (Rp)</label><input id="rGaji" type="number" class="input" value="${r.gaji_pokok}" ${r.name === 'Admin' ? 'disabled' : ''} /></div>
               <div class="field"><label>Hak Akses</label><div style="display:flex;gap:6px;flex-wrap:wrap">
                 ${PERMISSIONS.map((p) => `<label class="chip" style="display:inline-flex;gap:5px;align-items:center"><input type="checkbox" class="rperm" value="${p.key}" ${r.permissions.includes(p.key) ? 'checked' : ''} ${r.name === 'Admin' && p.key === 'rbac.manage' ? 'disabled' : ''} /> ${p.label}</label>`).join('')}
               </div></div>`,
        foot: `<button class="btn btn-outline" onclick="MyHRIS.closeModal()">Batal</button><button class="btn btn-primary" onclick="MyHRIS.saveRole(${rid})">Simpan</button>`,
      });
    },
    saveRole(rid) {
      const perms = Array.from(document.querySelectorAll('.rperm:checked')).map((el) => el.value);
      if (rid) {
        const r = getRoles().find((x) => x.id === rid);
        if (r.name === 'Admin' && !perms.includes('rbac.manage')) perms.push('rbac.manage');
        const gaji = r.name !== 'Admin' ? (Number(document.getElementById('rGaji').value) || 0) : r.gaji_pokok;
        DB.run('UPDATE roles SET permissions_json = ?, gaji_pokok = ? WHERE id = ?', [JSON.stringify(perms), gaji, rid]);
        addAudit('role', `Perbarui izin role ${r.name} (${perms.length} izin)`);
      } else {
        const name = document.getElementById('rName').value.trim();
        if (!name || !perms.length) return toast('Nama role & minimal 1 izin wajib.', 'error');
        try {
          DB.run(
            'INSERT INTO roles (name, is_system, gaji_pokok, tunjangan_tetap, description, permissions_json) VALUES (?, 0, ?, 1000000, ?, ?)',
            [name, Number(document.getElementById('rGaji').value) || 0, 'Role kustom', JSON.stringify(perms)]
          );
          addAudit('role', `Buat role "${name}" (${perms.length} izin)`);
        } catch (err) {
          return toast(`Role sudah ada.`, 'error');
        }
      }
      closeModal(); toast('Role & hak akses tersimpan!', 'success'); render();
    },
    openNotifs() {
      const notifs = getNotifications();
      openModal({
        title: 'Notifikasi',
        body: notifs.map((n) => `<div class="list-row" style="${n.is_read === 0 ? 'background:var(--latte);padding:10px;border-radius:12px' : ''}"><div><strong>${esc(n.title)}</strong><div class="card-sub">${esc(n.msg)} • ${esc(n.time_label)}</div></div>${n.is_read === 0 ? '<span class="badge b-warn">Baru</span>' : ''}</div>`).join('') || '<div class="card-sub">Tidak ada notifikasi.</div>',
        foot: `<button class="btn btn-outline" onclick="MyHRIS.markAllRead()">Tandai Dibaca</button><button class="btn btn-primary" onclick="MyHRIS.closeModal()">Tutup</button>`,
      });
    },
    markAllRead() {
      DB.run('UPDATE notifications SET is_read = 1');
      closeModal(); render();
    },
  };

  /* ---------------- BOOT ---------------- */
  (async () => {
    try {
      await DB.init();
      render();
    } catch (err) {
      document.getElementById('root').innerHTML = `
        <div class="auth-page">
          <div class="card" style="max-width:460px;text-align:center;padding:32px">
            <i class="fa-solid fa-triangle-exclamation" style="font-size:38px;color:var(--clay)"></i>
            <div class="card-title" style="margin-top:12px">Gagal Memuat Aplikasi</div>
            <div class="card-sub" style="margin-top:6px">${esc(err.message)}</div>
            <button class="btn btn-primary" style="margin-top:16px" onclick="location.reload()">Muat Ulang</button>
          </div>
        </div>`;
    }
  })();
})();
