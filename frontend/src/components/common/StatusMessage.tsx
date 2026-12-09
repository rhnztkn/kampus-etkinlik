// Veri gösteren her sayfanın ortak durum yazıları

/** Yanıt gelene kadar: eski ya da sahte veri gösterilmez */
export function Loading() {
  return (
    <p className="sonuc" role="status">
      Yükleniyor…
    </p>
  );
}

/** İstek başarısız: anlaşılır mesaj, role="alert" ile */
export function ErrorMessage({ message }: { message: string }) {
  return (
    <p className="mesaj mesaj-hata" role="alert">
      {message}
    </p>
  );
}
