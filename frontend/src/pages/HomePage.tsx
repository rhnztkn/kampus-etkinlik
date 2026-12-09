import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { getUpcomingEvents } from "../api/event-service";
import type { CampusEvent } from "../types/campus-event";
import EventList from "../components/events/EventList";
import { ErrorMessage, Loading } from "../components/common/StatusMessage";

// Ana sayfa yaklaşan etkinlikleri GET /events/upcoming'ten alır (bugün ve sonrası, en yakın önce)
function HomePage() {
  const [upcoming, setUpcoming] = useState<CampusEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const list = await getUpcomingEvents();
        if (active) setUpcoming(list);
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
  }, []);

  // Backend zaten tarihe göre sıralı verir: ilk ikisi en yakın iki etkinlik
  const nextTwo = upcoming.slice(0, 2);

  return (
    <section aria-labelledby="yaklasan-baslik">
      <h2 id="yaklasan-baslik" className="bolum-baslik">
        Yaklaşan 2 Etkinlik
      </h2>
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorMessage message={error} />
      ) : (
        <EventList events={nextTwo} emptyText="Şu an yaklaşan bir etkinlik yok." />
      )}
      <Link className="buton" to="/events">
        Tüm etkinlikleri gör →
      </Link>
    </section>
  );
}

export default HomePage;
