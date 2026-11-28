/* Kingston College (2A North Street, Kingston) | CIT2011 Web Programming Group Project
  Group members (name | ID# | lab day/time):
    Member 1 (UI/UX and Master Layout): Prakash Jackson | 2304766 | Monday 6:00-8:00pm
    Member 2 (Authentication & State Database): Aryann Buddoo | 2111004 | Monday 6:00-8:00pm
    Member 3 (Administrative Interface Developer): Dejonte Maxwell | 2301519 | Monday 6:00-8:00pm
    Member 4 (Instructor Workflow Specialist): Miessa Wright | 2300715 | Monday 6:00-8:00pm
  File: viewer.js - read-only universal search matrix and reporting platform for the authorised viewer role.
  Links to: viewer-dashboard.html (all ids used below), shared.js (money and status helpers), auth.js (database), storage keys kcStudents, kcGrades and kcLedger (read only) */

(function () {
  "use strict";

  // Page elements from viewer-dashboard.html. The script stops quietly if the results area is not on the page.
  const viewerResults = document.getElementById("viewerResults");
  if (!viewerResults) return;

  const viewerQuery = document.getElementById("viewerQuery");
  const viewerFormFilter = document.getElementById("viewerFormFilter");
  const viewerMatchCount = document.getElementById("viewerMatchCount");

  const reportType = document.getElementById("reportType");
  const reportFormFilter = document.getElementById("reportFormFilter");
  const reportTitle = document.getElementById("reportTitle");
  const reportHint = document.getElementById("reportHint");
  const reportBars = document.getElementById("reportBars");

  const viewerStudentCount = document.getElementById("viewerStudentCount");
  const viewerGradeCount = document.getElementById("viewerGradeCount");
  const viewerCollectedRate = document.getElementById("viewerCollectedRate");

  // READ-ONLY RULE: this file only ever READS from the shared database (readStore). It never calls writeStore, never saves anything
  // and has no forms that change records, so an authorised viewer cannot alter students, grades or fees.

  // =====================================================================================================
  // 1. DATA (read from the shared database created by auth.js)
  // =====================================================================================================

  // loadViewerData(): reads students (kcStudents), grades (kcGrades) and fee accounts (kcLedger) and joins students with their fee
  // accounts using mergeStudentAccounts() from shared.js. The merge result is used for display only and is never saved.
  function loadViewerData() {
    const students = readStore(DB_KEYS.STUDENTS, []);
    const grades = readStore(DB_KEYS.GRADES, {});
    const merged = mergeStudentAccounts(students, readStore(DB_KEYS.LEDGER, {}));
    return { records: merged.records, grades };
  }

  // =====================================================================================================
  // 2. KPI CARDS
  // =====================================================================================================

  // renderViewerStats(data): fills the three KPI cards: students on the register, grades recorded, and the share of fees collected.
  function renderViewerStats(data) {
    viewerStudentCount.textContent = data.records.length;
    let gradeTotal = 0;
    Object.keys(data.grades).forEach((id) => { gradeTotal += Object.keys(data.grades[id]).length; });
    viewerGradeCount.textContent = gradeTotal;
    const billed = data.records.reduce((sum, r) => sum + r.totalFee, 0);
    const paid = data.records.reduce((sum, r) => sum + r.amountPaid, 0);
    viewerCollectedRate.textContent = billed ? Math.round((paid / billed) * 100) + "%" : "0%";
  }

  // =====================================================================================================
  // 3. UNIVERSAL SEARCH MATRIX: profile, grades and fee statement in one card
  // =====================================================================================================

  // buildViewerCard(record, studentGrades): builds one read-only card: profile details, every saved grade and the fee statement.
  function buildViewerCard(record, studentGrades) {
    const card = document.createElement("article");
    card.className = "profile-card";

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
    meta.textContent = record.house + " House • " + record.campus + " • " + (record.semester || "No semester set") + " • " + record.status;

    const gradeBox = document.createElement("div");
    gradeBox.className = "profile-card__grades";
    const subjects = Object.keys(studentGrades || {}).sort();
    if (!subjects.length) {
      const none = document.createElement("span");
      none.textContent = "No grades recorded yet.";
      gradeBox.appendChild(none);
    } else {
      subjects.forEach((subject) => {
        const line = document.createElement("span");
        const record2 = studentGrades[subject];
        line.textContent = subject + ": " + record2.finalScore.toFixed(1) + " (" + record2.grade + ")";
        gradeBox.appendChild(line);
      });
    }

    const financeRow = document.createElement("div");
    financeRow.className = "profile-card__finance";
    [["Billed", formatJMD(record.totalFee)], ["Paid", formatJMD(record.amountPaid)]].forEach(([label, value]) => {
      const cell = document.createElement("div");
      const labelEl = document.createElement("span");
      labelEl.textContent = label;
      cell.append(labelEl, value);
      financeRow.appendChild(cell);
    });
    const balanceDiv = document.createElement("div");
    const balanceLabel = document.createElement("span");
    balanceLabel.textContent = "Balance";
    const balanceStrong = document.createElement("strong");
    balanceStrong.className = record.balance > 0 ? "balance-due" : "balance-clear";
    balanceStrong.textContent = formatJMD(record.balance);
    balanceDiv.append(balanceLabel, balanceStrong);
    financeRow.appendChild(balanceDiv);

    card.append(top, meta, gradeBox, financeRow);
    return card;
  }

  // renderViewerSearch(data): applies #viewerQuery (ID, name, house, campus, semester) and #viewerFormFilter,
  // updates the match count and redraws #viewerResults.
  function renderViewerSearch(data) {
    const query = viewerQuery.value.trim().toLowerCase();
    const formValue = viewerFormFilter.value;
    const matches = data.records.filter((record) => {
      const textMatch = !query ||
        record.id.toLowerCase().includes(query) ||
        record.name.toLowerCase().includes(query) ||
        record.house.toLowerCase().includes(query) ||
        record.campus.toLowerCase().includes(query) ||
        (record.semester || "").toLowerCase().includes(query);
      return textMatch && (!formValue || record.formLevel === formValue);
    });

    viewerMatchCount.textContent = matches.length;
    if (!matches.length) {
      const empty = document.createElement("p");
      empty.className = "hint";
      empty.textContent = "No student profiles match your search.";
      viewerResults.replaceChildren(empty);
      return;
    }
    viewerResults.replaceChildren(...matches.map((record) => buildViewerCard(record, data.grades[record.id])));
  }

  // =====================================================================================================
  // 4. REPORTING PLATFORM: bar reports built from the stored records
  // =====================================================================================================

  // buildReportRows(type, data, form): returns the bars for the chosen report as { label, value, max, text } objects.
  // subjectAverage = average final score per subject, enrolment = students per form, feeStatus = Paid / Pending / Outstanding counts,
  // gradeSpread = how many A to F grades have been given. The form filter does not apply to the enrolment report.
  function buildReportRows(type, data, form) {
    const records = data.records.filter((record) => !form || record.formLevel === form);

    if (type === "enrolment") {
      const counts = SCHOOL_FORMS.map((name) => ({ label: name, value: data.records.filter((r) => r.formLevel === name).length }));
      const max = Math.max(1, ...counts.map((c) => c.value));
      return counts.map((c) => ({ label: c.label, value: c.value, max, text: c.value + " student(s)" }));
    }

    if (type === "feeStatus") {
      const counts = ["Paid", "Pending", "Outstanding"].map((status) => ({ label: status, value: records.filter((r) => r.paymentStatus === status).length }));
      const max = Math.max(1, ...counts.map((c) => c.value));
      return counts.map((c) => ({ label: c.label, value: c.value, max, text: c.value + " student(s)" }));
    }

    if (type === "gradeSpread") {
      const counts = ["A", "B", "C", "D", "F"].map((letter) => {
        let value = 0;
        records.forEach((record) => {
          Object.values(data.grades[record.id] || {}).forEach((g) => { if (g.grade === letter) value += 1; });
        });
        return { label: "Grade " + letter, value };
      });
      const max = Math.max(1, ...counts.map((c) => c.value));
      return counts.map((c) => ({ label: c.label, value: c.value, max, text: c.value + " grade(s)" }));
    }

    // Default: subjectAverage
    return SCHOOL_SUBJECTS.map((subject) => {
      const scores = records
        .map((record) => data.grades[record.id] && data.grades[record.id][subject])
        .filter(Boolean)
        .map((g) => g.finalScore);
      const average = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
      return { label: subject, value: average, max: 100, text: scores.length ? average.toFixed(1) + " avg (" + scores.length + " student(s))" : "No grades yet" };
    });
  }

  // renderReport(data): draws the selected report as a list of bars in #reportBars (the bar width is set from the value).
  function renderReport(data) {
    const titles = {
      subjectAverage: ["Average final score by subject", "Average of every saved final score; the bar is out of 100."],
      enrolment: ["Enrolment by form", "Number of registered students in each form. The form filter does not apply here."],
      feeStatus: ["Fee status summary", "How many students are Paid, Pending (part paid) or Outstanding."],
      gradeSpread: ["Grade distribution", "How many A, B, C, D and F grades have been recorded."]
    };
    const [title, hint] = titles[reportType.value];
    reportTitle.textContent = title;
    reportHint.textContent = hint;

    const rows = buildReportRows(reportType.value, data, reportFormFilter.value);
    reportBars.replaceChildren(...rows.map((row) => {
      const item = document.createElement("li");
      const label = document.createElement("span");
      label.textContent = row.label;
      const track = document.createElement("span");
      track.className = "bar-track";
      const fill = document.createElement("span");
      fill.className = "bar-fill";
      fill.style.width = Math.min(100, (row.value / row.max) * 100) + "%";
      track.appendChild(fill);
      const text = document.createElement("span");
      text.className = "hint";
      text.textContent = row.text;
      item.append(label, track, text);
      return item;
    }));
  }

  // =====================================================================================================
  // 5. FILTERS, EVENTS AND FIRST DRAW
  // =====================================================================================================

  // populateFormFilters(): fills #viewerFormFilter and #reportFormFilter from SCHOOL_FORMS (defined in auth.js).
  function populateFormFilters() {
    [viewerFormFilter, reportFormFilter].forEach((select) => {
      select.replaceChildren(new Option("All forms", ""), ...SCHOOL_FORMS.map((form) => new Option(form, form)));
    });
  }

  // refreshViewer(): runs on every control change. It re-reads the database and redraws the KPI cards, search cards and report, so the viewer always sees the latest saved records.
  function refreshViewer() {
    const data = loadViewerData();
    renderViewerStats(data);
    renderViewerSearch(data);
    renderReport(data);
  }

  viewerQuery.addEventListener("input", refreshViewer);
  viewerFormFilter.addEventListener("change", refreshViewer);
  reportType.addEventListener("change", refreshViewer);
  reportFormFilter.addEventListener("change", refreshViewer);

  populateFormFilters();
  refreshViewer();
})();
