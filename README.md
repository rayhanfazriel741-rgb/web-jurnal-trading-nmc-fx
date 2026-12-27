# NMC FX Jurnal Trading

Platform jurnal trading modern untuk member **NMC FX** dengan motion scroll editorial, login member Google (Firebase Auth), penyimpanan cloud real-time (Firebase Firestore), analitik pair/sesi, kalkulator lot & risk-reward, serta simulasi probabilitas.

## Deploy ke Vercel

1. **Push ke GitHub** melalui panel GitHub di AI Studio.
2. Buka [vercel.com](https://vercel.com), pilih **Add New → Project**, lalu import repository GitHub tersebut.
3. Konfigurasi build sudah otomatis lewat `vercel.json`:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Klik **Deploy** hingga selesai dan dapatkan domain `https://nama-project.vercel.app`.
5. **Penting agar Login Google Member berjalan di Vercel**:
   - Buka **Firebase Console** → project `gen-lang-client-0555508320` → **Authentication** → **Settings** → **Authorized domains**.
   - Klik **Add domain** lalu masukkan domain Vercel Anda (contoh: `nama-project.vercel.app` tanpa `https://`).
