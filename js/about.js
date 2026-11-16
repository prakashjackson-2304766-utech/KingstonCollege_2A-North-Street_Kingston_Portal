/* Kingston College (2A North Street, Kingston) | CIT2011 Web Programming Group Project
  Group members (name | ID# | lab day/time):
    Member 1 (UI/UX & Master Layout): [Prakash Jackson full] | [2304766] | [day/time]
    Member 2: [name] | [ID#] | [day/time]
    Member 3: [name] | [ID#] | [day/time]
    Member 4: [name] | [ID#] | [day/time]
    Member 5: [name] | [ID#] | [day/time] 
   File: about.js - teacher directory table with subject filter (sample data). */
(function () {
  "use strict";
  const teacherBody = document.getElementById("teacherBody");
  const subjectFilter = document.getElementById("subjectFilter");
  if (!teacherBody) return;

  // Sample staff (fictional). Swap for the shared database array from the Authentication/State module when ready.
  const teachers = [
    { name: "Mr. A. Brown", subject: "Mathematics", department: "Mathematics" },
    { name: "Mrs. C. Campbell", subject: "English Language", department: "Languages" },
    { name: "Mr. D. Henry", subject: "Physics", department: "Science" },
    { name: "Ms. S. Reid", subject: "Chemistry", department: "Science" },
    { name: "Mr. R. Clarke", subject: "Biology", department: "Science" },
    { name: "Mrs. T. Williams", subject: "Information Technology", department: "Technical" },
    { name: "Mr. K. Francis", subject: "Principles of Business", department: "Business" },
    { name: "Ms. N. Thomas", subject: "Spanish", department: "Languages" },
    { name: "Mr. P. Stewart", subject: "History", department: "Humanities" }
  ];

  // Builds one table row from a teacher object
  function buildRow(teacher) {
    const row = document.createElement("tr");
    [teacher.name, teacher.subject, teacher.department].forEach((text) => {
      const cell = document.createElement("td");
      cell.textContent = text;
      row.appendChild(cell);
    });
    return row;
  }

  function renderTeachers(subject) {
    teacherBody.replaceChildren(...teachers.filter((t) => !subject || t.subject === subject).map(buildRow));
  }

  [...new Set(teachers.map((t) => t.subject))].sort().forEach((subject) => {
    subjectFilter.add(new Option(subject, subject));
  });
  subjectFilter.addEventListener("change", () => renderTeachers(subjectFilter.value));
  renderTeachers("");
})();
