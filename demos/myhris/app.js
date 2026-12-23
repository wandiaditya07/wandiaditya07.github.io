/* MyHRIS — Interactive Static Live Demo (Espresso Brown & Cream M3) */
(function () {
  const STORE_KEY = 'myhris_demo_v1';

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

  const defaultState = () => ({
    currentUserId: 1,
    activeTab: 'dashboard',
    reportTab: 'Absensi',
    empSearch: '',
    empRoleFilter: 'Semua',
    empDeptFilter: 'Semua',
    geoMode: 'outside', // inside | outside
    reqType: 'Cuti',
    cutiSub: 'Tahunan',
    reqApproverId: 6,
    reqStart: '2026-12-28',
    reqEnd: '2026-12-29',
    reqJamMulai: '18:00',
    reqJamSelesai: '20:00',
    reqNote: '',
    isPayrollFinal: false,
    settings: {
      transport_per_day: 20000,
      comm_allowance: 1000000,
      work_start_time: '08:15',
      office_radius_m: 100,
      kpi_a: 15, kpi_b: 10, kpi_c: 5, kpi_d: 0,
      bpjs_kes_cap: 12000000,
      bpjs_jp_cap: 11086300,
    },
    departments: [
      { id: 1, name: 'IT' },
      { id: 2, name: 'HRD' },
      { id: 3, name: 'Finance' },
      { id: 4, name: 'Management' },
    ],
    holidays: [
      { id: 1, date: '2026-12-25', name: 'Hari Raya Natal' },
      { id: 2, date: '2026-08-17', name: 'Hari Kemerdekaan RI' },
    ],
    roles: [
      {
        id: 1, name: 'Admin', is_system: true, gaji_pokok: 0, tunjangan_tetap: 0,
        desc: 'Kontrol penuh HRIS, Payroll, Master Data & RBAC',
        permissions: ['dashboard.admin','employees.manage','approvals.view','kpi.team','payroll.manage','reports.view','master.manage','rbac.manage'],
      },
      {
        id: 2, name: 'Direktur', is_system: true, gaji_pokok: 8500000, tunjangan_tetap: 3000000,
        desc: 'Approval eksekutif & evaluasi KPI Manager',
        permissions: ['approvals.view','kpi.team','ess.attendance','ess.requests','ess.slip'],
      },
      {
        id: 3, name: 'Manager', is_system: true, gaji_pokok: 7800000, tunjangan_tetap: 2000000,
        desc: 'Approval tim & evaluasi KPI bawahan langsung',
        permissions: ['approvals.view','kpi.team','ess.attendance','ess.requests','ess.slip'],
      },
      {
        id: 4, name: 'Officer', is_system: true, gaji_pokok: 5400000, tunjangan_tetap: 1000000,
        desc: 'Absensi GPS, pengajuan core & slip gaji mandiri',
        permissions: ['ess.attendance','ess.requests','ess.slip'],
      },
    ],
    users: [
      { id: 1, nik: 'ADM-001', nama: 'Admin HRIS', email: 'admin@myhris.id', role: 'Admin', dept: 'HRD', atasan_id: null, sisa_cuti: 12, status_jp: 'Tidak', ptkp: 'TK/0', bank: '-', rek: '-', aktif: true, kontrak: null },
      { id: 5, nik: 'DR-01', nama: 'Fuad Irwan', email: 'fuad@myhris.id', role: 'Direktur', dept: 'Management', atasan_id: null, sisa_cuti: 12, status_jp: 'Ya', ptkp: 'K/2', bank: 'Mandiri', rek: '12400988712', aktif: true, kontrak: null },
      { id: 6, nik: 'MN-00', nama: 'Ambalang', email: 'ambalang@myhris.id', role: 'Manager', dept: 'HRD', atasan_id: 5, sisa_cuti: 11, status_jp: 'Ya', ptkp: 'K/1', bank: 'BCA', rek: '1665775276', aktif: true, kontrak: null },
      { id: 7, nik: 'OFF-01', nama: 'Rusdi Setiawan', email: 'rusdi@myhris.id', role: 'Officer', dept: 'IT', atasan_id: 6, sisa_cuti: 10, status_jp: 'Tidak', ptkp: 'TK/0', bank: 'BCA', rek: '5271009911', aktif: true, kontrak: '2027-01-12' },
      { id: 8, nik: 'OFF-02', nama: 'Rizky Pratama', email: 'rizky@myhris.id', role: 'Officer', dept: 'Finance', atasan_id: 6, sisa_cuti: 12, status_jp: 'Tidak', ptkp: 'TK/1', bank: 'BNI', rek: '0887212233', aktif: true, kontrak: '2027-01-04' },
      { id: 9, nik: 'OFF-03', nama: 'Wandi Aditya', email: 'wandi@myhris.id', role: 'Officer', dept: 'IT', atasan_id: 6, sisa_cuti: 12, status_jp: 'Tidak', ptkp: 'TK/0', bank: 'BCA', rek: '7140883321', aktif: true, kontrak: null },
    ],
    attendance: [
      { id: 101, user_id: 6, tanggal: '2026-12-22', masuk: '08:12', pulang: '17:08', tipe: 'Luar Kantor', status: 'Pending', note: 'Meeting klien di Jakarta Pusat (-6.1792, 106.8426)' },
      { id: 102, user_id: 7, tanggal: '2026-12-22', masuk: '08:05', pulang: '17:15', tipe: 'On-Site', status: 'Approved', note: 'Di dalam radius kantor (28 m)' },
      { id: 103, user_id: 9, tanggal: '2026-12-22', masuk: '08:09', pulang: '19:02', tipe: 'On-Site', status: 'Approved', note: 'Di dalam radius kantor (19 m)' },
      { id: 104, user_id: 8, tanggal: '2026-12-22', masuk: '08:28', pulang: '17:05', tipe: 'Work From Home', status: 'Pending', note: 'WFH — koneksi VPN aktif' },
    ],
    requests: [
      { id: 201, user_id: 9, atasan_id: 6, tipe: 'Lembur', start: '2026-12-21', end: '2026-12-21', hours: 3, ket: 'Deploy rilis modul RBAC & Audit Trail', status: 'Approved', reason: '' },
      { id: 202, user_id: 7, atasan_id: 6, tipe: 'Izin Sakit', start: '2026-12-18', end: '2026-12-18', hours: 0, ket: 'Demam & istirahat dokter (surat terlampir)', status: 'Approved', reason: '' },
      { id: 203, user_id: 8, atasan_id: 5, tipe: 'Cuti', start: '2026-12-29', end: '2026-12-30', hours: 0, ket: 'Liburan akhir tahun bersama keluarga', status: 'Pending', reason: '' },
    ],
    kpi: {
      5: { att: 96, prod: 92, qual: 94, team: 90, notes: 'Target strategis tercapai' },
      6: { att: 92, prod: 88, qual: 86, team: 90, notes: 'Koordinasi lintas tim solid' },
      7: { att: 88, prod: 84, qual: 85, team: 82, notes: 'Perlu konsistensi dokumentasi' },
      8: { att: 82, prod: 78, qual: 80, team: 84, notes: 'Laporan tepat waktu' },
      9: { att: 95, prod: 94, qual: 92, team: 91, notes: 'Eksekusi rework MyHRIS sangat baik' },
    },
    hadirBulan: { 5: 19, 6: 18, 7: 17, 8: 16, 9: 20 },
    notifications: [
      { id: 1, title: 'Absensi Selfie Menunggu', msg: 'Ambalang mengajukan absensi Luar Kantor.', time: 'Baru saja', read: false, tab: 'approval' },
      { id: 2, title: 'Pengajuan Cuti Baru', msg: 'Rizky Pratama mengajukan Cuti (29–30 Des).', time: '12 mnt lalu', read: false, tab: 'approval' },
      { id: 3, title: 'Skema Payroll 2026 Aktif', msg: 'Plafon BPJS Kes Rp 12jt & JP Rp 11.086.300 diterapkan.', time: '1 jam lalu', read: true, tab: 'payroll' },
    ],
    audit: [
      { at: '2026-12-23 07:10', actor: 'Admin HRIS', role: 'Admin', entity: 'payroll', summary: 'Aktifkan kepatuhan BPJS Cap 2026 & Lembur PP 35/2021' },
      { at: '2026-12-22 19:15', actor: 'Ambalang', role: 'Manager', entity: 'pengajuan', summary: 'Setujui lembur 3 jam Wandi Aditya (Deploy RBAC)' },
      { at: '2026-12-22 08:12', actor: 'Admin HRIS', role: 'Admin', entity: 'role', summary: 'Seed 4 role bawaan Dynamic RBAC (11 permission)' },
    ],
  });

  const loadState = () => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) return Object.assign(defaultState(), JSON.parse(raw));
    } catch {}
    return defaultState();
  };

  let state = loadState();
  const saveState = () => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {}
  };

  const rp = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Math.round(Number(n) || 0));
  const nowStr = () => new Date().toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  const getUser = (id = state.currentUserId) => state.users.find((u) => u.id === id) || state.users[0];
  const getRoleDef = (name) => state.roles.find((r) => r.name === name) || state.roles[3];
  const hasPerm = (perm, u = getUser()) => u.role === 'Admin' || getRoleDef(u.role).permissions.includes(perm);
  const isAdminShell = (u = getUser()) => ['dashboard.admin','employees.manage','payroll.manage','reports.view','master.manage','rbac.manage'].some((p) => hasPerm(p, u));

  const addAudit = (entity, summary) => {
    const u = getUser();
    state.audit.unshift({ at: nowStr(), actor: u.nama, role: u.role, entity, summary });
    state.audit = state.audit.slice(0, 25);
  };
  const addNotif = (title, msg, tab = 'dashboard') => {
    state.notifications.unshift({ id: Date.now(), title, msg, time: 'Baru saja', read: false, tab });
    state.notifications = state.notifications.slice(0, 15);
  };

  // Calculations (faithful to real MyHRIS backend!)
  const calcBpjs = (basis, statusJp) => {
    const kesB = Math.min(basis, state.settings.bpjs_kes_cap);
    const jpB = statusJp === 'Ya' ? Math.min(basis, state.settings.bpjs_jp_cap) : 0;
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

  const calcKpi = (u) => {
    const k = state.kpi[u.id] || { att: 85, prod: 80, qual: 80, team: 80, notes: '-' };
    const r = getRoleDef(u.role);
    const total = Number((k.att * 0.25 + k.prod * 0.35 + k.qual * 0.25 + k.team * 0.15).toFixed(2));
    const grade = total >= 90 ? 'A' : total >= 80 ? 'B' : total >= 70 ? 'C' : 'D';
    const pct = grade === 'A' ? state.settings.kpi_a : grade === 'B' ? state.settings.kpi_b : grade === 'C' ? state.settings.kpi_c : state.settings.kpi_d;
    const inc = Math.round(r.gaji_pokok * (pct / 100));
    return { ...k, total, grade, pct, inc };
  };

  const calcPayrollRow = (u) => {
    const r = getRoleDef(u.role);
    const hadir = state.hadirBulan[u.id] || 0;
    const tunjTrans = hadir * Number(state.settings.transport_per_day);
    const tunjKom = Number(state.settings.comm_allowance);
    const otHours = state.requests.filter((q) => q.user_id === u.id && q.tipe === 'Lembur' && q.status === 'Approved').reduce((s, q) => s + Number(q.hours || 0), 0);
    const lembur = calcLembur((r.gaji_pokok + r.tunjangan_tetap) / 173, otHours);
    const kpi = calcKpi(u);
    const bpjs = calcBpjs(r.gaji_pokok + r.tunjangan_tetap, u.status_jp);
    const bruto = r.gaji_pokok + r.tunjangan_tetap + tunjKom + tunjTrans + lembur + kpi.inc;
    const brutoPajak = bruto + bpjs.kes_pt + bpjs.jkk + bpjs.jkm;
    const terPct = brutoPajak > 11000000 ? 2 : brutoPajak > 8500000 ? 1.5 : brutoPajak > 6300000 ? 1 : 0;
    const pph21 = Math.round(brutoPajak * (terPct / 100));
    const totalPot = bpjs.total_kar + pph21;
    return { u, r, hadir, tunjTrans, tunjKom, otHours, lembur, kpi, bpjs, bruto, brutoPajak, terPct, terCode: terPct === 2 ? 'TER B7' : terPct === 1.5 ? 'TER A7' : 'TER A4', pph21, totalPot, thp: bruto - totalPot };
  };

  const getPendingFor = (viewer = getUser()) => {
    const reqs = state.requests.filter((q) => q.status === 'Pending' && (viewer.role === 'Admin' || q.atasan_id === viewer.id));
    const atts = state.attendance.filter((a) => a.status === 'Pending' && (viewer.role === 'Admin' || (getUser(a.user_id)?.atasan_id === viewer.id)));
    return { reqs, atts, total: reqs.length + atts.length };
  };

  const toast = (msg, type = '') => {
    const el = document.getElementById('toastRoot');
    el.innerHTML = `<div class="toast ${type}">${msg}</div>`;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { el.innerHTML = ''; }, 2800);
  };

  const closeModal = () => { document.getElementById('modalRoot').innerHTML = ''; };
  const openModal = ({ title, sub = '', body, foot = '' }) => {
    document.getElementById('modalRoot').innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-head">
            <div><div class="modal-title">${title}</div>${sub ? `<div class="modal-sub">${sub}</div>` : ''}</div>
            <button class="icon-btn" onclick="MyHRIS.closeModal()" aria-label="Tutup">&times;</button>
          </div>
          <div class="modal-body">${body}</div>
          ${foot ? `<div class="modal-foot">${foot}</div>` : ''}
        </div>
      </div>`;
  };

  const getNavItems = () => {
    const u = getUser();
    const pend = getPendingFor(u).total;
    if (isAdminShell(u)) {
      const list = [];
      if (hasPerm('dashboard.admin')) list.push({ key: 'dashboard', label: 'Dashboard', icon: 'fa-chart-pie' });
      if (hasPerm('employees.manage')) list.push({ key: 'karyawan', label: 'Karyawan', icon: 'fa-users' });
      if (hasPerm('approvals.view')) list.push({ key: 'approval', label: 'Approval', icon: 'fa-check-double', badge: pend });
      if (hasPerm('kpi.team')) list.push({ key: 'kpi', label: 'KPI', icon: 'fa-bullseye' });
      if (hasPerm('payroll.manage')) list.push({ key: 'payroll', label: 'Payroll', icon: 'fa-wallet' });
      if (hasPerm('reports.view')) list.push({ key: 'laporan', label: 'Laporan', icon: 'fa-file-excel' });
      if (hasPerm('master.manage') || hasPerm('rbac.manage')) list.push({ key: 'master', label: 'Master & RBAC', icon: 'fa-shield-halved' });
      list.push({ key: 'akun', label: 'Akun Saya', icon: 'fa-user-circle' });
      return list;
    }
    const list = [{ key: 'home', label: 'Home', icon: 'fa-house' }];
    if (hasPerm('ess.attendance')) list.push({ key: 'absensi', label: 'Absensi', icon: 'fa-location-dot' });
    if (hasPerm('ess.requests')) list.push({ key: 'pengajuan', label: 'Pengajuan', icon: 'fa-file-signature' });
    if (hasPerm('approvals.view')) list.push({ key: 'approval', label: 'Approval', icon: 'fa-check-double', badge: pend });
    if (hasPerm('kpi.team')) list.push({ key: 'kpi', label: 'KPI Tim', icon: 'fa-bullseye' });
    if (hasPerm('ess.slip')) list.push({ key: 'slip', label: 'KPI & Gaji', icon: 'fa-receipt' });
    list.push({ key: 'akun', label: 'Profil', icon: 'fa-user-circle' });
    return list;
  };

  /* ---------------- VIEWS ---------------- */
  const renderAdminDashboard = () => {
    const emps = state.users.filter((u) => u.role !== 'Admin' && u.aktif);
    const pend = getPendingFor();
    const payrollRows = emps.map(calcPayrollRow);
    const totalThp = payrollRows.reduce((s, r) => s + r.thp, 0);
    const expiring = emps.filter((u) => u.kontrak);
    return `
      <div class="hero-card">
        <div>
          <div class="hero-eyebrow">MYHRIS CONTROL CENTER</div>
          <div class="hero-title">Ringkasan Operasional HRIS</div>
          <div class="hero-sub">Full auto-calculate Absensi GPS, Pengajuan 4 Tipe Core, KPI berbobot, Payroll 2026 & Dynamic RBAC.</div>
        </div>
        <button class="btn btn-caramel" onclick="MyHRIS.go('payroll')"><i class="fa-solid fa-calculator"></i> Buka Payroll Otomatis</button>
      </div>
      <div class="grid-5">
        <div class="stat-card" onclick="MyHRIS.go('karyawan')"><div class="stat-icon" style="background:var(--latte);color:var(--chestnut)"><i class="fa-solid fa-users"></i></div><div class="stat-val">${emps.length}</div><div class="stat-label">Total Karyawan</div><div class="stat-sub">Aktif non-Admin</div></div>
        <div class="stat-card" onclick="MyHRIS.go('laporan')"><div class="stat-icon" style="background:var(--sage-bg);color:var(--sage)"><i class="fa-solid fa-location-dot"></i></div><div class="stat-val">4</div><div class="stat-label">Hadir Hari Ini</div><div class="stat-sub">On-Site & Remote</div></div>
        <div class="stat-card" onclick="MyHRIS.go('approval')"><div class="stat-icon" style="background:var(--amber-bg);color:var(--amber)"><i class="fa-solid fa-check-double"></i></div><div class="stat-val">${pend.total}</div><div class="stat-label">Antrean Approval</div><div class="stat-sub">${pend.reqs.length} Pengajuan • ${pend.atts.length} Absen</div></div>
        <div class="stat-card" onclick="MyHRIS.go('kpi')"><div class="stat-icon" style="background:var(--latte);color:var(--caramel)"><i class="fa-solid fa-bullseye"></i></div><div class="stat-val">${emps.length} / ${emps.length}</div><div class="stat-label">KPI Bulan Ini</div><div class="stat-sub">100% tersinkron</div></div>
        <div class="stat-card" onclick="MyHRIS.go('payroll')"><div class="stat-icon" style="background:var(--sage-bg);color:var(--sage)"><i class="fa-solid fa-wallet"></i></div><div class="stat-val" style="font-size:16px">${rp(totalThp)}</div><div class="stat-label">Estimasi THP</div><div class="stat-sub">${state.isPayrollFinal ? 'FINAL' : 'Draft Otomatis'}</div></div>
      </div>
      <div class="card">
        <div class="card-title" style="margin-bottom:12px">Progres Operasional Bulan Ini</div>
        <div class="grid-3">
          ${[
            ['Kehadiran GPS', '80%', 80, 'var(--sage)'],
            ['Evaluasi KPI', '100%', 100, 'var(--chestnut)'],
            [state.isPayrollFinal ? 'Payroll Final' : 'Payroll Draft', state.isPayrollFinal ? '100%' : '65%', state.isPayrollFinal ? 100 : 65, 'var(--caramel)'],
          ].map(([l, v, p, c]) => `<div style="background:var(--oat);padding:14px;border-radius:18px"><div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;margin-bottom:8px"><span>${l}</span><span style="color:${c}">${v}</span></div><div class="bar-track"><div class="bar-fill" style="width:${p}%;background:${c}"></div></div></div>`).join('')}
        </div>
      </div>
      ${expiring.length ? `<div class="card" style="background:var(--amber-bg);border-color:#F0CFA0">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><div class="card-title" style="color:var(--amber-fg)">Reminder Kontrak Berakhir (${expiring.length})</div><button class="btn btn-sm btn-outline" onclick="MyHRIS.go('karyawan')">Kelola</button></div>
        ${expiring.map((c) => {
          const today = new Date(); today.setHours(0, 0, 0, 0);
          const daysLeft = Math.ceil((new Date(`${c.kontrak}T00:00:00`) - today) / 86400000);
          const label = daysLeft > 0 ? `H-${daysLeft} lagi` : daysLeft === 0 ? 'Hari ini' : `Lewat ${Math.abs(daysLeft)} hr`;
          return `<div class="list-row" style="border-top-color:#F0CFA0"><div><strong>${c.nama}</strong><div class="card-sub" style="color:var(--amber-fg)">NIK ${c.nik} • Akhir Kontrak: ${c.kontrak}</div></div><span class="badge b-warn">${label}</span></div>`;
        }).join('')}
      </div>` : ''}
      <div class="card">
        <div class="card-title" style="margin-bottom:6px">Log Aktivitas Terbaru (Audit Trail)</div>
        ${state.audit.slice(0, 4).map((a) => `<div class="list-row"><div><strong style="font-size:13px">${a.summary}</strong><div class="card-sub">${a.actor} (${a.role}) • ${a.at}</div></div><span class="badge b-neutral">${a.entity}</span></div>`).join('')}
      </div>`;
  };

  const renderEmployeeHome = () => {
    const u = getUser();
    const k = calcKpi(u);
    const pr = calcPayrollRow(u);
    const pend = getPendingFor(u);
    return `
      <div class="hero-card">
        <div>
          <div class="hero-eyebrow">${new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase()}</div>
          <div class="hero-title">Halo, ${u.nama}</div>
          <div class="hero-sub">${u.role} • ${u.dept} • Atasan: ${getUser(u.atasan_id)?.nama || 'Admin Override'}</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn btn-sage" onclick="MyHRIS.go('absensi')"><i class="fa-solid fa-fingerprint"></i> Absensi GPS</button>
          ${hasPerm('approvals.view') && pend.total > 0 ? `<button class="btn btn-caramel" onclick="MyHRIS.go('approval')">${pend.total} Menunggu Approval</button>` : ''}
        </div>
      </div>
      <div class="grid-4">
        <div class="stat-card" onclick="MyHRIS.go('slip')"><div class="stat-icon" style="background:var(--sage-bg);color:var(--sage)"><i class="fa-solid fa-wallet"></i></div><div class="stat-val" style="font-size:16px">${rp(pr.thp)}</div><div class="stat-label">Estimasi THP</div><div class="stat-sub">${state.isPayrollFinal ? 'Siap Diunduh' : 'Draft Otomatis'}</div></div>
        <div class="stat-card" onclick="MyHRIS.go('slip')"><div class="stat-icon" style="background:var(--latte);color:var(--chestnut)"><i class="fa-solid fa-bullseye"></i></div><div class="stat-val">${k.total} (${k.grade})</div><div class="stat-label">Skor KPI Bulan Ini</div><div class="stat-sub">Insentif ${rp(k.inc)}</div></div>
        <div class="stat-card" onclick="MyHRIS.go('pengajuan')"><div class="stat-icon" style="background:var(--latte);color:var(--caramel)"><i class="fa-solid fa-clock"></i></div><div class="stat-val">${pr.otHours} jam</div><div class="stat-label">Lembur Approved</div><div class="stat-sub">Otomatis ke Payroll</div></div>
        <div class="stat-card" onclick="MyHRIS.go('pengajuan')"><div class="stat-icon" style="background:var(--amber-bg);color:var(--amber)"><i class="fa-solid fa-calendar-check"></i></div><div class="stat-val">${u.sisa_cuti} hr</div><div class="stat-label">Sisa Cuti Tahunan</div><div class="stat-sub">Skip weekend & libur</div></div>
      </div>
      <div class="card">
        <div class="card-title" style="margin-bottom:6px">Riwayat Pengajuan Saya</div>
        ${state.requests.filter((q) => q.user_id === u.id).length === 0 ? `<div class="card-sub">Belum ada pengajuan pribadi.</div>` :
          state.requests.filter((q) => q.user_id === u.id).map((q) => `<div class="list-row"><div><strong>${q.tipe}</strong> <span class="card-sub">(${q.start}${q.end !== q.start ? ' s/d ' + q.end : ''}${q.hours ? ' • ' + q.hours + ' jam' : ''})</span><div class="card-sub">${q.ket} • Approver: ${getUser(q.atasan_id)?.nama || 'Admin'}</div></div><span class="badge ${q.status === 'Approved' ? 'b-success' : q.status === 'Rejected' ? 'b-danger' : 'b-warn'}">${q.status}</span></div>`).join('')}
      </div>`;
  };

  const renderKaryawan = () => {
    const q = state.empSearch.toLowerCase();
    const list = state.users.filter((u) => u.role !== 'Admin'
      && (u.nama.toLowerCase().includes(q) || u.nik.toLowerCase().includes(q))
      && (state.empRoleFilter === 'Semua' || u.role === state.empRoleFilter)
      && (state.empDeptFilter === 'Semua' || u.dept === state.empDeptFilter));
    return `
      <div class="card" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
        <input class="input" style="flex:1;min-width:200px" placeholder="Cari nama atau NIK..." value="${state.empSearch}" oninput="MyHRIS.setSearch(this.value)" />
        <button class="btn btn-outline" onclick="MyHRIS.openBulkParent()"><i class="fa-solid fa-people-arrows"></i> Atur 1 Parent</button>
        <button class="btn btn-primary" onclick="MyHRIS.openAddEmp()"><i class="fa-solid fa-plus"></i> Tambah Karyawan</button>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        ${['Semua', ...state.roles.filter((r) => r.name !== 'Admin').map((r) => r.name)].map((rf) => `<button class="chip ${state.empRoleFilter === rf ? 'active' : ''}" onclick="MyHRIS.setEmpFilter('role','${rf}')">${rf}</button>`).join('')}
        ${['Semua', ...state.departments.map((d) => d.name)].map((df) => `<button class="chip sage ${state.empDeptFilter === df ? 'active' : ''}" onclick="MyHRIS.setEmpFilter('dept','${df}')">${df === 'Semua' ? 'Semua Dept' : df}</button>`).join('')}
      </div>
      <div class="card">
        ${list.map((u) => `<div class="list-row">
          <div style="display:flex;align-items:center;gap:12px">
            <div class="avatar" style="background:${u.role === 'Direktur' ? 'var(--espresso)' : u.role === 'Manager' ? 'var(--chestnut)' : 'var(--sage)'}">${u.nama[0]}</div>
            <div>
              <strong>${u.nama}</strong> <span class="badge ${u.aktif ? 'b-info' : 'b-danger'}">${u.aktif ? u.role : 'Nonaktif'}</span>
              <div class="card-sub">NIK ${u.nik} • ${u.dept} • Atasan: ${getUser(u.atasan_id)?.nama || 'Admin Override'}</div>
            </div>
          </div>
          <div style="display:flex;gap:6px">
            <button class="btn btn-sm btn-outline" onclick="MyHRIS.toggleActive(${u.id})">${u.aktif ? 'Nonaktifkan' : 'Aktifkan'}</button>
          </div>
        </div>`).join('') || '<div class="card-sub">Tidak ada karyawan cocok.</div>'}
      </div>`;
  };

  const renderApproval = () => {
    const pend = getPendingFor();
    return `
      <div class="banner"><span><i class="fa-solid fa-circle-info"></i> ${getUser().role === 'Admin' ? 'Mode Admin: Full Override semua antrean pending.' : 'Menampilkan antrean pengajuan & absensi bawahan langsung Anda.'}</span><span class="badge b-warn">${pend.total} Pending</span></div>
      ${pend.total === 0 ? `<div class="card" style="text-align:center;padding:42px"><i class="fa-solid fa-check-double" style="font-size:32px;color:var(--sage)"></i><div class="card-title" style="margin-top:10px">Antrean Approval Bersih!</div><div class="card-sub">Semua pengajuan & absensi luar kantor sudah diproses.</div></div>` : ''}
      ${pend.reqs.map((q) => {
        const emp = getUser(q.user_id);
        return `<div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div><strong>${emp.nama}</strong> <span class="badge b-info">${q.tipe}</span><div class="card-sub">NIK ${emp.nik} • ${emp.role} • ${q.start}${q.end !== q.start ? ' s/d ' + q.end : ''}</div></div>
            <div style="display:flex;gap:8px">
              <button class="btn btn-sm btn-danger-outline" onclick="MyHRIS.rejectReq(${q.id})">Tolak</button>
              <button class="btn btn-sm btn-sage" onclick="MyHRIS.approveReq(${q.id})">Setujui</button>
            </div>
          </div>
          <div style="margin-top:10px;background:var(--oat);padding:11px 14px;border-radius:14px;font-size:13px">${q.ket}</div>
        </div>`;
      }).join('')}
      ${pend.atts.map((a) => {
        const emp = getUser(a.user_id);
        return `<div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div><strong>${emp.nama}</strong> <span class="badge b-warn">Absensi ${a.tipe}</span><div class="card-sub">${a.tanggal} pukul ${a.masuk} • ${a.note}</div></div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button class="btn btn-sm btn-outline" onclick="MyHRIS.previewSelfie('${emp.nama}','${a.tipe}','${a.masuk}')"><i class="fa-solid fa-image"></i> Lihat Selfie</button>
              <button class="btn btn-sm btn-danger-outline" onclick="MyHRIS.rejectAtt(${a.id})">Tolak</button>
              <button class="btn btn-sm btn-sage" onclick="MyHRIS.approveAtt(${a.id})">Setujui</button>
            </div>
          </div>
        </div>`;
      }).join('')}`;
  };

  const renderKpi = () => {
    const viewer = getUser();
    const list = state.users.filter((u) => u.role !== 'Admin' && (viewer.role === 'Admin' || u.atasan_id === viewer.id || u.id === viewer.id));
    return `
      <div class="banner"><span><strong>Skor & Insentif KPI Otomatis:</strong> Kehadiran 25% (GPS Approved) • Produktivitas 35% • Kualitas 25% • Teamwork 15%.</span><span class="badge b-success">Sync ke Payroll</span></div>
      <div class="grid-2">
        ${list.map((u) => {
          const k = calcKpi(u);
          const canEdit = viewer.role === 'Admin' || u.atasan_id === viewer.id;
          return `<div class="card">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
              <div><strong>${u.nama}</strong><div class="card-sub">${u.role} • ${u.dept}</div></div>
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
    const rows = state.users.filter((u) => u.role !== 'Admin' && u.aktif).map(calcPayrollRow);
    const totalThp = rows.reduce((s, r) => s + r.thp, 0);
    const totalOt = rows.reduce((s, r) => s + r.lembur, 0);
    const totalKpi = rows.reduce((s, r) => s + r.kpi.inc, 0);
    return `
      <div class="card" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
        <div style="font-weight:900;font-size:15px">Periode: 12 / 2026 <span class="badge ${state.isPayrollFinal ? 'b-success' : 'b-warn'}" style="margin-left:8px">${state.isPayrollFinal ? 'FINAL' : 'DRAFT OTOMATIS'}</span></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn btn-sm btn-outline" onclick="MyHRIS.openSettings()"><i class="fa-solid fa-sliders"></i> Ubah Skema</button>
          <button class="btn btn-sm ${state.isPayrollFinal ? 'btn-clay' : 'btn-sage'}" onclick="MyHRIS.toggleFinalize()">${state.isPayrollFinal ? 'Reset Final' : 'Finalisasi Slip'}</button>
        </div>
      </div>
      <div class="banner"><div><strong>Skema Full Auto-Calculate 2026 Aktif:</strong> Lembur Progresif PP 35/2021 (1.5x jam-1, 2x dst) • BPJS Cap Kes ${rp(state.settings.bpjs_kes_cap)} / JP ${rp(state.settings.bpjs_jp_cap)} • PPh 21 PMK 168/2023.</div></div>
      <div class="grid-3">
        <div class="stat-card"><div class="stat-val" style="color:var(--sage)">${rp(totalThp)}</div><div class="stat-label">Total THP Bersih</div></div>
        <div class="stat-card"><div class="stat-val" style="color:var(--chestnut)">${rp(totalOt)}</div><div class="stat-label">Total Lembur Approved</div></div>
        <div class="stat-card"><div class="stat-val" style="color:var(--caramel)">${rp(totalKpi)}</div><div class="stat-label">Total Insentif KPI</div></div>
      </div>
      ${rows.map((r) => `<div class="card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap">
          <div><strong>${r.u.nama}</strong><div class="card-sub">NIK ${r.u.nik} • ${r.u.role} • Hadir: ${r.hadir} hari</div></div>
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
    const rows = state.users.filter((u) => u.role !== 'Admin' && u.aktif).map(calcPayrollRow);
    let tableHtml = '';
    if (state.reportTab === 'Absensi') {
      tableHtml = `<table><thead><tr><th>Nama</th><th class="num">Hadir</th><th class="num">Terlambat</th><th class="num">Sakit</th><th class="num">Izin</th><th class="num">Alpha (Auto)</th></tr></thead><tbody>
        ${rows.map((r) => `<tr><td>${r.u.nama}</td><td class="num">${r.hadir}</td><td class="num">${r.u.id === 8 ? 1 : 0}</td><td class="num">${r.u.id === 7 ? 1 : 0}</td><td class="num">0</td><td class="num">${Math.max(0, 20 - r.hadir - (r.u.id === 7 ? 1 : 0))}</td></tr>`).join('')}
      </tbody></table>`;
    } else if (state.reportTab === 'BPJS') {
      tableHtml = `<table><thead><tr><th>Nama</th><th class="num">Basis</th><th class="num">Kes PT</th><th class="num">Kes Kar</th><th class="num">JHT PT</th><th class="num">JHT Kar</th><th class="num">JKK</th><th class="num">JKM</th><th class="num">JP PT</th><th class="num">JP Kar</th><th class="num">Total</th></tr></thead><tbody>
        ${rows.map((r) => `<tr><td>${r.u.nama}</td><td class="num">${rp(r.bpjs.basis)}</td><td class="num">${rp(r.bpjs.kes_pt)}</td><td class="num">${rp(r.bpjs.kes_kar)}</td><td class="num">${rp(r.bpjs.jht_pt)}</td><td class="num">${rp(r.bpjs.jht_kar)}</td><td class="num">${rp(r.bpjs.jkk)}</td><td class="num">${rp(r.bpjs.jkm)}</td><td class="num">${rp(r.bpjs.jp_pt)}</td><td class="num">${rp(r.bpjs.jp_kar)}</td><td class="num"><strong>${rp(r.bpjs.total_all)}</strong></td></tr>`).join('')}
        <tr class="total-row"><td>TOTAL</td><td colspan="9"></td><td class="num">${rp(rows.reduce((s, r) => s + r.bpjs.total_all, 0))}</td></tr>
      </tbody></table>`;
    } else if (state.reportTab === 'Pajak') {
      tableHtml = `<table><thead><tr><th>Nama</th><th>PTKP</th><th class="num">Bruto Pajak</th><th>TER</th><th class="num">Tarif</th><th>Metode</th><th class="num">PPh 21</th></tr></thead><tbody>
        ${rows.map((r) => `<tr><td>${r.u.nama}</td><td>${r.u.ptkp}</td><td class="num">${rp(r.brutoPajak)}</td><td>${r.terCode}</td><td class="num">${r.terPct}%</td><td>TER Bulanan</td><td class="num" style="color:var(--clay);font-weight:800">${rp(r.pph21)}</td></tr>`).join('')}
        <tr class="total-row"><td>TOTAL</td><td></td><td class="num">${rp(rows.reduce((s, r) => s + r.brutoPajak, 0))}</td><td colspan="3"></td><td class="num" style="color:var(--clay)">${rp(rows.reduce((s, r) => s + r.pph21, 0))}</td></tr>
      </tbody></table>`;
    } else {
      tableHtml = `<table><thead><tr><th>Nama</th><th class="num">Hadir</th><th class="num">Lembur</th><th class="num">KPI</th><th class="num">Bruto</th><th class="num">Potongan</th><th class="num">THP Bersih</th></tr></thead><tbody>
        ${rows.map((r) => `<tr><td>${r.u.nama}</td><td class="num">${r.hadir}</td><td class="num">${rp(r.lembur)}</td><td class="num">${rp(r.kpi.inc)}</td><td class="num">${rp(r.bruto)}</td><td class="num" style="color:var(--clay)">-${rp(r.totalPot)}</td><td class="num" style="color:var(--sage);font-weight:800">${rp(r.thp)}</td></tr>`).join('')}
        <tr class="total-row"><td>TOTAL</td><td></td><td class="num">${rp(rows.reduce((s, r) => s + r.lembur, 0))}</td><td class="num">${rp(rows.reduce((s, r) => s + r.kpi.inc, 0))}</td><td class="num">${rp(rows.reduce((s, r) => s + r.bruto, 0))}</td><td class="num" style="color:var(--clay)">-${rp(rows.reduce((s, r) => s + r.totalPot, 0))}</td><td class="num" style="color:var(--sage)">${rp(rows.reduce((s, r) => s + r.thp, 0))}</td></tr>
      </tbody></table>`;
    }
    return `
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;align-items:center">
        <div style="display:flex;gap:6px;flex-wrap:wrap">${['Absensi','BPJS','Pajak','Payroll'].map((t) => `<button class="chip ${state.reportTab === t ? 'active' : ''}" onclick="MyHRIS.setReportTab('${t}')">${t}</button>`).join('')}</div>
        <button class="btn btn-sage btn-sm" onclick="MyHRIS.toast('Simulasi: Export Excel ${state.reportTab} siap diunduh di versi backend.', 'success')"><i class="fa-solid fa-file-excel"></i> Export Excel</button>
      </div>
      <div class="card"><div class="table-wrap">${tableHtml}</div></div>`;
  };

  const renderMaster = () => `
    <div class="grid-2">
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><div class="card-title">Departemen / Divisi</div><button class="btn btn-sm btn-primary" onclick="MyHRIS.openAddDept()">+ Tambah</button></div>
        ${state.departments.map((d) => `<div class="list-row"><strong>${d.name}</strong><span class="badge b-info">${state.users.filter((u) => u.dept === d.name && u.role !== 'Admin').length} org</span></div>`).join('')}
      </div>
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><div class="card-title">Hari Libur Nasional</div><button class="btn btn-sm btn-primary" onclick="MyHRIS.openAddHoliday()">+ Tambah</button></div>
        ${state.holidays.map((h) => `<div class="list-row"><div><strong>${h.name}</strong><div class="card-sub">${h.date}</div></div><span class="badge b-neutral">Skip Cuti</span></div>`).join('')}
      </div>
    </div>
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px">
        <div><div class="card-title">Manajemen Role & Hak Akses (RBAC)</div><div class="card-sub">Buat role kustom langsung dari web & atur permission matrix + gaji pokok.</div></div>
        <button class="btn btn-sm btn-primary" onclick="MyHRIS.openCreateRole()"><i class="fa-solid fa-shield-halved"></i> Buat Role</button>
      </div>
      ${state.roles.map((r) => `<div class="list-row"><div><strong>${r.name}</strong> <span class="badge b-info">${r.permissions.length} izin</span> ${r.is_system ? '<span class="badge b-warn">Bawaan</span>' : ''}<div class="card-sub">${r.desc || '-'} ${r.name !== 'Admin' ? `• Gaji Pokok: ${rp(r.gaji_pokok)}` : ''}</div></div><button class="btn btn-sm btn-outline" onclick="MyHRIS.openEditRole(${r.id})">Atur Izin</button></div>`).join('')}
    </div>
    <div class="card">
      <div class="card-title" style="margin-bottom:8px">Audit Trail Permanen (ISO 27001 / UU PDP)</div>
      ${state.audit.slice(0, 10).map((a) => `<div class="list-row"><div><strong style="font-size:13px">${a.summary}</strong><div class="card-sub">${a.actor} (${a.role}) • ${a.at}</div></div><span class="badge b-neutral">${a.entity}</span></div>`).join('')}
    </div>`;

  const renderAbsensi = () => {
    const inside = state.geoMode === 'inside';
    return `
      <div class="grid-2">
        <div class="card">
          <div class="card-title" style="margin-bottom:10px">Simulasi Peta Geofence Kantor MyHRIS</div>
          <div class="geo-map">
            <div class="map-pin" style="left:46%;top:48%"><div class="map-dot-office"><i class="fa-solid fa-building"></i></div><div class="map-label">Kantor MyHRIS (100 m)</div></div>
            <div class="map-pin" style="left:${inside ? '52%' : '76%'};top:${inside ? '42%' : '26%'}"><div class="map-dot-user"></div><div class="map-label">${inside ? 'Anda (24 m)' : 'Anda (1,4 km)'}</div></div>
          </div>
          <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
            <button class="chip ${inside ? 'sage active' : ''}" onclick="MyHRIS.setGeo('inside')">Simulasi: Dalam Radius</button>
            <button class="chip ${!inside ? 'active' : ''}" onclick="MyHRIS.setGeo('outside')">Simulasi: Luar Radius (WFH)</button>
          </div>
        </div>
        <div class="card">
          <div class="card-title">Status Absensi Hari Ini</div>
          <div class="banner ${inside ? 'banner-sage' : 'banner-warn'}" style="margin:14px 0">
            <div><strong>${inside ? 'Di Dalam Radius Kantor (24 m)' : 'Di Luar Radius Kantor (1,4 km)'}</strong><div style="font-size:12px;margin-top:2px">${inside ? 'Clock-In On-Site langsung disetujui otomatis.' : 'Wajib pilih WFH / Luar Kantor + foto selfie → masuk approval atasan.'}</div></div>
          </div>
          <button class="btn ${inside ? 'btn-sage' : 'btn-caramel'}" style="width:100%;justify-content:center;padding:13px" onclick="MyHRIS.doClockIn()">
            <i class="fa-solid ${inside ? 'fa-fingerprint' : 'fa-camera'}"></i> ${inside ? 'Clock In (On-Site — Auto Approve)' : 'Clock In + Selfie (WFH Approval)'}
          </button>
        </div>
      </div>`;
  };

  const renderPengajuan = () => {
    const u = getUser();
    const approvers = state.users.filter((x) => x.aktif && x.id !== u.id && x.role !== 'Admin' && (x.role === 'Manager' || x.role === 'Direktur' || getRoleDef(x.role).permissions.includes('approvals.view')));
    if (approvers.length && !approvers.some((a) => a.id === state.reqApproverId)) state.reqApproverId = approvers[0].id;
    return `
      <div class="grid-2">
        <div class="card">
          <div class="banner" style="margin-bottom:12px"><span><strong>Sisa Cuti Tahunan:</strong> ${u.sisa_cuti} hari</span><span class="badge b-info">4 Tipe Core</span></div>
          <div class="field"><label>Jenis Pengajuan</label><div style="display:flex;gap:6px;flex-wrap:wrap">
            ${[['Cuti','Cuti'],['Izin Sakit','Sakit'],['Izin Biasa','Izin'],['Lembur','Lembur']].map(([k,l]) => `<button class="chip ${state.reqType === k ? 'active' : ''}" onclick="MyHRIS.setReqType('${k}')">${l}</button>`).join('')}
          </div></div>
          ${state.reqType === 'Cuti' ? `<div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap">
            <button class="chip ${state.cutiSub === 'Tahunan' ? 'sage active' : ''}" onclick="MyHRIS.setCutiSub('Tahunan')">Tahunan (Potong Kuota)</button>
            <button class="chip ${state.cutiSub === 'Khusus' ? 'sage active' : ''}" onclick="MyHRIS.setCutiSub('Khusus')">Khusus (Bebas Kuota)</button>
          </div>` : ''}
          <div class="banner banner-warn" style="margin-bottom:12px;font-size:11.5px">WFH / Kerja Luar Kantor tidak diajukan di sini — langsung lewat menu <strong>Absensi</strong> (di luar radius → selfie).</div>
          <div class="field"><label>Kirim Approval Ke (Hanya Manager / Direktur)</label><div style="display:flex;gap:6px;flex-wrap:wrap">
            ${approvers.map((ap) => `<button class="chip ${state.reqApproverId === ap.id ? 'sage active' : ''}" onclick="MyHRIS.setApprover(${ap.id})">${ap.nama} (${ap.role})</button>`).join('')}
          </div></div>
          <div class="grid-2" style="gap:8px">
            <div class="field"><label>Tanggal Mulai</label><input type="date" class="input" value="${state.reqStart}" onchange="MyHRIS.state.reqStart=this.value" /></div>
            <div class="field"><label>Tanggal Selesai</label><input type="date" class="input" value="${state.reqEnd}" onchange="MyHRIS.state.reqEnd=this.value" /></div>
          </div>
          ${state.reqType === 'Lembur' ? `<div class="grid-2" style="gap:8px"><div class="field"><label>Jam Mulai</label><input type="time" class="input" value="${state.reqJamMulai}" onchange="MyHRIS.state.reqJamMulai=this.value" /></div><div class="field"><label>Jam Selesai</label><input type="time" class="input" value="${state.reqJamSelesai}" onchange="MyHRIS.state.reqJamSelesai=this.value" /></div></div>` : ''}
          <div class="field"><label>Keterangan</label><textarea class="input" rows="2" placeholder="Tulis alasan pengajuan..." oninput="MyHRIS.state.reqNote=this.value">${state.reqNote}</textarea></div>
          <button class="btn btn-primary" style="width:100%;justify-content:center" onclick="MyHRIS.submitReq()"><i class="fa-solid fa-paper-plane"></i> Kirim Pengajuan</button>
        </div>
        <div class="card">
          <div class="card-title" style="margin-bottom:8px">Riwayat Pengajuan Saya</div>
          ${state.requests.filter((q) => q.user_id === u.id).map((q) => `<div class="list-row">
            <div><strong>${q.tipe}</strong><div class="card-sub">${q.start} • ${q.ket} • Approver: ${getUser(q.atasan_id)?.nama || 'Admin'}</div></div>
            <div style="display:flex;gap:6px;align-items:center">
              <span class="badge ${q.status === 'Approved' ? 'b-success' : q.status === 'Rejected' ? 'b-danger' : 'b-warn'}">${q.status}</span>
              ${q.status === 'Pending' ? `<button class="btn btn-sm btn-danger-outline" onclick="MyHRIS.cancelReq(${q.id})">Batal</button>` : ''}
            </div>
          </div>`).join('') || '<div class="card-sub">Belum ada pengajuan.</div>'}
        </div>
      </div>`;
  };

  const renderSlip = () => {
    const u = getUser(), k = calcKpi(u), pr = calcPayrollRow(u);
    return `<div class="grid-2">
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center"><div><div class="card-title">KPI & Insentif Kinerja</div><div class="card-sub">Otomatis terhubung ke Payroll</div></div><span class="badge b-success">Grade ${k.grade}</span></div>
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
        <div class="list-row"><span>Tunj. Komunikasi & Transport</span><strong style="color:var(--sage)">+${rp(pr.tunjKom + pr.tunjTrans)}</strong></div>
        <div class="list-row"><span>Lembur & Insentif KPI</span><strong style="color:var(--sage)">+${rp(pr.lembur + pr.kpi.inc)}</strong></div>
        <div class="list-row"><span>Potongan BPJS & PPh 21</span><strong style="color:var(--clay)">-${rp(pr.totalPot)}</strong></div>
      </div>
    </div>`;
  };

  const renderAkun = () => {
    const u = getUser();
    return `<div class="hero-card">
      <div style="display:flex;align-items:center;gap:16px">
        <div class="avatar" style="width:62px;height:62px;font-size:26px">${u.nama[0]}</div>
        <div><div class="hero-title" style="font-size:21px">${u.nama}</div><div class="hero-sub">${u.role} • ${u.dept} • NIK ${u.nik}</div></div>
      </div>
      <button class="btn btn-caramel" onclick="MyHRIS.resetDemo()"><i class="fa-solid fa-rotate-left"></i> Reset Data Demo</button>
    </div>
    <div class="card">
      <div class="list-row"><span>Email</span><strong>${u.email}</strong></div>
      <div class="list-row"><span>PTKP / Jaminan Pensiun</span><strong>${u.ptkp} • JP: ${u.status_jp}</strong></div>
      <div class="list-row"><span>Rekening Payroll</span><strong>${u.bank && u.bank !== '-' ? `${u.bank} • ${u.rek}` : 'Belum diatur'}</strong></div>
      <div class="list-row"><span>Hak Akses Aktif (RBAC)</span><div style="display:flex;gap:5px;flex-wrap:wrap">${getRoleDef(u.role).permissions.map((p) => `<span class="badge b-info">${p}</span>`).join('')}</div></div>
    </div>`;
  };

  const renderContent = () => {
    switch (state.activeTab) {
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
    saveState();
    const u = getUser();
    const nav = getNavItems();
    if (!nav.some((n) => n.key === state.activeTab)) state.activeTab = nav[0].key;
    const activeItem = nav.find((n) => n.key === state.activeTab) || nav[0];
    const unread = state.notifications.filter((n) => !n.read).length;

    document.getElementById('root').innerHTML = `
      <div class="app-shell">
        <aside class="sidebar">
          <div class="brand">
            <div class="brand-badge">${LOGO_SVG}</div>
            <div><div class="brand-title">MyHRIS</div><div class="brand-sub">Live Interactive Demo</div></div>
          </div>
          <div class="user-pill">
            <div class="avatar">${u.nama[0]}</div>
            <div style="min-width:0"><div class="user-name">${u.nama}</div><div class="user-role">${u.role} • ${u.dept}</div></div>
          </div>
          <nav class="nav-list">
            ${nav.map((n) => `<button class="nav-btn ${state.activeTab === n.key ? 'active' : ''}" onclick="MyHRIS.go('${n.key}')"><i class="fa-solid ${n.icon}" style="width:18px;text-align:center"></i><span>${n.label}</span>${n.badge ? `<span class="nav-badge">${n.badge}</span>` : ''}</button>`).join('')}
          </nav>
          <a class="back-link" href="/"><i class="fa-solid fa-arrow-left"></i> Kembali ke Portofolio</a>
        </aside>
        <main class="main">
          <header class="topbar">
            <h1 class="page-title">${activeItem.label}</h1>
            <span class="demo-pill">DEMO DATA (LOCALSTORAGE)</span>
            <div class="role-switcher">
              ${[1,5,6,9].map((id) => {
                const su = getUser(id);
                return `<button class="role-btn ${state.currentUserId === id ? 'active' : ''}" onclick="MyHRIS.switchRole(${id})">${su.role}</button>`;
              }).join('')}
            </div>
            <button class="icon-btn" onclick="MyHRIS.openNotifs()" aria-label="Notifikasi"><i class="fa-regular fa-bell"></i>${unread ? `<span class="bell-dot">${unread}</span>` : ''}</button>
          </header>
          ${renderContent()}
        </main>
        <nav class="mobile-nav">
          ${nav.slice(0, 5).map((n) => `<button class="mnav-btn ${state.activeTab === n.key ? 'active' : ''}" onclick="MyHRIS.go('${n.key}')"><i class="fa-solid ${n.icon}"></i><span>${n.label.split(' ')[0]}</span></button>`).join('')}
        </nav>
      </div>`;
  };

  /* ---------------- PUBLIC ACTIONS ---------------- */
  window.MyHRIS = {
    state, closeModal, toast,
    go(tab) { state.activeTab = tab; render(); },
    switchRole(id) {
      state.currentUserId = id;
      state.activeTab = isAdminShell(getUser(id)) ? 'dashboard' : 'home';
      toast(`Beralih ke mode ${getUser(id).role} (${getUser(id).nama})`, 'success');
      render();
    },
    setSearch(v) { state.empSearch = v; render(); },
    setEmpFilter(k, v) { if (k === 'role') state.empRoleFilter = v; else state.empDeptFilter = v; render(); },
    setReportTab(t) { state.reportTab = t; render(); },
    setGeo(m) { state.geoMode = m; render(); },
    setReqType(t) { state.reqType = t; render(); },
    setCutiSub(s) { state.cutiSub = s; render(); },
    setApprover(id) { state.reqApproverId = id; render(); },
    toggleActive(id) {
      const u = getUser(id); u.aktif = !u.aktif;
      addAudit('user', `${u.aktif ? 'Aktifkan' : 'Nonaktifkan'} ${u.nama}`);
      toast(`${u.nama} ditandai ${u.aktif ? 'Aktif' : 'Nonaktif / Resign'}.`, 'success'); render();
    },
    doClockIn() {
      const u = getUser(), inside = state.geoMode === 'inside';
      state.attendance.unshift({ id: Date.now(), user_id: u.id, tanggal: '2026-12-23', masuk: '08:04', pulang: '-', tipe: inside ? 'On-Site' : 'Work From Home', status: inside ? 'Approved' : 'Pending', note: inside ? 'Dalam radius kantor (24 m)' : 'Luar radius (1,4 km) — Selfie demo' });
      if (inside) state.hadirBulan[u.id] = (state.hadirBulan[u.id] || 0) + 1;
      else addNotif('Absensi Selfie Baru', `${u.nama} absen Work From Home (menunggu approval).`, 'approval');
      addAudit('attendance', `${u.nama} Clock In (${inside ? 'On-Site' : 'WFH + Selfie'})`);
      toast(inside ? 'Clock In On-Site langsung disetujui!' : 'Clock In WFH + selfie terkirim ke atasan.', 'success'); render();
    },
    submitReq() {
      const u = getUser();
      if (!state.reqNote.trim()) return toast('Keterangan wajib diisi.', 'error');
      const finalType = state.reqType === 'Cuti' && state.cutiSub === 'Khusus' ? 'Cuti Khusus' : state.reqType;
      const hrs = finalType === 'Lembur' ? 2 : 0;
      if (finalType === 'Cuti') {
        if (u.sisa_cuti < 1) return toast('Sisa cuti tidak cukup.', 'error');
        u.sisa_cuti = Math.max(0, u.sisa_cuti - 1);
      }
      state.requests.unshift({ id: Date.now(), user_id: u.id, atasan_id: state.reqApproverId, tipe: finalType, start: state.reqStart, end: state.reqEnd, hours: hrs, ket: state.reqNote.trim(), status: 'Pending', reason: '' });
      addNotif(`Pengajuan Baru: ${finalType}`, `${u.nama} mengirim ke ${getUser(state.reqApproverId).nama}.`, 'approval');
      addAudit('pengajuan', `${u.nama} mengajukan ${finalType} ke ${getUser(state.reqApproverId).nama}`);
      state.reqNote = ''; toast('Pengajuan terkirim ke approver!', 'success'); render();
    },
    cancelReq(id) {
      const idx = state.requests.findIndex((q) => q.id === id);
      if (idx < 0) return;
      const q = state.requests[idx];
      if (q.tipe === 'Cuti') getUser(q.user_id).sisa_cuti += 1;
      state.requests.splice(idx, 1);
      addAudit('pengajuan', `Batalkan ${q.tipe} #${id}`);
      toast('Pengajuan dibatalkan & kuota cuti kembali.', 'success'); render();
    },
    approveReq(id) {
      const q = state.requests.find((x) => x.id === id); if (!q) return;
      q.status = 'Approved'; addAudit('pengajuan', `Setujui ${q.tipe} dari ${getUser(q.user_id).nama}`);
      toast('Pengajuan disetujui!', 'success'); render();
    },
    rejectReq(id) {
      const q = state.requests.find((x) => x.id === id); if (!q) return;
      q.status = 'Rejected'; if (q.tipe === 'Cuti') getUser(q.user_id).sisa_cuti += 1;
      addAudit('pengajuan', `Tolak ${q.tipe} dari ${getUser(q.user_id).nama}`);
      toast('Pengajuan ditolak (kuota cuti dikembalikan).'); render();
    },
    approveAtt(id) {
      const a = state.attendance.find((x) => x.id === id); if (!a) return;
      a.status = 'Approved'; state.hadirBulan[a.user_id] = (state.hadirBulan[a.user_id] || 0) + 1;
      addAudit('attendance', `Setujui absensi ${a.tipe} ${getUser(a.user_id).nama}`);
      toast('Absensi disetujui & masuk hitung transport!', 'success'); render();
    },
    rejectAtt(id) {
      const a = state.attendance.find((x) => x.id === id); if (!a) return;
      a.status = 'Rejected'; addAudit('attendance', `Tolak absensi ${a.tipe} ${getUser(a.user_id).nama}`);
      toast('Absensi ditolak.'); render();
    },
    previewSelfie(nama, tipe, jam) {
      openModal({
        title: `Foto Verifikasi Selfie — ${nama}`,
        sub: `${tipe} • Clock In ${jam} WIB (Simulasi Demo)`,
        body: `<div style="background:var(--oat);border:1px solid var(--sand);border-radius:18px;padding:34px;text-align:center"><i class="fa-solid fa-user-check" style="font-size:64px;color:var(--chestnut)"></i><div style="margin-top:12px;font-weight:800">Foto Selfie Terverifikasi GPS</div><div class="card-sub">Pada aplikasi asli (Node.js + Expo), foto kamera asli tampil dari server.</div></div>`,
        foot: `<button class="btn btn-primary" onclick="MyHRIS.closeModal()">Tutup</button>`,
      });
    },
    openEvalKpi(uid) {
      const u = getUser(uid), k = state.kpi[uid] || { att: 85, prod: 80, qual: 80, team: 80, notes: '' };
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
      state.kpi[uid] = { ...state.kpi[uid], prod: Number(document.getElementById('kp').value) || 0, qual: Number(document.getElementById('kq').value) || 0, team: Number(document.getElementById('kt').value) || 0 };
      addAudit('kpi', `Perbarui nilai KPI ${getUser(uid).nama}`); closeModal();
      toast('KPI disimpan & langsung sinkron ke Payroll!', 'success'); render();
    },
    toggleFinalize() {
      state.isPayrollFinal = !state.isPayrollFinal;
      addAudit('payroll', state.isPayrollFinal ? 'Finalisasi payroll periode 12/2026' : 'Reset status final payroll');
      toast(state.isPayrollFinal ? 'Payroll difinalisasi! Slip tersedia.' : 'Status final di-reset.', 'success'); render();
    },
    openSettings() {
      openModal({
        title: 'Ubah Skema Auto-Calculate',
        body: `<div class="field"><label>Transport / Hari (Rp)</label><input id="stTrans" type="number" class="input" value="${state.settings.transport_per_day}" /></div>
               <div class="field"><label>Tunj. Komunikasi (Rp)</label><input id="stKom" type="number" class="input" value="${state.settings.comm_allowance}" /></div>
               <div class="field"><label>Insentif KPI Grade A (%)</label><input id="stKA" type="number" class="input" value="${state.settings.kpi_a}" /></div>`,
        foot: `<button class="btn btn-outline" onclick="MyHRIS.closeModal()">Batal</button><button class="btn btn-primary" onclick="MyHRIS.saveSettings()">Simpan</button>`,
      });
    },
    saveSettings() {
      state.settings.transport_per_day = Number(document.getElementById('stTrans').value) || 0;
      state.settings.comm_allowance = Number(document.getElementById('stKom').value) || 0;
      state.settings.kpi_a = Number(document.getElementById('stKA').value) || 0;
      addAudit('payroll', 'Perbarui rumus otomatis payroll'); closeModal();
      toast('Rumus diperbarui & payroll dihitung ulang!', 'success'); render();
    },
    openAddEmp() {
      openModal({
        title: 'Tambah Karyawan Baru',
        body: `<div class="field"><label>Nama Lengkap</label><input id="eNama" class="input" placeholder="Contoh: Nadia Putri" /></div>
               <div class="field"><label>NIK</label><input id="eNik" class="input" placeholder="OFF-04" /></div>
               <div class="field"><label>Role (Dinamis RBAC)</label><select id="eRole" class="input">${state.roles.filter((r) => r.name !== 'Admin').map((r) => `<option>${r.name}</option>`).join('')}</select></div>
               <div class="field"><label>Departemen</label><select id="eDept" class="input">${state.departments.map((d) => `<option>${d.name}</option>`).join('')}</select></div>`,
        foot: `<button class="btn btn-outline" onclick="MyHRIS.closeModal()">Batal</button><button class="btn btn-sage" onclick="MyHRIS.saveEmp()">Simpan</button>`,
      });
    },
    saveEmp() {
      const nama = document.getElementById('eNama').value.trim();
      const nik = document.getElementById('eNik').value.trim();
      if (!nama || !nik) return toast('Nama & NIK wajib diisi.', 'error');
      const id = Date.now();
      state.users.push({ id, nik, nama, email: `${nik.toLowerCase()}@myhris.id`, role: document.getElementById('eRole').value, dept: document.getElementById('eDept').value, atasan_id: 6, sisa_cuti: 12, status_jp: 'Tidak', ptkp: 'TK/0', bank: '-', rek: '-', aktif: true, kontrak: null });
      state.hadirBulan[id] = 18; addAudit('user', `Tambah karyawan ${nama} (${nik})`); closeModal();
      toast(`${nama} berhasil ditambahkan!`, 'success'); render();
    },
    openBulkParent() {
      const eligible = state.users.filter((u) => u.aktif && u.role !== 'Admin' && (u.role === 'Manager' || u.role === 'Direktur' || getRoleDef(u.role).permissions.includes('approvals.view')));
      openModal({
        title: 'Atur 1 Parent Atasan',
        sub: 'Admin & Officer tidak dapat ditargetkan sebagai parent.',
        body: eligible.map((u) => `<div class="list-row"><div><strong>${u.nama}</strong><div class="card-sub">${u.role} • ${u.dept}</div></div><button class="btn btn-sm btn-primary" onclick="MyHRIS.applyBulkParent(${u.id})">Pilih</button></div>`).join(''),
      });
    },
    applyBulkParent(aid) {
      state.users.forEach((u) => { if (u.role !== 'Admin' && u.id !== aid) u.atasan_id = aid; });
      addAudit('user', `Atur 1 parent approver ke ${getUser(aid).nama}`); closeModal();
      toast(`Semua karyawan diarahkan ke ${getUser(aid).nama}.`, 'success'); render();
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
      state.departments.push({ id: Date.now(), name: n }); addAudit('department', `Tambah departemen ${n}`);
      closeModal(); toast('Departemen ditambahkan!', 'success'); render();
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
      state.holidays.push({ id: Date.now(), date: d, name: n }); addAudit('holiday', `Tambah libur ${n} (${d})`);
      closeModal(); toast('Hari libur ditambahkan!', 'success'); render();
    },
    openCreateRole() {
      openModal({
        title: 'Buat Role Baru (RBAC)',
        body: `<div class="field"><label>Nama Role</label><input id="rName" class="input" placeholder="Contoh: HR Generalist / Finance" /></div>
               <div class="field"><label>Gaji Pokok (Rp)</label><input id="rGaji" type="number" class="input" value="6000000" /></div>
               <div class="field"><label>Pilih Hak Akses</label><div style="display:flex;gap:6px;flex-wrap:wrap">
                 ${PERMISSIONS.map((p) => `<label class="chip" style="display:inline-flex;gap:5px;align-items:center"><input type="checkbox" class="rperm" value="${p.key}" ${p.group === 'Self-Service' ? 'checked' : ''} /> ${p.label}</label>`).join('')}
               </div></div>`,
        foot: `<button class="btn btn-outline" onclick="MyHRIS.closeModal()">Batal</button><button class="btn btn-primary" onclick="MyHRIS.saveRole(null)">Buat Role</button>`,
      });
    },
    openEditRole(rid) {
      const r = state.roles.find((x) => x.id === rid); if (!r) return;
      openModal({
        title: `Edit Role & Izin — ${r.name}`,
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
        const r = state.roles.find((x) => x.id === rid);
        if (r.name === 'Admin' && !perms.includes('rbac.manage')) perms.push('rbac.manage');
        r.permissions = perms; if (r.name !== 'Admin') r.gaji_pokok = Number(document.getElementById('rGaji').value) || 0;
        addAudit('role', `Perbarui izin role ${r.name} (${perms.length} izin)`);
      } else {
        const name = document.getElementById('rName').value.trim();
        if (!name || !perms.length) return toast('Nama role & minimal 1 izin wajib.', 'error');
        state.roles.push({ id: Date.now(), name, is_system: false, gaji_pokok: Number(document.getElementById('rGaji').value) || 0, tunjangan_tetap: 1000000, desc: 'Role kustom RBAC', permissions: perms });
        addAudit('role', `Buat role kustom "${name}" (${perms.length} izin)`);
      }
      closeModal(); toast('Role & RBAC tersimpan!', 'success'); render();
    },
    openNotifs() {
      openModal({
        title: 'Notifikasi',
        body: state.notifications.map((n) => `<div class="list-row" style="${!n.read ? 'background:var(--latte);padding:10px;border-radius:12px' : ''}"><div><strong>${n.title}</strong><div class="card-sub">${n.msg} • ${n.time}</div></div>${!n.read ? '<span class="badge b-warn">Baru</span>' : ''}</div>`).join(''),
        foot: `<button class="btn btn-outline" onclick="MyHRIS.markAllRead()">Tandai Dibaca</button><button class="btn btn-primary" onclick="MyHRIS.closeModal()">Tutup</button>`,
      });
    },
    markAllRead() { state.notifications.forEach((n) => { n.read = true; }); closeModal(); render(); },
    resetDemo() { localStorage.removeItem(STORE_KEY); state = defaultState(); toast('Data demo di-reset ke awal!', 'success'); render(); },
  };

  render();
})();
