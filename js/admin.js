/* Kingston College (2A North Street, Kingston) | CIT2011 Web Programming Group Project
  Group members (name | ID# | lab day/time):
    Member 1 (UI/UX & Master Layout): [Jay - full name] | [ID#] | [day/time]
    Member 2: [name] | [ID#] | [day/time]
    Member 3: [Dejonte Maxwell] | [Maxwell] | [Monday 6:00-8:00pm]
    Member 4: [name] | [ID#] | [day/time]
    Member 5: [name] | [ID#] | [day/time]
   File: admin.js - student registration CRUD, live validation, localStorage & contact inbox. */
(function () {
  "use strict";
  const STUDENT_KEY = "kcPortalStudents";
  const CONTACT_KEY = "kcContactMessages"; // shared with contact.js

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
  const visibleCount = document.getElementById("visibleCount");

  const statTotal = document.getElementById("statTotal");
  const statActive = document.getElementById("statActive");
  const statPending = document.getElementById("statPending");
  const inboxTableBody = document.getElementById("inboxTableBody");

  // Sample students (fictional). Swap for the shared database array from the Authentication/State module when ready.
  const defaultStudents = [
    { id: "KC-2026-001", name: "Dwayne Campbell", formLevel: "5th Form", house: "Gibson", campus: "North Street", email: "m.campbell@example.com", status: "Active" },
    { id: "KC-2026-002", name: "Tariq Morrison", formLevel: "Lower 6th", house: "Forrest", campus: "North Street", email: "j.morrison@example.com", status: "Active" },
    { id: "KC-2026-003", name: "Kevon Daley", formLevel: "2nd Form", house: "Ramson", campus: "Melbourne Park", email: "s.daley@example.com", status: "Pending" },
    { id: "KC-2026-004", name: "Andre Williams", formLevel: "4th Form", house: "Douglas", campus: "North Street", email: "p.williams@example.com", status: "Fee Hold" }
  ];
  // --- Storage Helpers ---
  function loadStudents() {
    const raw = localStorage.getItem(STUDENT_KEY);
    if (!raw) {
      localStorage.setItem(STUDENT_KEY, JSON.stringify(defaultStudents));
      return [...defaultStudents];
    }
    return JSON.parse(raw);
  }
  function saveStudents(students) {
    localStorage.setItem(STUDENT_KEY, JSON.stringify(students));
  }
  // --- Live Validation (mirrors contact.js pattern) ---
  function getErrorText(field) {
    const v = field.validity;
    if (v.valid) {
      if (field.id === "studentId") {
        const idVal = field.value.trim().toUpperCase();
        const duplicate = loadStudents().some((s) => s.id.toUpperCase() === idVal && s.id !== editRecordId.value);
        if (duplicate) return "That Student ID is already registered.";
      }
      return "";
    }
    if (v.valueMissing) return "This field is required.";
    if (v.tooShort) return "Enter at least " + field.minLength + " characters.";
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

  const fields = Array.from(studentForm.elements).filter((el) => el.id && document.getElementById(el.id + "Error"));
  fields.forEach((field) => {
    field.addEventListener("blur", () => showError(field));
    field.addEventListener("input", () => { if (field.getAttribute("aria-invalid") === "true") showError(field); });
  });

  function clearFieldStates() {
    fields.forEach((field) => {
      const errorEl = document.getElementById(field.id + "Error");
      if (errorEl) errorEl.textContent = "";
      field.closest(".field").classList.remove("invalid");
      field.removeAttribute("aria-invalid");
    });
  }

  // --- Table Builders (mirrors about.js pattern) ---
  function getBadgeClass(status) {
    const badges = {
      "Active": "badge badge--active",
      "Pending": "badge badge--pending",
      "Fee Hold": "badge badge--hold",
      "Graduated": "badge badge--graduated"
    };
    return badges[status] || "badge";
  }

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
    formCell.textContent = student.formLevel + " • " + student.house;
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
  function buildEmptyRow(colSpan, text) {
    const row = document.createElement("tr");
    row.className = "empty-row";
    const cell = document.createElement("td");
    cell.colSpan = colSpan;
    cell.textContent = text;
    row.appendChild(cell);
    return row;
  }
  function renderStudents() {
    const students = loadStudents();
    statTotal.textContent = students.length;
    statActive.textContent = students.filter((s) => s.status === "Active").length;
    statPending.textContent = students.filter((s) => s.status === "Pending" || s.status === "Fee Hold").length;
    const query = searchStudents.value.trim().toLowerCase();
    const statusVal = filterStatus.value;
    const filtered = students.filter((s) => {
      const matchesQuery = !query ||
        s.id.toLowerCase().includes(query) ||
        s.name.toLowerCase().includes(query) ||
        s.house.toLowerCase().includes(query) ||
        s.formLevel.toLowerCase().includes(query);
      const matchesStatus = !statusVal || s.status === statusVal;
      return matchesQuery && matchesStatus;
    });
    visibleCount.textContent = filtered.length;
    studentTableBody.replaceChildren(...(filtered.length ? filtered.map(buildStudentRow) : [buildEmptyRow(6, "No student records match the current filter.")]));
  }
  // --- Read Contact Enquiries from contact.js ---
  function renderInbox() {
    if (!inboxTableBody) return;
    const messages = JSON.parse(localStorage.getItem(CONTACT_KEY) || "[]");
    if (!messages.length) {
      inboxTableBody.replaceChildren(buildEmptyRow(4, "No contact messages received yet."));
      return;
    }
    const rows = messages.slice().reverse().map((msg) => {
      const row = document.createElement("tr");
      const senderCell = document.createElement("td");
      const nameDiv = document.createElement("div");
      nameDiv.textContent = msg.name;
      const emailSpan = document.createElement("span");
      emailSpan.className = "hint";
      emailSpan.textContent = msg.phone ? msg.email + " • " + msg.phone : msg.email;
      senderCell.append(nameDiv, emailSpan);
      const topicCell = document.createElement("td");
      topicCell.textContent = msg.topic;
      const msgCell = document.createElement("td");
      msgCell.textContent = msg.message;
      const dateCell = document.createElement("td");
      dateCell.textContent = new Date(msg.sentAt).toLocaleDateString();
      row.append(senderCell, topicCell, msgCell, dateCell);
      return row;
    });
    inboxTableBody.replaceChildren(...rows);
  }
  // --- Create & Update ---
  studentForm.addEventListener("submit", (e) => {
    e.preventDefault();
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
      status: studentForm.enrollmentStatus.value
    };
    if (currentEditId) {
      const idx = students.findIndex((s) => s.id === currentEditId);
      if (idx !== -1) students[idx] = record;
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
  });
  function startEditStudent(id) {
    const student = loadStudents().find((s) => s.id === id);
    if (!student) return;
    clearFieldStates();
    editRecordId.value = student.id;
    studentForm.studentId.value = student.id;
    studentForm.studentName.value = student.name;
    studentForm.formLevel.value = student.formLevel;
    studentForm.house.value = student.house;
    studentForm.campus.value = student.campus;
    studentForm.guardianEmail.value = student.email;
    studentForm.enrollmentStatus.value = student.status;
    formHeading.textContent = "Edit student (" + student.id + ")";
    submitBtn.textContent = "Update student record";
    cancelEditBtn.hidden = false;
    adminStatus.hidden = true;
    studentForm.studentName.focus();
  }
  function resetFormMode() {
    editRecordId.value = "";
    studentForm.reset();
    clearFieldStates();
    formHeading.textContent = "Register Student";
    submitBtn.textContent = "Save student record";
    cancelEditBtn.hidden = true;
  }
  // --- Delete ---
  function deleteStudent(id) {
    const students = loadStudents();
    const target = students.find((s) => s.id === id);
    if (!target) return;
    if (!window.confirm("Remove " + target.name + " (" + target.id + ") from the registry?")) return;

    saveStudents(students.filter((s) => s.id !== id));
    if (editRecordId.value === id) resetFormMode();

    renderStudents();
    adminStatus.textContent = "Deleted record for " + target.name + " (" + target.id + ").";
    adminStatus.hidden = false;
  }
  // --- Event Listeners ---
  cancelEditBtn.addEventListener("click", resetFormMode);
  searchStudents.addEventListener("input", renderStudents);
  filterStatus.addEventListener("change", renderStudents);

  studentTableBody.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    if (btn.dataset.action === "edit") startEditStudent(btn.dataset.id);
    if (btn.dataset.action === "delete") deleteStudent(btn.dataset.id);
  });
  renderStudents();
  renderInbox();
})();