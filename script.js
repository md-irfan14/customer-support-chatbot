(() => {
  "use strict";

  const WELCOME_MESSAGE = "Hello! Welcome to our company. How can I help you?";
  const NAME_PROMPT = "To get started, may I have your name?";

  const REPLIES = {
    services:
      "We offer the following core services:\n" +
      "• Website & Web App Development\n" +
      "• UI/UX Design & Brand Identity\n" +
      "• Cloud Setup & Ongoing Technical Support\n\n" +
      "Would you like to hear about our pricing or contact our team?",
    pricing:
      "Here is a quick overview of our pricing plans:\n" +
      "• Starter Plan — $299 (ideal for small websites & landing pages)\n" +
      "• Business Plan — $699 (custom web apps, responsive design & priority support)\n" +
      "• Enterprise Plan — Custom quote tailored to your requirements\n\n" +
      "Let me know if you'd like a custom quote or want to speak with our team.",
    contact:
      "You can reach our support team anytime through:\n" +
      "• Email: support@ourcompany.example\n" +
      "• Phone: +1 (555) 019-2834\n" +
      "• Hours: Mon–Fri, 9:00 AM – 6:00 PM\n\n" +
      "We're also happy to call you back if you leave your name and phone number here.",
  };

  const chatMessages = document.getElementById("chat-messages");
  const chatForm = document.getElementById("chat-form");
  const messageInput = document.getElementById("message-input");
  const quickReplies = document.getElementById("quick-replies");
  const resetBtn = document.getElementById("reset-btn");
  const customerBadge = document.getElementById("customer-badge");

  const state = {
    name: "",
    phone: "",
    step: "ask_name", // "ask_name" | "ask_phone" | "ready"
    isTyping: false,
  };

  let pendingTimers = [];
  let initialPromptTimer = null;

  function formatTime(date = new Date()) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function appendMessage(text, sender) {
    const row = document.createElement("div");
    row.className = `message-row ${sender}`;

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";
    bubble.textContent = text;

    const meta = document.createElement("div");
    meta.className = "message-meta";
    meta.textContent = `${sender === "bot" ? "Support Bot" : "You"} • ${formatTime()}`;

    row.appendChild(bubble);
    row.appendChild(meta);
    chatMessages.appendChild(row);
    scrollToBottom();
  }

  function showTypingIndicator() {
    const row = document.createElement("div");
    row.className = "message-row bot";
    row.id = "typing-indicator";

    const bubble = document.createElement("div");
    bubble.className = "message-bubble typing-bubble";
    bubble.setAttribute("aria-label", "Support Bot is typing");

    for (let i = 0; i < 3; i += 1) {
      const dot = document.createElement("span");
      dot.className = "typing-dot";
      bubble.appendChild(dot);
    }

    row.appendChild(bubble);
    chatMessages.appendChild(row);
    scrollToBottom();
  }

  function hideTypingIndicator() {
    const indicator = document.getElementById("typing-indicator");
    if (indicator) {
      indicator.remove();
    }
  }

  function updateCustomerBadge() {
    if (state.name && state.phone) {
      customerBadge.textContent = `${state.name} • ${state.phone}`;
      customerBadge.hidden = false;
    } else if (state.name) {
      customerBadge.textContent = state.name;
      customerBadge.hidden = false;
    } else {
      customerBadge.textContent = "";
      customerBadge.hidden = true;
    }
  }

  function sendBotReply(text, delayMs = 380) {
    state.isTyping = true;
    showTypingIndicator();

    const timer = window.setTimeout(() => {
      hideTypingIndicator();
      appendMessage(text, "bot");
      state.isTyping = false;
    }, delayMs);

    pendingTimers.push(timer);
  }

  function detectIntent(rawText) {
    const text = rawText.toLowerCase().trim();

    if (/\b(hi|hello|hey|good morning|good afternoon|good evening|howdy|greetings)\b/.test(text)) {
      return "greeting";
    }
    if (/\b(service|services|offer|offering|solutions|what do you do|capabilities|features)\b/.test(text)) {
      return "services";
    }
    if (/\b(price|pricing|cost|costs|plan|plans|quote|package|packages|fee|fees|rate|rates|how much)\b/.test(text)) {
      return "pricing";
    }
    if (
      !/\d/.test(text) &&
      /\b(contact|email|e-mail|address|location|office|hours|reach|call you|your phone|phone number|support number|talk to)\b/.test(
        text
      )
    ) {
      return "contact";
    }
    if (/\b(thank|thanks|thank you|appreciate)\b/.test(text)) {
      return "thanks";
    }
    if (/\b(bye|goodbye|see you|take care)\b/.test(text)) {
      return "goodbye";
    }

    return null;
  }

  function extractPhone(text) {
    const match = text.match(/(?:\+?\d[\d\s().-]{5,}\d)/);
    if (!match) {
      return "";
    }
    const digits = match[0].replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15) {
      return "";
    }
    return match[0].trim();
  }

  function extractName(text) {
    let cleaned = text.trim();
    cleaned = cleaned.replace(
      /^(?:hi|hello|hey)[,!\s]+/i,
      ""
    );
    cleaned = cleaned.replace(
      /^(?:my name is|i am|i'm|im|this is|call me|it's|its)\s+/i,
      ""
    );
    cleaned = cleaned.replace(/[.!?]+$/, "").trim();

    // Reject strings that look like questions, numbers, or overly long sentences
    if (!cleaned || cleaned.length > 40 || /\d/.test(cleaned) || cleaned.includes("?")) {
      return "";
    }
    const words = cleaned.split(/\s+/);
    if (words.length > 4) {
      return "";
    }
    return words
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  }

  function getMissingContactPrompt() {
    if (!state.name) {
      return "\n\nBy the way, may I have your name?";
    }
    if (!state.phone) {
      return `\n\nAlso, ${state.name}, could you share your phone number so our team can reach you if needed?`;
    }
    return "";
  }

  function buildIntentReply(intent) {
    if (intent === "greeting") {
      if (!state.name) {
        return "Hello! Thanks for reaching out to us. Before we dive in, what is your name?";
      }
      if (!state.phone) {
        return `Hello again, ${state.name}! Could you also share your phone number so we can follow up if needed?`;
      }
      return `Hello, ${state.name}! How can I assist you today? Feel free to ask about our services, pricing, or contact details.`;
    }

    if (intent === "services") {
      return REPLIES.services + getMissingContactPrompt();
    }

    if (intent === "pricing") {
      return REPLIES.pricing + getMissingContactPrompt();
    }

    if (intent === "contact") {
      return REPLIES.contact + getMissingContactPrompt();
    }

    if (intent === "thanks") {
      return `You're very welcome${state.name ? `, ${state.name}` : ""}! Let me know if there's anything else I can help you with.${getMissingContactPrompt()}`;
    }

    if (intent === "goodbye") {
      return `Thank you for chatting with us${state.name ? `, ${state.name}` : ""}! Have a wonderful day.`;
    }

    return null;
  }

  function generateReply(userText) {
    const intent = detectIntent(userText);

    // Check if the user shared a phone number (and possibly also their name) in one message
    const detectedPhone = extractPhone(userText);
    if (!state.phone && detectedPhone) {
      const textWithoutPhone = userText
        .replace(detectedPhone, "")
        .replace(/\b(?:and|my|name|phone|number|cell|mobile|is|are|at|call|me|here)\b/gi, "")
        .replace(/[,;:-]+/g, " ")
        .trim();
      const possibleName = !state.name ? extractName(textWithoutPhone) : "";

      if (possibleName) {
        state.name = possibleName;
        state.phone = detectedPhone;
        state.step = "ready";
        updateCustomerBadge();
        return (
          `Thank you, ${state.name}! I've noted your phone number (${state.phone}).\n` +
          "How can I help you today? You can ask about our services, pricing, or contact information."
        );
      }

      if (!state.name && !textWithoutPhone) {
        state.phone = detectedPhone;
        state.step = "ask_name";
        updateCustomerBadge();
        return `Got it, I've saved your phone number (${state.phone}). May I also have your name?`;
      }
    }

    // Always answer explicit intents (greetings, services, pricing, contact, etc.) first
    if (intent) {
      return buildIntentReply(intent);
    }

    // Guided capture for name and phone number
    if (state.step === "ask_name") {
      const name = extractName(userText);
      if (name) {
        state.name = name;
        state.step = "ask_phone";
        updateCustomerBadge();
        return `Nice to meet you, ${state.name}! Could you please share your phone number?`;
      }
      return "Could you please share just your name (for example, \"Alex\" or \"My name is Alex\")? Or ask me about services, pricing, or contact info.";
    }

    if (state.step === "ask_phone") {
      if (detectedPhone) {
        state.phone = detectedPhone;
        state.step = "ready";
        updateCustomerBadge();
        return (
          `Thanks, ${state.name}! I've saved your phone number (${state.phone}).\n` +
          "How can I help you today? Feel free to ask about our services, pricing, or contact details."
        );
      }
      return `Please enter a valid phone number, ${state.name} (for example, +1 555-123-4567), or feel free to ask about our services, pricing, or contact details.`;
    }

    // General fallback once name & phone are captured
    return (
      `Thanks for your message${state.name ? `, ${state.name}` : ""}! ` +
      "I can help with questions about our services, pricing, or contact information. What would you like to know?"
    );
  }

  function handleUserMessage(rawText) {
    const text = rawText.trim();
    if (!text) {
      return;
    }

    if (initialPromptTimer !== null) {
      window.clearTimeout(initialPromptTimer);
      initialPromptTimer = null;
    }

    appendMessage(text, "user");
    const reply = generateReply(text);
    sendBotReply(reply);
  }

  function startConversation() {
    pendingTimers.forEach((timerId) => window.clearTimeout(timerId));
    pendingTimers = [];
    if (initialPromptTimer !== null) {
      window.clearTimeout(initialPromptTimer);
      initialPromptTimer = null;
    }

    state.name = "";
    state.phone = "";
    state.step = "ask_name";
    state.isTyping = false;

    chatMessages.innerHTML = "";
    updateCustomerBadge();

    appendMessage(WELCOME_MESSAGE, "bot");

    initialPromptTimer = window.setTimeout(() => {
      initialPromptTimer = null;
      appendMessage(NAME_PROMPT, "bot");
    }, 450);

    messageInput.value = "";
    messageInput.focus();
  }

  chatForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (state.isTyping) {
      return;
    }
    const text = messageInput.value;
    if (!text.trim()) {
      return;
    }
    messageInput.value = "";
    handleUserMessage(text);
  });

  quickReplies.addEventListener("click", (event) => {
    const button = event.target.closest(".quick-chip");
    if (!button || state.isTyping) {
      return;
    }
    const text = button.getAttribute("data-message");
    if (text) {
      handleUserMessage(text);
      messageInput.focus();
    }
  });

  resetBtn.addEventListener("click", startConversation);

  startConversation();
})();
