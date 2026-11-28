/* Kingston College (2A North Street, Kingston) | CIT2011 Web Programming Group Project
  Group members (name | ID# | lab day/time):
    Member 1 (UI/UX and Master Layout): Prakash Jackson | 2304766 | Monday 6:00-8:00pm
    Member 2 (Authentication & State Database): Aryann Buddoo | 2111004 | Monday 6:00-8:00pm
    Member 3 (Administrative Interface Developer): Dejonte Maxwell | 2301519 | Monday 6:00-8:00pm
    Member 4 (Instructor Workflow Specialist): Miessa Wright | 2300715 | Monday 6:00-8:00pm
  File: auth.js - central state database and sign-in system: storage keys, sample data, login, security question, password recovery, three roles (admin, teacher, viewer) and the route guard that protects the dashboards.
  Links to: every html page (loaded in the head after shared.js); login.html, security-question.html and forgot-password.html (their form ids); the dashboards through the portal-role meta tag; admin.js, teacher.js, finance.js, viewer.js, about.js and contact.js through DB_KEYS, readStore and writeStore; the Log out link in ui.js clears the session keys */

// =====================================================================================================
// 1. STORAGE KEYS AND SCHOOL DATA
// =====================================================================================================

// DB_KEYS: every browser-storage key used by the whole site, in one place, so no page invents its own.
// The first group lives in localStorage (survives closing the browser); SESSION and PENDING_SECURITY live in sessionStorage.
const DB_KEYS = {
  USERS: "kcUsers",
  STUDENTS: "kcStudents",
  GRADES: "kcGrades",
  LEDGER: "kcLedger",
  TRANSACTIONS: "kcTransactions",
  CONTACT_MESSAGES: "kcContactMessages",
  SEED_VERSION: "kcSeedVersion",
  SESSION: "kcSession",
  PENDING_SECURITY: "kcPendingSecurity"
};

// Change this text whenever DEFAULT_USERS changes so browsers that already saved the old accounts load the new ones.
const CURRENT_SEED_VERSION = "kc_v4_state";

const MAX_FAILED_ATTEMPTS = 3;
const LOCKOUT_DURATION_MS = 60 * 1000;      // 60 seconds
const SESSION_DURATION_MS = 30 * 60 * 1000; // 30 minutes

// Roles that can sign in. isValidRole() checks against this list.
const ALLOWED_ROLES = ["admin", "teacher", "viewer"];

// Dashboard each role opens after the security question (used by redirectToRoleDashboard).
const ROLE_ROUTES = {
  admin: "admin-dashboard.html",
  teacher: "teacher-dashboard.html",
  viewer: "viewer-dashboard.html"
};

// School lists shared by the admin registry, admin grade matrix, teacher workflow and viewer reports.
const SCHOOL_FORMS = ["1st Form", "2nd Form", "3rd Form", "4th Form", "5th Form", "Lower 6th", "Upper 6th"];
const SCHOOL_SEMESTERS = ["2025/26 Semester 1", "2025/26 Semester 2", "2026/27 Semester 1", "2026/27 Semester 2"];
const SCHOOL_SUBJECTS = [
  "Mathematics", "English Language", "Physics", "Chemistry", "Biology",
  "Information Technology", "Principles of Business", "Spanish", "History"
];

// =====================================================================================================
// 2. SAMPLE DATA (saved to browser storage the first time any page loads)
// =====================================================================================================

