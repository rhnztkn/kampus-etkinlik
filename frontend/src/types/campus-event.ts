// Bir etkinlik neye benzer? API'nin (backend'in) döndürdüğü biçim
export type Category = "Seminer" | "Atölye" | "Söyleşi" | "Yarışma";

// Kategori kutularında (filtre ve form) kullanılan sabit liste
export const CATEGORIES: Category[] = ["Seminer", "Atölye", "Söyleşi", "Yarışma"];

export interface CampusEvent {
  _id: string; // MongoDB kimliği: id değil _id
  title: string;
  category: Category;
  capacity: number;
  date: string; // API biçimi GG-AA-YYYY, ör. "15-10-2026"
  time: string; // SS:DD
  location: string;
  description: string;
  owner: string; // etkinliği oluşturan kullanıcının _id'si
  createdAt?: string;
  updatedAt?: string;
}

// API'ye gönderilen gövde: _id, owner ve zamanlar YOK (owner'ı backend token'dan belirler)
export type EventInput = Omit<CampusEvent, "_id" | "owner" | "createdAt" | "updatedAt">;

// Formun tuttuğu veri: input her zaman metin verir.
// Kontenjan string, kategori seçilmemişse "", tarih input type="date" biçiminde YYYY-AA-GG.
export interface EventFormData {
  title: string;
  category: Category | "";
  capacity: string;
  date: string;
  time: string;
  location: string;
  description: string;
}

// Her alan için en fazla bir hata mesajı
export type EventFormErrors = Partial<Record<keyof EventFormData, string>>;
