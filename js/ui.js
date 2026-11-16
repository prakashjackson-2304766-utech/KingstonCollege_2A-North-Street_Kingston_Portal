/* Kingston College (2A North Street, Kingston) | CIT2011 Web Programming Group Project
  Group members (name | ID# | lab day/time):
    Member 1 (UI/UX & Master Layout): [Prakash Jackson full] | [2304766] | [day/time]
    Member 2: [name] | [ID#] | [day/time]
    Member 3: [name] | [ID#] | [day/time]
    Member 4: [name] | [ID#] | [day/time]
    Member 5: [name] | [ID#] | [day/time] 
   File: ui.js - global UI script loaded on every page: mobile menu toggle and footer year. */
(function () {
  "use strict";
  const navToggle = document.getElementById("navToggle");
  const navMenu = document.getElementById("navMenu");

  // Opens/closes the mobile menu and keeps aria-expanded in sync for screen readers
  function setMenu(open) {
    navMenu.classList.toggle("open", open);
    navToggle.setAttribute("aria-expanded", String(open));
  }

  if (navToggle && navMenu) {
    navToggle.addEventListener("click", () => setMenu(!navMenu.classList.contains("open")));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
    navMenu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  }

  const footerYear = document.getElementById("footerYear");
  if (footerYear) footerYear.textContent = new Date().getFullYear();
})();
