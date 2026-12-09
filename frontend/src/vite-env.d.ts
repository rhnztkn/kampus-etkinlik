/// <reference types="vite/client" />

// frontend/.env'deki değişkenlerin tipi: import.meta.env.VITE_API_BASE_URL
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
