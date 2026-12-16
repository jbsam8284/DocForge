/* DocForge: the ready-made templates, their fields and their sample data.
   All names, institutions, numbers and GST numbers in the samples are invented placeholders. */
(function (root) {
  'use strict';

  var STATES = [['01', 'Jammu and Kashmir'], ['02', 'Himachal Pradesh'], ['03', 'Punjab'], ['04', 'Chandigarh'], ['05', 'Uttarakhand'], ['06', 'Haryana'], ['07', 'Delhi'],
    ['08', 'Rajasthan'], ['09', 'Uttar Pradesh'], ['10', 'Bihar'], ['11', 'Sikkim'], ['12', 'Arunachal Pradesh'], ['13', 'Nagaland'], ['14', 'Manipur'], ['15', 'Mizoram'],
    ['16', 'Tripura'], ['17', 'Meghalaya'], ['18', 'Assam'], ['19', 'West Bengal'], ['20', 'Jharkhand'], ['21', 'Odisha'], ['22', 'Chhattisgarh'], ['23', 'Madhya Pradesh'],
    ['24', 'Gujarat'], ['26', 'Dadra and Nagar Haveli and Daman and Diu'], ['27', 'Maharashtra'], ['29', 'Karnataka'], ['30', 'Goa'], ['31', 'Lakshadweep'], ['32', 'Kerala'],
    ['33', 'Tamil Nadu'], ['34', 'Puducherry'], ['35', 'Andaman and Nicobar Islands'], ['36', 'Telangana'], ['37', 'Andhra Pradesh'], ['38', 'Ladakh'], ['97', 'Other Territory']];

  var INSTITUTE = {
    name: 'Sample Institute of Science and Technology', sub: 'Affiliated to Sample University · Accredited by Sample Council',
    address: 'Sample Road, Sample Town, Kerala', phone: '+91 00000 00000', email: 'office@example.org', web: 'www.example.org', place: 'Sample Town',
    gstin: '', state: '32', bank: { name: '', branch: '', acc: '', ifsc: '' }, logo: '', sign: []
  };
  function org(extra) { var o = JSON.parse(JSON.stringify(INSTITUTE)); Object.keys(extra || {}).forEach(function (k) { o[k] = extra[k]; }); return o; }

  var TEMPLATES = [
    {
      id: 'participation', kind: 'certificate', mark: '★', title: 'Participation certificates',
      blurb: 'A certificate for everyone who took part in a seminar, workshop or sports day.',
      guide: 'One row for each participant. The seminar’s name, dates and venue are the same for everyone, so they are typed once on the Fields step.',
      fields: [
        { k: 'name', label: 'Name', req: true, match: ['name', 'participant', 'student name', 'full name', 'participant name'] },
        { k: 'inst', label: 'Institution or department', match: ['institution', 'college', 'department', 'organisation', 'organization', 'school'] },
        { k: 'role', label: 'Took part as', hint: 'For example “a participant” or “a paper presenter”.', match: ['role', 'participated as', 'category', 'type'] },
        { k: 'event', label: 'Event', req: true, match: ['event', 'programme', 'program', 'seminar', 'workshop', 'title'] },
        { k: 'date', label: 'Date', type: 'date', req: true, match: ['date', 'event date', 'dates'] },
        { k: 'venue', label: 'Venue', match: ['venue', 'place', 'location'] },
        { k: 'no', label: 'Certificate number', type: 'no', match: ['certificate no', 'cert no', 'certificate number', 'serial no', 'sl no'] }
      ],
      fixed: { event: 'National Seminar on Renewable Energy and Sustainable Development', date: '13 and 14 November 2026', venue: 'Sample Institute of Science and Technology' },
      text: { heading: 'Certificate of Participation', intro: 'This is to certify that',
        body: '[[of {{inst}} ]]has participated[[ as {{role}}]] in the {{event}}, held[[ at {{venue}}]] on {{date}}.' },
      look: { accent: 'navy', border: 'classic', font: 'serif', orient: 'landscape', seal: false, bold: true, issue: 'fixed', issueDate: '2026-11-14' },
      num: { prefix: 'SIST/SEM/2026/', start: 1, digits: 3 },
      org: org({ sub: 'Department of Physics · Affiliated to Sample University', sign: [{ name: 'Dr. A. B. Sample', title: 'Seminar Coordinator', img: '' }, { name: 'Dr. C. D. Sample', title: 'Principal', img: '' }] }),
      sample: 'Name,Institution,Role\n' +
        'Anjali Menon,Sample Institute of Science and Technology,a paper presenter\nRahul Nair,Sample Arts and Science College,a participant\n' +
        'Fathima Rasheed,Sample College of Engineering,a participant\nArjun Krishnan,Sample Institute of Science and Technology,a volunteer\n' +
        'Meera Thomas,Sample Women’s College,a participant\nVishnu Prasad,Sample College of Engineering,a paper presenter\n' +
        'Aisha Basheer,Sample Arts and Science College,a participant\nJoel Mathew,Sample Polytechnic College,a participant\n' +
        'Lakshmi Varma,Sample Institute of Science and Technology,a participant\nSreejith Kumar,Sample Training College,a participant\n' +
        'Nandana Suresh,Sample Institute of Science and Technology,a volunteer\nAbhinav Pillai,Sample College of Engineering,a participant\n'
    },
    {
      id: 'merit', kind: 'certificate', mark: '🏅', title: 'Merit certificates',
      blurb: 'For rank holders and prize winners: first, second and third places.',
      guide: 'One row for each winner. A place typed as 1, 1st or First is printed as “First”.',
      fields: [
        { k: 'name', label: 'Name', req: true, match: ['name', 'student name', 'winner', 'full name'] },
        { k: 'class', label: 'Class or course', match: ['class', 'course', 'programme', 'program', 'department', 'year'] },
        { k: 'position', label: 'Place or rank', type: 'rank', req: true, match: ['position', 'place', 'rank', 'prize', 'result'] },
        { k: 'event', label: 'Event or subject', req: true, match: ['event', 'item', 'competition', 'subject', 'exam'] },
        { k: 'occasion', label: 'Occasion', match: ['occasion', 'meet', 'festival', 'programme'] },
        { k: 'date', label: 'Date', type: 'date', req: true, match: ['date', 'event date'] },
        { k: 'no', label: 'Certificate number', type: 'no', match: ['certificate no', 'cert no', 'certificate number', 'serial no'] }
      ],
      fixed: { occasion: 'Annual Sports Meet 2026', date: '2026-12-05' },
      text: { heading: 'Certificate of Merit', intro: 'This certificate is proudly awarded to',
        body: '[[of {{class}} ]]for winning the {{position}} place in {{event}}[[ at the {{occasion}}]], held on {{date}}.' },
      look: { accent: 'maroon', border: 'ornate', font: 'serif', orient: 'landscape', seal: true, bold: true, issue: 'event' },
      num: { prefix: 'SIST/SPORTS/2026/', start: 1, digits: 3 },
      org: org({ sign: [{ name: 'Mr. E. F. Sample', title: 'Director of Physical Education', img: '' }, { name: 'Dr. C. D. Sample', title: 'Principal', img: '' }] }),
      sample: 'Name,Class,Event,Position\n' +
        'Gayathri Nair,II BSc Physics,100 m race (women),1\nAthira Joseph,I BA English,100 m race (women),2\nSneha Babu,III BCom,100 m race (women),3\n' +
        'Adithya Menon,III BSc Chemistry,Long jump (men),1st\nMuhammed Shafi,II BCom,Long jump (men),2nd\nKiran Raj,I MSc Mathematics,Long jump (men),3rd\n' +
        'Neha Philip,II BA Economics,Chess,First\nAnand Gopal,I BSc Physics,Chess,Second\nRiya Antony,III BA English,Chess,Third\n'
    },
    {
      id: 'receipt', kind: 'receipt', mark: '₹', title: 'Fee receipts',
      blurb: 'Receipts for a college, school or coaching centre, with the total in words.',
      guide: 'One row for each payment. Each fee is a column of its own; tick the fee columns on the Fields step. Each page holds a student copy and an office copy.',
      fields: [
        { k: 'no', label: 'Receipt number', type: 'no', match: ['receipt no', 'receipt number', 'receipt', 'bill no', 'serial no'] },
        { k: 'date', label: 'Date paid', type: 'date', req: true, match: ['date', 'paid on', 'payment date', 'receipt date'] },
        { k: 'name', label: 'Student name', req: true, match: ['student name', 'name', 'student', 'received from'] },
        { k: 'course', label: 'Class or course', match: ['course', 'class', 'programme', 'program', 'batch'] },
        { k: 'regno', label: 'Register or roll number', match: ['register no', 'reg no', 'roll no', 'admission no', 'register number', 'roll number'] },
        { k: 'year', label: 'Academic year or term', match: ['academic year', 'year', 'term', 'semester', 'session'] },
        { k: 'mode', label: 'Paid by', hint: 'Cash, UPI, card, cheque or demand draft.', match: ['payment mode', 'mode', 'paid by', 'payment method'] },
        { k: 'ref', label: 'Transaction or cheque number', match: ['reference', 'ref', 'transaction id', 'txn id', 'cheque no', 'utr'] },
        { k: 'heads', label: 'Fee amounts', type: 'heads', req: true }
      ],
      fixed: { year: '2026–27' },
      text: { heading: 'Fee Receipt', body: 'Received with thanks from {{name}} the fees listed above.', note: 'Please keep this receipt for future reference.' },
      look: { accent: 'green', font: 'sans', copies: 2 },
      num: { prefix: 'SIST/FEE/2026/', start: 451, digits: 4 },
      org: org({ sign: [{ name: '', title: 'Accountant', img: '' }] }),
      sample: 'Receipt No,Date,Student Name,Course,Register No,Tuition Fee,Special Fee,Exam Fee,Library Fee,PTA Fund,Payment Mode,Reference\n' +
        'SIST/FEE/2026/0451,2026-12-01,Anjali Menon,II BSc Physics,SIST24PH001,6500,1200,850,300,500,UPI,UPI-000101\n' +
        'SIST/FEE/2026/0452,2026-12-01,Rahul Nair,II BSc Physics,SIST24PH002,6500,1200,850,300,500,Cash,\n' +
        'SIST/FEE/2026/0453,2026-12-02,Fathima Rasheed,I BA English,SIST25EN014,5200,1200,850,300,500,Card,CARD-000102\n' +
        'SIST/FEE/2026/0454,2026-12-03,Arjun Krishnan,III BCom,SIST23CO021,5800,1200,950,300,,Demand draft,DD-000103\n' +
        'SIST/FEE/2026/0455,2026-12-04,Meera Thomas,I MSc Chemistry,SIST25CH003,9800,1500,1100,400,500,UPI,UPI-000104\n' +
        'SIST/FEE/2026/0456,2026-12-05,Vishnu Prasad,II BCom,SIST24CO009,5800,1200,850,300,500,Cash,\n' +
        'SIST/FEE/2026/0457,2026-12-08,Aisha Basheer,III BA Economics,SIST23EC011,5200,1200,950,300,,UPI,UPI-000105\n' +
        'SIST/FEE/2026/0458,2026-12-09,Joel Mathew,I BSc Mathematics,SIST25MA017,6500,1200,850,300,500,Cheque,CHQ-000106\n'
    },
    {
      id: 'invoice', kind: 'invoice', mark: '🧾', title: 'GST invoices',
      blurb: 'Tax invoices for a small business: CGST and SGST, or IGST, with HSN or SAC codes and the total in words.',
      guide: 'One row for each item sold. Rows with the same invoice number make one invoice. CGST and SGST are used when the buyer is in your state, and IGST when the buyer is in another state.',
      fields: [
        { k: 'no', label: 'Invoice number', type: 'no', match: ['invoice no', 'invoice number', 'bill no', 'invoice'] },
        { k: 'date', label: 'Invoice date', type: 'date', req: true, match: ['invoice date', 'date', 'bill date'] },
        { k: 'buyer', label: 'Buyer', req: true, match: ['customer', 'buyer', 'customer name', 'bill to', 'party', 'client'] },
        { k: 'baddr', label: 'Buyer’s address', match: ['customer address', 'address', 'buyer address', 'billing address'] },
        { k: 'bgstin', label: 'Buyer’s GSTIN', match: ['customer gstin', 'gstin', 'buyer gstin', 'gst no', 'gst number'] },
        { k: 'pos', label: 'Place of supply (state)', type: 'state', match: ['place of supply', 'state', 'buyer state', 'pos'] },
        { k: 'item', label: 'Item or service', req: true, match: ['item', 'description', 'product', 'particulars', 'service', 'goods'] },
        { k: 'hsn', label: 'HSN or SAC code', match: ['hsn/sac', 'hsn', 'sac', 'hsn code', 'hsn sac'] },
        { k: 'qty', label: 'Quantity', type: 'num', req: true, match: ['qty', 'quantity', 'nos'] },
        { k: 'unit', label: 'Unit', match: ['unit', 'uom', 'units'] },
        { k: 'rate', label: 'Rate (₹ a unit)', type: 'money', req: true, match: ['rate', 'price', 'unit price', 'rate per unit'] },
        { k: 'gst', label: 'GST rate (%)', type: 'pct', req: true, match: ['gst %', 'gst', 'gst rate', 'tax rate', 'tax %', 'gst percent'] }
      ],
      fixed: {},
      text: { heading: 'Tax Invoice', terms: 'Payment is due within 15 days of the invoice date. Please quote the invoice number when you pay.', note: 'Thank you for your business.' },
      look: { accent: 'teal', font: 'sans' },
      num: { prefix: 'ST/2026-27/', start: 101, digits: 3 },
      inv: { inclusive: false, tax: 'auto', roundOff: true },
      org: org({ name: 'Sample Traders', sub: 'Computers, office supplies and stationery', address: 'Shop No. 1, Sample Road, Sample Town, Kerala',
        gstin: '32XXXXXXXXXX1ZX', state: '32', bank: { name: 'Sample Bank', branch: 'Sample Road', acc: '000000000000', ifsc: 'SAMP0000000' },
        sign: [{ name: '', title: 'Authorised signatory', img: '' }] }),
      sample: 'Invoice No,Invoice Date,Customer,Customer Address,Customer GSTIN,Place of Supply,Item,HSN/SAC,Qty,Unit,Rate,GST %\n' +
        'ST/2026-27/101,2026-12-02,Sample Institute of Science and Technology,"Sample Road, Sample Town, Kerala",32XXXXXXXXXX2ZX,Kerala,Wireless mouse,8471,20,Nos,450,18\n' +
        'ST/2026-27/101,2026-12-02,Sample Institute of Science and Technology,"Sample Road, Sample Town, Kerala",32XXXXXXXXXX2ZX,Kerala,USB keyboard,8471,20,Nos,650,18\n' +
        'ST/2026-27/101,2026-12-02,Sample Institute of Science and Technology,"Sample Road, Sample Town, Kerala",32XXXXXXXXXX2ZX,Kerala,A4 copier paper (ream of 500 sheets),4802,50,Ream,280,18\n' +
        'ST/2026-27/102,2026-12-04,Sample Café,"Market Junction, Sample Town, Kerala",32XXXXXXXXXX3ZX,Kerala,Packaged drinking water (20 litre jar),2201,40,Jar,60,5\n' +
        'ST/2026-27/102,2026-12-04,Sample Café,"Market Junction, Sample Town, Kerala",32XXXXXXXXXX3ZX,Kerala,LED tube light 20 W,9405,6,Nos,320,18\n' +
        'ST/2026-27/103,2026-12-09,Sample Software Private Limited,"Sample Layout, Bengaluru, Karnataka",29XXXXXXXXXX1ZX,Karnataka,Laptop bag,4202,15,Nos,1150,18\n' +
        'ST/2026-27/103,2026-12-09,Sample Software Private Limited,"Sample Layout, Bengaluru, Karnataka",29XXXXXXXXXX1ZX,Karnataka,HD webcam,8525,15,Nos,1890,18\n' +
        'ST/2026-27/103,2026-12-09,Sample Software Private Limited,"Sample Layout, Bengaluru, Karnataka",29XXXXXXXXXX1ZX,Karnataka,Network cable (3 m),8544,30,Nos,145,18\n' +
        'ST/2026-27/104,2026-12-11,Sample Customer,"Sample Nagar, Sample Town, Kerala",,Kerala,Office chair,9401,1,Nos,2950,18\n'
    },
    {
      id: 'experience', kind: 'letter', mark: '✉', title: 'Experience certificates',
      blurb: 'A certificate of service for each staff member who is leaving.',
      guide: 'One row for each staff member. The length of service is worked out from the two dates. Read the wording before you print, and change it to suit each case.',
      fields: [
        { k: 'name', label: 'Name', req: true, match: ['name', 'employee name', 'staff name', 'full name'] },
        { k: 'empid', label: 'Employee ID', match: ['employee id', 'emp id', 'staff id', 'id', 'pen', 'employee no'] },
        { k: 'designation', label: 'Designation', req: true, match: ['designation', 'post', 'position', 'job title', 'role'] },
        { k: 'dept', label: 'Department', match: ['department', 'dept', 'section', 'office'] },
        { k: 'from', label: 'Date of joining', type: 'date', req: true, match: ['date of joining', 'joining date', 'from', 'joined on', 'doj', 'start date'] },
        { k: 'to', label: 'Last working day', type: 'date', req: true, match: ['date of relieving', 'relieving date', 'last working day', 'to', 'end date', 'dor'] },
        { k: 'date', label: 'Date of issue', type: 'date', hint: 'Leave empty to print today’s date.', match: ['date of issue', 'issue date'] },
        { k: 'no', label: 'Reference number', type: 'no', match: ['ref no', 'reference no', 'reference', 'letter no'] }
      ],
      fixed: {},
      text: { heading: 'Experience Certificate', to: '', salutation: 'To whom it may concern',
        body: 'This is to certify that {{name}}[[ (Employee ID {{empid}})]] worked at {{institution}} as {{designation}}[[ in the {{dept}}]] from {{from}} to {{to}}, a period of {{service}}.\n\nDuring this period, {{name}} carried out the duties of the post sincerely, and their work and conduct were found to be good.\n\nWe wish {{name}} every success in the future.' },
      look: { accent: 'navy', font: 'serif' },
      num: { prefix: 'SIST/EXP/2026/', start: 1, digits: 3 },
      org: org({ sign: [{ name: 'Dr. C. D. Sample', title: 'Principal', img: '' }] }),
      sample: 'Employee ID,Name,Designation,Department,Date of Joining,Date of Relieving\n' +
        'EMP-017,Priya Raghavan,Assistant Professor,Department of English,2019-06-03,2026-11-30\n' +
        'EMP-042,Thomas Varghese,Laboratory Assistant,Department of Chemistry,2021-07-01,2026-10-31\n' +
        'EMP-051,Divya Nambiar,Office Assistant,Administrative Office,2022-01-10,2026-12-15\n' +
        'EMP-063,Mohammed Iqbal,Librarian,Central Library,2018-08-16,2026-09-30\n' +
        'EMP-078,Keerthana S.,Guest Lecturer,Department of Mathematics,2025-06-02,2026-03-31\n'
    },
    {
      id: 'blank', kind: 'letter', mark: '+', title: 'Blank template',
      blurb: 'Start from your own spreadsheet and write your own letter or certificate.',
      guide: 'Open your spreadsheet, then write the text on the Design step. Any column can be filled in by putting its name in double curly brackets, like {{Name}}.',
      fields: [
        { k: 'name', label: 'Name', match: ['name', 'full name', 'student name', 'employee name'] },
        { k: 'date', label: 'Date', type: 'date', hint: 'Leave empty to print today’s date.', match: ['date', 'date of issue'] },
        { k: 'no', label: 'Reference number', type: 'no', match: ['ref no', 'reference no', 'certificate no', 'serial no'] }
      ],
      fixed: {},
      text: { heading: '', to: 'To\n{{name}}', salutation: 'Dear {{name}},', intro: 'This is to certify that',
        body: 'Write your text here. Put a column’s name in double curly brackets, like {{name}}, and it is filled in from each row.' },
      look: { accent: 'navy', border: 'classic', font: 'serif', orient: 'portrait', seal: false, bold: false, layout: 'letter' },
      num: { prefix: 'REF/', start: 1, digits: 3 },
      org: { name: '', sub: '', address: '', phone: '', email: '', web: '', place: '', gstin: '', state: '32', bank: { name: '', branch: '', acc: '', ifsc: '' }, logo: '', sign: [{ name: '', title: '', img: '' }] },
      sample: 'Name\n'
    }
  ];

  var ACCENTS = [['navy', 'Navy', '#1d3a6e'], ['maroon', 'Maroon', '#7b1e2c'], ['green', 'Green', '#1d5e3b'], ['teal', 'Teal', '#0e5b63'], ['purple', 'Purple', '#4b2a7a'], ['brown', 'Brown', '#7a4a12'], ['black', 'Black', '#222222']];
  var BORDERS = [['classic', 'Classic'], ['ornate', 'Ornate'], ['simple', 'Simple line'], ['none', 'None']];

  var DATA = { TEMPLATES: TEMPLATES, STATES: STATES, ACCENTS: ACCENTS, BORDERS: BORDERS };
  if (typeof module !== 'undefined' && module.exports) module.exports = DATA; else root.DFData = DATA;
})(this);
