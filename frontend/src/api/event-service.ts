import { apiClient } from "./client";
import type { CampusEvent, Category, EventInput } from "../types/campus-event";

// Component'ler Axios'u doğrudan çağırmaz; bu fonksiyonları çağırır.
// Her biri ortak istemciyi kullanır ve yanıtın data kısmını döndürür.

export interface EventFilters {
  search?: string;
  category?: Category | "";
}

// Liste beklenen yerde başka bir şey gelirse (ör. yanlış adres HTML döndürürse) sayfa çökmesin
function asList(data: unknown): CampusEvent[] {
  if (!Array.isArray(data)) {
    throw new Error("API'den etkinlik listesi beklenirken başka bir yanıt geldi.");
  }
  return data as CampusEvent[];
}

/** GET /events  ·  /events?search=atölye&category=Seminer (süzmeyi backend yapar) */
export async function getEvents(filters: EventFilters = {}): Promise<CampusEvent[]> {
  const params: Record<string, string> = {};
  const search = filters.search?.trim();
  if (search) params.search = search;
  if (filters.category) params.category = filters.category;
  const { data } = await apiClient.get<CampusEvent[]>("/events", { params });
  return asList(data);
}

/** GET /events/upcoming — bugün ve sonrası, en yakın önce */
export async function getUpcomingEvents(): Promise<CampusEvent[]> {
  const { data } = await apiClient.get<CampusEvent[]>("/events/upcoming");
  return asList(data);
}

/** GET /events/:id — yoksa backend 404 döner */
export async function getEventById(id: string): Promise<CampusEvent> {
  const { data } = await apiClient.get<CampusEvent>(`/events/${encodeURIComponent(id)}`);
  return data;
}

/** POST /events — token gerekir; owner gönderilmez, backend token'dan belirler */
export async function createEvent(body: EventInput): Promise<CampusEvent> {
  const { data } = await apiClient.post<CampusEvent>("/events", body);
  return data;
}

/** PATCH /events/:id — sadece sahibi; güncel kaydı döndürür */
export async function updateEvent(id: string, body: Partial<EventInput>): Promise<CampusEvent> {
  const { data } = await apiClient.patch<CampusEvent>(`/events/${encodeURIComponent(id)}`, body);
  return data;
}

/** DELETE /events/:id — sadece sahibi; 204, gövde yok */
export async function deleteEvent(id: string): Promise<void> {
  await apiClient.delete(`/events/${encodeURIComponent(id)}`);
}
