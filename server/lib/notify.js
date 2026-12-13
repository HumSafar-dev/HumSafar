import Notification from "../models/Notification.js";

// Fire-and-forget in-app notification. Never throws into the caller.
export async function notify(userIds, type, text, link = "") {
    const ids = [].concat(userIds).map(String);
    try {
        await Notification.insertMany(ids.map((user) => ({ user, type, text, link })));
    } catch (err) {
        console.error("notify failed:", err.message);
    }
}
