import { Server } from "socket.io";
import RideGroup from "./models/RideGroup.js";
import User from "./models/User.js";
import { resolveUser } from "./middleware/auth.js";
import { setIO, roomOf } from "./lib/realtime.js";
import { postMessage } from "./lib/chat.js";
import { checkMessage } from "./lib/chatRules.js";

const MAX_MESSAGES_PER_10S = 15;

// Chat lives on the same server as the API.
// Client: io(API_URL, { auth: { token } }), then
//   emit("join", { groupId }, ack)       -> ack({ ok } or { error })
//   emit("message", { groupId, text }, ack)
// and listens for "message" and "chat:closed".
export function attachSocket(httpServer, allowedOrigins) {
    const io = new Server(httpServer, { cors: { origin: allowedOrigins } });
    setIO(io);

    io.use(async (socket, next) => {
        try {
            const { token, devUid, devEmail } = socket.handshake.auth || {};
            const decoded = await resolveUser({ token, devUid, devEmail });
            const me = await User.findOne({ firebaseUid: decoded.uid });
            if (!me) return next(new Error("Create your profile first"));
            socket.data.userId = String(me._id);
            next();
        } catch {
            next(new Error("Not signed in"));
        }
    });

    io.on("connection", (socket) => {
        const recent = [];

        // Only members of a confirmed group may use its chat.
        async function openGroupFor(groupId) {
            const group = await RideGroup.findOne({ _id: groupId, "members.user": socket.data.userId });
            if (!group) return { error: "Group not found" };
            if (group.status !== "confirmed") return { error: "This chat is closed" };
            return { group };
        }

        socket.on("join", async ({ groupId } = {}, ack = () => {}) => {
            try {
                const { error } = await openGroupFor(groupId);
                if (error) return ack({ error });
                socket.join(roomOf(groupId));
                ack({ ok: true });
            } catch {
                ack({ error: "Could not join" });
            }
        });

        socket.on("message", async ({ groupId, text } = {}, ack = () => {}) => {
            try {
                const now = Date.now();
                while (recent.length && now - recent[0] > 10_000) recent.shift();
                if (recent.length >= MAX_MESSAGES_PER_10S) return ack({ error: "Slow down a little" });
                recent.push(now);

                const problem = checkMessage(text);
                if (problem) return ack({ error: problem });

                const { group, error } = await openGroupFor(groupId);
                if (error) return ack({ error });
                const sender = await User.findById(socket.data.userId);
                await postMessage(group, sender, text.trim());
                ack({ ok: true });
            } catch {
                ack({ error: "Could not send" });
            }
        });
    });

    return io;
}
