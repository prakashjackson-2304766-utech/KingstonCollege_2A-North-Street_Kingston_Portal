/* Kingston College (2A North Street, Kingston) | CIT2011 Web Programming Group Project
  Group members (name | ID# | lab day/time):
    Member 1 (UI/UX and Master Layout): Prakash Jackson | 2304766 | Monday 6:00-8:00pm
    Member 2 (Authentication & State Database): Aryann Buddoo | 2111004 | Monday 6:00-8:00pm
    Member 3 (Administrative Interface Developer): Dejonte Maxwell | 2301519 | Monday 6:00-8:00pm
    Member 4 (Instructor Workflow Specialist): Miessa Wright | 2300715 | Monday 6:00-8:00pm
  File: shared.js - shared helper functions: grade calculations, score-row helpers for the grade tables, and tuition helpers.
  Links to: loaded in the head of every html page before auth.js; used by auth.js (sample grades), admin.js, teacher.js, finance.js and viewer.js */

// ===== GRADE CALCULATIONS (used by admin.js, teacher.js, viewer.js and the sample data in auth.js) =====

// calculateFinalScore(assessment1, assessment2, exam): weighted final score, 20% + 20% + 60%.
// The same weights are shown in the table headings of teacher-dashboard.html and admin-dashboard.html.
function calculateFinalScore(assessment1, assessment2, exam) {
  return assessment1 * 0.20 + assessment2 * 0.20 + exam * 0.60;
}

// getLetterGrade(score): converts a final score to A, B, C, D or F.
function getLetterGrade(score) {
  if (score >= 80) return "A";
  if (score >= 70) return "B";
  if (score >= 60) return "C";
  if (score >= 50) return "D";
  return "F";
}

// getGPAValue(grade): converts a letter grade to GPA points (A = 4 down to F = 0) for the report card.
function getGPAValue(grade) {
  switch (grade) {
    case "A": return 4;
    case "B": return 3;
    case "C": return 2;
    case "D": return 1;
    default: return 0;
  }
}

// makeGradeRecord(assessment1, assessment2, exam): builds the object stored in kcGrades for one student and subject.
// Used when a teacher or admin saves grades, when a CSV is imported, and for the sample grades in auth.js.
function makeGradeRecord(assessment1, assessment2, exam) {
  const finalScore = calculateFinalScore(assessment1, assessment2, exam);
  const grade = getLetterGrade(finalScore);
  return { assessment1, assessment2, exam, finalScore, grade, gpa: getGPAValue(grade) };
}

// ===== SCORE ROW HELPERS (the grade tables in admin-dashboard.html and teacher-dashboard.html share these) =====

// createScoreInput(type, value, label): builds one 0-100 number input for a grade table.
// type is assessment1, assessment2 or exam; label becomes the accessible name of the input.
function createScoreInput(type, value, label) {
  const input = document.createElement("input");
  input.type = "number";
  input.min = "0";
  input.max = "100";
  input.step = "0.01";
  input.className = "grade-input";
  input.dataset.type = type;
  input.setAttribute("aria-label", label);
  if (value !== undefined && value !== null) input.value = value;
  return input;
}

// readScoreRow(row): reads the three score inputs in one table row.
// Returns the scores (blank counts as 0), whether anything was typed, and whether any value is outside 0-100.
function readScoreRow(row) {
  const result = { scores: { assessment1: 0, assessment2: 0, exam: 0 }, hasAnyValue: false, invalid: false };
  row.querySelectorAll(".grade-input").forEach((input) => {
    const raw = input.value.trim();
    let bad = false;
    if (raw !== "") {
      const value = Number(raw);
      result.hasAnyValue = true;
      if (Number.isNaN(value) || value < 0 || value > 100) {
        bad = true;
        result.invalid = true;
      } else {
        result.scores[input.dataset.type] = value;
      }
    }
    input.setAttribute("aria-invalid", String(bad));
  });
  return result;
}

// refreshScoreRow(row): recalculates the .final-score and .grade-letter cells in a row while the user types.
function refreshScoreRow(row) {
  const result = readScoreRow(row);
  const finalCell = row.querySelector(".final-score");
  const gradeCell = row.querySelector(".grade-letter");
  if (!finalCell || !gradeCell) return;
  if (!result.hasAnyValue || result.invalid) {
    finalCell.textContent = result.invalid ? "Check" : "0.00";
    gradeCell.textContent = "-";
    return;
  }
  const finalScore = calculateFinalScore(result.scores.assessment1, result.scores.assessment2, result.scores.exam);
  finalCell.textContent = finalScore.toFixed(2);
  gradeCell.textContent = getLetterGrade(finalScore);
}

// ===== TUITION HELPERS (used by finance.js and viewer.js) =====

// DEFAULT_ANNUAL_FEE: standard yearly school fee in JMD, used when a student has no ledger entry yet.
const DEFAULT_ANNUAL_FEE = 65000;

// formatJMD(amount): formats a number as Jamaican dollars with two decimals, for example $65,000.00.
function formatJMD(amount) {
  return "$" + Number(amount).toLocaleString("en-JM", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// getPaymentStatus(totalFee, amountPaid): Paid when nothing is owed, Pending when part has been paid, Outstanding when nothing has been paid.
function getPaymentStatus(totalFee, amountPaid) {
  if (amountPaid >= totalFee) return "Paid";
  if (amountPaid > 0) return "Pending";
  return "Outstanding";
}

// getStatusBadgeClass(status): picks the coloured badge class for a payment status.
function getStatusBadgeClass(status) {
  if (status === "Paid") return "badge badge--paid";
  if (status === "Pending") return "badge badge--pending";
  return "badge badge--outstanding";
}

// mergeStudentAccounts(students, ledger): joins each student profile (kcStudents) with that student's fee account (kcLedger).
// Returns { records, ledger, changed }. A student with no ledger entry gets one (paid in full if enrolment status is Active).
// It never writes to storage itself: finance.js saves the ledger when changed is true, and the read-only viewer page just ignores it.
function mergeStudentAccounts(students, ledger) {
  const updatedLedger = { ...ledger };
  let changed = false;
  const records = students.map((student) => {
    if (!updatedLedger[student.id]) {
      updatedLedger[student.id] = {
        totalFee: DEFAULT_ANNUAL_FEE,
        amountPaid: student.status === "Active" ? DEFAULT_ANNUAL_FEE : 0
      };
      changed = true;
    }
    const account = updatedLedger[student.id];
    const balance = Math.max(0, account.totalFee - account.amountPaid);
    return {
      ...student,
      totalFee: account.totalFee,
      amountPaid: account.amountPaid,
      balance,
      paymentStatus: getPaymentStatus(account.totalFee, account.amountPaid)
    };
  });
  return { records, ledger: updatedLedger, changed };
}