// Demo accounts. initializePortalDatabase() saves these to localStorage (kcUsers); login.html, security-question.html and
// forgot-password.html all read them. Each account has a username, password, role, security question and security answer
// (answers are not case-sensitive). To add or change an account, edit this list and change CURRENT_SEED_VERSION above.
const DEFAULT_USERS = [
   {
    userId: "USR-001",
    username: "001@kc",
    password: "Password123",
    fullName: "Camille Johnson",
    role: "viewer",
    securityQuestion: "What is your favorite subject?",
    securityAnswer: "History"
  },  
  {
    userId: "USR-002",
    username: "002@kc",
    password: "Password123",
    fullName: "Devon Brown",
    role: "teacher",
    assignedSubjects: ["Mathematics", "Information Technology"],
    securityQuestion: "Who was your favorite teacher in primary school?",
    securityAnswer: "Ms. Chin"
  },
  {
    userId: "USR-003",
    username: "003@kc",
    password: "Password123",
    fullName: "Simone Clarke",
    role: "admin",
    securityQuestion: "What is your favorite theme?",
    securityAnswer: "Purple"
  },
  {
    userId: "USR-004",
    username: "004@kc",
    password: "Password123",
    fullName: "Natalie Reid",
    role: "teacher",
    assignedSubjects: ["Physics", "Chemistry"],
    securityQuestion: "What was the name of your first pet?",
    securityAnswer: "Bruno"
  },
  {
    userId: "USR-005",
    username: "005@kc",
    password: "Password123",
    fullName: "Rohan Bailey",
    role: "admin",
    securityQuestion: "What street did you grow up on?",
    securityAnswer: "Waltham"
  },

];

// Sample students (fictional) for kcStudents. admin.js edits them; teacher.js, finance.js and viewer.js read them.
const DEFAULT_STUDENTS = [
  { id: "KC-2026-001", name: "Dwayne Campbell", formLevel: "5th Form", house: "Gibson", campus: "North Street", email: "m.campbell@example.com", status: "Active", semester: "2026/27 Semester 1" },
  { id: "KC-2026-002", name: "Tariq Morrison", formLevel: "Lower 6th", house: "Forrest", campus: "North Street", email: "j.morrison@example.com", status: "Active", semester: "2026/27 Semester 1" },
  { id: "KC-2026-003", name: "Kevon Daley", formLevel: "2nd Form", house: "Ramson", campus: "Melbourne Park", email: "s.daley@example.com", status: "Pending", semester: "2026/27 Semester 2" },
  { id: "KC-2026-004", name: "Andre Williams", formLevel: "4th Form", house: "Douglas", campus: "North Street", email: "p.williams@example.com", status: "Fee Hold", semester: "2026/27 Semester 1" },
  { id: "KC-2026-005", name: "Jamal Brown", formLevel: "5th Form", house: "Hardie", campus: "North Street", email: "d.brown@example.com", status: "Active", semester: "2026/27 Semester 1" },
  { id: "KC-2026-006", name: "Omar Gordon", formLevel: "5th Form", house: "Douglas", campus: "Melbourne Park", email: "l.gordon@example.com", status: "Active", semester: "2026/27 Semester 1" },
  { id: "KC-2026-007", name: "Nicholas Edwards", formLevel: "2nd Form", house: "Forrest", campus: "Melbourne Park", email: "r.edwards@example.com", status: "Pending", semester: "2026/27 Semester 2" },
  { id: "KC-2026-008", name: "Ryan Thompson", formLevel: "Lower 6th", house: "Ramson", campus: "North Street", email: "a.thompson@example.com", status: "Active", semester: "2025/26 Semester 2" }
];

// Sample tuition accounts for kcLedger: totalFee and amountPaid in JMD, keyed by student ID. finance.js posts payments to these.
const DEFAULT_LEDGER = {
  "KC-2026-001": { totalFee: 65000, amountPaid: 65000 },
  "KC-2026-002": { totalFee: 70000, amountPaid: 70000 },
  "KC-2026-003": { totalFee: 65000, amountPaid: 30000 },
  "KC-2026-004": { totalFee: 65000, amountPaid: 0 },
  "KC-2026-005": { totalFee: 65000, amountPaid: 65000 },
  "KC-2026-006": { totalFee: 65000, amountPaid: 40000 },
  "KC-2026-007": { totalFee: 65000, amountPaid: 0 },
  "KC-2026-008": { totalFee: 70000, amountPaid: 70000 }
};

