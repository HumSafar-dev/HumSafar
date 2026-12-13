// Chat house rules. Phone numbers stay private: people talk in the app.

const WORDS = "zero|one|two|three|four|five|six|seven|eight|nine|oh";
const SPELLED_RUN = new RegExp(`(?:\\b(?:${WORDS})\\b[\\s,.-]*){7,}`, "i");

export function containsPhoneNumber(text) {
    // Digits with spaces, dots, dashes or brackets between them: "98765 43210", "+91-98765-43210"
    const runs = text.match(/\+?\d[\d\s().-]*/g) || [];
    if (runs.some((run) => run.replace(/\D/g, "").length >= 9)) return true;
    return SPELLED_RUN.test(text);
}

export const MAX_MESSAGE_LENGTH = 500;

// Returns an error message, or null if the text is fine to send.
export function checkMessage(text) {
    if (typeof text !== "string" || !text.trim()) return "Message is empty";
    if (text.length > MAX_MESSAGE_LENGTH) return `Messages can be up to ${MAX_MESSAGE_LENGTH} characters`;
    if (containsPhoneNumber(text)) return "Please don't share phone numbers. Chat here in the app.";
    return null;
}
