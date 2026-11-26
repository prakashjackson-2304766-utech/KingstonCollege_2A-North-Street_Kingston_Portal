/* Kingston College (2A North Street, Kingston) | CIT2011 Web Programming Group Project
  Group members (name | ID# | lab day/time):
    Member 1 [Prakash Jackson] | [2304766] | [Monday/6PM]
    Member 2: [Dejonte Maxwell] | [2301519] | [Monday/6PM]
    Member 3: [Aryann Buddoo] | [] | [Monday/6PM]
    Member 4: [name] | [ID#] | [day/time]
   File: finance.js - tuition ledger tracking, payment posting and universal student search. */
(function () {
  "use strict";

  const STUDENT_KEY = "kcPortalStudents";       // shared with admin.js
  const LEDGER_KEY = "kcPortalTuitionLedger";   // tuition billing & payment totals per student ID
  const TX_KEY = "kcPortalTransactions";        // audit trail of posted receipts

  const paymentForm = document.getElementById("paymentForm");
  const ledgerTableBody = document.getElementById("ledgerTableBody");
  if (!paymentForm || !ledgerTableBody) return;

  const universalQuery = document.getElementById("universalQuery");
  const feeStatusFilter = document.getElementById("feeStatusFilter");
  const searchMatchCount = document.getElementById("searchMatchCount");
  const searchResultCards = document.getElementById("searchResultCards");

  const totalBilledEl = document.getElementById("totalBilled");
  const totalCollectedEl = document.getElementById("totalCollected");
  const totalOutstandingEl = document.getElementById("totalOutstanding");

  const ledgerStudentSelect = document.getElementById("ledgerStudentSelect");
  const financeStatus = document.getElementById("financeStatus");
  const transactionTableBody = document.getElementById("transactionTableBody");

  const DEFAULT_ANNUAL_FEE = 65000; // Standard JMD school contribution & auxiliary fee

  // Fallback students if finance-dashboard.html is opened before admin-dashboard.html
  const fallbackStudents = [
    { id: "KC-2026-001", name: "Dwayne Campbell", formLevel: "5th Form", house: "Gibson", campus: "North Street", email: "m.campbell@example.com", status: "Active" },
    { id: "KC-2026-002", name: "Tariq Morrison", formLevel: "Lower 6th", house: "Forrest", campus: "North Street", email: "j.morrison@example.com", status: "Active" },
    { id: "KC-2026-003", name: "Kevon Daley", formLevel: "2nd Form", house: "Ramson", campus: "Melbourne Park", email: "s.daley@example.com", status: "Pending" },
    { id: "KC-2026-004", name: "Andre Williams", formLevel: "4th Form", house: "Douglas", campus: "North Street", email: "p.williams@example.com", status: "Fee Hold" }
  ];

  const defaultLedger = {
    "KC-2026-001": { totalFee: 65000, amountPaid: 65000 },
    "KC-2026-002": { totalFee: 70000, amountPaid: 70000 },
    "KC-2026-003": { totalFee: 65000, amountPaid: 30000 },
    "KC-2026-004": { totalFee: 65000, amountPaid: 0 }
  };

  const defaultTransactions = [
    { receipt: "RCP-2026-088", studentId: "KC-2026-001", studentName: "Dwayne Campbell", method: "Bank Transfer", amount: 65000, date: "2026-09-02" },
    { receipt: "RCP-2026-091", studentId: "KC-2026-002", studentName: "Tariq Morrison", method: "Online Portal", amount: 70000, date: "2026-09-05" },
    { receipt: "RCP-2026-094", studentId: "KC-2026-003", studentName: "Kevon Daley", method: "Bursary Cash/Card", amount: 30000, date: "2026-09-12" }
  ];

  // --- Data Store Helpers ---
  function loadStudents() {
    const raw = localStorage.getItem(STUDENT_KEY);
    if (!raw) {
      localStorage.setItem(STUDENT_KEY, JSON.stringify(fallbackStudents));
      return [...fallbackStudents];
    }
    return JSON.parse(raw);
  }

  function loadLedger() {
    const raw = localStorage.getItem(LEDGER_KEY);
    if (!raw) {
      localStorage.setItem(LEDGER_KEY, JSON.stringify(defaultLedger));
      return { ...defaultLedger };
    }
    return JSON.parse(raw);
  }

  function saveLedger(ledger) {
    localStorage.setItem(LEDGER_KEY, JSON.stringify(ledger));
  }

  function loadTransactions() {
    const raw = localStorage.getItem(TX_KEY);
    if (!raw) {
      localStorage.setItem(TX_KEY, JSON.stringify(defaultTransactions));
      return [...defaultTransactions];
    }
    return JSON.parse(raw);
  }

  function saveTransactions(txs) {
    localStorage.setItem(TX_KEY, JSON.stringify(txs));
  }

  // Joins student profiles from kcPortalStudents with financial records in kcPortalTuitionLedger
  function getMergedRecords() {
    const students = loadStudents();
    const ledger = loadLedger();
    let ledgerChanged = false;

    const merged = students.map((student) => {
      if (!ledger[student.id]) {
        const initialPaid = student.status === "Active" ? DEFAULT_ANNUAL_FEE : 0;
        ledger[student.id] = { totalFee: DEFAULT_ANNUAL_FEE, amountPaid: initialPaid };
        ledgerChanged = true;
      }

      const account = ledger[student.id];
      const balance = Math.max(0, account.totalFee - account.amountPaid);
      let paymentStatus = "Outstanding";
      if (balance === 0) {
        paymentStatus = "Paid";
      } else if (account.amountPaid > 0) {
        paymentStatus = "Partial";
      }

      return {
        ...student,
        totalFee: account.totalFee,
        amountPaid: account.amountPaid,
        balance,
        paymentStatus
      };
    });

    if (ledgerChanged) saveLedger(ledger);
    return merged;
  }

  function formatJMD(amount) {
    return "$" + Number(amount).toLocaleString("en-JM", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function getStatusBadgeClass(status) {
    if (status === "Paid") return "badge badge--paid";
    if (status === "Partial") return "badge badge--partial";
    return "badge badge--outstanding";
  }

  // --- Live Form Validation (mirrors contact.js pattern) ---
  function getErrorText(field) {
    const v = field.validity;
    if (v.valid) return "";
    if (v.valueMissing) return "This field is required.";
    if (v.rangeUnderflow) return "Amount must be greater than $0.";
    return field.dataset.error || "Check this field.";
  }

  function showError(field) {
    const text = getErrorText(field);
    const errorEl = document.getElementById(field.id + "Error");
    if (errorEl) errorEl.textContent = text;
    field.closest(".field").classList.toggle("invalid", text !== "");
    field.setAttribute("aria-invalid", String(text !== ""));
    return text === "";
  }

  const formFields = Array.from(paymentForm.elements).filter((el) => el.id && document.getElementById(el.id + "Error"));
  formFields.forEach((field) => {
    field.addEventListener("blur", () => showError(field));
    field.addEventListener("input", () => { if (field.getAttribute("aria-invalid") === "true") showError(field); });
  });

  // --- Universal Search Result Cards ---
  function buildProfileCard(record) {
    const card = document.createElement("article");
    card.className = "profile-card";

    const top = document.createElement("div");
    top.className = "profile-card__top";

    const titleWrap = document.createElement("div");
    const idSpan = document.createElement("span");
    idSpan.className = "profile-card__id";
    idSpan.textContent = record.id + " • " + record.formLevel;
    const nameH3 = document.createElement("h3");
    nameH3.className = "profile-card__name";
    nameH3.textContent = record.name;
    titleWrap.append(idSpan, nameH3);

    const badge = document.createElement("span");
    badge.className = getStatusBadgeClass(record.paymentStatus);
    badge.textContent = record.paymentStatus;

    top.append(titleWrap, badge);

    const meta = document.createElement("p");
    meta.className = "profile-card__meta";
    meta.textContent = record.house + " House • " + record.campus + " • " + record.email;

    const financeRow = document.createElement("div");
    financeRow.className = "profile-card__finance";

    const billedDiv = document.createElement("div");
    const billedLbl = document.createElement("span");
    billedLbl.textContent = "Billed";
    billedDiv.append(billedLbl, formatJMD(record.totalFee));

    const paidDiv = document.createElement("div");
    const paidLbl = document.createElement("span");
    paidLbl.textContent = "Paid";
    paidDiv.append(paidLbl, formatJMD(record.amountPaid));

    const balDiv = document.createElement("div");
    const balLbl = document.createElement("span");
    balLbl.textContent = "Balance";
    const balStrong = document.createElement("strong");
    balStrong.className = record.balance > 0 ? "balance-due" : "balance-clear";
    balStrong.textContent = formatJMD(record.balance);
    balDiv.append(balLbl, balStrong);

    financeRow.append(billedDiv, paidDiv, balDiv);
    card.append(top, meta, financeRow);
    return card;
  }

  function renderUniversalSearch(records) {
    const q = universalQuery.value.trim().toLowerCase();
    const statusVal = feeStatusFilter.value;

    const matches = records.filter((r) => {
      const textMatch = !q ||
        r.id.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        r.house.toLowerCase().includes(q) ||
        r.formLevel.toLowerCase().includes(q) ||
        r.campus.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q);
      const statusMatch = !statusVal || r.paymentStatus === statusVal;
      return textMatch && statusMatch;
    });

    searchMatchCount.textContent = matches.length;

    if (!matches.length) {
      const empty = document.createElement("p");
      empty.className = "hint";
      empty.textContent = "No student profiles match your search criteria.";
      searchResultCards.replaceChildren(empty);
      return;
    }

    searchResultCards.replaceChildren(...matches.map(buildProfileCard));
  }

  // --- Ledger Table & Student Selector ---
  function buildLedgerRow(record) {
    const row = document.createElement("tr");

    const idCell = document.createElement("td");
    const strong = document.createElement("strong");
    strong.textContent = record.id;
    idCell.appendChild(strong);

    const nameCell = document.createElement("td");
    const nameDiv = document.createElement("div");
    nameDiv.textContent = record.name;
    const subSpan = document.createElement("span");
    subSpan.className = "hint";
    subSpan.textContent = record.formLevel + " • " + record.house;
    nameCell.append(nameDiv, subSpan);

    const feeCell = document.createElement("td");
    feeCell.className = "num-col";
    feeCell.textContent = formatJMD(record.totalFee);

    const paidCell = document.createElement("td");
    paidCell.className = "num-col";
    paidCell.textContent = formatJMD(record.amountPaid);

    const balCell = document.createElement("td");
    balCell.className = "num-col " + (record.balance > 0 ? "balance-due" : "balance-clear");
    balCell.textContent = formatJMD(record.balance);

    const statusCell = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = getStatusBadgeClass(record.paymentStatus);
    badge.textContent = record.paymentStatus;
    statusCell.appendChild(badge);

    const actionCell = document.createElement("td");
    const selectBtn = document.createElement("button");
    selectBtn.type = "button";
    selectBtn.className = "btn-xs";
    selectBtn.dataset.selectId = record.id;
    selectBtn.textContent = record.balance > 0 ? "Select" : "Paid";
    selectBtn.disabled = record.balance === 0;
    actionCell.appendChild(selectBtn);

    row.append(idCell, nameCell, feeCell, paidCell, balCell, statusCell, actionCell);
    return row;
  }

  function populateStudentDropdown(records) {
    const previousVal = ledgerStudentSelect.value;
    ledgerStudentSelect.replaceChildren(new Option("Select student", ""));
    records.forEach((r) => {
      const label = r.id + " — " + r.name + " (Bal: " + formatJMD(r.balance) + ")";
      ledgerStudentSelect.add(new Option(label, r.id));
    });
    if (previousVal) ledgerStudentSelect.value = previousVal;
  }

  function renderTransactions() {
    const txs = loadTransactions();
    if (!txs.length) {
      const row = document.createElement("tr");
      row.className = "empty-row";
      const cell = document.createElement("td");
      cell.colSpan = 5;
      cell.textContent = "No tuition payments posted yet.";
      row.appendChild(cell);
      transactionTableBody.replaceChildren(row);
      return;
    }

    const rows = txs.slice().reverse().map((tx) => {
      const row = document.createElement("tr");

      const rcpCell = document.createElement("td");
      const strong = document.createElement("strong");
      strong.textContent = tx.receipt;
      rcpCell.appendChild(strong);

      const stuCell = document.createElement("td");
      stuCell.textContent = tx.studentName + " (" + tx.studentId + ")";

      const methodCell = document.createElement("td");
      methodCell.textContent = tx.method;

      const amtCell = document.createElement("td");
      amtCell.className = "num-col balance-clear";
      amtCell.textContent = formatJMD(tx.amount);

      const dateCell = document.createElement("td");
      dateCell.textContent = tx.date;

      row.append(rcpCell, stuCell, methodCell, amtCell, dateCell);
      return row;
    });

    transactionTableBody.replaceChildren(...rows);
  }

  function renderDashboard() {
    const records = getMergedRecords();

    const billedSum = records.reduce((acc, r) => acc + r.totalFee, 0);
    const paidSum = records.reduce((acc, r) => acc + r.amountPaid, 0);
    const dueSum = records.reduce((acc, r) => acc + r.balance, 0);

    totalBilledEl.textContent = formatJMD(billedSum);
    totalCollectedEl.textContent = formatJMD(paidSum);
    totalOutstandingEl.textContent = formatJMD(dueSum);

    populateStudentDropdown(records);
    renderUniversalSearch(records);
    ledgerTableBody.replaceChildren(...records.map(buildLedgerRow));
    renderTransactions();
  }

  // --- Post Payment ---
  paymentForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const validAll = formFields.map(showError);
    if (validAll.includes(false)) {
      const firstBad = formFields.find((f) => f.getAttribute("aria-invalid") === "true");
      if (firstBad) firstBad.focus();
      return;
    }

    const studentId = ledgerStudentSelect.value;
    const amount = parseFloat(paymentForm.paymentAmount.value);
    const method = paymentForm.paymentMethod.value;
    const receipt = paymentForm.receiptRef.value.trim().toUpperCase();

    const students = loadStudents();
    const student = students.find((s) => s.id === studentId);
    if (!student) return;

    const ledger = loadLedger();
    if (!ledger[studentId]) {
      ledger[studentId] = { totalFee: DEFAULT_ANNUAL_FEE, amountPaid: 0 };
    }

    ledger[studentId].amountPaid += amount;
    saveLedger(ledger);

    // Sync student enrollment status in kcPortalStudents if balance is cleared
    if (ledger[studentId].amountPaid >= ledger[studentId].totalFee && student.status !== "Graduated") {
      student.status = "Active";
      localStorage.setItem(STUDENT_KEY, JSON.stringify(students));
    }

    const txs = loadTransactions();
    txs.push({
      receipt,
      studentId,
      studentName: student.name,
      method,
      amount,
      date: new Date().toISOString().slice(0, 10)
    });
    saveTransactions(txs);

    paymentForm.reset();
    formFields.forEach((f) => {
      f.closest(".field").classList.remove("invalid");
      f.removeAttribute("aria-invalid");
      const err = document.getElementById(f.id + "Error");
      if (err) err.textContent = "";
    });

    financeStatus.textContent = "Posted " + formatJMD(amount) + " (" + receipt + ") for " + student.name + ".";
    financeStatus.hidden = false;
    renderDashboard();
  });

  // --- Quick-Select from Ledger Table ---
  ledgerTableBody.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-select-id]");
    if (!btn) return;
    const id = btn.dataset.selectId;
    ledgerStudentSelect.value = id;

    const record = getMergedRecords().find((r) => r.id === id);
    if (record && record.balance > 0) {
      paymentForm.paymentAmount.value = record.balance;
    }
    paymentForm.receiptRef.focus();
  });

  universalQuery.addEventListener("input", () => renderUniversalSearch(getMergedRecords()));
  feeStatusFilter.addEventListener("change", () => renderUniversalSearch(getMergedRecords()));

  renderDashboard();
})();
