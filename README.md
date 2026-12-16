# DocForge

Every college office knows the week before a seminar ends: a hundred certificates to fill in by hand, then fee receipts, then a few experience certificates for staff who are leaving. DocForge makes them all in one go from a spreadsheet: one row, one document. Pick a template, open your spreadsheet, check each page on screen, then print them all or save them as one PDF. Totals, GST and amounts in words (in lakh and crore) are worked out for you. It runs entirely in the browser: no server, no database, no sign-in. Spreadsheets, logos and signatures stay on the device (browser storage) and can be saved to and opened from a file.

## What it does

- Data: open a CSV file from any spreadsheet program or an Excel .xlsx file (the first sheet; dates in Excel are read as dates), or paste rows copied from Excel or Google Sheets. The first row holds the column names. Rows and columns can be edited, added, renamed and removed in the app. A spreadsheet with the right columns can be downloaded to fill in. Up to 5,000 rows and 40 columns.
- Fields: each template asks for a few details, such as a name or a date. DocForge matches them to the columns by name, and the user can change the match. A detail that is the same for everyone (a seminar's name, an academic year) can be typed once. Certificate, receipt and reference numbers can be made automatically from a prefix and a starting number.
- Wording: every line of text can be changed. A field or column name in double curly brackets, like {{name}}, is filled in from each row; text in double square brackets is left out when a field in it is empty; two stars make text bold.
- Design: institution or business name, address, logo, up to three people who sign (with optional signature pictures), colour, border, lettering, A4 landscape or portrait, date style, seal, and a SAMPLE mark for trying out. A live preview sits beside the form (above it on a phone).
- Preview: every document, one at a time, with search, and a list of checks before printing: missing names or dates, dates that cannot be read, repeated numbers, unknown fields in the wording, wrong-length GSTINs, unusual GST rates, amounts that are not numbers.
- Print: all documents, a range, or one, one per A4 page, through the browser's print window (choose "Save as PDF" for one PDF). Or download one web page with all of them, to print on any computer.
- Real-life templates:
  - Participation certificates for a two-day national seminar (also suits a workshop or sports day).
  - Merit certificates for first, second and third places at a college sports meet (1, 1st and First are all printed as "First").
  - Fee receipts for a college: each fee is a column, the total and the total in words are worked out, and each page holds a student copy and an office copy.
  - GST invoices for a small shop: several items per invoice, HSN or SAC codes, CGST and SGST for a buyer in the same state or IGST for one in another state, a tax summary by rate, round-off, the amount in words and bank details.
  - Experience certificates for staff who are leaving, with the length of service worked out from the two dates.
  - A blank template, as a letter or a certificate, for anything else.
- Projects saved and opened as JSON files; the data downloaded as CSV.
- Installs as an app on phones and computers and works offline. Light and dark themes.

All the sample institutions, businesses, people and GST numbers are invented (Sample Institute of Science and Technology, Sample Traders, GSTINs written as 32XXXXXXXXXX1ZX). Every sample page is marked SAMPLE until the user turns the mark off.

GST rules and rates change, and they differ for some goods, services and businesses. DocForge does not check GST rates, HSN or SAC codes, or GSTINs against the GST records. Check the invoice rules that apply to your business with your accountant before you use these invoices.

## Files

- `index.html` the page
- `js/words.js` Indian number style, amounts in words (lakh, crore, paise), reading and printing dates, length of service (no page code; can be tested on its own with Node)
- `js/sheet.js` reading CSV and Excel .xlsx files, writing CSV (no page code; can be tested with Node)
- `js/templates.js` the templates, their sample data and the list of state codes
- `js/docs.js` the engine: matching fields to columns, filling the wording, invoice and receipt totals, building each page, the checks (no page code; can be tested with Node)
- `js/app.js` screens, saving, printing
- `css/app.css` the app's styles; `css/doc.css` the printed pages
- `sw.js` offline support; `manifest.webmanifest` and `icons/` for installing

## Methods

- Columns: names are tidied (spaces trimmed, repeated names numbered, curly brackets removed). A field is matched to a column whose name equals one of the field's usual names (for example Name, Student Name, Participant), then to a column whose name contains one.
- Merge fields: {{ }} names are compared without capitals, spaces or punctuation, so {{Register No}} and {{registerno}} are the same. Extra fields: {{institution}}, {{place}}, {{today}}, {{total}}, {{total_words}} and, for experience certificates, {{service}}.
- Dates: 2026-11-14, 14/11/2026 (day first), 14-11-26, 14.11.2026, 14 Nov 2026, November 14, 2026, and Excel date numbers are read; anything else is printed as typed.
- Numbers: ₹, Rs., commas and a closing /- are ignored; amounts are printed in the Indian style (1,23,456.00). Words: Indian numbering (thousand, lakh, crore; crores above 99 are named in full, as in "One Hundred Crore"), paise in words, ending in "Only".
- Places: 1, 1st and I print as First; likewise up to Tenth. Words such as First or Gold are printed as typed.
- Length of service: whole years and months from the joining date to the relieving date, both days counted (a part month is not counted; under a month, in days).
- Receipts: the total is the sum of the ticked fee columns that hold numbers; empty fees are left off the receipt.
- GST invoices: rows that share an invoice number make one invoice; the first row's date and buyer are used. Each line's taxable value is quantity × rate, or with "rates include GST", quantity × rate ÷ (1 + GST rate ÷ 100), rounded to the paisa. Tax is worked out on the total taxable value at each rate, rounded to the paisa. When the place of supply (from its column, or else the first two digits of the buyer's GSTIN, or else your own state) is your state, half the GST is CGST and half SGST; otherwise it is IGST. The total can be rounded to whole rupees, with the round-off shown on the invoice.
- Pages: A4 at 210 × 297 mm (297 × 210 mm landscape), with no browser margins; the borders are inside the page. Logos and signatures are shrunk to at most 500 pixels before they are kept, and are stored once in the page's styles rather than once a page, so a file of hundreds of certificates stays small.

DocForge fills in what it is given. Read the documents before you sign, stamp or send them.
