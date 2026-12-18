# Team PIXEL PIRATES — Tailored Tech Stack & Execution Plan
**Hackathon:** Junction 2027 (Advantage Vidarbha 2027)  
**Problem Statement:** Problem 2 — The Missing Spare Part  
**Team Members:** Siddhant Wankhade, Sanket Timande, Om Taskar  

---

## 1. Team Skill Audit (Based on Your Resumes)

Your team has a strong, complementary mix of **Frontend/Real-Time Systems**, **Python AI/RAG/FastAPI**, and **Data Modeling/Workflow/Database Design**:

| Team Member | Core Resume Strengths | Best Hackathon Role |
| :--- | :--- | :--- |
| **Siddhant Wankhade** | React.js, Tailwind CSS, Node.js, Socket.io, Vercel, Render, REST APIs, Claude API | **Frontend Lead & Real-Time UI** (Engineer SOS Console, Supplier Dashboard, Role Switcher, Vercel Deployment) |
| **Sanket Timande** | Python, FastAPI, Groq LLM, LangChain, FAISS/ChromaDB, Pandas, SQLite, ReportLab, Railway | **AI & Backend Lead** (FastAPI API, Groq LLM Messy-Data Normalizer, Vector/Fuzzy Part Matcher, PDF Gate-Pass Generator) |
| **Om Taskar** | Data Modeling, Validation Rules, Approval Workflows, SQL/MySQL, Data Import, Dashboards | **Data Architect, Workflow Designer & Pitch Lead** (Vidarbha Factory Dataset, Approval/Gate-Pass State Rules, Testing, Demo Video & Submission Portal) |

> **Why not build this on Salesforce?** While Om has strong Salesforce skills, Round 1 requires a public, zero-login **Live Demo URL** that judges can test in 60 seconds. Building a unified **React + FastAPI** web app is much faster to deploy publicly, while Om's expertise in **data schemas, approval processes, validation rules, and dashboards** directly shapes the core business logic of the app.

---

## 2. Recommended Unified Tech Stack

Every tool below is already on your team's resumes—meaning **zero learning curve** tonight:

* **Frontend:** React.js (Vite) + Tailwind CSS *(Siddhant + Sanket)*
* **Backend API:** Python + FastAPI *(Sanket)*
* **AI Normalization Engine:** **Groq LLM** *(Sanket)* — ultra-fast inference to clean messy factory spreadsheets (e.g., `"SKF 6205 2RS brg old stock"` $\rightarrow$ structured JSON).
* **Smart Part Matching:** **FAISS / ChromaDB** or **`rapidfuzz`** *(Sanket + Siddhant)* — matches broken part descriptions even with typos or different wording.
* **Database:** **SQLite** (with pre-seeded JSON/CSV loaded on startup) *(Sanket + Om)* — zero external DB setup issues.
* **Downloadable Gate-Pass:** **ReportLab** *(Sanket)* — generates a real, printable PDF Digital Gate-Pass when a supplier approves an SOS.
* **Real-Time / Live Alerts (Optional Bonus):** **Socket.io** *(Siddhant + Sanket)* — or simple API polling/refresh if time is tight.
* **Deployment:** **Vercel** (Frontend) + **Render / Railway** (Backend) *(Siddhant + Sanket)*

---

## 3. How We Solve Problem 2 Using Your Exact Skills

### Step 1: Messy Inventory Ingestion & Normalization *(Sanket + Om)*
* **The Problem:** Local factories in Hingna MIDC, Butibori, and Kalmeshwar store spare-part dead-stock in messy Excel/CSV sheets with inconsistent names.
* **Your Solution:**
  * **Om** designs a realistic 20-item dataset of messy Nagpur/Vidarbha industrial spare parts (bearings, V-belts, contactors, solenoid valves, motors) with locations and distances.
  * **Sanket** builds `POST /api/inventory/normalize` using **Pandas** + **Groq LLM** to parse raw messy text/CSV rows into clean fields (`part_number`, `brand`, `category`, `normalized_name`, `quantity`).