// Sample posted receipts for kcTransactions (the audit trail shown on finance-dashboard.html). They add up to the amounts in DEFAULT_LEDGER.
const DEFAULT_TRANSACTIONS = [
  { receipt: "RCP-2026-088", studentId: "KC-2026-001", studentName: "Dwayne Campbell", method: "Bank Transfer", amount: 65000, date: "2026-09-02" },
  { receipt: "RCP-2026-089", studentId: "KC-2026-005", studentName: "Jamal Brown", method: "Bank Transfer", amount: 65000, date: "2026-09-03" },
  { receipt: "RCP-2026-091", studentId: "KC-2026-002", studentName: "Tariq Morrison", method: "Online Portal", amount: 70000, date: "2026-09-05" },
  { receipt: "RCP-2026-094", studentId: "KC-2026-003", studentName: "Kevon Daley", method: "Bursary Cash/Card", amount: 30000, date: "2026-09-12" },
  { receipt: "RCP-2026-097", studentId: "KC-2026-006", studentName: "Omar Gordon", method: "Online Portal", amount: 40000, date: "2026-09-15" },
  { receipt: "RCP-2026-099", studentId: "KC-2026-008", studentName: "Ryan Thompson", method: "Scholarship / Grant", amount: 70000, date: "2026-09-20" }
];

// Sample grades for kcGrades, keyed by student ID then subject. Built with makeGradeRecord() from shared.js.
const DEFAULT_GRADES = {
  "KC-2026-001": {
    "Mathematics": makeGradeRecord(88, 76, 81),
    "English Language": makeGradeRecord(72, 68, 75),
    "Information Technology": makeGradeRecord(91, 85, 89)
  },
  "KC-2026-005": { "Mathematics": makeGradeRecord(64, 70, 66) },
  "KC-2026-006": { "Mathematics": makeGradeRecord(55, 61, 58) }
};

// =====================================================================================================
// 3. STATE DATABASE (browser storage helpers and first-load set-up)
// =====================================================================================================

// isValidRole(role): true only for admin, teacher or viewer. Used everywhere a role is read.
function isValidRole(role) {
  return typeof role === "string" && ALLOWED_ROLES.includes(role);
}

// readStore(key, fallback): reads and parses one localStorage value. Returns fallback when it is missing or damaged.
// Used by admin.js, teacher.js, finance.js, viewer.js, about.js and contact.js.
function readStore(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (error) {
    return fallback;
  }
}

// writeStore(key, value): saves a value to localStorage as JSON. Returns true when it worked and false when the browser refused.
function writeStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    return false;
  }
}

// seedStoreIfMissing(key, defaults): saves the sample data for a key only if nothing has been saved yet.
function seedStoreIfMissing(key, defaults) {
  if (localStorage.getItem(key) === null) writeStore(key, defaults);
}

// initializePortalDatabase(): on first load (or when CURRENT_SEED_VERSION changes) saves the demo accounts, and saves the sample
// students, grades, ledger, receipts and an empty contact inbox if they do not exist yet.
// Runs as soon as this file loads, so scripts at the bottom of every page always find data.
function initializePortalDatabase() {
  const savedVersion = localStorage.getItem(DB_KEYS.SEED_VERSION);
  if (localStorage.getItem(DB_KEYS.USERS) === null || savedVersion !== CURRENT_SEED_VERSION) {
    writeStore(DB_KEYS.USERS, DEFAULT_USERS.filter((user) => isValidRole(user.role)));
    localStorage.setItem(DB_KEYS.SEED_VERSION, CURRENT_SEED_VERSION);
  }
  seedStoreIfMissing(DB_KEYS.STUDENTS, DEFAULT_STUDENTS);
  seedStoreIfMissing(DB_KEYS.GRADES, DEFAULT_GRADES);
  seedStoreIfMissing(DB_KEYS.LEDGER, DEFAULT_LEDGER);
  seedStoreIfMissing(DB_KEYS.TRANSACTIONS, DEFAULT_TRANSACTIONS);
  seedStoreIfMissing(DB_KEYS.CONTACT_MESSAGES, []);
}

