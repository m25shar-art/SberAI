import fs from "node:fs/promises";
import path from "node:path";

const DATA_DIR = path.resolve(".data");
const STORE_FILE = path.join(DATA_DIR, "store.json");
let state = { settings: {}, conversations: {}, events: [] };
let writeQueue = Promise.resolve();

export async function loadStore() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const parsed = JSON.parse(await fs.readFile(STORE_FILE, "utf8"));
    state = {
      settings: parsed.settings || {},
      conversations: parsed.conversations || {},
      events: Array.isArray(parsed.events) ? parsed.events.slice(-300) : []
    };
  } catch (error) {
    if (error.code !== "ENOENT") console.error("Store load failed:", error);
    await persist();
  }
}

async function persist() {
  const snapshot = JSON.stringify(state, null, 2);
  writeQueue = writeQueue.then(() => fs.writeFile(STORE_FILE, snapshot, "utf8"));
  return writeQueue;
}

export function getSetting(key, fallback) {
  return state.settings[key] ?? fallback;
}

export async function updateSettings(values) {
  state.settings = { ...state.settings, ...values };
  await persist();
}

export function getConversation(id) {
  const item = state.conversations[id];
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  if (!item || item.updatedAt < cutoff) {
    return [{ role: "system", content: "" }];
  }
  return item.messages;
}

export async function saveConversation(id, messages) {
  state.conversations[id] = { updatedAt: Date.now(), messages: messages.slice(-15) };
  await persist();
}

export async function addEvent(type, detail) {
  state.events.push({ at: new Date().toISOString(), type, detail: String(detail).slice(0, 400) });
  state.events = state.events.slice(-300);
  await persist();
}

export function getRecentEvents() {
  return [...state.events].reverse().slice(0, 60);
}