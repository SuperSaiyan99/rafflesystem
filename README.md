# 🎓 Alumni Raffle System (ARS)

> **A high-impact, stage-ready raffle and prize-drawing platform engineered specifically for Grand Alumni Homecomings, Batch Reunions, University Galas, and Alumni Association Events.**

---

## 🌟 Overview

The **Alumni Raffle System** transforms traditional paper raffles and static drawing apps into an electrifying live stage experience. Designed for large projector screens, LED walls, and multi-device LAN setups, it features:
- **Synchronized Two-Phase Slot Machine Reel** (Batch Year $\to$ Winning Alumnus).
- **Dynamic Category Manager** with customizable repeat rules and spin modes.
- **Second Chance Draw Engine** for events with surplus prizes.
- **Multi-Attribute Alumni Roster** with optional Ticket Numbers and Colleges/Departments.
- **Instant Search & One-Click CSV Audit Export** for committee transparency and sponsor liquidation.

```mermaid
flowchart LR
    A[👨‍💼 Admin Console] -->|Real-Time LAN Sync| B[🎪 Stage / Projector Screen]
    B --> C[🎁 Dynamic Prize Catalog]
    C --> D[🎰 Batch Reel Draw]
    D --> E[🏆 Winning Alumnus Draw]
    E --> F[🎉 Celebration & Live Audit]
    F --> G[📊 CSV Sponsor Export]
```

---

## ✨ Key Features

### 🎰 1. Two-Phase Alumni Slot Machine
- **Authentic Crowd Suspense**: Draws the winning **Batch Year** first (igniting batch cheers across the venue), then spins for the **Winning Alumnus**.
- **⚡ Instant Skip Animation**: Event running behind schedule? Tap the on-screen **Skip Animation** button or hit <kbd>Spacebar</kbd> anytime to instantly lock and reveal the winner.
- **Single-Spin Mode**: Categories can be configured for direct single draws (skipping the batch step) for rapid door prizes or grand raffles.

---

### 🏷️ 2. Dynamic Reusable Category Engine
Create custom prize tiers directly in the Admin Panel without touching code:
- **Custom Tier Names**: e.g., *"Diamond Sponsor Grand Draw"*, *"Silver Jubilee Special"*, *"Early Bird Door Prize"*.
- **Configurable Repeat Policies**:
  - `🔒 ONCE_PER_EVENT`: The alumnus who wins this category is permanently disqualified from winning in this category again for the entire event.
  - `🔁 ONCE_PER_CYCLE`: Winner is disqualified for the active cycle, but becomes eligible again if the event advances to a Second Chance cycle.
  - `🔄 UNLIMITED`: Open to all registered attendees regardless of prior wins.
- **Spin Reel Mode**: Toggle between **Two-Phase Draw** (Batch $\to$ Name) and **Direct Draw** (Name only).
- **Visual Branding**: Assign custom hex accent colors and icons (`Trophy`, `Star`, `Sparkles`, `Gift`, `Crown`, `Award`) per category.

---

### 👥 3. Multi-Attribute Alumni Roster
Manage attendee lists with alumni-specific metadata:
- **Alumnus Name & Batch Year** (Required).
- **Raffle Ticket Number / Stub ID** (Optional, e.g. `TKT-0842`).
- **College / Faculty / Chapter** (Optional, e.g. `College of Engineering`).
- **Bulk CSV Upload**: Paste hundreds of alumni records in one click:
  ```csv
  Juan Dela Cruz, 2010, T-101, College of Engineering
  Maria Santos, 2015, T-102, College of Nursing
  Carlos Reyes, 2008, T-103, College of Business
  ```

---

### 🔁 4. "Second Chance" Draw Engine (Surplus Prizes)
- **The Problem**: What happens when an event has 100 prizes but only 60 alumni in attendance?
- **The ARS Solution**: When all eligible alumni have won in the active cycle, the system cleanly prompts the operator with:
  > **`⭐ Start Second Chance (Cycle 2)`**
- Advancing the cycle resets eligibility for remaining prizes without deleting past winner history, celebrating repeat winners with shiny `⭐ 2x Winner • Cycle 2 Champion` badges.

