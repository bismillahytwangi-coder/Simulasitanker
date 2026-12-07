# SIMULASI BONGKAR MUAT KAPAL TANKER (3D Digital Twin) — v6

## Pembaruan Utama v6 (Perbaikan Matematis, Metodologi & Kapasitas Realistis)
1. **Kapasitas Tangki Timbun & Kapal Tanker CPO Realistis:**
   - **6 Tangki Timbun (API 650):** Standar **$6 \times 5.000\text{ ton} = 30.000\text{ ton}$** ($\approx 33.333\text{ m}^3$ pada densitas CPO $0,90\text{ ton/m}^3$ suhu $50^\circ\text{C}$, sesuai dimensi model CAD DXF $D=22\text{ m}, H=14\text{ m}$), lengkap dengan batas operasional aman **10% Minimum Heel / Dead Stock ($3.000\text{ ton}$)** hingga **90% Safe Working Capacity ($27.000\text{ ton}$)** serta opsi konfigurasi **$6 \times 3.000\text{ ton}$** dan **$6 \times 8.000\text{ ton}$**.
   - **Kapal Tanker CPO ($C$):** Rentang kapasitas realistis **$3.000 - 20.000\text{ ton}$** (default **$8.000\text{ ton}$** Handysize CPO Tanker), dilengkapi preset kelas kapal: **Coastal ($5.000\text{ ton}$)**, **Handysize ($8.000\text{ ton}$)**, dan **MR Parcel ($15.000\text{ ton}$)**.
   - **Laju Kedatangan & Pemompaan Realistis:** $\lambda = 0,01 - 0,20\text{ kapal/jam}$ (default $0,040\text{ kapal/jam} = 0,96\text{ kapal/hari}$), $Q_{\text{dermaga}} = 300 - 1.500\text{ ton/jam}$ (default $800\text{ ton/jam}$), dan waktu sandar/koneksi MLA/uji lab $T_{\text{setup}} = 1,0 - 4,0\text{ jam}$ (default $2,0\text{ jam}$).
2. **Validasi Matematis & Metodologi Hibrida (M/D/1 + DES + Neraca Massa Tertutup):**
   - **Dekomposisi Waktu Pelayanan Eksak:** $T_s = T_{\text{setup}} + \frac{C}{Q_{\text{dermaga}}}$ dan $\mu = \frac{1}{T_s}$.
   - **Rumus Antrian Analitik M/D/1 (Pollaczek–Khinchine):** $\rho = \frac{\lambda}{\mu}$, $L_q = \frac{\rho^2}{2(1-\rho)}$, $W_q = \frac{L_q}{\lambda}$, $W = W_q + T_s$.
   - **Simulasi Kejadian Diskrit (DES Poisson–FIFO) Sejati:** Proses kedatangan stokastik eksponensial $\Delta t = -\frac{\ln(1-U)}{\lambda}$, antrian kapal FIFO di zona labuh jangkar, rata-rata panjang antrian berbasis waktu $\bar{L}_{q,\text{sim}} = \frac{1}{\tau}\int_0^\tau N_q(t)\,dt$, serta kontrol kecepatan waktu simulasi (**1x, 3x, 10x, 25x**).
   - **Neraca Massa Tertutup (*Strict Conservation of Mass*):** Integrasi sub-langkah ($\Delta t \le 0,05\text{ jam}$) dengan *throttling* otomatis saat tangki mencapai batas penuh atau *dead stock* sehingga tidak ada massa CPO yang hilang dan efek *tank-induced berth blocking* terukur secara nyata.
