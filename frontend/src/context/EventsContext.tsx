import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { getErrorMessage } from "../api/client";
import * as eventService from "../api/event-service";
import type { CampusEvent, Category, EventFormData, EventInput } from "../types/campus-event";
import { inputDateToApi } from "../utils/format-date";

/** Context'in taşıdığı değer: API'den gelen liste, durumu ve onu değiştiren üç işlem */
interface EventsContextValue {
  events: CampusEvent[];
  loading: boolean;
  error: string;
  addEvent(data: EventFormData): Promise<CampusEvent>;
  updateEvent(id: string, data: EventFormData): Promise<CampusEvent>;
  deleteEvent(id: string): Promise<void>;
}

// Başlangıçta null; Provider dışından okunursa useEvents hata fırlatır
const EventsContext = createContext<EventsContextValue | null>(null);

/** Form verisi → API'nin beklediği gövde: kontenjan sayı, tarih GG-AA-YYYY. owner yok. */
function toEventInput(form: EventFormData): EventInput {
  return {
    title: form.title.trim(),
    category: form.category as Category,
    capacity: Number(form.capacity),
    date: inputDateToApi(form.date),
    time: form.time,
    location: form.location.trim(),
    description: form.description.trim(),
  };
}

export function EventsProvider({ children }: { children: ReactNode }) {
  const [events, setEvents] = useState<CampusEvent[]>([]); // sahte liste değil, boş dizi
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Bileşen ilk açıldığında listeyi API'den iste. [] olmasa istek sonsuz döngüde tekrar ederdi.
  useEffect(() => {
    let active = true;
    async function loadEvents() {
      try {
        const list = await eventService.getEvents();
        if (active) setEvents(list);
      } catch (err) {
        if (active) setError(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadEvents();
    return () => {
      active = false;
    };
  }, []);

  // Sıra hep aynı: önce API, sonra state. İstek başarısız olursa ekran değişmez, hata yukarı gider.
  const value: EventsContextValue = {
    events,
    loading,
    error,
    async addEvent(data) {
      const created = await eventService.createEvent(toEventInput(data));
      setEvents((prev) => [...prev, created]); // form verisi değil, backend'in yanıtı (_id ve owner var)
      return created;
    },
    async updateEvent(id, data) {
      const updated = await eventService.updateEvent(id, toEventInput(data));
      setEvents((prev) => prev.map((item) => (item._id === id ? updated : item)));
      return updated;
    },
    async deleteEvent(id) {
      await eventService.deleteEvent(id);
      setEvents((prev) => prev.filter((item) => item._id !== id));
    },
  };

  return <EventsContext.Provider value={value}>{children}</EventsContext.Provider>;
}

// Kendi hook'umuz: her sayfada useContext(EventsContext) yazmak yerine useEvents()
// eslint-disable-next-line react/only-export-components -- hook, Provider ile aynı dosyada
export function useEvents(): EventsContextValue {
  const ctx = useContext(EventsContext);
  if (!ctx) {
    throw new Error("useEvents yalnızca <EventsProvider> içinde kullanılabilir.");
  }
  return ctx;
}
