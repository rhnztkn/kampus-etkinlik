import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { getEventById } from "../api/event-service";
import { useAuth } from "../context/AuthContext";
import { useEvents } from "../context/EventsContext";
import type { CampusEvent, EventFormData } from "../types/campus-event";
import { apiDateToInput } from "../utils/format-date";
import EventForm from "../components/forms/EventForm";
import { ErrorMessage, Loading } from "../components/common/StatusMessage";

// /admin/:id/edit: aynı form, etkinliğin bilgileriyle dolu. Adres elle yazılarak da açılabilir.
function EditEventPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { updateEvent } = useEvents();
  const [event, setEvent] = useState<CampusEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const found = await getEventById(id);
        if (active) {
          setEvent(found);
          setError("");
        }
      } catch (err) {
        if (active) setError(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  function renderMessage(message: string) {
    return (
      <section aria-labelledby="guncelle-baslik">
        <h2 id="guncelle-baslik" className="bolum-baslik">
          Etkinlik Güncelle
        </h2>
        <ErrorMessage message={message} />
        <Link className="buton" to="/admin">
          ← Yönetime dön
        </Link>
      </section>
    );
  }

  if (loading) return <Loading />;
  if (error || !event) return renderMessage(error);
  // Sahibi değilse form yerine mesaj (asıl kontrol backend'de: 403)
  if (user === null || event.owner !== user._id) return renderMessage("Bu etkinlik size ait değil.");

  const filled: EventFormData = {
    title: event.title,
    category: event.category,
    date: apiDateToInput(event.date), // "15-10-2026" → "2026-10-15" (tarih kutusunun biçimi)
    time: event.time,
    location: event.location,
    capacity: String(event.capacity), // etkinlikte sayı, formda metin
    description: event.description,
  };

  async function save(data: EventFormData) {
    await updateEvent(id, data); // API'ye gönder, listede eskisini backend'in yanıtıyla değiştir
    navigate("/admin");
  }

  return (
    <section aria-labelledby="guncelle-baslik">
      <h2 id="guncelle-baslik" className="bolum-baslik">
        Etkinlik Güncelle
      </h2>
      <EventForm key={id} initialData={filled} submitText="Güncelle" pendingText="Güncelleniyor…" onSubmit={save} />
    </section>
  );
}

export default EditEventPage;
