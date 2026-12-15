import express from "express";
import cors from "cors";
import helmet from "helmet";
import "dotenv/config";

const app = express();
app.use(helmet(), cors(), express.json());

app.get("/health", (_req, res) => {
  res.json({ success: true, service: "auth-service" });
});

const port = Number(process.env.AUTH_PORT ?? 4001);
app.listen(port, () => console.log(`auth-service on :${port}`));