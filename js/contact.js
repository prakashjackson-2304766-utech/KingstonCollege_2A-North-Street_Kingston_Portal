/* Kingston College (2A North Street, Kingston) | CIT2011 Web Programming Group Project
  Group members (name | ID# | lab day/time):
    Member 1 (UI/UX and Master Layout): Prakash Jackson | 2304766 | Monday 6:00-8:00pm
    Member 2 (Authentication & State Database): Aryann Buddoo | 2111004 | Monday 6:00-8:00pm
    Member 3 (Administrative Interface Developer): Dejonte Maxwell | 2301519 | Monday 6:00-8:00pm
    Member 4 (Instructor Workflow Specialist): Miessa Wright | 2300715 | Monday 6:00-8:00pm
  File: contact.js - contact form checks: live messages, character counter, saving enquiries.
  Links to: contact.html (#contactForm and its error spans), auth.js (readStore, writeStore, DB_KEYS), storage key kcContactMessages (read by admin.js renderInbox) */

(function () {
  "use strict";

  // Page elements from contact.html. The script stops quietly if the form is not on the page.
  const contactForm = document.getElementById("contactForm");
  if (!contactForm) return;
  const messageBox = document.getElementById("message");
  const messageCount = document.getElementById("messageCount");
  const formStatus = document.getElementById("formStatus");

  // getErrorText(field): returns the plain-language error for one field, or an empty string when valid.
  // Uses the browser's built-in validity and the field's data-error text in contact.html.
  function getErrorText(field) {
    const validity = field.validity;
    if (validity.valid) return "";
    if (validity.valueMissing) return field.type === "checkbox" ? field.dataset.error : "This field is required.";
    if (validity.tooShort) return "Enter at least " + field.minLength + " characters.";
    return field.dataset.error || "Check this field.";
  }

  // showError(field): writes the error under the field (the span with id fieldId + 'Error') and marks the field red.
  // Called on blur, while typing after an error, and on submit.
  function showError(field) {
    const text = getErrorText(field);
    document.getElementById(field.id + "Error").textContent = text;
    field.closest(".field").classList.toggle("invalid", text !== "");
    field.setAttribute("aria-invalid", String(text !== ""));
  }

  // Collect every form field that has an error span, and check each one when the user leaves it or types after an error.
  const fields = Array.from(contactForm.elements).filter((el) => el.id && document.getElementById(el.id + "Error"));
  fields.forEach((field) => {
    field.addEventListener("blur", () => showError(field));
    field.addEventListener("input", () => { if (field.getAttribute("aria-invalid") === "true") showError(field); });
  });

  // Live character counter: updates #messageCount as the user types in #message.
  messageBox.addEventListener("input", () => { messageCount.textContent = messageBox.value.length; });

  // Submit: stop if any field is invalid; otherwise save the message to the shared database (kcContactMessages, shown in the
  // admin inbox by admin.js), clear the form and show #formStatus.
  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    fields.forEach(showError);
    const firstBad = fields.find((f) => !f.validity.valid);
    if (firstBad) { firstBad.focus(); return; }

    const saved = readStore(DB_KEYS.CONTACT_MESSAGES, []);
    saved.push({
      name: contactForm.fullName.value.trim(),
      email: contactForm.email.value.trim(),
      phone: contactForm.phone.value.trim(),
      topic: contactForm.topic.value,
      message: messageBox.value.trim(),
      sentAt: new Date().toISOString()
    });
    writeStore(DB_KEYS.CONTACT_MESSAGES, saved);

    contactForm.reset();
    messageCount.textContent = "0";
    formStatus.textContent = "Message sent. The school will reply by email.";
    formStatus.hidden = false;
  });
})();
