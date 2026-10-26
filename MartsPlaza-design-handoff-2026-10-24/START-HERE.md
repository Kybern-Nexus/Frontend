# MartsPlaza design handoff — 24 October 2026

Latest HTML/CSS/JS design prototype and brand assets. No native Figma layers are included.

Run locally from prototype/: `python -m http.server 8000`, then open http://localhost:8000. No build step is required. External font delivery, where used, needs network; system fallback is available.

Sample accounts: buyer@example.com or merchant@example.com, password DemoPass123!x. All accounts, payments, uploads and messages are simulated. State is saved in browser localStorage. Reset demo clears local samples. Never enter real identity or bank details; verification uses fixed sample values.

Start with the homepage. Merchant navigation links to order issues, pickup orders and bank/KYC. Payout request history links to outcome walkthroughs; Help & support links to requests. Design system links to shared system-state patterns. Reviews start from completed sample orders.

All six remaining screen groups have design coverage and are ready for user review. This is not production frontend code or backend integration. See implementation-notes/REMAINING-UI-DESIGN.md and MERCHANT-VERIFICATION-DESIGN.md for proposed API work; README.md records contract reviews and validation. Older audit documents are historical baselines, superseded by the later dated notes where specified.

Validation scripts retain cloud preview ports; change their localhost port to your server before running. They require Python Playwright and Chromium. The exact source commit and artifact hashes are in manifest.json.
