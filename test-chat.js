/* Local test for src/routes/chat.js — MongoDB sandbox me nahi hai, isliye
   mongoose models ko in-memory fake se replace karke routes asli express par chalte hain. */
const mongoose = require("mongoose");
Object.defineProperty(mongoose.connection, "readyState", { value: 1, configurable: true, writable: true });

function match(doc, filter) {
    if (!filter) return true;
    return Object.keys(filter).every((k) => {
        if (k === "$or") return filter.$or.some((f) => match(doc, f));
        const cond = filter[k];
        const v = doc[k];
        if (cond === null) return v === null || v === undefined;
        if (cond && typeof cond === "object" && !(cond instanceof Date)) {
            if ("$ne" in cond) return String(v).toLowerCase() !== String(cond.$ne).toLowerCase();
            if ("$gt" in cond) return new Date(v) > new Date(cond.$gt);
            return true;
        }
        return String(v).toLowerCase() === String(cond).toLowerCase();
    });
}

function makeModel() {
    const store = [];
    let seq = 0;
    return {
        store,
        findOne(filter) {
            return Promise.resolve(store.find((x) => match(x, filter)) || null);
        },
        create(obj) {
            const doc = Object.assign({ _id: require("crypto").randomBytes(12).toString("hex"), createdAt: new Date() }, obj);
            doc.save = function () { return Promise.resolve(this); };
            store.push(doc);
            return Promise.resolve(doc);
        },
        countDocuments(filter) {
            return Promise.resolve(store.filter((x) => match(x, filter || {})).length);
        },
        find(filter) {
            let arr = store.filter((x) => match(x, filter || {}));
            const chain = {
                sort(spec) {
                    const key = Object.keys(spec)[0];
                    const dir = spec[key];
                    arr = arr.slice().sort((a, b) => (new Date(a[key]) - new Date(b[key])) * dir);
                    return chain;
                },
                limit(n) { arr = arr.slice(0, n); return chain; },
                lean() { return Promise.resolve(arr.map((x) => Object.assign({}, x))); },
            };
            return chain;
        },
        updateMany(filter, update) {
            store.filter((x) => match(x, filter)).forEach((x) => Object.assign(x, update.$set));
            return Promise.resolve({});
        },
        findById(id) {
            return { lean: () => Promise.resolve(store.find((x) => x._id === id) || null) };
        },
    };
}

const ChatUser = makeModel();
const ChatMessage = makeModel();
ChatMessage.chatKey = (a, b) => [String(a).toLowerCase(), String(b).toLowerCase()].sort().join("|");
const ChatImage = makeModel();

function stub(p, exp) {
    require.cache[p] = { id: p, filename: p, loaded: true, exports: exp };
}
stub(require.resolve("./src/models/ChatUser"), ChatUser);
stub(require.resolve("./src/models/ChatMessage"), ChatMessage);
stub(require.resolve("./src/models/ChatImage"), ChatImage);

const express = require("express");
const app = express();
app.use("/", require("./src/routes/chat"));

