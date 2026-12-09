import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { getEventById } from "../api/event-service";
import { useAuth } from "../context/AuthContext";
import type { CampusEvent } from "../types/campus-event";
import EventDetail from "../components/events/EventDetail";
import { ErrorMessage, Loading } from "../components/common/StatusMessage";

// Detay listeden bulunmaz: sayfa adresteki id ile kendi verisini API'den ister.
// Adres doğrudan açılsa ya da sayfa yenilense de aynı ekran gelir.
function EventDetailPage() {
  const { id = "" } = useParams();
  const { user } = useAuth();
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
        // Olmayan etkinlikte backend 404 döner → "Kayıt bulunamadı."
        if (active) setError(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]); // adresteki id değişince yeniden iste

  if (loading) return <Loading />;

  if (error || !event) {
    return (
      <section aria-labelledby="detay-baslik">
        <h2 id="detay-baslik" className="bolum-baslik">
          Etkinlik Detayı
        </h2>
        <ErrorMessage message={error} />
        <Link className="buton" to="/events">
          ← Listeye dön
        </Link>
      </section>
    );
  }

  const isOwner = user !== null && event.owner === user._id;

  return (
    <section aria-labelledby="detay-baslik">
      <h2 id="detay-baslik" className="bolum-baslik">
        {event.title}
      </h2>
      <EventDetail event={event} canEdit={isOwner} />
    </section>
  );
}

export default EventDetailPage;