// =====================================================================================================
// 4. BANNER HELPERS (messages on the sign-in pages)
// =====================================================================================================

// showAuthBanner(message, variant): shows a message in #authBanner on login, security-question and forgot-password pages.
// variant is 'error' or 'success'.
function showAuthBanner(message, variant = "error") {
  const banner = document.getElementById("authBanner");
  if (!banner) return;
  banner.textContent = message;
  banner.className = `status status--${variant}`;
  banner.hidden = false;
}

// clearAuthBanner(): hides and empties #authBanner before each new attempt.
function clearAuthBanner() {
  const banner = document.getElementById("authBanner");
  if (!banner) return;
  banner.textContent = "";
  banner.className = "status";
  banner.hidden = true;
}

// =====================================================================================================
// 5. ATTEMPT LIMIT AND LOCKOUT (sessionStorage)
// =====================================================================================================

// getAttemptRecord(scope, identifier): reads the failed-attempt counter for a login, security-question or recovery attempt.
function getAttemptRecord(scope, identifier) {
  return readSessionJson(`kcAttempt_${scope}_${identifier.toLowerCase()}`) || { count: 0, lockedUntil: 0 };
}

// readSessionJson(key): reads and parses one sessionStorage value, or returns null when it is missing or damaged.
function readSessionJson(key) {
  try {
    return JSON.parse(sessionStorage.getItem(key));
  } catch (error) {
    return null;
  }
}

// getLockoutNotice(scope, identifier): returns a 'try again in N seconds' message while that user is locked out, otherwise null.
function getLockoutNotice(scope, identifier) {
  const record = getAttemptRecord(scope, identifier);
  if (record.lockedUntil && Date.now() < record.lockedUntil) {
    const secondsLeft = Math.ceil((record.lockedUntil - Date.now()) / 1000);
    return `Too many failed attempts. Try again in ${secondsLeft} second(s).`;
  }
  return null;
}

// registerFailedAttempt(scope, identifier): adds one failed attempt and locks for 60 seconds after 3. Returns how many attempts remain.
function registerFailedAttempt(scope, identifier) {
  const key = `kcAttempt_${scope}_${identifier.toLowerCase()}`;
  const current = getAttemptRecord(scope, identifier);
  const nextCount = current.count + 1;
  const lockedNow = nextCount >= MAX_FAILED_ATTEMPTS;

  sessionStorage.setItem(
    key,
    JSON.stringify({
      count: lockedNow ? 0 : nextCount,
      lockedUntil: lockedNow ? Date.now() + LOCKOUT_DURATION_MS : 0
    })
  );

  return { locked: lockedNow, remaining: MAX_FAILED_ATTEMPTS - nextCount };
}

// resetAttemptRecord(scope, identifier): clears the counter after a successful step.
function resetAttemptRecord(scope, identifier) {
  sessionStorage.removeItem(`kcAttempt_${scope}_${identifier.toLowerCase()}`);
}

// =====================================================================================================
// 6. SESSION TOKENS AND ROUTE GUARD HELPERS
// =====================================================================================================

// createSessionTokenString(): makes the random token text stored in the session.
function createSessionTokenString() {
  return "tok_" + Date.now() + "_" + Math.random().toString(36).substring(2, 12);
}

// issueRoleToken(user): after the security question is passed, saves the session (token, role, 30 minute expiry)
// in sessionStorage key kcSession. Teachers also carry their assignedSubjects, which teacher.js uses to filter the subject list.
function issueRoleToken(user) {
  if (!user || !isValidRole(user.role)) {
    throw new Error("Invalid role: must be admin, teacher or viewer.");
  }

  const now = Date.now();
  const tokenData = {
    token: createSessionTokenString(),
    userId: user.userId,
    username: user.username,
    fullName: user.fullName,
    role: user.role,
    assignedSubjects: user.role === "teacher" ? (user.assignedSubjects || []) : [],
    securityVerified: true,
    issuedAt: new Date(now).toISOString(),
    expiresAt: now + SESSION_DURATION_MS
  };

  sessionStorage.setItem(DB_KEYS.SESSION, JSON.stringify(tokenData));
  return tokenData;
}

