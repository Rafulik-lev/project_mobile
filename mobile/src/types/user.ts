export type UserOut = {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  contact_info?: string | null;
};

export type Token = {
  access_token: string;
  token_type: string; // "bearer"
};

export type UserCreate = {
  email: string;
  full_name: string;
  password: string;
};