/* Kingston College (2A North Street, Kingston) | CIT2011 Web Programming Group Project
  Group members (name | ID# | lab day/time):
    Member 1 (UI/UX and Master Layout): Prakash Jackson | 2304766 | Monday 6:00-8:00pm
    Member 2 (Authentication & State Database): Aryann Buddoo | 2111004 | Monday 6:00-8:00pm
    Member 3 (Administrative Interface Developer): Dejonte Maxwell | 2301519 | Monday 6:00-8:00pm
    Member 4 (Instructor Workflow Specialist): Miessa Wright | 2300715 | Monday 6:00-8:00pm
  File: about.js - teacher directory table with subject filter.
  Links to: about.html (#teacherBody, #subjectFilter), auth.js (kcUsers teacher accounts through readStore) */

(function () {
  "use strict";

  // Page elements from about.html. The script stops quietly if the teacher table is not on the page.
  const teacherBody = document.getElementById("teacherBody");
  const subjectFilter = document.getElementById("subjectFilter");
  if (!teacherBody) return;

  // Which department each subject belongs to (shown in the third column of the directory).
  const subjectDepartments = {
    "Mathematics": "Mathematics",
    "English Language": "Languages",
    "Spanish": "Languages",
    "Physics": "Science",
    "Chemistry": "Science",
    "Biology": "Science",
    "Information Technology": "Technical",
    "Principles of Business": "Business",
    "History": "Humanities"
  };

  // Extra staff (fictional sample data) for subjects that no login account teaches.
  const otherStaff = [
    { name: "Mrs. C. Campbell", subject: "English Language" },
    { name: "Mr. R. Clarke", subject: "Biology" },
    { name: "Mr. K. Francis", subject: "Principles of Business" },
    { name: "Ms. N. Thomas", subject: "Spanish" },
    { name: "Mr. P. Stewart", subject: "History" }
  ];

  // buildTeacherList(): the directory is built from two sources so it matches the real login accounts:
  // every teacher account in kcUsers (auth.js) with each subject assigned to them, plus the sample staff above.
  function buildTeacherList() {
    const accountTeachers = readStore(DB_KEYS.USERS, [])
      .filter((user) => user.role === "teacher")
      .flatMap((user) => (user.assignedSubjects || []).map((subject) => ({ name: user.fullName, subject })));
    return accountTeachers.concat(otherStaff)
      .map((teacher) => ({ ...teacher, department: subjectDepartments[teacher.subject] || "General" }))
      .sort((a, b) => a.subject.localeCompare(b.subject) || a.name.localeCompare(b.name));
  }

  const teachers = buildTeacherList();

  // buildRow(teacher): turns one teacher object into a table row (name, subject, department).
  // Called by renderTeachers(); the row is added to #teacherBody in about.html.
  function buildRow(teacher) {
    const row = document.createElement("tr");
    [teacher.name, teacher.subject, teacher.department].forEach((text) => {
      const cell = document.createElement("td");
      cell.textContent = text;
      row.appendChild(cell);
    });
    return row;
  }

  // renderTeachers(subject): shows only the teachers for the chosen subject (or all when empty).
  // Called on page load and whenever #subjectFilter changes.
  function renderTeachers(subject) {
    teacherBody.replaceChildren(...teachers.filter((teacher) => !subject || teacher.subject === subject).map(buildRow));
  }

  // Fill the #subjectFilter dropdown with each subject once (sorted), then re-render the table when the choice changes.
  [...new Set(teachers.map((teacher) => teacher.subject))].sort().forEach((subject) => {
    subjectFilter.add(new Option(subject, subject));
  });
  subjectFilter.addEventListener("change", () => renderTeachers(subjectFilter.value));

  // First draw of the table with all teachers.
  renderTeachers("");
})();
