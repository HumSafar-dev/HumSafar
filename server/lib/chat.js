import ChatMessage from "../models/ChatMessage.js";
import User from "../models/User.js";
import { getIO, roomOf } from "./realtime.js";

export function messageView(m, senderName) {
    return {
        id: String(m._id),
        groupId: String(m.group),
        senderId: String(m.sender),
        senderName,
        text: m.text,
        kind: m.kind,
        createdAt: m.createdAt,
    };
}

// Saves a message and sends it to everyone connected to the group's chat,
// except people who blocked the sender.
export async function postMessage(group, sender, text, kind = "text") {
    const saved = await ChatMessage.create({ group: group._id, sender: sender._id, text, kind });
    const view = messageView(saved, sender.name);

    const io = getIO();
    if (io) {
        const sockets = await io.in(roomOf(group._id)).fetchSockets();
        const userIds = [...new Set(sockets.map((s) => s.data.userId))];
        const blockers = new Set(
            (await User.find({ _id: { $in: userIds }, blocked: sender._id }, "_id")).map((u) => String(u._id))
        );
        for (const s of sockets) {
            if (!blockers.has(s.data.userId)) s.emit("message", view);
        }
    }
    return view;
}

// Tells everyone in the room the chat is over (ride completed).
export function announceChatClosed(groupId) {
    getIO()?.in(roomOf(groupId)).emit("chat:closed", { groupId: String(groupId) });
}
