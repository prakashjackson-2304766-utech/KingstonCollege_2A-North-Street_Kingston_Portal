/* Kingston College (2A North Street, Kingston) | CIT2011 Web Programming Group Project
  Group members (name | ID# | lab day/time):
    Member 1 (UI/UX and Master Layout): Prakash Jackson | 2304766 | Monday 6:00-8:00pm
    Member 2 (Authentication & State Database): Aryann Buddoo | 2111004 | Monday 6:00-8:00pm
    Member 3 (Administrative Interface Developer): Dejonte Maxwell | 2301519 | Monday 6:00-8:00pm
    Member 4 (Instructor Workflow Specialist): Miessa Wright | 2300715 | Monday 6:00-8:00pm
  File: teacher.js - Teacher workflow: subjects limited to the teacher's assignments, cascading subject-form-student dropdowns, batch grade entry for a whole class, and printable report cards.
  Links to: teacher-dashboard.html (all ids used below), shared.js (grade helpers), auth.js (session, subject list, database), storage keys kcStudents (saved by admin.js) and kcGrades */

(function () {
  "use strict";

  // Page elements from teacher-dashboard.html. The script stops quietly if the grade table is not on the page.
  const gradeTableBody = document.getElementById("gradeTableBody");
  if (!gradeTableBody) return;

  const teacherGradeForm = document.getElementById("teacherGradeForm");
  const subjectSelect = document.getElementById("subjectSelect");
  const classSelect = document.getElementById("classSelect");
  const studentSelect = document.getElementById("studentSelect");
  const loadClassBtn = document.getElementById("loadClassBtn");
  const saveGradesBtn = document.getElementById("saveGradesBtn");
  const clearGradesBtn = document.getElementById("clearGradesBtn");
  const teacherStatus = document.getElementById("teacherStatus");

  const reportStudentSelect = document.getElementById("reportStudentSelect");
  const reportStatus = document.getElementById("reportStatus");
  const reportCard = document.getElementById("reportCard");
  const reportStudentName = document.getElementById("reportStudentName");
  const reportStudentDetails = document.getElementById("reportStudentDetails");
  const reportCardBody = document.getElementById("reportCardBody");
  const reportAverage = document.getElementById("reportAverage");
  const reportOverallGrade = document.getElementById("reportOverallGrade");
  const reportGPA = document.getElementById("reportGPA");
  const printReportBtn = document.getElementById("printReportBtn");

  const teacherStudentCount = document.getElementById("teacherStudentCount");
  const teacherSubjectCount = document.getElementById("teacherSubjectCount");
  const teacherGradeCount = document.getElementById("teacherGradeCount");

  // The signed-in user (issued by auth.js). Teachers only see the subjects assigned to their account; admins see every subject.
  const session = getActiveRoleToken();

  // =====================================================================================================
  // 1. DATA: students, grades and the teacher's subjects
  // =====================================================================================================

  // loadStudents(): reads the student list that admin.js maintains (kcStudents).
  function loadStudents() {
    return readStore(DB_KEYS.STUDENTS, []);
  }

  // loadGrades(): reads all saved grades (kcGrades), keyed by student ID then subject.
  function loadGrades() {
    return readStore(DB_KEYS.GRADES, {});
  }

  // getAvailableSubjects(): the subjects this user may grade. A teacher gets the assignedSubjects saved on their account
  // (see DEFAULT_USERS in auth.js); an admin gets every subject in SCHOOL_SUBJECTS.
  function getAvailableSubjects() {
    if (session && session.role === "teacher") {
      return session.assignedSubjects.filter((subject) => SCHOOL_SUBJECTS.includes(subject));
    }
    return SCHOOL_SUBJECTS.slice();
  }

  const availableSubjects = getAvailableSubjects();

  // showStatus(message, type): shows a message in #teacherStatus; type is 'success' or 'error'.
  function showStatus(message, type) {
    teacherStatus.textContent = message;
    teacherStatus.className = "status status--" + type;
    teacherStatus.hidden = false;
  }

  // =====================================================================================================
  // 2. CASCADING DROPDOWNS: subject, then form, then (optionally) one student
  // =====================================================================================================

  // populateSubjects(): fills #subjectSelect with the subjects from getAvailableSubjects().
  function populateSubjects() {
    subjectSelect.replaceChildren(new Option("Select subject", ""), ...availableSubjects.map((subject) => new Option(subject, subject)));
    if (!availableSubjects.length) showStatus("No subjects are assigned to this account. Ask an administrator to assign some.", "error");
  }

  // populateForms(): fills #classSelect with the forms that have registered students, in school order, and enables it.
  // Runs when #subjectSelect changes; choosing no subject switches the later dropdowns off again.
  function populateForms() {
    studentSelect.replaceChildren(new Option("All students in this form", ""));
    studentSelect.disabled = true;
    if (!subjectSelect.value) {
      classSelect.replaceChildren(new Option("Select form", ""));
      classSelect.disabled = true;
      return;
    }
    const usedForms = new Set(loadStudents().map((student) => student.formLevel));
    const forms = SCHOOL_FORMS.filter((form) => usedForms.has(form));
    classSelect.replaceChildren(new Option("Select form", ""), ...forms.map((form) => new Option(form, form)));
    classSelect.disabled = false;
  }

  // populateStudents(): fills #studentSelect with the students in the chosen form, sorted by name, and enables it.
  // The first option 'All students in this form' means a whole-class batch entry. Runs when #classSelect changes.
  function populateStudents() {
    const students = loadStudents()
      .filter((student) => student.formLevel === classSelect.value)
      .sort((a, b) => a.name.localeCompare(b.name));
    studentSelect.replaceChildren(new Option("All students in this form", ""), ...students.map((student) => new Option(student.name + " (" + student.id + ")", student.id)));
    studentSelect.disabled = !classSelect.value;
  }

  // =====================================================================================================
  // 3. GRADE TABLE: batch entry for a whole class
  // =====================================================================================================

  // buildEmptyRow(text): the 'no records' row for the grade table.
  function buildEmptyRow(text) {
    const row = document.createElement("tr");
    row.className = "empty-row";
    const cell = document.createElement("td");
    cell.colSpan = 6;
    cell.textContent = text;
    row.appendChild(cell);
    return row;
  }

  // buildGradeRow(student, subject, saved): one row of the batch table: name, three score inputs (createScoreInput in shared.js),
  // and live final score and grade. saved is the existing grade for that student and subject, if any.
  function buildGradeRow(student, subject, saved) {
    const row = document.createElement("tr");
    row.dataset.studentId = student.id;

    const nameCell = document.createElement("td");
    const nameDiv = document.createElement("div");
    nameDiv.textContent = student.name;
    const idSpan = document.createElement("span");
    idSpan.className = "hint";
    idSpan.textContent = student.id;
    nameCell.append(nameDiv, idSpan);
    row.appendChild(nameCell);

    [["assessment1", "Assessment 1"], ["assessment2", "Assessment 2"], ["exam", "Exam"]].forEach(([type, label]) => {
      const cell = document.createElement("td");
      cell.appendChild(createScoreInput(type, saved ? saved[type] : "", label + " for " + student.name));
      row.appendChild(cell);
    });

    const finalCell = document.createElement("td");
    const finalSpan = document.createElement("span");
    finalSpan.className = "final-score";
    finalCell.appendChild(finalSpan);
    const gradeCell = document.createElement("td");
    const gradeSpan = document.createElement("span");
    gradeSpan.className = "grade-letter";
    gradeCell.appendChild(gradeSpan);
    row.append(finalCell, gradeCell);

    refreshScoreRow(row);
    return row;
  }

  // loadClass(): runs when 'Load Class' is clicked. Checks the pickers, then draws one row per student in the chosen form
  // (or just the one student picked in #studentSelect) for the chosen subject, with any saved scores filled in.
  function loadClass() {
    document.getElementById("subjectError").textContent = subjectSelect.value ? "" : "Select a subject.";
    document.getElementById("classError").textContent = classSelect.value ? "" : "Select a form.";
    if (!subjectSelect.value || !classSelect.value) {
      showStatus("Choose a subject and a form before loading the class.", "error");
      return;
    }

    const grades = loadGrades();
    const students = loadStudents()
      .filter((student) => student.formLevel === classSelect.value)
      .filter((student) => !studentSelect.value || student.id === studentSelect.value)
      .sort((a, b) => a.name.localeCompare(b.name));

    if (!students.length) {
      gradeTableBody.replaceChildren(buildEmptyRow("No students found for that selection."));
      return;
    }

    gradeTableBody.replaceChildren(...students.map((student) => buildGradeRow(student, subjectSelect.value, grades[student.id] && grades[student.id][subjectSelect.value])));
    showStatus("Loaded " + students.length + " student(s) for " + subjectSelect.value + " in " + classSelect.value + ".", "success");
  }

  // saveGrades(): reads every row, checks all scores are between 0 and 100, then stores a grade record for each row with typed scores
  // (kcGrades). Nothing is saved if any row is invalid. Refreshes the KPI cards and any open report card.
  function saveGrades() {
    const subject = subjectSelect.value;
    const rows = Array.from(gradeTableBody.querySelectorAll("tr[data-student-id]"));
    if (!subject || !rows.length) {
      showStatus("Load a class before saving grades.", "error");
      return;
    }

    const results = rows.map((row) => ({ id: row.dataset.studentId, result: readScoreRow(row) }));
    if (results.some((entry) => entry.result.invalid)) {
      showStatus("Every score must be a number from 0 to 100. Fix the highlighted boxes and save again.", "error");
      return;
    }

    const grades = loadGrades();
    let savedCount = 0;
    results.forEach(({ id, result }) => {
      if (!result.hasAnyValue) return;
      grades[id] = grades[id] || {};
      grades[id][subject] = makeGradeRecord(result.scores.assessment1, result.scores.assessment2, result.scores.exam);
      savedCount += 1;
    });

    if (!savedCount) {
      showStatus("Type at least one score before saving.", "error");
      return;
    }
    if (!writeStore(DB_KEYS.GRADES, grades)) {
      showStatus("The browser could not save the grades. Check that storage is not full or blocked.", "error");
      return;
    }

    showStatus("Saved grades for " + savedCount + " student(s) in " + subject + ".", "success");
    updateDashboardStats();
    if (reportStudentSelect.value) generateReportCard();
  }

  // clearGrades(): empties the score inputs on screen (saved data is unchanged until Save Grades is clicked).
  function clearGrades() {
    gradeTableBody.querySelectorAll(".grade-input").forEach((input) => { input.value = ""; });
    gradeTableBody.querySelectorAll("tr[data-student-id]").forEach(refreshScoreRow);
    showStatus("Scores cleared on screen. Press Save Grades to store the empty scores, or reload the class to undo.", "success");
  }

  // =====================================================================================================
  // 4. REPORT CARD
  // =====================================================================================================

  // populateReportStudents(): fills #reportStudentSelect with every registered student for the report card section.
  function populateReportStudents() {
    const students = loadStudents().sort((a, b) => a.name.localeCompare(b.name));
    reportStudentSelect.replaceChildren(new Option("Select student", ""), ...students.map((student) => new Option(student.name + " (" + student.id + ")", student.id)));
  }

  // generateReportCard(): builds #reportCard for the chosen student: one row per graded subject
  // (assessment scores, final score and grade) plus overall average, overall grade and GPA.
  function generateReportCard() {
    const student = loadStudents().find((s) => s.id === reportStudentSelect.value);
    if (!student) {
      reportCard.hidden = true;
      reportStatus.hidden = true;
      return;
    }

    const studentGrades = loadGrades()[student.id] || {};
    const subjects = Object.keys(studentGrades).sort();
    if (!subjects.length) {
      reportCard.hidden = true;
      reportStatus.textContent = "No grades have been recorded for " + student.name + " yet.";
      reportStatus.className = "status status--error";
      reportStatus.hidden = false;
      return;
    }

    reportStatus.hidden = true;
    reportStudentName.textContent = student.name;
    reportStudentDetails.textContent = student.id + " • " + student.formLevel + " • " + student.house + " House";

    const rows = subjects.map((subject) => {
      const record = studentGrades[subject];
      const row = document.createElement("tr");
      [subject, record.assessment1, record.assessment2, record.exam, record.finalScore.toFixed(2), record.grade].forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
      });
      return row;
    });
    reportCardBody.replaceChildren(...rows);

    const average = subjects.reduce((sum, subject) => sum + studentGrades[subject].finalScore, 0) / subjects.length;
    const gpa = subjects.reduce((sum, subject) => sum + studentGrades[subject].gpa, 0) / subjects.length;
    reportAverage.textContent = average.toFixed(2);
    reportOverallGrade.textContent = getLetterGrade(average);
    reportGPA.textContent = gpa.toFixed(2);
    reportCard.hidden = false;
  }

  // =====================================================================================================
  // 5. KPI CARDS
  // =====================================================================================================

  // updateDashboardStats(): sets the three KPI cards: students on the register, subjects this user can grade,
  // and how many grades the user's subjects have recorded so far.
  function updateDashboardStats() {
    const grades = loadGrades();
    let recorded = 0;
    Object.keys(grades).forEach((studentId) => {
      availableSubjects.forEach((subject) => { if (grades[studentId][subject]) recorded += 1; });
    });
    teacherStudentCount.textContent = loadStudents().length;
    teacherSubjectCount.textContent = availableSubjects.length;
    teacherGradeCount.textContent = recorded;
  }

  // =====================================================================================================
  // 6. EVENT LISTENERS AND FIRST DRAW
  // =====================================================================================================

  // Choosing a subject fills the forms, choosing a form fills the students, and each button runs the matching function above.
  // Typing in a score box recalculates that row. Print calls window.print().
  subjectSelect.addEventListener("change", populateForms);
  classSelect.addEventListener("change", populateStudents);
  loadClassBtn.addEventListener("click", loadClass);
  saveGradesBtn.addEventListener("click", saveGrades);
  clearGradesBtn.addEventListener("click", clearGrades);
  reportStudentSelect.addEventListener("change", generateReportCard);
  printReportBtn.addEventListener("click", () => window.print());
  gradeTableBody.addEventListener("input", (event) => {
    const row = event.target.closest("tr[data-student-id]");
    if (row) refreshScoreRow(row);
  });
  teacherGradeForm.addEventListener("submit", (event) => event.preventDefault());

  // First draw: subject list, empty cascade, report student list, empty grade table and KPI cards.
  populateSubjects();
  populateForms();
  populateReportStudents();
  gradeTableBody.replaceChildren(buildEmptyRow("Choose a subject and form, then press Load Class."));
  updateDashboardStats();
})();
