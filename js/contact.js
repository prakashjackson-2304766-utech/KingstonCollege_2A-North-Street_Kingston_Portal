/* Kingston College (2A North Street, Kingston) | CIT2011 Web Programming Group Project
  Group members (name | ID# | lab day/time):
    Member 1 (UI/UX & Master Layout): [Prakash Jackson full] | [2304766] | [day/time]
    Member 2: [name] | [ID#] | [day/time]
    Member 3: [name] | [ID#] | [day/time]
    Member 4: [name] | [ID#] | [day/time]
    Member 5: [name] | [ID#] | [day/time] 
   File: contact.js - contact form layout checks: live messages, character counter, mock send. */
(function () {
  "use strict";
  const contactForm = document.getElementById("contactForm");
  if (!contactForm) return;
  const messageBox = document.getElementById("message");
  const messageCount = document.getElementById("messageCount");
  const formStatus = document.getElementById("formStatus");
  const STORAGE_KEY = "kcContactMessages"; // mock "inbox" the admin module can read later

  // Returns plain-language error text for a field, or "" when valid
  function getErrorText(field) {
    const v = field.validity;
    if (v.valid) return "";
    if (v.valueMissing) return field.type === "checkbox" ? field.dataset.error : "This field is required.";
    if (v.tooShort) return "Enter at least " + field.minLength + " characters.";
    return field.dataset.error || "Check this field.";
  }

  function showError(field) {
    const text = getErrorText(field);
    document.getElementById(field.id + "Error").textContent = text;
    field.closest(".field").classList.toggle("invalid", text !== "");
    field.setAttribute("aria-invalid", String(text !== ""));
  }

  const fields = Array.from(contactForm.elements).filter((el) => el.id && document.getElementById(el.id + "Error"));
  fields.forEach((field) => {
    field.addEventListener("blur", () => showError(field));
    field.addEventListener("input", () => { if (field.getAttribute("aria-invalid") === "true") showError(field); });
  });

  messageBox.addEventListener("input", () => { messageCount.textContent = messageBox.value.length; });

  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    fields.forEach(showError);
    const firstBad = fields.find((f) => !f.validity.valid);
    if (firstBad) { firstBad.focus(); return; }

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    saved.push({ name: contactForm.fullName.value.trim(), email: contactForm.email.value.trim(),
                 phone: contactForm.phone.value.trim(), topic: contactForm.topic.value,
                 message: messageBox.value.trim(), sentAt: new Date().toISOString() });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));

    contactForm.reset();
    messageCount.textContent = "0";
    formStatus.textContent = "Message sent. The school will reply by email.";
    formStatus.hidden = false;
  });
})();
