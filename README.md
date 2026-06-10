# Al Maqam Foundation Management System

## Deployment Guide (Vercel + Supabase)

### ধাপ ১ — GitHub এ Push করো
```bash
cd al-maqam
git init
git add .
git commit -m "initial commit"
git remote add origin https://github.com/YOUR-USERNAME/al-maqam.git
git push -u origin main
```

### ধাপ ২ — Supabase Database
- supabase.com → New project তৈরি করো
- Settings → Database → দুটো connection string কপি করো
  - Transaction Pooler (port 6543) → DATABASE_URL
  - Direct Connection (port 5432) → DIRECT_URL

### ধাপ ৩ — Vercel Backend
- vercel.com → New Project → server/ folder
- Framework: Other
- Build Command: `npx prisma generate && npm run build`
- Output Directory: `dist`
- Environment variables: .env.example দেখো

### ধাপ ৪ — Database Migration (local থেকে)
```bash
cd server
# .env ফাইলে DIRECT_URL সেট করো
npx prisma migrate deploy
npx prisma db seed
```

### ধাপ ৫ — client/vercel.json আপডেট
BACKEND_URL_HERE এর জায়গায় তোমার backend Vercel URL দাও
তারপর Git push করো

### ধাপ ৬ — Vercel Frontend
- vercel.com → New Project → client/ folder
- Framework: Vite (auto-detect)
- Build Command: `npm run build`
- Output Directory: `dist`

### Default Login Credentials
| Email | Password | Role |
|-------|----------|------|
| superadmin@almaqam.org | SuperAdmin@123 | Super Admin |
| admin@almaqam.org | Admin@123 | Admin |
| accountant@almaqam.org | Accountant@123 | Accountant |

⚠️ Deploy এর পরে সব password বদলাও!
