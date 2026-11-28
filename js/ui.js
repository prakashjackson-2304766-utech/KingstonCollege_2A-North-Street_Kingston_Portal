/* Kingston College (2A North Street, Kingston) | CIT2011 Web Programming Group Project
  Group members (name | ID# | lab day/time):
    Member 1 (UI/UX and Master Layout): Prakash Jackson | 2304766 | Monday 6:00-8:00pm
    Member 2 (Authentication & State Database): Aryann Buddoo | 2111004 | Monday 6:00-8:00pm
    Member 3 (Administrative Interface Developer): Dejonte Maxwell | 2301519 | Monday 6:00-8:00pm
    Member 4 (Instructor Workflow Specialist): Miessa Wright | 2300715 | Monday 6:00-8:00pm
  File: ui.js - global UI script loaded on every page: mobile menu, log out link and footer year.
  Links to: #navToggle and #navMenu in every page's header, links marked data-logout, #footerYear in every footer, auth.js (DB_KEYS session keys) */

(function () {
  "use strict";
  const navToggle = document.getElementById("navToggle");
  const navMenu = document.getElementById("navMenu");

  // setMenu(open): opens or closes the mobile menu by toggling .open on #navMenu
  // and keeps aria-expanded on #navToggle in sync for screen readers. Called by the listeners below.
  function setMenu(open) {
    navMenu.classList.toggle("open", open);
    navToggle.setAttribute("aria-expanded", String(open));
  }

  // Menu events: button click toggles, Escape closes, choosing a link closes.
  if (navToggle && navMenu) {
    navToggle.addEventListener("click", () => setMenu(!navMenu.classList.contains("open")));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
    navMenu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  }

  // Log out: any link marked data-logout (the "Log out" button in dashboard navbars) removes the sign-in session
  // before the browser follows it to login.html. DB_KEYS comes from auth.js, which every page loads first.
  document.addEventListener("click", (e) => {
    if (e.target.closest("a[data-logout]")) {
      sessionStorage.removeItem(DB_KEYS.SESSION);
      sessionStorage.removeItem(DB_KEYS.PENDING_SECURITY);
    }
  });

  // Footer year: fills #footerYear in the footer.
  const footerYear = document.getElementById("footerYear");
  if (footerYear) footerYear.textContent = new Date().getFullYear();
})();
