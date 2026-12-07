# Gesture Effects

Efek visual interaktif lewat gestur tangan, langsung di browser — tanpa install aplikasi apa pun.

Tunjukkan gestur ke kamera dan efeknya muncul di layar:

| Gestur | Efek |
| --- | --- |
| Jempol ke bawah | Hujan |
| Dua tangan membentuk hati (love) | Hati |
| Rock (telunjuk + kelingking) | Disko |

Demo: `https://USERNAME.github.io/gesture-effects-web/`

## Cara pakai

1. Buka link demo di Chrome/Edge (desktop atau laptop dengan kamera).
2. Klik **Mulai Kamera**, lalu izinkan akses kamera.
3. Tunjukkan gestur di depan kamera. Gestur harus bertahan beberapa frame supaya tidak berkedip.

Saat pertama dibuka butuh internet sebentar untuk memuat model AI (MediaPipe dari CDN). Setelah itu efek berjalan lokal.

## Cara kerja

- **Deteksi tangan**: MediaPipe Hand Landmarker (21 titik per tangan, maksimal 2 tangan).
- **Deteksi gestur**: jarak antar landmark — jari lurus, jempol ke bawah, pasangan love, dan gestur rock. Logikanya ada di `gestures.js`.
- **Segmentasi orang**: MediaPipe Image Segmenter memisahkan orang dari latar, sehingga efek disko tampil **di belakang orang**.
- **Render**: Canvas 2D — hujan, hati, dan sorotan disko digambar per frame.
- Kamera diproses sepenuhnya di browser; tidak ada gambar yang dikirim ke server.

## Jalankan lokal

Butuh Python atau server statis lain (kamera diblokir di `file://`):

```powershell
cd web_deploy
python -m http.server 8000
```

Buka `http://localhost:8000/`.

## Teknologi

- JavaScript ES modules + Canvas 2D
- [MediaPipe Tasks Vision](https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/) (CDN)
- Hosting statis: GitHub Pages
