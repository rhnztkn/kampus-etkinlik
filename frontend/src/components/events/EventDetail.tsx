import { Link } from "react-router-dom";
import type { CampusEvent } from "../../types/campus-event";
import { formatDate } from "../../utils/format-date";

interface EventDetailProps {
  event: CampusEvent;
  canEdit: boolean; // giriş yapan kullanıcı etkinliğin sahibi mi?
}

// Sadece çizer: useParams yok, istek yok. Ona ne verilirse onu gösterir.
function EventDetail({ event, canEdit }: EventDetailProps) {
  return (
    <article className="detay">
      <div>
        <section className="kunye">
          <h2>Etkinlik Künyesi</h2>
          <dl>
            <dt>Tarih</dt>
            <dd>
              {formatDate(event.date)}, {event.time}
            </dd>
            <dt>Yer</dt>
            <dd>{event.location}</dd>
            <dt>Kategori</dt>
            <dd>{event.category}</dd>
            <dt>Kontenjan</dt>
            <dd>{event.capacity} kişi</dd>
          </dl>
        </section>
        <h2>Açıklama</h2>
        <p>{event.description}</p>
        <div className="buton-grubu">
          <Link className="buton" to="/events">
            ← Listeye dön
          </Link>
          {/* Yalnızca sahibine görünür; asıl kontrol backend'de (403) */}
          {canEdit && (
            <Link className="buton" to={`/admin/${event._id}/edit`}>
              Bu etkinliği güncelle
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

export default EventDetail;
