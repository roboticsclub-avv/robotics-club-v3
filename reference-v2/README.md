# Robotics Club AVV — Website v3.0

Official web platform for the **Robotics Club at Amrita Vishwa Vidyapeetham, Amaravati Campus**, featuring interactive 3D Spline robotics visuals, multi-theme support (Aurora, Cosmic, Deep Space), recruitment portal, digital member QR attendance, hardware inventory & requisition workflows, and role-based staff dashboard.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Static Export compatible with GitHub Pages & Vercel)
- **UI & Styling:** React 19, Tailwind CSS, CSS Modules, Motion, Lenis smooth scroll
- **3D Engine:** Spline (`@splinetool/react-spline`)
- **Backend & Auth:** Supabase (PostgreSQL, Row-Level Security, `SECURITY DEFINER` RPCs, Storage)
- **Documents & Exports:** Client-side official Requisition PDF (`jspdf` + `jspdf-autotable`), Attendance Excel/CSV export

---

## Local Setup

1. **Install dependencies:**
   ```bash
   cd reference-v2
   npm install
   ```

2. **Configure environment variables:**
   Copy `../.env.local.example` to `.env.local` inside `reference-v2/`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_publishable_anon_key
   ```

3. **Apply Supabase Production Hardening SQL:**
   Open **Supabase Dashboard → SQL Editor** and run [`sql/99_production_hardening.sql`](./sql/99_production_hardening.sql) to enable strict Row-Level Security, privilege-escalation guards, sequence-backed Member/Requisition IDs, and atomic hardware stock deduction/return triggers.

4. **Start development server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

---

## Production Build & Lint

```bash
npm run lint
npm run build
```
Static assets are exported to `reference-v2/out/` for zero-downtime deployment to GitHub Pages, Vercel, Cloudflare Pages, or any CDN.
