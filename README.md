# wandiaditya07.github.io — Portfolio Hub & Demo Subprojects

Situs utama (head) berupa **Portofolio (Vue 3 + Vite)** yang di-host di root `/`, dengan sub-proyek demo yang terpasang di subfolder (contoh: `/getMedic/`).

## Struktur Folder
- `src/`, `public/`, `index.html`: Kode sumber **Portofolio** utama.
- `demos/`: Folder penampung sub-proyek demo statis (misalnya `demos/getMedic/`).
- `.github/workflows/deploy.yml`: Build Portofolio ke `dist/` dan otomatis membundel tiap folder di `demos/<nama>` ke `dist/<nama>/` saat push ke branch `Prod`.

## Pengembangan Lokal
```bash
npm install
npm run dev
```
- Portofolio utama: `http://localhost:5173/`
- Editor CMS lokal Portofolio: `http://localhost:5173/admin`
- Sub-proyek demo: `http://localhost:5173/getMedic/`

## Menambah Demo Sub-Project Baru
1. Taruh folder web/hasil build demo ke `demos/<nama-demo>/` (pastikan di dalamnya ada `index.html` dengan path aset relatif).
2. Tambahkan kartu proyek di `src/data.json` (atau lewat `/admin` lokal) dengan `"demo": "/<nama-demo>/"`.
3. `npm run build` otomatis menyalin `demos/<nama-demo>/` ke `dist/<nama-demo>/`.
