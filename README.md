# CrumbPilot Sales & Billing App

A React + Vite frontend billing app for bakery salesmen.

## Features
- Create sales bills with customer, phone, salesman and date details
- Bakery product list: Milk Bread, Brown Bread, Bun, Doughnut, Cupcake, Cookies, Bread Toast and Rusk Toast
- Change quantity and selling rate for each bill
- Discount and optional 13% VAT calculation
- Record amount received and see outstanding balance
- Save bills in browser localStorage
- Search previous bills and reload a bill for reprinting
- Print a clean invoice using the browser print dialog

## Run on Windows
1. Install Node.js LTS from https://nodejs.org/
2. Extract this ZIP file.
3. Open the extracted `bakery-sales-billing` folder in VS Code.
4. Open Terminal > New Terminal.
5. Run:

   ```bash
   npm install
   npm run dev
   ```

6. Open the local URL shown in the terminal (usually http://localhost:5173).

## Important notes
- This is a frontend-only app. Bills are stored in the browser on the same computer/browser; they are not synced between devices.
- VAT is optional and set to 13% in the app. Confirm your business's actual tax treatment before using it on official invoices.
- To print or save as PDF, click **Save & print bill** and choose a printer or **Save as PDF** in the browser dialog.
- Product names and default rates are demo values. Update the `PRODUCTS` array in `src/App.jsx` with your bakery's actual products and rates.
"# Billsand-AcountingApp" 
"# BakeryBillsandAcountingApp" 
