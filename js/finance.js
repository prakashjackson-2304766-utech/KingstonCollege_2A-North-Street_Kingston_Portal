/* Kingston College (2A North Street, Kingston) | CIT2011 Web Programming Group Project
  Group members (name | ID# | lab day/time):
    Member 1 (UI/UX and Master Layout): Prakash Jackson | 2304766 | Monday 6:00-8:00pm
    Member 2 (Authentication & State Database): Aryann Buddoo | 2111004 | Monday 6:00-8:00pm
    Member 3 (Administrative Interface Developer): Dejonte Maxwell | 2301519 | Monday 6:00-8:00pm
    Member 4 (Instructor Workflow Specialist): Miessa Wright | 2300715 | Monday 6:00-8:00pm
  File: finance.js - Finance and Tuition Ledger: KPI totals, universal search cards, ledger table, payment posting with validation, receipt log and flashing status updates.
  Links to: finance-dashboard.html (all ids used below), shared.js (money and status helpers), auth.js (database), storage keys kcStudents (from admin.js), kcLedger and kcTransactions */

(function () {
  "use strict";

  // Page elements from finance-dashboard.html. The script stops quietly if the payment form is not on the page.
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

  // =====================================================================================================
  // 1. DATA: students, fee accounts and receipts (all created by auth.js, shared with admin.js and viewer.js)
  // =====================================================================================================

  // loadStudents(): reads the student list that admin.js maintains (kcStudents).
  function loadStudents() {
    return readStore(DB_KEYS.STUDENTS, []);
  }

  // loadLedger(): reads the fee accounts (kcLedger): totalFee and amountPaid per student ID.
  function loadLedger() {
    return readStore(DB_KEYS.LEDGER, {});
  }

  // saveLedger(ledger): writes the fee accounts back to kcLedger after a payment or when a new student gets an account.
  function saveLedger(ledger) {
    writeStore(DB_KEYS.LEDGER, ledger);
  }

  // loadTransactions(): reads the audit trail of posted receipts (kcTransactions).
  function loadTransactions() {
    return readStore(DB_KEYS.TRANSACTIONS, []);
  }

  // saveTransactions(transactions): writes the receipt list back to kcTransactions.
  function saveTransactions(transactions) {
    writeStore(DB_KEYS.TRANSACTIONS, transactions);
  }

  // getMergedRecords(): joins every student profile with that student's fee account using mergeStudentAccounts() from shared.js,
  // saves any new ledger entry it had to create, and returns the combined records with balance and payment status.
  function getMergedRecords() {
    const merged = mergeStudentAccounts(loadStudents(), loadLedger());
    if (merged.changed) saveLedger(merged.ledger);
    return merged.records;
  }

  // flashElement(element): replays the yellow flash animation on an element so a changed balance or status is easy to spot.
  function flashElement(element) {
    if (!element) return;
    element.classList.remove("row-flash");
    void element.offsetWidth;
    element.classList.add("row-flash");
  }

  // =====================================================================================================
  // 2. PAYMENT FORM VALIDATION
  // =====================================================================================================

  // getErrorText(field): plain-language error for one payment form field. Uses the data-error text in finance-dashboard.html.
  function getErrorText(field) {
    const validity = field.validity;
    if (validity.valid) return "";
    if (validity.valueMissing) return "This field is required.";
    if (validity.rangeUnderflow) return "Amount must be greater than $0.";
    return field.dataset.error || "Check this field.";
  }

  // showError(field): shows the error under the field (span id fieldId + 'Error'), marks it red and returns true when valid.
  function showError(field) {
    const text = getErrorText(field);
    const errorEl = document.getElementById(field.id + "Error");
    if (errorEl) errorEl.textContent = text;
    field.closest(".field").classList.toggle("invalid", text !== "");
    field.setAttribute("aria-invalid", String(text !== ""));
    return text === "";
  }

  // setFieldError(field, text): shows a custom error that the browser's built-in checks cannot know about
  // (for example a duplicate receipt number or a payment bigger than the balance).
  function setFieldError(field, text) {
    document.getElementById(field.id + "Error").textContent = text;
    field.closest(".field").classList.add("invalid");
    field.setAttribute("aria-invalid", "true");
    field.focus();
  }

  // Collect every payment form field that has an error span; validate on blur and while typing after an error.
  const formFields = Array.from(paymentForm.elements).filter((el) => el.id && document.getElementById(el.id + "Error"));
  formFields.forEach((field) => {
    field.addEventListener("blur", () => showError(field));
    field.addEventListener("input", () => { if (field.getAttribute("aria-invalid") === "true") showError(field); });
  });

  // =====================================================================================================
  // 3. UNIVERSAL SEARCH CARDS
  // =====================================================================================================

  // buildProfileCard(record): builds one student card (ID, form, name, payment badge, house, campus, email, billed, paid, balance).
  function buildProfileCard(record) {
    const card = document.createElement("article");
    card.className = "profile-card";
    card.dataset.recordId = record.id;

    const top = document.createElement("div");
    top.className = "profile-card__top";

    const titleWrap = document.createElement("div");
    const idSpan = document.createElement("span");
    idSpan.className = "profile-card__id";
    idSpan.textContent = record.id + " • " + record.formLevel;
    const nameHeading = document.createElement("h3");
    nameHeading.className = "profile-card__name";
    nameHeading.textContent = record.name;
    titleWrap.append(idSpan, nameHeading);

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
    const billedLabel = document.createElement("span");
    billedLabel.textContent = "Billed";
    billedDiv.append(billedLabel, formatJMD(record.totalFee));

    const paidDiv = document.createElement("div");
    const paidLabel = document.createElement("span");
    paidLabel.textContent = "Paid";
    paidDiv.append(paidLabel, formatJMD(record.amountPaid));

    const balanceDiv = document.createElement("div");
    const balanceLabel = document.createElement("span");
    balanceLabel.textContent = "Balance";
    const balanceStrong = document.createElement("strong");
    balanceStrong.className = record.balance > 0 ? "balance-due" : "balance-clear";
    balanceStrong.textContent = formatJMD(record.balance);
    balanceDiv.append(balanceLabel, balanceStrong);

    financeRow.append(billedDiv, paidDiv, balanceDiv);
    card.append(top, meta, financeRow);
    return card;
  }

  // renderUniversalSearch(records): applies #universalQuery (ID, name, house, form, campus, email) and #feeStatusFilter,
  // updates the match count and redraws #searchResultCards.
  function renderUniversalSearch(records) {
    const query = universalQuery.value.trim().toLowerCase();
    const statusValue = feeStatusFilter.value;

    const matches = records.filter((record) => {
      const textMatch = !query ||
        record.id.toLowerCase().includes(query) ||
        record.name.toLowerCase().includes(query) ||
        record.house.toLowerCase().includes(query) ||
        record.formLevel.toLowerCase().includes(query) ||
        record.campus.toLowerCase().includes(query) ||
        record.email.toLowerCase().includes(query);
      const statusMatch = !statusValue || record.paymentStatus === statusValue;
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

  // =====================================================================================================
  // 4. LEDGER TABLE, STUDENT DROPDOWN AND TRANSACTION LOG
  // =====================================================================================================

  // buildLedgerRow(record): builds one ledger row (ID, student, fee, paid, balance, status badge, Select button).
  // The Select button (data-select-id) is handled by the click listener in section 5.
  function buildLedgerRow(record) {
    const row = document.createElement("tr");
    row.dataset.recordId = record.id;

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

    const balanceCell = document.createElement("td");
    balanceCell.className = "num-col " + (record.balance > 0 ? "balance-due" : "balance-clear");
    balanceCell.textContent = formatJMD(record.balance);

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

    row.append(idCell, nameCell, feeCell, paidCell, balanceCell, statusCell, actionCell);
    return row;
  }

  // populateStudentDropdown(records): fills #ledgerStudentSelect with every student and their balance, keeping the current choice.
  function populateStudentDropdown(records) {
    const previousValue = ledgerStudentSelect.value;
    ledgerStudentSelect.replaceChildren(new Option("Select student", ""));
    records.forEach((record) => {
      const label = record.id + " — " + record.name + " (Bal: " + formatJMD(record.balance) + ")";
      ledgerStudentSelect.add(new Option(label, record.id));
    });
    if (previousValue) ledgerStudentSelect.value = previousValue;
  }

  // renderTransactions(): draws the posted receipts, newest first, in #transactionTableBody.
  function renderTransactions() {
    const transactions = loadTransactions();
    if (!transactions.length) {
      const row = document.createElement("tr");
      row.className = "empty-row";
      const cell = document.createElement("td");
      cell.colSpan = 5;
      cell.textContent = "No tuition payments posted yet.";
      row.appendChild(cell);
      transactionTableBody.replaceChildren(row);
      return;
    }

    const rows = transactions.slice().reverse().map((transaction) => {
      const row = document.createElement("tr");

      const receiptCell = document.createElement("td");
      const strong = document.createElement("strong");
      strong.textContent = transaction.receipt;
      receiptCell.appendChild(strong);

      const studentCell = document.createElement("td");
      studentCell.textContent = transaction.studentName + " (" + transaction.studentId + ")";

      const methodCell = document.createElement("td");
      methodCell.textContent = transaction.method;

      const amountCell = document.createElement("td");
      amountCell.className = "num-col balance-clear";
      amountCell.textContent = formatJMD(transaction.amount);

      const dateCell = document.createElement("td");
      dateCell.textContent = transaction.date;

      row.append(receiptCell, studentCell, methodCell, amountCell, dateCell);
      return row;
    });

    transactionTableBody.replaceChildren(...rows);
  }

  // renderDashboard(): the one function that redraws the whole page: KPI totals, student dropdown, search cards,
  // ledger table and transaction log. Called on page load and after every posted payment.
  function renderDashboard() {
    const records = getMergedRecords();

    totalBilledEl.textContent = formatJMD(records.reduce((sum, r) => sum + r.totalFee, 0));
    totalCollectedEl.textContent = formatJMD(records.reduce((sum, r) => sum + r.amountPaid, 0));
    totalOutstandingEl.textContent = formatJMD(records.reduce((sum, r) => sum + r.balance, 0));

    populateStudentDropdown(records);
    renderUniversalSearch(records);
    ledgerTableBody.replaceChildren(...records.map(buildLedgerRow));
    renderTransactions();
  }

  // =====================================================================================================
  // 5. POSTING A PAYMENT AND PAGE EVENTS
  // =====================================================================================================

  // Post payment: validate the form, refuse a duplicate receipt number or a payment larger than the balance, then add the amount to the
  // student's fee account (kcLedger), save the receipt (kcTransactions), sync the student's status in kcStudents when fully paid,
  // redraw the page and flash the changed row and totals so the new status is easy to see.
  paymentForm.addEventListener("submit", (event) => {
    event.preventDefault();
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

    const record = getMergedRecords().find((r) => r.id === studentId);
    if (amount > record.balance) {
      setFieldError(paymentForm.paymentAmount, "That is more than the balance of " + formatJMD(record.balance) + ".");
      return;
    }

    const transactions = loadTransactions();
    if (transactions.some((tx) => tx.receipt === receipt)) {
      setFieldError(paymentForm.receiptRef, "That receipt number has already been posted.");
      return;
    }

    const ledger = loadLedger();
    ledger[studentId].amountPaid += amount;
    saveLedger(ledger);

    if (ledger[studentId].amountPaid >= ledger[studentId].totalFee && student.status !== "Graduated") {
      student.status = "Active";
      writeStore(DB_KEYS.STUDENTS, students);
    }

    transactions.push({
      receipt,
      studentId,
      studentName: student.name,
      method,
      amount,
      date: new Date().toISOString().slice(0, 10)
    });
    saveTransactions(transactions);

    paymentForm.reset();
    formFields.forEach((field) => {
      field.closest(".field").classList.remove("invalid");
      field.removeAttribute("aria-invalid");
      const errorEl = document.getElementById(field.id + "Error");
      if (errorEl) errorEl.textContent = "";
    });

    renderDashboard();
    flashElement(ledgerTableBody.querySelector('tr[data-record-id="' + studentId + '"]'));
    flashElement(searchResultCards.querySelector('article[data-record-id="' + studentId + '"]'));
    [totalCollectedEl, totalOutstandingEl].forEach(flashElement);

    financeStatus.textContent = "Posted " + formatJMD(amount) + " (" + receipt + ") for " + student.name + ".";
    financeStatus.hidden = false;
  });

  // Quick select: the Select button on a ledger row chooses that student in the form and pre-fills the amount with the full balance.
  ledgerTableBody.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-select-id]");
    if (!button) return;
    const id = button.dataset.selectId;
    ledgerStudentSelect.value = id;

    const record = getMergedRecords().find((r) => r.id === id);
    if (record && record.balance > 0) paymentForm.paymentAmount.value = record.balance;
    paymentForm.receiptRef.focus();
  });

  // Live search and payment-status filter for the student cards.
  universalQuery.addEventListener("input", () => renderUniversalSearch(getMergedRecords()));
  feeStatusFilter.addEventListener("change", () => renderUniversalSearch(getMergedRecords()));

  // First draw of the page.
  renderDashboard();
})();