---

### 📊 5. One-Click Winner Audit CSV Export
Generate committee reports and sponsor liquidation files instantly:
- Click **`Export CSV Report`** in the Admin Panel or Winners List to download a timestamped file: `alumni_raffle_winners_YYYY-MM-DD.csv`.
- **Export Columns**:
  - `Draw Rank`, `Prize Name`, `Category`, `Winner Name`, `Batch Year`, `Ticket Number`, `Department / College`, `Draw Cycle`, `Prize ID`, `Winner ID`.

---

### 🔍 6. Searchable Hall of Fame & Dispute Resolution
- **Live Search**: Instant filtering by Alumnus Name, Batch Year, Ticket Number, Prize Title, or Prize ID.
- **Dispute Breakdown Modal**: Click the inspect icon on any winner to view a detailed popup listing every prize won by that alumnus, along with category badges and cycle numbers.
- **Dual Display Modes**:
  - **Audit Table**: Full searchable table for committee verifications.
  - **Spotlight Stream**: Auto-cycling presentation carousel for stage projectors and LED backdrops.

---

### 🛡️ 7. Enterprise LAN Reliability & Security
- **Admin PIN Authorization**: Sensitive operations (database resets, alumnus deletions, round resets) require the `ADMIN_PIN` (default `1234`).
- **Optimistic State with Auto-Rollback**: Instant UI feedback backed by background server verification and failure recovery.
- **Multi-Device LAN Synchronization**: Polling keeps projector screens, stage tablets, and admin consoles synchronized in real-time.

---

## 🏗️ Architecture & Tech Stack

| Layer | Technologies | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS | High-performance interactive UI & stage animations |
| **Animation** | Framer Motion, Canvas Confetti | Reel physics, easing, and celebration effects |
| **Backend** | Node.js, Express, TypeScript | REST API, state synchronization, image streaming |
| **Database** | Prisma ORM, SQLite (`dev.db`) | Relational persistence with dynamic Category foreign keys |
| **Export Engine** | Client-side CSV Generator | Timestamped audit report exports |

---

## 🚀 Quick Start Guide

### Prerequisites
- **Node.js** (v18 or higher)
- **npm**

### 1. Clone & Install Dependencies

```bash
# Clone the repository
git clone https://github.com/your-username/rafflesystem.git
cd rafflesystem

# Install frontend dependencies
npm install

# Install backend dependencies
cd server
npm install
```

### 2. Initialize Database & Seed Default Categories

```bash
cd server
npx prisma generate
npx prisma db push
```

> **Note**: Default categories (`Major Alumni Draw`, `Grand Alumni Special`, `Early Bird Door Prize`) are automatically seeded into SQLite on startup.

### 3. Configure Environment (`server/.env`)

Create or edit `server/.env`:

```env
ADMIN_PIN=1234
PORT=3002
```

### 4. Run the Platform

**Start the Backend Server (Port 3002):**
```bash
cd server
npm run dev
```

**Start the Frontend Client (Port 3000):**
```bash
# In the root directory
npm run dev
```

Open **`http://localhost:3000`** in your browser.

---

## 🎮 Stage & Live Workflow

```
1. ⚙️ /admin     -> Configure Categories, Upload Alumni (CSV), Add Prizes
2. 🏠 /          -> Standby Stage (Cycling Batch Banner on Projector)
3. 🎁 /prizes    -> Host selects the active prize to play for
4. 🎰 /spin      -> Live Slot Reel (Batch -> Name) with Skip support
5. 🏆 /winners   -> Searchable Audit Ledger, Spotlight Stream & CSV Export
```

---

## ⌨️ Operator Shortcuts

| Key | Action | Description |
| :--- | :--- | :--- |
| <kbd>Spacebar</kbd> | **Skip Animation** | Instantly stops the reel and confirms the winner. |
| <kbd>Esc</kbd> | **Close Modal** | Closes the celebration winner modal. |

---

## 📄 License

Designed specifically for alumni associations, university foundations, and homecoming organizing committees. Released under the ISC License.