// getActiveRoleToken(): returns the current valid session or null (missing, damaged or expired).
// Used by the route guard, the login page and teacher.js.
function getActiveRoleToken() {
  const data = readSessionJson(DB_KEYS.SESSION);
  if (!data) return null;

  const valid =
    typeof data.token === "string" &&
    isValidRole(data.role) &&
    data.securityVerified === true;

  if (!valid) {
    sessionStorage.removeItem(DB_KEYS.SESSION);
    return null;
  }

  if (typeof data.expiresAt === "number" && Date.now() > data.expiresAt) {
    sessionStorage.removeItem(DB_KEYS.SESSION);
    return null;
  }

  return data;
}

// redirectToRoleDashboard(role): sends a user to their own dashboard using ROLE_ROUTES (admin, teacher or viewer page).
function redirectToRoleDashboard(role) {
  if (!isValidRole(role)) {
    showAuthBanner("Access denied: Only admin, teacher and viewer roles are allowed.");
    return false;
  }
  window.location.href = ROLE_ROUTES[role];
  return true;
}

// requireRoleToken(allowedRoles): the gatekeeper. No session sends the user to login.html; a session with the wrong role
// gets an alert and is sent back to their own dashboard. Called by enforcePageGuard() below.
function requireRoleToken(allowedRoles) {
  const list = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
  const validRoles = list.filter((role) => isValidRole(role));
  const session = getActiveRoleToken();

  if (validRoles.length === 0 || !session) {
    window.location.href = "login.html";
    return null;
  }

  if (!validRoles.includes(session.role)) {
    alert("Unauthorized access for your role. Redirecting to your assigned dashboard.");
    redirectToRoleDashboard(session.role);
    return null;
  }

  return session;
}

// clearRoleToken(): signs out by clearing the session keys and returning to login.html.
function clearRoleToken() {
  sessionStorage.removeItem(DB_KEYS.SESSION);
  sessionStorage.removeItem(DB_KEYS.PENDING_SECURITY);
  window.location.href = "login.html";
}

// =====================================================================================================
// 7. LOGIN PAGE (login.html)
// =====================================================================================================

// initLoginFlow(): step 1 on login.html. Checks username and password (#loginForm), applies the lockout rule,
// then opens security-question.html. A user who is already signed in is sent straight to their dashboard.
function initLoginFlow() {
  const form = document.getElementById("loginForm");
  if (!form) return;

  const existing = getActiveRoleToken();
  if (existing) {
    redirectToRoleDashboard(existing.role);
    return;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    clearAuthBanner();

    const usernameEl = document.getElementById("loginUsername");
    const passwordEl = document.getElementById("loginPassword");

    const username = usernameEl.value.trim().toLowerCase();
    const password = passwordEl.value;

    if (!username || !password) {
      showAuthBanner("Please enter both your username and password.");
      return;
    }

    const lockout = getLockoutNotice("login", username);
    if (lockout) {
      showAuthBanner(lockout);
      return;
    }

    const users = readStore(DB_KEYS.USERS, []);
    const user = users.find(
      (u) => u.username.toLowerCase() === username && u.password === password
    );

    if (!user) {
      const result = registerFailedAttempt("login", username);
      passwordEl.value = "";
      showAuthBanner(
        result.locked
          ? "Too many failed sign-in attempts. Locked for 60 seconds."
          : `Invalid username or password. ${result.remaining} attempt(s) remaining.`
      );
      return;
    }

    if (!isValidRole(user.role)) {
      showAuthBanner("This account role is not supported.");
      return;
    }

    resetAttemptRecord("login", username);
    sessionStorage.setItem(
      DB_KEYS.PENDING_SECURITY,
      JSON.stringify({ userId: user.userId, username: user.username })
    );

    window.location.href = "security-question.html";
  });
}

