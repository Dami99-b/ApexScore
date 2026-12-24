# ApexScore

A credit risk assessment prototype for lenders. ApexScore combines behavioral signals, traditional financial data and loan recommendations to evaluate applicants in real time.

**Live app: [apexscore.vercel.app](https://apexscore.vercel.app)**. Choose **Try the demo**; no account is needed. Every applicant is synthetic, so no real person's financial data is used.

![ApexScore](https://img.shields.io/badge/Status-Prototype-blue) ![React](https://img.shields.io/badge/React-18.3-blue) ![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue) ![FastAPI](https://img.shields.io/badge/FastAPI-Backend-teal)

---

## Overview

ApexScore addresses a core challenge in lending: how do you accurately assess creditworthiness when traditional credit bureau data is incomplete or unavailable? The platform ingests multiple data signals—device fingerprints, SIM registration status, geolocation patterns, network metadata, and loan repayment history—then synthesizes them into a single, actionable risk score.

Analysts search applicants by email, see the risk profile, and can export it as a PDF report.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                           Frontend                                   │
│                    React + Vite + TypeScript                        │
│                                                                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │
│  │   Landing    │  │  Dashboard   │  │    Admin     │              │
│  │    Pages     │  │   Search     │  │   Settings   │              │
│  └──────────────┘  └──────────────┘  └──────────────┘              │
│                              │                                       │
└──────────────────────────────┼───────────────────────────────────────┘
                               │
              ┌────────────────┴────────────────┐
              │                                 │
              ▼                                 ▼
┌──────────────────────────┐    ┌──────────────────────────────────┐
│     Cloud Backend        │    │      FastAPI Risk Engine         │
│   (PostgreSQL + Auth)    │    │   apexscore.onrender.com         │
│                          │    │                                  │
│  • Authentication        │    │  • Applicant Data Generation     │
│  • User Profiles         │    │  • BSI Score Calculation         │
│  • Search History        │    │  • Recommendation Engine         │
│  • Row-Level Security    │    │  • Credit Report Simulation      │
│                          │    │  • Financial Profile Analysis    │
│                          │    │                                  │
└──────────────────────────┘    └──────────────────────────────────┘
```

---

## Core Features

### Applicant Search & Risk Assessment
- Search loan applicants by email address
- Real-time risk scoring with color-coded indicators (Low/Medium/High)
- Full-screen responsive applicant detail view across all devices
- Intelligent lending recommendations with reasoning

### Behavioral Stability Index (BSI)
The BSI measures non-traditional creditworthiness signals:
- **Location Consistency** – How stable is the applicant's declared location vs. actual IP geolocation?
- **Device Stability** – Single device usage vs. frequent device switching
- **SIM Stability** – SIM card changes and registration verification
- **IP Region Match** – Does network location match declared address?
- **Travel Frequency** – Unusual mobility patterns that may indicate fraud

### Traditional Financial Data (TFD)
- Outstanding debt tracking across institutions
- Complete loan history with repayment status
- Bank account verification
- Multi-currency support (NGN, USD, GBP)

### Financial Profile & Credit Reports
- Monthly income with verification source
- Detailed expenditure breakdown (Housing, Transportation, Utilities, etc.)
- Debt-to-income ratio calculation
- Credit bureau reports (Experian, Equifax, TransUnion, etc.)
- Credit score and rating assessment

### Recommendations
Each applicant receives an intelligent lending recommendation:
- Decision (Approve / Approve with Conditions / High Risk)
- Recommended and maximum loan amounts
- Interest rate range based on risk
- Repayment period suggestions
- Detailed reasoning and conditions

### Demo Mode
- Opens the whole app without an account
- Keeps the history and profile in the browser, and clears them on exit
- Takes over when the login server can't be reached, so the live link always works

### Search History
- Stored in the database for accounts, or in the browser for the demo
- Quick access to previous applicant lookups

### PDF Export
- Export individual applicant reports
- Batch export multiple applicants
- Risk indicators, loan history and recommendation in each report

### Admin Settings
- Configurable risk rules and thresholds
- Custom banking form templates with field management
- Global compliance policies
- Open Banking document request simulation
- Region-filtered financial institution selection
- Request history with re-download capability

### Chat Interface
- Email-based applicant search via chat
- One-tap sample applicants for low, medium and high risk
- Retries and says so while the scoring server wakes up (it sleeps when idle)

---

## Tech Stack

### Frontend
| Technology | Purpose |
|------------|---------|
| React 18 | UI framework with hooks |
| Vite | Build tool and dev server |
| TypeScript | Type safety throughout |
| Tailwind CSS | Utility-first styling |
| shadcn/ui | Component library (Radix primitives) |
| React Router v6 | Client-side routing |
| TanStack Query | Server state management |
| Lucide React | Icon system |
| jsPDF | Client-side PDF generation |
| React Helmet Async | SEO meta management |
| Sonner | Toast notifications |

### Cloud Backend
| Component | Purpose |
|-----------|---------|
| PostgreSQL | User profiles, search history |
| Row-Level Security | Data isolation per user |
| Authentication | Email/password with email reset, and Google OAuth |

### Risk Engine (FastAPI)
| Endpoint | Purpose |
|----------|---------|
| `GET /api/search?email=` | Search applicant by email |
| `GET /api/applicant/{id}` | Get applicant by ID |
| `GET /api/applicants` | List all applicants |
| `GET /api/stats` | Platform statistics |
| `GET /api/applicant/{id}/financial-profile` | Financial data |
| `GET /api/applicant/{id}/credit-report` | Credit bureau data |
| `GET /api/applicant/{id}/full-report` | Complete applicant report |

The FastAPI backend runs on [apexscore.onrender.com](https://apexscore.onrender.com) and handles:
- Synthetic applicant data generation for testing
- BSI and ApexScore calculation algorithms
- Recommendation engine
- Multi-country support (Nigeria, USA, UK)

---

## Database Schema

### profiles
Stores user information after signup:
```sql
- id: UUID
- user_id: UUID (links to auth.users)
- email: TEXT
- first_name: TEXT
- last_name: TEXT
- work_email: TEXT
- institution: TEXT
- department: TEXT
- position: TEXT
- avatar_url: TEXT
- security_question: TEXT (unused)
- security_answer: TEXT (unused)
```

### search_history
Tracks every applicant search per user:
```sql
- id: UUID
- user_id: UUID
- applicant_email: TEXT
- applicant_name: TEXT
- apex_score: INTEGER
- risk_level: TEXT
- applicant_data: JSONB (full applicant object)
- searched_at: TIMESTAMP
```

Both tables have RLS policies ensuring users can only access their own records.

---

## Project Structure

```
src/
├── assets/              # Static images (logo, hero background)
├── components/
│   ├── dashboard/       # ApplicantDetail, ScoreExplanation, chat parts
│   ├── demo/            # Demo button and notice
│   ├── landing/         # Hero, Features, HowItWorks, CTA, Footer
│   └── ui/              # shadcn components
├── hooks/
│   ├── useAuth.tsx      # Accounts and demo mode
│   ├── useAuthStatus.ts # Is the login server up, and is Google on?
│   ├── useApplicantChat.ts  # Search chat shared by Home and Dashboard
│   ├── useSearchHistory.tsx # Search history CRUD
│   └── use-mobile.tsx   # Responsive breakpoints
├── integrations/
│   └── supabase/        # Database client + types
├── lib/
│   ├── api.ts           # FastAPI client (timeouts, retries) + types
│   ├── authStatus.ts    # Login server check
│   ├── guest.ts         # Demo data kept in the browser
│   ├── openBanking.ts   # Open Banking utilities
│   ├── pdfExport.ts     # PDF generation
│   ├── riskCalculator.ts # Score breakdown algorithms
│   └── utils.ts         # cn() helper
├── pages/
│   ├── Index.tsx        # Landing page
│   ├── Auth.tsx         # Login/Signup forms
│   ├── AuthCallback.tsx # OAuth redirect handler
│   ├── Home.tsx         # Logged-in home with chat
│   ├── Dashboard.tsx    # Search + history + applicant view
│   ├── Profile.tsx      # User settings
│   ├── AdminSettings.tsx # Risk rules, forms, requests
│   └── NotFound.tsx     # 404 page
└── index.css            # Tailwind + custom design tokens

supabase/
├── config.toml          # Project reference
└── migrations/          # Tables, access rules and the new-account trigger
```

---

## Design System

ApexScore uses a custom fintech theme with teal/cyan accents:

### Colors (HSL)
- **Primary**: `173 80% 35%` (teal)
- **Accent**: `180 100% 40%` (cyan)
- **Success**: `142 76% 36%` (green)
- **Warning**: `38 92% 50%` (amber)
- **Destructive**: `0 72% 51%` (red)

### Typography
- **Headlines**: Space Grotesk (400–700)
- **Body**: Inter (300–800)

### Custom Components
- `.glass-card` – Frosted glass effect for cards
- `.gradient-text` – Primary gradient on text
- `.glow-effect` – Animated border glow on hover
- `.shimmer` – Loading skeleton animation

Light is the default. The theme switch on the home page is remembered in the browser.

---

## Running Locally

```bash
# Clone the repository
git clone https://github.com/Dami99-b/ApexScore.git
cd ApexScore

# Install dependencies
npm install

# Start development server
npm run dev
```

The app runs at `http://localhost:8080`.

### Environment Variables

- `VITE_SUPABASE_URL`: Supabase project URL
- `VITE_SUPABASE_PUBLISHABLE_KEY`: public API key
- `VITE_SUPABASE_PROJECT_ID`: project identifier
- `VITE_API_URL` (optional): scoring API, `https://apexscore.onrender.com` by default

[docs/ACCOUNTS.md](docs/ACCOUNTS.md) explains how to set up accounts and Google sign-in.

### Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

GitHub Actions runs all four on every push.

---

## Routes

| Path | Description | Auth Required |
|------|-------------|---------------|
| `/` | Landing page with features and CTA | No |
| `/auth` | Sign in, sign up and password reset | No |
| `/auth/callback` | OAuth redirect handler | No |
| `/home` | Logged-in home with quick actions | Account or demo |
| `/dashboard` | Search applicants, view history | Account or demo |
| `/profile` | Edit user settings | Account or demo |
| `/admin` | Configure risk rules and forms | Account or demo |

---

## FastAPI Backend Details

The backend generates realistic synthetic data for demonstration. The same email always gives the same applicant. Code and tests: [apexscore-backend](https://github.com/Dami99-b/apexscore-backend). Key algorithms:

### ApexScore Calculation
```
ApexScore = (BSI Average × 0.6) + (TFD Score × 0.4)
```

Where:
- **BSI Average** = (Location + Device + SIM) / 3
- **TFD Score** starts at 60 and adjusts based on repayment history, defaults, and outstanding debt

### Risk Levels
- **Low**: ApexScore ≥ 75
- **Medium**: ApexScore 50–74
- **High**: ApexScore < 50

### Supported Countries
Each country has localized data:
- **Nigeria** (+234): GTBank, Access Bank, Opay, Moniepoint, etc.
- **USA** (+1): Chase, Bank of America, Wells Fargo
- **UK** (+44): Barclays, HSBC, Monzo, Revolut

### Loan Statuses
- Paid On Time
- Paid Early
- Paid Late
- Defaulted
- Restructured
- Active

---

## Authentication

1. **Email/password**: sign-up collects the analyst's institution, department and position. Forgotten passwords are reset through a link sent by email.
2. **Google OAuth**: one-click sign-in, and the profile is created automatically.
3. **Demo**: no account. Nothing leaves the browser except the applicant searches.

The sign-in page asks the login server what is available, so it only shows methods that work.

---

## Deployment

The frontend is deployed on Vercel with SPA routing configured in `vercel.json`:
```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

The FastAPI backend is deployed on Render at `apexscore.onrender.com`.

---

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/improvement`)
3. Commit changes (`git commit -m 'Add new feature'`)
4. Push to branch (`git push origin feature/improvement`)
5. Open a Pull Request

---

## License

Proprietary – All rights reserved.

---

## Support

For issues or questions, open a GitHub issue or contact the development team.
