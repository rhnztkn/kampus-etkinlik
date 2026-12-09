import { useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { CATEGORIES } from "../../types/campus-event";
import type { EventFormData, EventFormErrors } from "../../types/campus-event";
import { getErrorMessage } from "../../api/client";
import { validateEvent } from "../../utils/validate-event";

interface EventFormProps {
  initialData: EventFormData;
  submitText: string;
  pendingText?: string; // istek sürerken düğmede yazan metin
  onSubmit: (data: EventFormData) => Promise<void>;
}

// Formdaki yedi alanın tarifi: hangi alan, hangi etiket, hangi kutu türü.
// Alanların id'si sözleşmedeki gibi: title, category, date, time, location, capacity, description
interface FieldSpec {
  name: keyof EventFormData;
  label: string;
  kind: "input" | "select" | "textarea";
  type?: "text" | "date" | "time" | "number";
  placeholder?: string;
}

const FIELD_SPECS: FieldSpec[] = [
  { name: "title", label: "Etkinlik Adı", kind: "input", type: "text", placeholder: "Örn. Mobil Uygulama Atölyesi" },
  { name: "category", label: "Kategori", kind: "select" },
  { name: "date", label: "Tarih", kind: "input", type: "date" },
  { name: "time", label: "Saat", kind: "input", type: "time" },
  { name: "location", label: "Yer", kind: "input", type: "text", placeholder: "Örn. C Blok Seminer Odası" },
  { name: "capacity", label: "Kontenjan", kind: "input", type: "number", placeholder: "1 – 1000" },
  { name: "description", label: "Açıklama", kind: "textarea" },
];

type FieldElement = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

// Controlled form: bütün değerler tek state nesnesinde (data).
// Form kaydetmeyi bilmez; hatasız veriyi onSubmit ile sayfaya verir ve sonucu bekler.
function EventForm({ initialData, submitText, pendingText = "Gönderiliyor…", onSubmit }: EventFormProps) {
  const [data, setData] = useState<EventFormData>(initialData);
  const [errors, setErrors] = useState<EventFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  // Çift tıklamada ikinci gönderimi, düğme kilitlenmeden önce bile durdurur
  const busy = useRef(false);

  // Tek handleChange yedi alana da yeter: hangi alanın değiştiğini name söyler
  function handleChange(e: ChangeEvent<FieldElement>) {
    const { name, value } = e.target;
    setData((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy.current) return;
    const problems = validateEvent(data);
    setErrors(problems);
    if (Object.keys(problems).length > 0) return; // hata varsa yukarı bildirilmez

    busy.current = true;
    setSubmitting(true); // istek sürerken düğme kilitli
    setServerError("");
    try {
      await onSubmit(data); // başarılıysa sayfa yönetim sayfasına geçer
    } catch (err) {
      // 400, 401, 403…: mesaj formun üstünde, yazılanlar silinmez, düğme yeniden açılır
      setServerError(getErrorMessage(err));
      busy.current = false;
      setSubmitting(false);
    }
  }

  function renderControl(spec: FieldSpec) {
    const shared = {
      id: spec.name,
      name: spec.name,
      value: data[spec.name],
      onChange: handleChange,
      "aria-invalid": errors[spec.name] ? true : undefined,
      "aria-describedby": `${spec.name}-hata`,
    };

    if (spec.kind === "select") {
      return (
        <select {...shared}>
          <option value="">Seçiniz</option>
          {CATEGORIES.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      );
    }
    if (spec.kind === "textarea") {
      return <textarea {...shared} rows={5} />;
    }
    return <input {...shared} type={spec.type} placeholder={spec.placeholder} />;
  }

  return (
    <>
      {serverError && <p className="mesaj mesaj-hata" role="alert">{serverError}</p>}
      <p className="bilgi-notu">Yıldızlı (*) alanların hepsi zorunludur.</p>
      <form className="form" onSubmit={handleSubmit} noValidate>
        {FIELD_SPECS.map((spec) => (
          <div className="alan" key={spec.name}>
            <label htmlFor={spec.name}>{spec.label} *</label>
            {renderControl(spec)}
            <span id={`${spec.name}-hata`} className="hata-metni">
              {errors[spec.name]}
            </span>
          </div>
        ))}
        <button type="submit" disabled={submitting}>
          {submitting ? pendingText : submitText}
        </button>
      </form>
    </>
  );
}

export default EventForm;