### Step 2: Emergency SOS Search & Smart Matching *(Sanket + Siddhant)*
* **The Problem:** When a machine breaks, engineers waste hours calling dealers, and normal keyword search fails on typos.
* **Your Solution:**
  * **Siddhant** builds the **Engineer SOS Console** in React + Tailwind with 3 one-click *"Try Sample Breakdown"* buttons so judges can test instantly.
  * **Sanket** builds `POST /api/sos/match` using **FAISS** (or `rapidfuzz` + keyword scoring) to rank nearby dead-stock by **Match Score (%)** and **Distance (km)**.

### Step 3: Approval Workflow & Digital Gate-Pass *(Om + Sanket + Siddhant)*
* **The Problem:** Neighboring factories need quick, trackable authorization before letting spare parts leave their security gate.
* **Your Solution:**
  * **Om** defines the exact **SOS Approval Workflow** (`PENDING` $\rightarrow$ `ACCEPTED` $\rightarrow$ `DISPATCHED`) and validation rules (e.g., requested qty $\le$ available stock, mandatory pickup terms).
  * **Siddhant** builds a one-click **Role Switcher** (`Engineer` $\leftrightarrow$ `Supplier` $\leftrightarrow$ `Normalizer`) so judges can switch to the Supplier Dashboard and click **Approve & Issue Gate-Pass**.
  * **Sanket** uses **ReportLab** (or clean JSON + printable UI card) to generate an official **Digital Gate-Pass** with Pass ID, Timestamp, Issuing Plant, and Authorized Quantity.

---

## 4. Parallel Work Split (Build in 6–8 Hours)

Work in parallel so nobody is blocked waiting for someone else:

### Siddhant (Frontend & Deployment)
1. Scaffold React + Vite + Tailwind CSS.
2. Build the top navigation bar with the **3-Tab Role Switcher** (no login screen).
3. Build **Tab 1 (Engineer SOS)**: Search bar, urgency toggle, 3 sample buttons, ranked match cards, and "Send SOS Ping" button.
4. Build **Tab 2 (Messy Data Normalizer)**: Raw text input box + Before/After comparison table.
5. Build **Tab 3 (Supplier Dashboard)**: Incoming SOS alerts + "Approve & Issue Gate-Pass" button + Gate-Pass modal.
6. Connect to Sanket's FastAPI URL via `VITE_API_URL` and deploy to **Vercel**.

### Sanket (Backend, AI & Matching)
1. Initialize FastAPI with CORS enabled (`allow_origins=["*"]`).
2. Load Om's `seed_data.json` into SQLite/memory on startup.
3. Build the 6 core endpoints:
   * `GET /api/inventory`
   * `POST /api/inventory/normalize` (Groq LLM + regex fallback so it never crashes)
   * `POST /api/sos/match` (FAISS or `rapidfuzz` + distance ranking)
   * `POST /api/sos`
   * `GET /api/sos`
   * `POST /api/sos/{id}/accept` (updates stock + returns Gate-Pass data / PDF link)
4. Deploy FastAPI to **Render** or **Railway** and share the live API URL with Siddhant.

### Om (Data, Workflow, QA & Submission)
1. Create `seed_data.json` with 20 realistic, messy-to-clean Vidarbha factory spare parts (Hingna MIDC, Butibori, Wadi, Kalmeshwar).
2. Define validation rules & KPIs for the dashboard (e.g., *Total Dead-Stock Value Unlocked*, *Estimated Downtime Saved*).
3. Test the deployed Vercel + Render app end-to-end (including typos and edge cases).
4. Write the GitHub `README.md`, record the **90-second YouTube Unlisted Demo Video**, and fill all **8/8 fields** on the Junction 2027 submission portal.

---

## 5. Golden Rules for Round 1 Success
* **Zero Auth Wall:** Keep the one-click Role Switcher so judges test both sides in 30 seconds.
* **Always Have a Fallback:** If Groq LLM hits a rate limit during judging, Sanket's normalizer should seamlessly fall back to a clean Python regex/rule parser.
* **Submit Early:** Lock in all 8 checklist items on the portal at least 2 hours before the deadline—you can still polish and re-deploy until the window closes.