const server = app.listen(3999, async () => {
    const base = "http://127.0.0.1:3999";
    let pass = 0, fail = 0;
    const check = (name, ok, extra) => {
        if (ok) { pass++; console.log("PASS", name); }
        else { fail++; console.log("FAIL", name, extra || ""); }
    };
    const post = async (p, body) => {
        const r = await fetch(base + p, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        });
        return { status: r.status, json: await r.json().catch(() => null) };
    };
    const get = async (p) => {
        const r = await fetch(base + p);
        return { status: r.status, json: await r.json().catch(() => null) };
    };

    try {
        // 1. login creates account
        let r = await post("/api/chat/login", { name: "Aasma" });
        check("login Aasma new", r.status === 200 && r.json.isNew === true && r.json.totalUsers === 1, JSON.stringify(r));
        const aasma = r.json.user;

        // 2. second user
        r = await post("/api/chat/login", { name: "Rohan" });
        check("login Rohan, total 2", r.status === 200 && r.json.totalUsers === 2, JSON.stringify(r));
        const rohan = r.json.user;

        // 3. same name (case-insensitive) returns same account
        r = await post("/api/chat/login", { name: "aasma" });
        check("re-login same account", r.status === 200 && r.json.isNew === false && r.json.user.token === aasma.token && r.json.totalUsers === 2, JSON.stringify(r));

        // 4. bad name
        r = await post("/api/chat/login", { name: "x" });
        check("short name rejected 400", r.status === 400, JSON.stringify(r));

        // 5. users list
        r = await get("/api/chat/users?token=" + aasma.token);
        check("users list has Rohan only", r.status === 200 && r.json.users.length === 1 && r.json.users[0].key === "rohan", JSON.stringify(r.json));

        // 6. bad token
        r = await get("/api/chat/users?token=nope");
        check("bad token 401", r.status === 401, r.status);

        // 7. send message
        r = await post("/api/chat/messages", { token: aasma.token, to: "rohan", text: "hello Rohan" });
        check("send message", r.status === 200 && r.json.message.text === "hello Rohan" && r.json.message.mine === true, JSON.stringify(r));

        // 8. other side reads it
        r = await get("/api/chat/messages?token=" + rohan.token + "&peer=aasma");
        check("rohan sees message", r.status === 200 && r.json.messages.length === 1 && r.json.messages[0].mine === false && r.json.messages[0].text === "hello Rohan", JSON.stringify(r.json));

        // 9. after read, unread = 0, lastText shown
        r = await get("/api/chat/users?token=" + rohan.token);
        const row = r.json.users.find((u) => u.key === "aasma");
        check("unread 0 after read, lastText", row && row.unread === 0 && row.lastText === "hello Rohan", JSON.stringify(r.json));

        // 10. rohan replies -> aasma's list shows unread 1
        await post("/api/chat/messages", { token: rohan.token, to: "aasma", text: "hi Aasma" });
        r = await get("/api/chat/users?token=" + aasma.token);
        const row2 = r.json.users.find((u) => u.key === "rohan");
        check("unread 1 for aasma", row2 && row2.unread === 1 && row2.lastText === "hi Aasma", JSON.stringify(r.json));

        // 11. incremental after=
        const first = (await get("/api/chat/messages?token=" + aasma.token + "&peer=rohan")).json.messages;
        const lastAt = first[first.length - 1].at;
        await post("/api/chat/messages", { token: rohan.token, to: "aasma", text: "naya message" });
        r = await get("/api/chat/messages?token=" + aasma.token + "&peer=rohan&after=" + encodeURIComponent(lastAt));
        check("after= returns only new", r.status === 200 && r.json.messages.length === 1 && r.json.messages[0].text === "naya message", JSON.stringify(r.json));

        // 12. empty text rejected
        r = await post("/api/chat/messages", { token: aasma.token, to: "rohan", text: "   " });
        check("empty text 400", r.status === 400, r.status);

        // 13. unknown user
        r = await post("/api/chat/messages", { token: aasma.token, to: "nobody", text: "hi" });
        check("unknown peer 404", r.status === 404, r.status);

        // 14. photo upload (tiny png)
        const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
        r = await post("/api/chat/upload", { token: aasma.token, to: "rohan", data: png, mime: "image/png" });
        check("upload photo", r.status === 200 && r.json.message.imageUrl && r.json.message.imageUrl.startsWith("/api/chat/image/"), JSON.stringify(r));
        const imgUrl = r.json.message.imageUrl;

        // 15. fetch photo back
        const ir = await fetch(base + imgUrl);
        const bytes = Buffer.from(await ir.arrayBuffer());
        check("image served png", ir.status === 200 && ir.headers.get("content-type") === "image/png" && bytes.length > 20, ir.status + " " + bytes.length);

        // 16. bad mime
        r = await post("/api/chat/upload", { token: aasma.token, to: "rohan", data: png, mime: "text/html" });
        check("bad mime 400", r.status === 400, r.status);

        // 17. too big (>2MB)
        const big = Buffer.alloc(2.2 * 1024 * 1024, 7).toString("base64");
        r = await post("/api/chat/upload", { token: aasma.token, to: "rohan", data: big, mime: "image/jpeg" });
        check("big image 413", r.status === 413, r.status);

        // 18. stats
        r = await get("/api/chat/stats");
        check("stats totalUsers 2", r.status === 200 && r.json.totalUsers === 2, JSON.stringify(r));
    } catch (e) {
        console.error("TEST ERROR", e);
        fail++;
    }
    console.log("RESULT", pass + " passed, " + fail + " failed");
    server.close();
    process.exit(fail ? 1 : 0);
});
