import {
  AuthResponse,
  ChatResponse,
  RoadmapResponse,
  TestSubmissionResponse,
  NotificationItem,
  Profile,
  Question,
  TestResult,
} from "../types";

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "";

const REQUEST_TIMEOUT = 15000;

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function ensureApi(): void {
  if (!API_BASE_URL) {
    throw new Error("EXPO_PUBLIC_API_URL doit pointer vers le backend NestJS.");
  }
}

interface RequestOptions extends RequestInit {
  token?: string;
}

async function executeFetch<T>(path: string, options: RequestOptions, signal?: AbortSignal): Promise<T> {
  ensureApi();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };
  if (options.token) {
    headers["Authorization"] = `Bearer ${options.token}`;
  }
  if (options.body && typeof options.body === "string") {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method,
    body: options.body,
    headers,
    signal,
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const message = Array.isArray(data?.message) ? data.message.join("\n") : data?.message;
    throw new ApiError(message ?? "Une erreur est survenue.", res.status);
  }
  return data;
}

export async function requestJson<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

  const doFetch = (): Promise<T> => executeFetch<T>(path, options, controller.signal);

  try {
    return await doFetch();
  } catch (err) {
    if (err instanceof TypeError && err.message === "Network request failed") {
      const retryController = new AbortController();
      const retryTimeoutId = setTimeout(() => retryController.abort(), REQUEST_TIMEOUT);
      try {
        return await executeFetch<T>(path, { ...options }, retryController.signal);
      } catch (retryErr) {
        console.warn(retryErr);
        throw new Error("Impossible de contacter le serveur. Vérifie ta connexion.");
      } finally {
        clearTimeout(retryTimeoutId);
      }
    }
    if (err instanceof Error && (err.name === "AbortError" || err.message?.includes("abort"))) {
      throw new Error("La requête a expiré. Vérifie ta connexion.");
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

export const authApi = {
  login: (email: string, password: string) =>
    requestJson<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (email: string, password: string) =>
    requestJson<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
};

export const studentApi = {
  getProfile: (token: string) =>
    requestJson<Profile>("/student/me", { token }),
  updateProfile: (token: string, data: Partial<Profile>) =>
    requestJson<Profile>("/student/update", {
      method: "PUT",
      token,
      body: JSON.stringify(data),
    }),
};

export const testApi = {
  getQuestions: () =>
    requestJson<Question[]>("/orientation-test/questions"),
  submitTest: (token: string, answers: Record<string, unknown>) =>
    requestJson<TestSubmissionResponse>("/orientation-test/submit", {
      method: "POST",
      token,
      body: JSON.stringify(answers),
    }),
  getLatest: (token: string) =>
    requestJson<TestResult>("/orientation-test/me/latest", { token }),
};

export const chatApi = {
  sendMessage: (token: string, message: string, studentData: Record<string, unknown>) =>
    requestJson<ChatResponse>("/chatbot/ask", {
      method: "POST",
      token,
      body: JSON.stringify({ message, studentData }),
    }),
  getRoadmaps: (token: string, bacType: string) =>
    requestJson<RoadmapResponse>(`/chatbot/roadmap-cards?bacType=${encodeURIComponent(bacType)}`, { token }),
};

export const notifApi = {
  getMine: (token: string) =>
    requestJson<NotificationItem[]>("/notifications/me", { token }),
  markRead: (token: string, id: number) =>
    requestJson<NotificationItem>(`/notifications/${id}/read`, {
      method: "PATCH",
      token,
    }),
};

export const reportApi = {
  getDownloadUrl: (reportId: string) =>
    `${API_BASE_URL}/reports/${reportId}/pdf`,
};