// =====================================================================================================
// 8. SECURITY QUESTION PAGE (security-question.html)
// =====================================================================================================

// initSecurityQuestionFlow(): step 2 on security-question.html. Shows the user's question (#sqQuestionText), checks #sqAnswer,
// then issues the session and opens the dashboard for that role.
function initSecurityQuestionFlow() {
  const form = document.getElementById("sqForm");
  if (!form) return;

  const backLink = document.getElementById("sqBackLink");
  if (backLink) {
    backLink.addEventListener("click", () => {
      sessionStorage.removeItem(DB_KEYS.PENDING_SECURITY);
    });
  }

  const pending = readSessionJson(DB_KEYS.PENDING_SECURITY);
  const users = readStore(DB_KEYS.USERS, []);

  const targetUser = pending
    ? users.find((u) => u.userId === pending.userId && u.username === pending.username)
    : null;

  if (!targetUser || !isValidRole(targetUser.role)) {
    sessionStorage.removeItem(DB_KEYS.PENDING_SECURITY);
    showAuthBanner("No pending sign-in found. Please return to Sign In.");
    const submitBtn = document.getElementById("sqSubmitBtn");
    if (submitBtn) submitBtn.disabled = true;
    return;
  }

  document.getElementById("sqAccountInfo").textContent =
    `${targetUser.fullName} (${targetUser.username}) • ${targetUser.role.toUpperCase()}`;
  document.getElementById("sqQuestionText").textContent = targetUser.securityQuestion;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    clearAuthBanner();

    const lockout = getLockoutNotice("sq", targetUser.username);
    if (lockout) {
      showAuthBanner(lockout);
      return;
    }

    const answerEl = document.getElementById("sqAnswer");
    const answer = answerEl.value.trim().toLowerCase();
    const expected = (targetUser.securityAnswer || "").trim().toLowerCase();

    if (!answer) {
      showAuthBanner("Please enter your security answer.");
      return;
    }

    if (answer !== expected) {
      const result = registerFailedAttempt("sq", targetUser.username);
      answerEl.value = "";
      showAuthBanner(
        result.locked
          ? "Too many incorrect answers. Locked for 60 seconds."
          : `Incorrect security answer. ${result.remaining} attempt(s) remaining.`
      );
      return;
    }

    resetAttemptRecord("sq", targetUser.username);
    sessionStorage.removeItem(DB_KEYS.PENDING_SECURITY);

    issueRoleToken(targetUser);
    redirectToRoleDashboard(targetUser.role);
  });
}

// =====================================================================================================
// 9. PASSWORD RECOVERY PAGE (forgot-password.html)
// =====================================================================================================

