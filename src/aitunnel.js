import { getSetting } from "./store.js";

export async function callModel(messages) {
  const apiKey = process.env.AITUNNEL_API_KEY;
  if (!apiKey) throw new Error("В Render не задан AITUNNEL_API_KEY");

  const baseUrl = (process.env.AITUNNEL_BASE_URL || "https://api.aitunnel.ru/v1").replace(/\/+$/, "");
  const model = getSetting("model", process.env.AITUNNEL_MODEL || "qwen3.7-flash");
  const timeoutMs = 4800;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.65,
        max_tokens: 260
      }),
      signal: controller.signal
    });

    const raw = await response.text();
    let data;
    try { data = JSON.parse(raw); } catch { data = {}; }
    if (!response.ok) {
      const message = data?.error?.message || data?.message || `HTTP ${response.status}`;
      throw new Error(`AITunnel: ${message}`);
    }
    const answer = data?.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) throw new Error("Модель вернула пустой ответ");
    return answer.trim();
  } catch (error) {
    if (error.name === "AbortError") throw new Error("Модель не ответила за отведённое время");
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export async function testModel() {
  const answer = await callModel([
    { role: "system", content: "Ответь одним коротким словом: работает." },
    { role: "user", content: "Проверка соединения." }
  ]);
  return answer;
}