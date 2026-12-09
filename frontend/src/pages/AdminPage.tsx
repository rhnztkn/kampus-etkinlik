import { useState } from "react";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useEvents } from "../context/EventsContext";
import type { CampusEvent } from "../types/campus-event";
import { formatDate } from "../utils/format-date";
import { ErrorMessage, Loading } from "../components/common/StatusMessage";

// Yönetim: bütün etkinlikler tabloda. Düzenle ve Sil yalnızca etkinliğin sahibine görünür.
function AdminPage() {
  const { events, loading, error, deleteEvent } = useEvents();
  const { user } = useAuth();
  const [actionError, setActionError] = useState("");
  const [deletingId, setDeletingId] = useState("");

  async function askAndDelete(item: CampusEvent) {
    const ok = window.confirm(`"${item.title}" silinsin mi?`);
    if (!ok) return;
    setActionError("");
    setDeletingId(item._id);
    try {
      await deleteEvent(item._id); // önce API, başarılıysa listeden çıkar
    } catch (err) {
      setActionError(getErrorMessage(err)); // ör. 403 → "Bu etkinlik size ait değil."
    } finally {
      setDeletingId("");
    }
  }

  const rows = events.map((item) => {
    const isOwner = user !== null && item.owner === user._id;
    return (
      <tr key={item._id}>
        <td data-baslik="Etkinlik">{item.title}</td>
        <td data-baslik="Tarih">{formatDate(item.date)}</td>
        <td data-baslik="Kategori">{item.category}</td>
        <td className="islemler">
          {isOwner ? (
            <>
              <Link className="buton" to={`/admin/${item._id}/edit`}>
                Düzenle
              </Link>
              <button
                className="buton buton-sil"
                type="button"
                disabled={deletingId === item._id}
                onClick={() => askAndDelete(item)}
              >
                {deletingId === item._id ? "Siliniyor…" : "Sil"}
              </button>
            </>
          ) : (
            <span className="baskasina-ait">Başkasına ait</span>
          )}
        </td>
      </tr>
    );
  });

  let content;
  if (loading) {
    content = <Loading />;
  } else if (error) {
    content = <ErrorMessage message={error} />;
  } else if (rows.length === 0) {
    content = <p className="sonuc">Henüz etkinlik yok. "+ Yeni etkinlik" ile ilkini ekleyebilirsin.</p>;
  } else {
    content = (
      <table className="tablo">
        <caption className="ekran-okuyucu">Kayıtlı etkinlikler ve işlemler</caption>
        <thead>
          <tr>
            <th scope="col">Etkinlik</th>
            <th scope="col">Tarih</th>
            <th scope="col">Kategori</th>
            <th scope="col">İşlemler</th>
          </tr>
        </thead>
        <tbody>{rows}</tbody>
      </table>
    );
  }

  return (
    <section aria-labelledby="yonetim-baslik">
      <h2 id="yonetim-baslik" className="bolum-baslik">
        Etkinlik Yönetimi
      </h2>
      <Link className="buton" to="/admin/new">
        + Yeni etkinlik
      </Link>
      {actionError && <ErrorMessage message={actionError} />}
      {content}
    </section>
  );
}

export default AdminPage;
