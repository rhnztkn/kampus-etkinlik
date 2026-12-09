// Backend'in döndürdüğü kullanıcı (register, login, /auth/me): passwordHash yok
export interface User {
  _id: string;
  name: string;
  email: string;
}
