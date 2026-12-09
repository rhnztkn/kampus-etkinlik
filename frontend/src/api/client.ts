import axios from "axios";

// localStorage'da token'ın anahtarı: AuthContext yazar/siler, interceptor okur
export const TOKEN_KEY = "token";

// Adres yalnızca frontend/.env'den gelir; kodda sabit adres ya da yedek adres yok.
const baseURL = import.meta.env.VITE_API_BASE_URL;
if (!baseURL) {
  console.error("VITE_API_BASE_URL tanımlı değil: frontend/.env dosyasını oluşturup Vite'ı yeniden başlatın.");
}

// Bütün istekler bu tek istemciden geçer: adres ve token burada bir kez ayarlanır.
export const apiClient = axios.create({ baseURL });

// Request interceptor: her istek gönderilmeden hemen önce çalışır (backend'deki middleware gibi).
// localStorage'da token varsa Authorization: Bearer <token> başlığını ekler.
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Backend'in bütün hata yanıtları: { error: { message } }
interface ApiErrorBody {
  error?: { message?: string };
}

/** Hatanın HTTP durum kodu; sunucuya hiç ulaşılamadıysa undefined */
export function getErrorStatus(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined;
}

/** Yakalanan hatayı kullanıcıya gösterilecek tek bir cümleye çevirir */
export function getErrorMessage(error: unknown): string {
  if (!axios.isAxiosError(error)) {
    return error instanceof Error ? error.message : "Beklenmeyen bir hata oluştu.";
  }
  // response yoksa sunucuya hiç ulaşılamamıştır (backend kapalı, adres yanlış ya da CORS)
  if (!error.response) {
    return "Sunucuya ulaşılamadı.";
  }
  switch (error.response.status) {
    case 401:
      return "Giriş yapmalısınız.";
    case 403:
      return "Bu etkinlik size ait değil.";
    case 404:
      return "Kayıt bulunamadı.";
    default: {
      const body = error.response.data as ApiErrorBody | undefined;
      return body?.error?.message ?? "Beklenmeyen bir hata oluştu.";
    }
  }
}
