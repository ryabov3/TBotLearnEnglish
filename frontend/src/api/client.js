export const tg =
  typeof window !== "undefined" && window.Telegram ? window.Telegram.WebApp : null;

export async function apiFetch(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (tg && tg.initData) {
    headers["X-Telegram-Init-Data"] = tg.initData;
  }

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || `Ошибка сервера (${res.status})`);
  }
  return data;
}

export function openBotDeepLink(botUsername, payload, onFallback) {
  const cleanUser = (botUsername || "").replace(/^@/, "").trim();
  if (!cleanUser) {
    if (onFallback) onFallback();
    return;
  }
  const url = `https://t.me/${cleanUser}?start=${payload}`;
  if (tg && typeof tg.openTelegramLink === "function") {
    tg.openTelegramLink(url);
    setTimeout(() => {
      try {
        tg.close();
      } catch (_) {}
    }, 180);
  } else {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}
