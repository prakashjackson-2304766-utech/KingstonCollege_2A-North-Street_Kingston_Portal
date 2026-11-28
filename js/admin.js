/* Kingston College (2A North Street, Kingston) | CIT2011 Web Programming Group Project
  Group members (name | ID# | lab day/time):
    Member 1 (UI/UX and Master Layout): Prakash Jackson | 2304766 | Monday 6:00-8:00pm
    Member 2 (Authentication & State Database): Aryann Buddoo | 2111004 | Monday 6:00-8:00pm
    Member 3 (Administrative Interface Developer): Dejonte Maxwell | 2301519 | Monday 6:00-8:00pm
    Member 4 (Instructor Workflow Specialist): Miessa Wright | 2300715 | Monday 6:00-8:00pm
  File: admin.js - student registry (create, edit, delete, semester cohorts), academic grade matrix with CSV import and export, and the contact inbox.
  Links to: admin-dashboard.html (#studentForm, #studentTableBody, KPI cards, #matrixTableBody, #inboxTableBody), shared.js (grade helpers), auth.js (database), storage keys kcStudents, kcGrades, kcLedger and kcContactMessages (written by contact.js) */

(function () {
  "use strict";

  // Page elements from admin-dashboard.html. The script stops quietly if the registry form is not on the page.
  const studentForm = document.getElementById("studentForm");
  const studentTableBody = document.getElementById("studentTableBody");
  if (!studentForm || !studentTableBody) return;

  const formHeading = document.getElementById("formHeading");
  const editRecordId = document.getElementById("editRecordId");
  const submitBtn = document.getElementById("submitBtn");
  const cancelEditBtn = document.getElementById("cancelEditBtn");
  const adminStatus = document.getElementById("adminStatus");

  const searchStudents = document.getElementById("searchStudents");
  const filterStatus = document.getElementById("filterStatus");
  const filterSemester = document.getElementById("filterSemester");
  const visibleCount = document.getElementById("visibleCount");

  const statTotal = document.getElementById("statTotal");
  const statActive = document.getElementById("statActive");
  const statPending = document.getElementById("statPending");
  const inboxTableBody = document.getElementById("inboxTableBody");

  // Academic matrix elements (second half of this file).
  const matrixSubject = document.getElementById("matrixSubject");
  const matrixForm = document.getElementById("matrixForm");
  const loadMatrixBtn = document.getElementById("loadMatrixBtn");
  const saveMatrixBtn = document.getElementById("saveMatrixBtn");
  const exportGradesBtn = document.getElementById("exportGradesBtn");
  const importGradesBtn = document.getElementById("importGradesBtn");
  const gradeImportFile = document.getElementById("gradeImportFile");
  const matrixTableBody = document.getElementById("matrixTableBody");
  const matrixStatus = document.getElementById("matrixStatus");

  // =====================================================================================================
  // 1. STUDENT REGISTRY: storage
  // =====================================================================================================

  // loadStudents(): reads the student list from the shared database (kcStudents, created by auth.js).
  // Used by every function below; teacher.js, finance.js and viewer.js read the same list.
  function loadStudents() {
    return readStore(DB_KEYS.STUDENTS, []);
  }

  // saveStudents(students): writes the student list back to kcStudents.
  function saveStudents(students) {
    writeStore(DB_KEYS.STUDENTS, students);
  }

  // =====================================================================================================
  // 2. STUDENT REGISTRY: live validation
  // =====================================================================================================

  // getErrorText(field): plain-language error for one form field, including the duplicate Student ID check.
  // Uses the data-error text set in admin-dashboard.html.
  function getErrorText(field) {
    const validity = field.validity;
    if (validity.valid) {
      if (field.id === "studentId") {
        const idValue = field.value.trim().toUpperCase();
        const duplicate = loadStudents().some((s) => s.id.toUpperCase() === idValue && s.id !== editRecordId.value);
        if (duplicate) return "That Student ID is already registered.";
      }
      return "";
    }
    if (validity.valueMissing) return "This field is required.";
    if (validity.tooShort) return "Enter at least " + field.minLength + " characters.";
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

  // Collect every form field that has an error span; validate on blur and while typing after an error.
  const fields = Array.from(studentForm.elements).filter((el) => el.id && document.getElementById(el.id + "Error"));
  fields.forEach((field) => {
    field.addEventListener("blur", () => showError(field));
    field.addEventListener("input", () => { if (field.getAttribute("aria-invalid") === "true") showError(field); });
  });

  // clearFieldStates(): removes all error messages and red borders from #studentForm. Used after save, edit and cancel.
  function clearFieldStates() {
    fields.forEach((field) => {
      const errorEl = document.getElementById(field.id + "Error");
      if (errorEl) errorEl.textContent = "";
      field.closest(".field").classList.remove("invalid");
      field.removeAttribute("aria-invalid");
    });
  }

  // =====================================================================================================
  // 3. STUDENT REGISTRY: table
  // =====================================================================================================

  // getBadgeClass(status): picks the coloured badge class for a student enrolment status.
  function getBadgeClass(status) {
    const badges = {
      "Active": "badge badge--active",
      "Pending": "badge badge--pending",
      "Fee Hold": "badge badge--hold",
      "Graduated": "badge badge--graduated"
    };
    return badges[status] || "badge";
  }

  // buildStudentRow(student): builds one table row with an Edit and a Delete button (data-action / data-id).
  // Rows go into #studentTableBody; clicks are handled by the listener near the bottom of this section.
  function buildStudentRow(student) {
    const row = document.createElement("tr");

    const idCell = document.createElement("td");
    const strong = document.createElement("strong");
    strong.textContent = student.id;
    idCell.appendChild(strong);

    const nameCell = document.createElement("td");
    const nameDiv = document.createElement("div");
    nameDiv.textContent = student.name;
    const emailSpan = document.createElement("span");
    emailSpan.className = "hint";
    emailSpan.textContent = student.email;
    nameCell.append(nameDiv, emailSpan);

    const formCell = document.createElement("td");
    const formDiv = document.createElement("div");
    formDiv.textContent = student.formLevel + " • " + student.house;
    const semesterSpan = document.createElement("span");
    semesterSpan.className = "hint";
    semesterSpan.textContent = student.semester || "No semester set";
    formCell.append(formDiv, semesterSpan);

    const campusCell = document.createElement("td");
    campusCell.textContent = student.campus;

    const statusCell = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = getBadgeClass(student.status);
    badge.textContent = student.status;
    statusCell.appendChild(badge);

    const actionCell = document.createElement("td");
    const wrap = document.createElement("div");
    wrap.className = "table-actions";
    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn-xs";
    editBtn.dataset.action = "edit";
    editBtn.dataset.id = student.id;
    editBtn.textContent = "Edit";
    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn-xs btn-xs--danger";
    delBtn.dataset.action = "delete";
    delBtn.dataset.id = student.id;
    delBtn.textContent = "Delete";
    wrap.append(editBtn, delBtn);
    actionCell.appendChild(wrap);

    row.append(idCell, nameCell, formCell, campusCell, statusCell, actionCell);
    return row;
  }

  // buildEmptyRow(colSpan, text): builds the 'no records' row (.empty-row) for the student table, grade matrix and inbox.
  function buildEmptyRow(colSpan, text) {
    const row = document.createElement("tr");
    row.className = "empty-row";
    const cell = document.createElement("td");
    cell.colSpan = colSpan;
    cell.textContent = text;
    row.appendChild(cell);
    return row;
  }

  // renderStudents(): updates the three KPI cards, applies #searchStudents, #filterStatus and #filterSemester, and redraws #studentTableBody.
  // Called on page load and after every create, edit, delete, search or filter change.
  function renderStudents() {
    const students = loadStudents();
    statTotal.textContent = students.length;
    statActive.textContent = students.filter((s) => s.status === "Active").length;
    statPending.textContent = students.filter((s) => s.status === "Pending" || s.status === "Fee Hold").length;

    const query = searchStudents.value.trim().toLowerCase();
    const statusValue = filterStatus.value;
    const semesterValue = filterSemester.value;
    const filtered = students.filter((s) => {
      const matchesQuery = !query ||
        s.id.toLowerCase().includes(query) ||
        s.name.toLowerCase().includes(query) ||
        s.house.toLowerCase().includes(query) ||
        s.formLevel.toLowerCase().includes(query);
      const matchesStatus = !statusValue || s.status === statusValue;
      const matchesSemester = !semesterValue || s.semester === semesterValue;
      return matchesQuery && matchesStatus && matchesSemester;
    });

    visibleCount.textContent = filtered.length;
    studentTableBody.replaceChildren(...(filtered.length ? filtered.map(buildStudentRow) : [buildEmptyRow(6, "No student records match the current filter.")]));
  }

  // renderInbox(): reads kcContactMessages (saved by contact.js) and draws the newest messages first in #inboxTableBody.
  function renderInbox() {
    if (!inboxTableBody) return;
    const messages = readStore(DB_KEYS.CONTACT_MESSAGES, []);
    if (!messages.length) {
      inboxTableBody.replaceChildren(buildEmptyRow(4, "No contact messages received yet."));
      return;
    }
    const rows = messages.slice().reverse().map((message) => {
      const row = document.createElement("tr");

      const senderCell = document.createElement("td");
      const nameDiv = document.createElement("div");
      nameDiv.textContent = message.name;
      const emailSpan = document.createElement("span");
      emailSpan.className = "hint";
      emailSpan.textContent = message.phone ? message.email + " • " + message.phone : message.email;
      senderCell.append(nameDiv, emailSpan);

      const topicCell = document.createElement("td");
      topicCell.textContent = message.topic;
      const messageCell = document.createElement("td");
      messageCell.textContent = message.message;
      const dateCell = document.createElement("td");
      dateCell.textContent = new Date(message.sentAt).toLocaleDateString();

      row.append(senderCell, topicCell, messageCell, dateCell);
      return row;
    });
    inboxTableBody.replaceChildren(...rows);
  }

  // =====================================================================================================
  // 4. STUDENT REGISTRY: create, edit and delete
  // =====================================================================================================

  // Submit: validate all fields, then create a new student (unshift) or update the one being edited, save and redraw the table.
  studentForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const results = fields.map(showError);
    if (results.includes(false)) {
      const firstBad = fields.find((f) => f.getAttribute("aria-invalid") === "true");
      if (firstBad) firstBad.focus();
      return;
    }

    const students = loadStudents();
    const currentEditId = editRecordId.value;
    const record = {
      id: studentForm.studentId.value.trim().toUpperCase(),
      name: studentForm.studentName.value.trim(),
      formLevel: studentForm.formLevel.value,
      house: studentForm.house.value,
      campus: studentForm.campus.value,
      email: studentForm.guardianEmail.value.trim(),
      status: studentForm.enrollmentStatus.value,
      semester: studentForm.semester.value
    };

    if (currentEditId) {
      const index = students.findIndex((s) => s.id === currentEditId);
      if (index !== -1) students[index] = record;
      saveStudents(students);
      resetFormMode();
      adminStatus.textContent = "Updated record for " + record.name + " (" + record.id + ").";
    } else {
      students.unshift(record);
      saveStudents(students);
      studentForm.reset();
      clearFieldStates();
      adminStatus.textContent = "Registered " + record.name + " (" + record.id + ") to the directory.";
    }
    adminStatus.hidden = false;
    renderStudents();
    populateMatrixFilters();
  });

  // startEditStudent(id): copies one student into #studentForm and switches it to edit mode
  // (sets #editRecordId, locks the ID field so grades and fees stay linked, changes heading and buttons).
  function startEditStudent(id) {
    const student = loadStudents().find((s) => s.id === id);
    if (!student) return;
    clearFieldStates();
    editRecordId.value = student.id;
    studentForm.studentId.value = student.id;
    studentForm.studentId.readOnly = true;
    studentForm.studentName.value = student.name;
    studentForm.formLevel.value = student.formLevel;
    studentForm.house.value = student.house;
    studentForm.campus.value = student.campus;
    studentForm.guardianEmail.value = student.email;
    studentForm.enrollmentStatus.value = student.status;
    studentForm.semester.value = student.semester || "";
    formHeading.textContent = "Edit student (" + student.id + ")";
    submitBtn.textContent = "Update student record";
    cancelEditBtn.hidden = false;
    adminStatus.hidden = true;
    studentForm.studentName.focus();
  }

  // resetFormMode(): returns #studentForm to 'Register Student' mode. Used after an update and by the Cancel edit button.
  function resetFormMode() {
    editRecordId.value = "";
    studentForm.reset();
    studentForm.studentId.readOnly = false;
    clearFieldStates();
    formHeading.textContent = "Register Student";
    submitBtn.textContent = "Save student record";
    cancelEditBtn.hidden = true;
  }

  // deleteStudent(id): asks for confirmation, removes the student from kcStudents and also removes that student's grades (kcGrades)
  // and fee account (kcLedger) so no orphaned records are left behind. Receipts in kcTransactions stay as the audit trail.
  function deleteStudent(id) {
    const students = loadStudents();
    const target = students.find((s) => s.id === id);
    if (!target) return;
    if (!window.confirm("Remove " + target.name + " (" + target.id + ") from the registry?")) return;

    saveStudents(students.filter((s) => s.id !== id));

    const grades = readStore(DB_KEYS.GRADES, {});
    delete grades[id];
    writeStore(DB_KEYS.GRADES, grades);

    const ledger = readStore(DB_KEYS.LEDGER, {});
    delete ledger[id];
    writeStore(DB_KEYS.LEDGER, ledger);

    if (editRecordId.value === id) resetFormMode();

    renderStudents();
    populateMatrixFilters();
    matrixTableBody.replaceChildren(buildEmptyRow(7, "Choose a subject and press Load grid."));
    adminStatus.textContent = "Deleted record for " + target.name + " (" + target.id + ").";
    adminStatus.hidden = false;
  }

  // Wire up buttons, search and filters. The table listener uses event delegation so Edit and Delete work on rows added later.
  cancelEditBtn.addEventListener("click", resetFormMode);
  searchStudents.addEventListener("input", renderStudents);
  filterStatus.addEventListener("change", renderStudents);
  filterSemester.addEventListener("change", renderStudents);

  studentTableBody.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    if (button.dataset.action === "edit") startEditStudent(button.dataset.id);
    if (button.dataset.action === "delete") deleteStudent(button.dataset.id);
  });

  // =====================================================================================================
  // 5. ACADEMIC MATRIX: grade grid for any subject (admin-dashboard.html, section 'Academic matrix')
  // =====================================================================================================

  // showMatrixStatus(message, type): shows a message in #matrixStatus; type is 'success' or 'error'.
  function showMatrixStatus(message, type) {
    matrixStatus.textContent = message;
    matrixStatus.className = "status status--" + type;
    matrixStatus.hidden = false;
  }

  // populateMatrixFilters(): fills #matrixSubject from SCHOOL_SUBJECTS and #matrixForm from SCHOOL_FORMS (both defined in auth.js).
  // Keeps whatever the admin had already picked.
  function populateMatrixFilters() {
    const previousSubject = matrixSubject.value;
    const previousForm = matrixForm.value;
    matrixSubject.replaceChildren(new Option("Select subject", ""), ...SCHOOL_SUBJECTS.map((subject) => new Option(subject, subject)));
    matrixForm.replaceChildren(new Option("All forms", ""), ...SCHOOL_FORMS.map((form) => new Option(form, form)));
    matrixSubject.value = previousSubject;
    matrixForm.value = previousForm;
  }

  // buildMatrixRow(student, subject, saved): one grid row: student, three score inputs, live final score and letter grade.
  // saved is the existing grade record for that student and subject (or undefined).
  function buildMatrixRow(student, subject, saved) {
    const row = document.createElement("tr");
    row.dataset.studentId = student.id;

    const idCell = document.createElement("td");
    const strong = document.createElement("strong");
    strong.textContent = student.id;
    idCell.appendChild(strong);

    const nameCell = document.createElement("td");
    const nameDiv = document.createElement("div");
    nameDiv.textContent = student.name;
    const formSpan = document.createElement("span");
    formSpan.className = "hint";
    formSpan.textContent = student.formLevel;
    nameCell.append(nameDiv, formSpan);

    const cells = [idCell, nameCell];
    [["assessment1", "Assessment 1"], ["assessment2", "Assessment 2"], ["exam", "Exam"]].forEach(([type, label]) => {
      const cell = document.createElement("td");
      cell.appendChild(createScoreInput(type, saved ? saved[type] : "", label + " for " + student.name + " in " + subject));
      cells.push(cell);
    });

    const finalCell = document.createElement("td");
    const finalSpan = document.createElement("span");
    finalSpan.className = "final-score";
    finalCell.appendChild(finalSpan);
    const gradeCell = document.createElement("td");
    const gradeSpan = document.createElement("span");
    gradeSpan.className = "grade-letter";
    gradeCell.appendChild(gradeSpan);
    cells.push(finalCell, gradeCell);

    row.append(...cells);
    refreshScoreRow(row);
    return row;
  }

  // loadMatrix(): draws one row per student (optionally only one form) for the chosen subject, with any saved scores filled in.
  function loadMatrix() {
    const subject = matrixSubject.value;
    if (!subject) {
      showMatrixStatus("Choose a subject first.", "error");
      return;
    }
    const grades = readStore(DB_KEYS.GRADES, {});
    const students = loadStudents()
      .filter((s) => !matrixForm.value || s.formLevel === matrixForm.value)
      .sort((a, b) => a.name.localeCompare(b.name));

    if (!students.length) {
      matrixTableBody.replaceChildren(buildEmptyRow(7, "No students match that form."));
      showMatrixStatus("No students to show for that form.", "error");
      return;
    }
    matrixTableBody.replaceChildren(...students.map((s) => buildMatrixRow(s, subject, grades[s.id] && grades[s.id][subject])));
    matrixStatus.hidden = true;
  }

  // saveMatrix(): checks every row (scores must be 0-100), then saves all rows with typed scores to kcGrades for the chosen subject.
  // Nothing is saved if any row is invalid, so the admin never ends up with half a grid saved.
  function saveMatrix() {
    const subject = matrixSubject.value;
    const rows = Array.from(matrixTableBody.querySelectorAll("tr[data-student-id]"));
    if (!subject || !rows.length) {
      showMatrixStatus("Load a grid before saving.", "error");
      return;
    }

    const results = rows.map((row) => ({ id: row.dataset.studentId, result: readScoreRow(row) }));
    if (results.some((entry) => entry.result.invalid)) {
      showMatrixStatus("Every score must be a number from 0 to 100. Fix the highlighted boxes and save again.", "error");
      return;
    }

    const grades = readStore(DB_KEYS.GRADES, {});
    let savedCount = 0;
    results.forEach(({ id, result }) => {
      if (!result.hasAnyValue) return;
      grades[id] = grades[id] || {};
      grades[id][subject] = makeGradeRecord(result.scores.assessment1, result.scores.assessment2, result.scores.exam);
      savedCount += 1;
    });
    writeStore(DB_KEYS.GRADES, grades);
    showMatrixStatus("Saved " + savedCount + " grade(s) for " + subject + ".", "success");
  }

  // exportGradesCsv(): downloads every saved grade as kc-grades.csv (studentId, studentName, subject, scores, final score, grade).
  // The first five columns are the same format importGradesFromCsv() accepts, so an export can be edited and re-imported.
  function exportGradesCsv() {
    const grades = readStore(DB_KEYS.GRADES, {});
    const students = loadStudents();
    const lines = ["studentId,subject,assessment1,assessment2,exam,studentName,finalScore,grade"];
    students.forEach((student) => {
      Object.keys(grades[student.id] || {}).forEach((subject) => {
        const g = grades[student.id][subject];
        lines.push([student.id, subject, g.assessment1, g.assessment2, g.exam, student.name, g.finalScore.toFixed(2), g.grade].join(","));
      });
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "kc-grades.csv";
    link.click();
    URL.revokeObjectURL(link.href);
    showMatrixStatus("Exported " + (lines.length - 1) + " grade(s) to kc-grades.csv.", "success");
  }

  // importGradesFromCsv(text): reads CSV text with the columns studentId,subject,assessment1,assessment2,exam (header row optional).
  // Rows with an unknown student, an unknown subject or a score outside 0-100 are skipped and counted; good rows are saved to kcGrades.
  function importGradesFromCsv(text) {
    const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const knownIds = new Set(loadStudents().map((s) => s.id.toUpperCase()));
    const grades = readStore(DB_KEYS.GRADES, {});
    let imported = 0;
    const problems = [];

    lines.forEach((line, index) => {
      const parts = line.split(",").map((part) => part.trim());
      if (index === 0 && /^student/i.test(parts[0])) return;
      const studentId = (parts[0] || "").toUpperCase();
      const subject = parts[1];
      const scores = parts.slice(2, 5).map((part) => (part === "" ? NaN : Number(part)));
      if (!knownIds.has(studentId)) { problems.push("line " + (index + 1) + ": unknown student " + studentId); return; }
      if (!SCHOOL_SUBJECTS.includes(subject)) { problems.push("line " + (index + 1) + ": unknown subject " + subject); return; }
      if (scores.length < 3 || scores.some((s) => Number.isNaN(s) || s < 0 || s > 100)) { problems.push("line " + (index + 1) + ": scores must be 0-100"); return; }
      grades[studentId] = grades[studentId] || {};
      grades[studentId][subject] = makeGradeRecord(scores[0], scores[1], scores[2]);
      imported += 1;
    });

    if (imported) writeStore(DB_KEYS.GRADES, grades);
    const skipped = problems.length ? " Skipped " + problems.length + " (" + problems[0] + ")." : "";
    showMatrixStatus("Imported " + imported + " grade(s)." + skipped, imported ? "success" : "error");
    if (imported && matrixSubject.value) loadMatrix();
  }

  // handleImportClick(): checks that a .csv file is chosen in #gradeImportFile, reads it with FileReader and passes the text on.
  function handleImportClick() {
    const file = gradeImportFile.files[0];
    if (!file) {
      showMatrixStatus("Choose a CSV file to import first.", "error");
      return;
    }
    if (!file.name.toLowerCase().endsWith(".csv")) {
      showMatrixStatus("Only .csv files can be imported.", "error");
      return;
    }
    const reader = new FileReader();
    reader.addEventListener("load", () => importGradesFromCsv(String(reader.result)));
    reader.addEventListener("error", () => showMatrixStatus("That file could not be read.", "error"));
    reader.readAsText(file);
  }

  // Matrix buttons and live preview: typing in any score box recalculates that row's final score and grade.
  loadMatrixBtn.addEventListener("click", loadMatrix);
  saveMatrixBtn.addEventListener("click", saveMatrix);
  exportGradesBtn.addEventListener("click", exportGradesCsv);
  importGradesBtn.addEventListener("click", handleImportClick);
  matrixTableBody.addEventListener("input", (event) => {
    const row = event.target.closest("tr[data-student-id]");
    if (row) refreshScoreRow(row);
  });

  // =====================================================================================================
  // 6. FIRST DRAW OF THE PAGE
  // =====================================================================================================

  // Student table, KPI cards, contact inbox and the grade matrix filters.
  populateMatrixFilters();
  matrixTableBody.replaceChildren(buildEmptyRow(7, "Choose a subject and press Load grid."));
  renderStudents();
  renderInbox();
})();
