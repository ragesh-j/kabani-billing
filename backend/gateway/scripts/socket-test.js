const { io } = require("socket.io-client");

const token = process.argv[2];
const socket = io("http://localhost:4000", { auth: { token } });

socket.on("connect", () => console.log("connected:", socket.id));
socket.on("connect_error", (err) => console.log("connect_error:", err.message));
socket.on("notification:new", (n) => console.log("NOTIFICATION:", JSON.stringify(n, null, 2)));