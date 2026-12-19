import { TikTokLiveConnection, WebcastEvent, ControlEvent } from "tiktok-live-connector";
import WebSocket from "ws";
import fs from "node:fs";
import path from "node:path";

function loadEnv() {
  const envPath = path.resolve(".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\\r?\\n/)) {
    const match = line.match(/^\\s*([A-Za-z_][A-Za-z0-9_]*)\\s*=\\s*(.*?)\\s*$/);
    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
    }
  }
}
loadEnv();

const username = (process.env.TIKTOK_USERNAME || "").replace(/^@/, "").trim();
const proxyUrl = process.env.OPEN_LLM_PROXY || "ws://127.0.0.1:12393/proxy-ws";
const minInterval = Math.max(1500, Number(process.env.MIN_INTERVAL_MS || 7000));
const avatarName = process.env.AVATAR_NAME || "Luma";
const ignoreCreator = (process.env.IGNORE_CREATOR || "false").toLowerCase() === "true";
const testMode = process.argv.includes("--test");

if (!testMode && !username) {
  console.error("[CONFIG] Defina TIKTOK_USERNAME no arquivo .env (sem @).");
  process.exit(1);
}

let proxy;
let live;
let queue = [];
let busy = false;
let lastForwardedAt = 0;
const recentIds = new Set();

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function connectProxy() {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(proxyUrl);
    const timeout = setTimeout(() => {
      socket.terminate();
      reject(new Error("Timeout ao conectar ao proxy do Open-LLM-VTuber."));
    }, 10000);

    socket.once("open", () => {
      clearTimeout(timeout);
      proxy = socket;
      console.log("[OK] WebSocket conectado:", proxyUrl);
      resolve();
    });
    socket.once("error", error => {
      clearTimeout(timeout);
      reject(error);
    });
    socket.on("close", () => console.error("[PROXY] Conexão encerrada."));
  });
}

function addComment({ nickname, uniqueId, comment, messageId }) {
  const text = String(comment ?? "").replace(/\\s+/g, " ").trim().slice(0, 400);
  if (!text) return;

  if (messageId) {
    if (recentIds.has(messageId)) return;
    recentIds.add(messageId);
    if (recentIds.size > 1500) recentIds.clear();
  }

  const author = String(uniqueId || nickname || "espectador").replace(/^@/, "").slice(0, 50);
  if (ignoreCreator && author.toLowerCase() === username.toLowerCase()) return;

  if (queue.length >= 40) {
    console.warn("[FILA] Limite atingido; comentário descartado para não acumular atraso.");
    return;
  }

  queue.push({ author, text });
  console.log(`[CHAT] @${author}: ${text}`);
  void drainQueue();
}

async function drainQueue() {
  if (busy) return;
  busy = true;
  try {
    while (queue.length) {
      const delay = Math.max(0, minInterval - (Date.now() - lastForwardedAt));
      if (delay) await sleep(delay);

      if (!proxy || proxy.readyState !== WebSocket.OPEN) {
        console.error("[ERRO] Proxy desconectado; comentário não enviado.");
        queue.shift();
        continue;
      }

      const item = queue.shift();
      const text = `[Comentário da LIVE do TikTok] @${item.author}: ${item.text}\nResponda como ${avatarName}, em português brasileiro, de forma natural e breve.`;
      proxy.send(JSON.stringify({ type: "text-input", text }));
      lastForwardedAt = Date.now();
      console.log(`[ENVIADO] Comentário de @${item.author} encaminhado à IA.`);
    }
  } finally {
    busy = false;
  }
}

function extractChat(event) {
  const user = event?.user || {};
  return {
    nickname: user.nickname || user.displayId || user.uniqueId || "espectador",
    uniqueId: user.uniqueId || user.displayId || "",
    comment: event?.comment ?? event?.content ?? event?.text ?? "",
    messageId: event?.common?.msgId || event?.msgId || ""
  };
}

async function main() {
  await connectProxy();

  if (testMode) {
    addComment({
      nickname: "Teste",
      uniqueId: "teste_local",
      comment: "Oi, Luma! Este é um teste de integração. Responda dizendo que recebeu meu comentário.",
      messageId: "local-test"
    });
    console.log("[TESTE] Comentário fictício encaminhado. Confira a resposta no avatar.");
    return;
  }

  console.log(`[TIKTOK] Tentando conectar à LIVE de @${username}...`);
  live = new TikTokLiveConnection(username);

  live.on(WebcastEvent.CHAT, event => addComment(extractChat(event)));
  live.on(ControlEvent.ERROR, data => {
    console.error("[TIKTOK] Erro:", data?.info || data?.exception?.message || data);
  });
  live.on(ControlEvent.DISCONNECTED, () => {
    console.warn("[TIKTOK] Desconectado da LIVE.");
  });

  try {
    const state = await live.connect();
    console.log("[OK] Conectado à LIVE. Room ID:", state?.roomId || "não informado");
    console.log("[AGUARDANDO] Comentários serão enviados à fila da Luma. Ctrl+C encerra.");
  } catch (error) {
    console.error("[FALHA] Não foi possível conectar à LIVE.");
    console.error("Confirme se a conta está ao vivo, se o usuário está correto e se o TikTok permite a conexão.");
    console.error(error?.message || error);
    process.exitCode = 1;
  }
}

process.once("SIGINT", async () => {
  console.log("\\nEncerrando conector...");
  try { await live?.disconnect(); } catch {}
  try { proxy?.close(); } catch {}
  process.exit(0);
});

main().catch(error => {
  console.error("[FALHA]", error?.stack || error);
  process.exit(1);
});
