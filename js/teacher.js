/* Kingston College (2A North Street, Kingston) | CIT2011 Web Programming Group Project
  Group members (name | ID# | lab day/time):
    Member 1 (UI/UX & Master Layout): [Prakash Jackson full] | [2304766] | [day/time]
    Member 2: [name] | [ID#] | [day/time]
    Member 3: [Dejonte Maxwell] | [2301519] | [Monday 6:00-8:00pm]
    Member 4: [Miessa Wright] | [2300715] | [Monday 6:00-8:00pm]
    Member 5: [name] | [ID#] | [day/time]
   File: teacher.js - Teacher / Instructor Workflow. */

/* --- Storage Keys --- */
(function () {
  "use strict";

  const STUDENT_KEY = "kcPortalStudents";
  const GRADE_KEY = "kcTeacherGrades";

  /* --- Subjects --- */
  const subjects = [
    "Mathematics", "English Language", "Physics", "Chemistry", "Biology",
    "Information Technology", "Principles of Business", "Spanish", "History"
  ];

  /* --- Admin Student Data --- */
  let students = [];
  let teacherGrades = {};

  /* --- Page Elements --- */
  const subjectSelect = document.getElementById("subjectSelect");
  const classSelect = document.getElementById("classSelect");
  const studentSelect = document.getElementById("studentSelect");
  const loadStudentBtn = document.getElementById("loadStudentBtn");

  const gradeTableBody = document.getElementById("gradeTableBody");
  const saveGradesBtn = document.getElementById("saveGradesBtn");
  const clearGradesBtn = document.getElementById("clearGradesBtn");

  const teacherStatus = document.getElementById("teacherStatus");

  const teacherStudentCount = document.getElementById("teacherStudentCount");
  const teacherSubjectCount = document.getElementById("teacherSubjectCount");
  const teacherGradeCount = document.getElementById("teacherGradeCount");

  const reportStudentSelect = document.getElementById("reportStudentSelect");
  const reportCard = document.getElementById("reportCard");
  const reportCardBody = document.getElementById("reportCardBody");
  const reportStudentName = document.getElementById("reportStudentName");
  const reportStudentDetails = document.getElementById("reportStudentDetails");
  const reportAverage = document.getElementById("reportAverage");
  const reportOverallGrade = document.getElementById("reportOverallGrade");
  const reportGPA = document.getElementById("reportGPA");
  const printReportBtn = document.getElementById("printReportBtn");

  /* --- Stop if this is not the Teacher Page --- */
  if (!subjectSelect || !classSelect || !studentSelect) return;

  /* --- Storage Helpers --- */
  function loadStudents() {
    try {
      const storedStudents = localStorage.getItem(STUDENT_KEY);

      if (!storedStudents) {
        students = [];
        return;
      }

      const parsedStudents = JSON.parse(storedStudents);

      if (!Array.isArray(parsedStudents)) {
        students = [];
        return;
      }

      students = parsedStudents;
    } catch (error) {
      console.error("Unable to load Admin student records:", error);
      students = [];
    }
  }

  function loadTeacherGrades() {
    try {
      const storedGrades = localStorage.getItem(GRADE_KEY);

      if (!storedGrades) {
        teacherGrades = {};
        return;
      }

      const parsedGrades = JSON.parse(storedGrades);

      if (parsedGrades && typeof parsedGrades === "object" && !Array.isArray(parsedGrades)) {
        teacherGrades = parsedGrades;
      } else {
        teacherGrades = {};
      }
    } catch (error) {
      console.error("Unable to load teacher grades:", error);
      teacherGrades = {};
    }
  }

  function saveTeacherGrades() {
    try {
      localStorage.setItem(GRADE_KEY, JSON.stringify(teacherGrades));
      return true;
    } catch (error) {
      console.error("Unable to save teacher grades:", error);
      return false;
    }
  }

  /* --- Populate Subjects --- */
  function populateSubjects() {
    subjectSelect.replaceChildren();
    subjectSelect.add(new Option("Select Subject", ""));

    subjects.forEach(function (subject) {
      subjectSelect.add(new Option(subject, subject));
    });
  }

  /* --- Populate Forms --- */
  function populateForms() {
    classSelect.replaceChildren();
    classSelect.add(new Option("Select Form", ""));

    const formOrder = [
      "1st Form", "2nd Form", "3rd Form", "4th Form",
      "5th Form", "Lower 6th", "Upper 6th"
    ];

    const availableForms = [...new Set(
      students.map(function (student) {
        return student.formLevel;
      }).filter(Boolean)
    )];

    formOrder.forEach(function (form) {
      if (availableForms.includes(form)) {
        classSelect.add(new Option(form, form));
      }
    });

    studentSelect.replaceChildren();
    studentSelect.add(new Option("Select Student", ""));

    classSelect.disabled = availableForms.length === 0;
  }

  /* --- Populate Students --- */
  function populateStudents() {
    studentSelect.replaceChildren();
    studentSelect.add(new Option("Select Student", ""));

    const selectedForm = classSelect.value;

    if (!selectedForm) {
      studentSelect.disabled = true;
      return;
    }

    const filteredStudents = students
      .filter(function (student) {
        return student.formLevel === selectedForm;
      })
      .sort(function (a, b) {
        return String(a.name || "").localeCompare(String(b.name || ""));
      });

    filteredStudents.forEach(function (student) {
      const option = new Option(student.name, student.id);
      studentSelect.add(option);
    });

    studentSelect.disabled = filteredStudents.length === 0;
  }

  /* --- Load Student Grade Row --- */
  function loadStudent() {
    const studentId = studentSelect.value;
    const subject = subjectSelect.value;

    if (!studentId || !subject) {
      showStatus("Please select a subject, form and student.", "error");
      return;
    }

    const student = students.find(function (item) {
      return String(item.id) === String(studentId);
    });

    if (!student) {
      showStatus("Student record could not be found.", "error");
      return;
    }

    renderGradeRow(student, subject);
    showStatus("Student loaded successfully.", "success");
  }

  /* --- Render Grade Row --- */
  function renderGradeRow(student, subject) {
    if (!gradeTableBody) return;

    gradeTableBody.replaceChildren();

    const row = document.createElement("tr");

    const nameCell = document.createElement("td");
    nameCell.textContent = student.name || "Unnamed Student";

    const assessmentOneCell = document.createElement("td");
    const assessmentOneInput = createScoreInput("assessment1", student.id, subject);
    assessmentOneCell.appendChild(assessmentOneInput);

    const assessmentTwoCell = document.createElement("td");
    const assessmentTwoInput = createScoreInput("assessment2", student.id, subject);
    assessmentTwoCell.appendChild(assessmentTwoInput);

    const examCell = document.createElement("td");
    const examInput = createScoreInput("exam", student.id, subject);
    examCell.appendChild(examInput);

    const finalCell = document.createElement("td");
    finalCell.className = "final-score";
    finalCell.textContent = "0.00";

    const gradeCell = document.createElement("td");
    gradeCell.className = "grade-letter";
    gradeCell.textContent = "-";

    row.appendChild(nameCell);
    row.appendChild(assessmentOneCell);
    row.appendChild(assessmentTwoCell);
    row.appendChild(examCell);
    row.appendChild(finalCell);
    row.appendChild(gradeCell);

    gradeTableBody.appendChild(row);
    updateGradePreview();
  }

  /* --- Create Score Input --- */
  function createScoreInput(type, studentId, subject) {
    const input = document.createElement("input");

    input.type = "number";
    input.min = "0";
    input.max = "100";
    input.step = "0.01";
    input.className = "grade-input";

    input.dataset.type = type;
    input.dataset.studentId = studentId;
    input.dataset.subject = subject;

    const savedGrade = getSavedGrade(studentId, subject);

    if (savedGrade && savedGrade[type] !== undefined) {
      input.value = savedGrade[type];
    }

    input.addEventListener("input", updateGradePreview);
    return input;
  }

  /* --- Get Saved Grade --- */
  function getSavedGrade(studentId, subject) {
    const studentGrades = teacherGrades[String(studentId)];

    if (!studentGrades) return null;

    return studentGrades[subject] || null;
  }

  /* --- Calculate Final Score --- */
  function calculateFinalScore(assessment1, assessment2, exam) {
    return (
      assessment1 * 0.20 +
      assessment2 * 0.20 +
      exam * 0.60
    );
  }

  /* --- Convert Score to Letter Grade --- */
  function getLetterGrade(score) {
    if (score >= 80) return "A";
    if (score >= 70) return "B";
    if (score >= 60) return "C";
    if (score >= 50) return "D";

    return "F";
  }

  /* --- GPA Value --- */
  function getGPAValue(grade) {
    switch (grade) {
      case "A": return 4;
      case "B": return 3;
      case "C": return 2;
      case "D": return 1;
      default: return 0;
    }
  }

  /* --- Update Score Preview --- */
  function updateGradePreview() {
    if (!gradeTableBody) return;

    const inputs = gradeTableBody.querySelectorAll(".grade-input");

    const scores = {
      assessment1: 0,
      assessment2: 0,
      exam: 0
    };

    inputs.forEach(function (input) {
      const value = Number(input.value);

      if (input.dataset.type === "assessment1") scores.assessment1 = value;
      if (input.dataset.type === "assessment2") scores.assessment2 = value;
      if (input.dataset.type === "exam") scores.exam = value;
    });

    const finalScore = calculateFinalScore(scores.assessment1, scores.assessment2, scores.exam);
    const grade = getLetterGrade(finalScore);

    const finalCell = gradeTableBody.querySelector(".final-score");
    const gradeCell = gradeTableBody.querySelector(".grade-letter");

    if (finalCell) finalCell.textContent = finalScore.toFixed(2);
    if (gradeCell) gradeCell.textContent = grade;
  }

  /* --- Save Grades --- */
  function saveGrades() {
    const studentId = studentSelect.value;
    const subject = subjectSelect.value;

    if (!studentId || !subject) {
      showStatus("Select a student and subject before saving.", "error");
      return;
    }

    const inputs = gradeTableBody.querySelectorAll(".grade-input");

    const gradeData = {
      assessment1: 0,
      assessment2: 0,
      exam: 0
    };

    inputs.forEach(function (input) {
      let value = Number(input.value);

      if (Number.isNaN(value)) value = 0;

      value = Math.max(0, Math.min(100, value));

      if (input.dataset.type === "assessment1") gradeData.assessment1 = value;
      if (input.dataset.type === "assessment2") gradeData.assessment2 = value;
      if (input.dataset.type === "exam") gradeData.exam = value;
    });

    gradeData.finalScore = calculateFinalScore(
      gradeData.assessment1,
      gradeData.assessment2,
      gradeData.exam
    );

    gradeData.grade = getLetterGrade(gradeData.finalScore);
    gradeData.gpa = getGPAValue(gradeData.grade);

    if (!teacherGrades[String(studentId)]) {
      teacherGrades[String(studentId)] = {};
    }

    teacherGrades[String(studentId)][subject] = gradeData;

    if (saveTeacherGrades()) {
      showStatus("Grades saved successfully.", "success");
      updateDashboardStats();
      populateReportStudents();
    } else {
      showStatus("Grades could not be saved.", "error");
    }
  }

  /* --- Clear Grade Inputs --- */
  function clearGrades() {
    if (!gradeTableBody) return;

    const inputs = gradeTableBody.querySelectorAll(".grade-input");

    inputs.forEach(function (input) {
      input.value = "";
    });

    updateGradePreview();
    showStatus("Grade inputs cleared.", "success");
  }

  /* --- Report Card Students --- */
  function populateReportStudents() {
    if (!reportStudentSelect) return;

    reportStudentSelect.replaceChildren();
    reportStudentSelect.add(new Option("Select Student", ""));

    students
      .slice()
      .sort(function (a, b) {
        return String(a.name || "").localeCompare(String(b.name || ""));
      })
      .forEach(function (student) {
        reportStudentSelect.add(new Option(student.name, student.id));
      });
  }

  /* --- Generate Report Card --- */
  function generateReportCard() {
    if (!reportStudentSelect) return;

    const studentId = reportStudentSelect.value;

    if (!studentId) {
      if (reportCard) reportCard.hidden = true;
      return;
    }

    const student = students.find(function (item) {
      return String(item.id) === String(studentId);
    });

    if (!student) return;

    if (reportStudentName) {
      reportStudentName.textContent = student.name || "Student";
    }

    if (reportStudentDetails) {
      reportStudentDetails.textContent = `${student.formLevel || ""} | ${student.house || ""}`;
    }

    if (!reportCardBody) return;

    reportCardBody.replaceChildren();

    const grades = teacherGrades[String(student.id)] || {};

    let totalScore = 0;
    let totalGPA = 0;
    let subjectCount = 0;

    Object.keys(grades)
      .sort()
      .forEach(function (subject) {
        const data = grades[subject];

        if (!data) return;

        const row = document.createElement("tr");

        const subjectCell = document.createElement("td");
        subjectCell.textContent = subject;

        const assessmentOneCell = document.createElement("td");
        assessmentOneCell.textContent = Number(data.assessment1 || 0).toFixed(2);

        const assessmentTwoCell = document.createElement("td");
        assessmentTwoCell.textContent = Number(data.assessment2 || 0).toFixed(2);

        const examCell = document.createElement("td");
        examCell.textContent = Number(data.exam || 0).toFixed(2);

        const finalCell = document.createElement("td");
        finalCell.textContent = Number(data.finalScore || 0).toFixed(2);

        const gradeCell = document.createElement("td");
        gradeCell.textContent = data.grade || "-";

        row.appendChild(subjectCell);
        row.appendChild(assessmentOneCell);
        row.appendChild(assessmentTwoCell);
        row.appendChild(examCell);
        row.appendChild(finalCell);
        row.appendChild(gradeCell);

        reportCardBody.appendChild(row);

        totalScore += Number(data.finalScore || 0);
        totalGPA += Number(data.gpa || 0);
        subjectCount++;
      });

    const average = subjectCount > 0 ? totalScore / subjectCount : 0;
    const overallGrade = getLetterGrade(average);
    const averageGPA = subjectCount > 0 ? totalGPA / subjectCount : 0;

    if (reportAverage) reportAverage.textContent = average.toFixed(2);
    if (reportOverallGrade) reportOverallGrade.textContent = overallGrade;
    if (reportGPA) reportGPA.textContent = averageGPA.toFixed(2);
    if (reportCard) reportCard.hidden = false;
  }

  /* --- Dashboard Statistics --- */
  function updateDashboardStats() {
    if (teacherStudentCount) {
      teacherStudentCount.textContent = students.length;
    }

    if (teacherSubjectCount) {
      teacherSubjectCount.textContent = subjects.length;
    }

    if (teacherGradeCount) {
      let gradeCount = 0;

      Object.values(teacherGrades).forEach(function (studentGrades) {
        gradeCount += Object.keys(studentGrades || {}).length;
      });

      teacherGradeCount.textContent = gradeCount;
    }
  }

  /* --- Status Message --- */
  function showStatus(message, type) {
    if (!teacherStatus) return;

    teacherStatus.textContent = message;
    teacherStatus.className = "status";

    if (type) {
      teacherStatus.classList.add(`status--${type}`);
    }
  }

  /* --- Event Listeners --- */
  subjectSelect.addEventListener("change", function () {
    populateForms();
    studentSelect.disabled = true;

    if (gradeTableBody) {
      gradeTableBody.replaceChildren();
    }
  });

  classSelect.addEventListener("change", function () {
    populateStudents();

    if (gradeTableBody) {
      gradeTableBody.replaceChildren();
    }
  });

  if (loadStudentBtn) {
    loadStudentBtn.addEventListener("click", loadStudent);
  }

  if (saveGradesBtn) {
    saveGradesBtn.addEventListener("click", saveGrades);
  }

  if (clearGradesBtn) {
    clearGradesBtn.addEventListener("click", clearGrades);
  }

  if (reportStudentSelect) {
    reportStudentSelect.addEventListener("change", generateReportCard);
  }

  if (printReportBtn) {
    printReportBtn.addEventListener("click", function () {
      window.print();
    });
  }

  /* --- Initial Page Load --- */
  loadStudents();
  loadTeacherGrades();

  populateSubjects();
  populateForms();
  populateReportStudents();
  updateDashboardStats();
})();