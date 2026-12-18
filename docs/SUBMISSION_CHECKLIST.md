# Junction 2027 — Final Submission Portal Checklist (8/8)

Use these exact verified entries when submitting on the Junction 2027 (Advantage Vidarbha) portal:

1. **Project Title:**  
   `SparePulse — Hyper-Local Industrial SOS & Dead-Stock Exchange`

2. **Problem Statement:**  
   `Problem 2: The Missing Spare Part`

3. **Explain your Project in short (Elevator Pitch):**  
   `SparePulse eliminates multi-day factory line shutdowns across Vidarbha industrial hubs (Hingna MIDC, Butibori, Wadi, Kalmeshwar) by connecting maintenance engineers to idle dead-stock sitting in neighboring factories minutes away. It normalizes messy storekeeper spreadsheets into clean part records, matches urgent typo-filled SOS queries via rapidfuzz proximity scoring, and issues verifiable ReportLab Digital Gate-Passes for immediate runner pickup.`

4. **Description:**
   - **The Problem:** A ₹500 broken bearing or solenoid valve halts an entire production line while identical spare parts sit unused 4 km away, invisible due to messy offline Excel registers, phone-call chaos, and slow security gate paperwork.
   - **How It Works:** (1) Factories paste messy store logs into the AI/Regex Normalizer to index standardized parts. (2) Engineers trigger an emergency SOS (or click 1-click sample breakdowns) and receive fuzzy-matched local suppliers ranked by Match % and Distance (km). (3) Neighboring plants approve the SOS and instantly generate an official Digital Gate-Pass (printable + downloadable PDF) while inventory and downtime-saved KPIs update in real time.
   - **Tech Stack:** Next.js 15 (App Router, TypeScript, Tailwind CSS), Python FastAPI, SQLite, `rapidfuzz` fuzzy matching, Groq LLM + deterministic regex fallback, and ReportLab PDF generation.

5. **GitHub Repo URL:**  
   `https://github.com/xsid-69/NagpurMetroHackathon-Project`

6. **Live Demo URL:**  
   *(Paste your deployed Vercel URL after connecting `NEXT_PUBLIC_API_URL` to Render)*

7. **Demo Video URL:**  
   *(Upload `brag-output/brag.mp4` as YouTube Unlisted and paste the URL; verify in incognito)*

8. **Additional Notes for Judges:**  
   `Zero login wall — use the 3-tab role switcher at the top (01 Engineer SOS, 02 Data Normalizer, 03 Supplier Gate-Pass). Try sample queries like "6205 bearing", "siemens contactor 24v", or "festo solenoid vlv", or click any "Try Sample Breakdown" button. Note: If hosted on Render's free tier, the initial backend request may take ~30 seconds to wake up.`
