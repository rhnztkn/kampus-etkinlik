import { useNavigate } from "react-router-dom";
import { useEvents } from "../context/EventsContext";
import type { EventFormData } from "../types/campus-event";
import EventForm from "../components/forms/EventForm";

// /admin/new: aynı form, boş başlangıç değerleriyle (yalnızca giriş yapan kullanıcı)
const BLANK: EventFormData = {
  title: "",
  category: "",
  date: "",
  time: "",
  location: "",
  capacity: "",
  description: "",
};

function AddEventPage() {
  const navigate = useNavigate();
  const { addEvent } = useEvents();

  // addEvent artık async: API yanıtını bekle, başarılıysa yönetim tablosuna dön.
  // Hata olursa EventForm yakalar ve mesajı formun üstünde gösterir.
  async function save(data: EventFormData) {
    await addEvent(data);
    navigate("/admin");
  }

  return (
    <section aria-labelledby="ekle-baslik">
      <h2 id="ekle-baslik" className="bolum-baslik">
        Etkinlik Ekle
      </h2>
      <EventForm initialData={BLANK} submitText="Kaydet" pendingText="Gönderiliyor…" onSubmit={save} />
    </section>
  );
}

export default AddEventPage;
