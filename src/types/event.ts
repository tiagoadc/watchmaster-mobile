export type AppEvent = {
  id: string;
  title: string;
  date: string;
  description?: string | null;
  location?: string | null;
  created_at?: string;
};

export type EventRegistrationForm = {
  name: string;
  email: string;
  cpf: string;
  phone: string;
};
