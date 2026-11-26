import { callModel } from "./aitunnel.js";
import { getConversation, saveConversation, getSetting, addEvent } from "./store.js";

const DEFAULT_PROMPT = process.env.SYSTEM_PROMPT ||
  "Ты SberAI — полезный голосовой помощник. Отвечай по-русски, кратко и естественно.";

function extractText(payload = {}) {
  const msg = payload.message || {};
  return msg.original_text || msg.normalized_text ||
    msg.asr_normalized_message || msg.text || payload.text || "";
}

function conversationId(body) {
  // Session ID is a safer first-pass conversation scope than a guessed user schema.
  return String(body.sessionId || body.session_id || body.uuid || "default");
}

function responseEnvelope(body, text, finished = false) {
  // Confirm these field names against the exact SmartApp API version/test payload
  // in Sber Studio before publishing.
  return {
    sessionId: body.sessionId,
    messageId: body.messageId,
    uuid: body.uuid,
    messageName: "ANSWER_TO_USER",
    payload: {
      pronounceText: text,
      pronounceTextType: "application/text",
      auto_listening: !finished,
      finished
    }
  };
}

export async function handleSmartApp(req, res) {
  const body = req.body || {};
  const text = extractText(body.payload).trim();
  const id = conversationId(body);

  if (!text) {
    return res.json(responseEnvelope(body, "Я слушаю. Задай мне вопрос."));
  }
  if (/^(выход|завершить|пока|до свидания)$/i.test(text)) {
    await saveConversation(id, []);
    return res.json(responseEnvelope(body, "Хорошо, до встречи!", true));
  }

  try {
    const history = getConversation(id).filter(m => m.role !== "system");
    const system = getSetting("systemPrompt", DEFAULT_PROMPT);
    const messages = [{ role: "system", content: system }, ...history, { role: "user", content: text }];
    const answer = await callModel(messages);
    await saveConversation(id, [...messages, { role: "assistant", content: answer }]);
    await addEvent("message", `Вопрос: ${text.slice(0, 120)} | Ответ: ${answer.slice(0, 120)}`);
    return res.json(responseEnvelope(body, answer));
  } catch (error) {
    console.error("AI request failed:", error.message);
    await addEvent("error", error.message);
    return res.json(responseEnvelope(
      body,
      "Сейчас не удалось получить ответ. Проверь подключение и попробуй ещё раз."
    ));
  }
}