// initForgotPasswordFlow(): forgot-password.html. 'Find account' matches username plus account ID and reveals #recStepTwo;
// the form then checks the security answer and saves the new password to kcUsers.
function initForgotPasswordFlow() {
  const form = document.getElementById("recoveryForm");
  if (!form) return;

  const lookupBtn = document.getElementById("recLookupBtn");
  const usernameEl = document.getElementById("recUsername");
  const userIdEl = document.getElementById("recUserId");
  const stepTwoBox = document.getElementById("recStepTwo");
  const accountInfoEl = document.getElementById("recAccountInfo");
  const questionTextEl = document.getElementById("recQuestionText");

  let verifiedUser = null;

  lookupBtn.addEventListener("click", () => {
    clearAuthBanner();
    stepTwoBox.hidden = true;
    verifiedUser = null;

    const username = usernameEl.value.trim().toLowerCase();
    const userId = userIdEl.value.trim().toUpperCase();

    if (!username || !userId) {
      showAuthBanner("Please enter both your Username and Account ID.");
      return;
    }

    const lockout = getLockoutNotice("recovery", username);
    if (lockout) {
      showAuthBanner(lockout);
      return;
    }

    const users = readStore(DB_KEYS.USERS, []);
    const match = users.find(
      (u) =>
        u.username.toLowerCase() === username &&
        u.userId.toUpperCase() === userId &&
        isValidRole(u.role)
    );

    if (!match) {
      registerFailedAttempt("recovery", username);
      showAuthBanner("No matching admin, teacher or viewer account was found.");
      return;
    }

    verifiedUser = { userId: match.userId, username: match.username };
    accountInfoEl.textContent = `Account: ${match.fullName} (${match.role.toUpperCase()})`;
    questionTextEl.textContent = `Security Question: ${match.securityQuestion}`;
    stepTwoBox.hidden = false;
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    clearAuthBanner();

    if (!verifiedUser) {
      showAuthBanner("Please click 'Find Account' and verify your details first.");
      return;
    }

    const lockout = getLockoutNotice("recovery", verifiedUser.username);
    if (lockout) {
      showAuthBanner(lockout);
      return;
    }

    const answerEl = document.getElementById("recAnswer");
    const newPassEl = document.getElementById("recPassword");
    const confirmPassEl = document.getElementById("recConfirmPassword");

    const answer = answerEl.value.trim().toLowerCase();
    const newPassword = newPassEl.value;
    const confirmPassword = confirmPassEl.value;

    if (!answer || !newPassword || !confirmPassword) {
      showAuthBanner("Please fill in your security answer and both password fields.");
      return;
    }

    if (newPassword.length < 6) {
      showAuthBanner("New password must be at least 6 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      showAuthBanner("New password and confirmation password do not match.");
      return;
    }

    const users = readStore(DB_KEYS.USERS, []);
    const index = users.findIndex(
      (u) =>
        u.userId === verifiedUser.userId &&
        u.username.toLowerCase() === verifiedUser.username.toLowerCase() &&
        isValidRole(u.role)
    );

    if (index === -1) {
      showAuthBanner("Account record not found.");
      return;
    }

    const expectedAnswer = (users[index].securityAnswer || "").trim().toLowerCase();
    if (answer !== expectedAnswer) {
      const result = registerFailedAttempt("recovery", verifiedUser.username);
      answerEl.value = "";
      showAuthBanner(
        result.locked
          ? "Too many failed recovery attempts. Locked for 60 seconds."
          : `Incorrect security answer. ${result.remaining} attempt(s) remaining.`
      );
      return;
    }

    users[index].password = newPassword;
    writeStore(DB_KEYS.USERS, users);

    resetAttemptRecord("recovery", verifiedUser.username);
    form.reset();
    stepTwoBox.hidden = true;
    verifiedUser = null;

    showAuthBanner("Password reset successful! You can now sign in with your new password.", "success");
  });
}

// =====================================================================================================
// 10. ROUTE GUARD AND PAGE START-UP
// =====================================================================================================

// enforcePageGuard(): protects the dashboards. Each protected page has <meta name="portal-role" content="admin"> (or "teacher,admin", "viewer")
// in its head, before this script. If nobody is signed in the user is sent to login.html; if a different role is signed in
// (for example a teacher opening admin-dashboard.html) they are blocked and sent to their own dashboard.
// The page is hidden while the check runs so protected content never flashes on screen.
function enforcePageGuard() {
  const meta = document.querySelector('meta[name="portal-role"]');
  if (!meta) return;
  const allowed = meta.content.split(",").map((role) => role.trim());
  document.documentElement.style.visibility = "hidden";
  if (requireRoleToken(allowed)) document.documentElement.style.visibility = "";
}

// Start-up order: create the sample database first (so every page script finds data), then run the guard.
initializePortalDatabase();
enforcePageGuard();

// Run the guard again when the browser restores a page from its back/forward cache (for example after Log out).
window.addEventListener("pageshow", (event) => { if (event.persisted) enforcePageGuard(); });

// On page load: start whichever sign-in flow the current page contains (each init function does nothing if its form is not on the page).
document.addEventListener("DOMContentLoaded", () => {
  initLoginFlow();
  initSecurityQuestionFlow();
  initForgotPasswordFlow();
});
