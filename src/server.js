import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadStore, getSetting, updateSettings, getRecentEvents, addEvent } from "./store.js";
import { handleSmartApp } from "./smartapp.js";
import { testModel } from "./aitunnel.js";

const app = express();
const here = path.dirname(fileURLToPath(import.meta.url));
app.disable("x-powered-by");
app.use(express.json({ limit: "256kb" }));
app.use(express.static(path.resolve(here, "../public")));

function adminAuth(req, res, next) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || expected === "CHANGE_THIS_TO_A_LONG_RANDOM_PASSWORD") {
    return res.status(503).json({ error: "Сначала задай надёжный ADMIN_PASSWORD в переменных окружения." });
  }
  if (req.get("x-admin-password") !== expected) {
    return res.status(401).json({ error: "Неверный пароль администратора." });
  }
  next();
}

app.get("/health", (_req, res) => res.json({ ok: true, service: "SberAI", version: "2.0.0" }));
app.get("/api/admin/status", adminAuth, (_req, res) => {
  res.json({
    ok: true,
    version: "2.0.0",
    model: getSetting("model", process.env.AITUNNEL_MODEL || "qwen3.7-flash"),
    systemPrompt: getSetting("systemPrompt", process.env.SYSTEM_PROMPT || ""),
    apiKeyConfigured: Boolean(process.env.AITUNNEL_API_KEY),
    events: getRecentEvents()
  });
});
app.post("/api/admin/settings", adminAuth, async (req, res) => {
  const { model, systemPrompt } = req.body || {};
  const updates = {};
  if (typeof model === "string" && model.trim() && model.length <= 120) updates.model = model.trim();
  if (typeof systemPrompt === "string" && systemPrompt.length <= 6000) updates.systemPrompt = systemPrompt;
  await updateSettings(updates);
  res.json({ ok: true });
});
app.post("/api/admin/test-ai", adminAuth, async (_req, res) => {
  try {
    const answer = await testModel();
    await addEvent("test", "Проверка AITunnel успешна");
    res.json({ ok: true, answer });
  } catch (error) {
    await addEvent("error", error.message);
    res.status(502).json({ ok: false, error: error.message });
  }
});
app.post("/", handleSmartApp);
app.post("/api/hook", handleSmartApp);

const port = Number(process.env.PORT || 3000);
await loadStore();
app.listen(port, "0.0.0.0", () => console.log(`SberAI v2 listening on ${port}`));
