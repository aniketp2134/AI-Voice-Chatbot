const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000").replace(/\/+$/, "");

async function requestJson(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  try {
    const response = await fetch(url, {
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
      ...options,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const errorMessage = data.detail || data.message || `Request failed with status ${response.status}`;
      const error = new Error(errorMessage);
      error.status = response.status;
      throw error;
    }
    return data;
  } catch (err) {
    if (err instanceof TypeError) {
      const netError = new Error("Cannot reach backend server. Ensure FastAPI is running on port 8000.");
      netError.status = 0;
      throw netError;
    }
    throw err;
  }
}

export async function checkHealth() {
  return requestJson("/api/health", { method: "GET" });
}

export async function sendChatMessage({ message, conversationId = null, systemPrompt = null }) {
  return requestJson("/api/chat", {
    method: "POST",
    body: JSON.stringify({
      message,
      conversation_id: conversationId,
      system_prompt: systemPrompt,
    }),
  });
}

export async function fetchConversations() {
  return requestJson("/api/conversations", { method: "GET" });
}

export async function createNewConversation(title = "New Chat") {
  return requestJson("/api/conversations", {
    method: "POST",
    body: JSON.stringify({ title }),
  });
}

export async function fetchConversationById(conversationId) {
  return requestJson(`/api/conversations/${encodeURIComponent(conversationId)}`, {
    method: "GET",
  });
}

export async function renameConversationById(conversationId, title) {
  return requestJson(`/api/conversations/${encodeURIComponent(conversationId)}`, {
    method: "PATCH",
    body: JSON.stringify({ title }),
  });
}

export async function deleteConversationById(conversationId) {
  return requestJson(`/api/conversations/${encodeURIComponent(conversationId)}`, {
    method: "DELETE",
  });
}
