# Deploy ke GitHub Pages

Situs ini berupa file statis (HTML + JS + model), jadi bisa langsung di-hosting gratis di GitHub Pages. Syarat: akun GitHub dan Git (sudah terpasang di laptop ini).

Hasil akhir: `https://USERNAME.github.io/gesture-effects-web/` (buka lewat HTTPS supaya kamera diizinkan browser).

## 1. Buat repo kosong di GitHub

1. Buka https://github.com/new
2. **Repository name**: `gesture-effects-web`
3. Pilih **Public** (GitHub Pages gratis hanya untuk repo publik)
4. **JANGAN** centang "Add a README file" — biarkan repo benar-benar kosong
5. Klik **Create repository**

## 2. Push folder ini ke GitHub

Buka PowerShell, lalu jalankan (ganti `USERNAME` dengan username GitHub kamu):

```powershell
cd "C:\Users\L13\Desktop\python\gesture_effects\web_deploy"

git init
git add .
git commit -m "Gesture Effects web"
git branch -M main
git remote add origin https://github.com/USERNAME/gesture-effects-web.git
git push -u origin main
```

Kalau `git commit` gagal karena nama/email belum diatur, jalankan sekali:

```powershell
git config --global user.name "Nama Kamu"
git config --global user.email "email-github-kamu@contoh.com"
```

Saat `git push`, muncul jendela **Git Credential Manager** → klik **Sign in with your browser** → login GitHub → Authorize.

## 3. Aktifkan GitHub Pages

1. Buka halaman repo di GitHub → tab **Settings**
2. Menu kiri: **Pages**
3. **Source**: `Deploy from a branch`
4. **Branch**: `main`, folder `/ (root)` → **Save**
5. Tunggu 1–2 menit, lalu buka `https://USERNAME.github.io/gesture-effects-web/`

## 4. Mengubah situs nanti

Edit file di folder ini, lalu:

```powershell
git add .
git commit -m "Update"
git push
```

GitHub Pages otomatis diperbarui dalam ~1 menit.

## Troubleshooting

| Masalah | Solusi |
| --- | --- |
| Halaman 404 setelah Save | Tunggu 1–2 menit lalu refresh; pastikan branch `main` dan folder `/ (root)` |
| Kamera tidak muncul | Pastikan alamatnya `https://` (GitHub Pages otomatis HTTPS), lalu izinkan kamera di ikon gembok/kamera address bar |
| "Gagal memuat model" | Cek kedua file model ada di root repo: `hand_landmarker.task` dan `selfie_segmenter_landscape.tflite` |
| Push ditolak / minta login terus | Login ulang lewat jendela Git Credential Manager saat `git push` |
