import type { LANGS } from "./schema";

export type ConsultationLang = (typeof LANGS)[number];

/** A submitted request, as sent to administrators. */
export interface ConsultationRequest {
  id: string;
  name: string;
  company: string | null;
  position: string | null;
  email: string;
  phone: string | null;
  message: string | null;
  lang: ConsultationLang;
  createdAt: Date;
}

/** What the bot reads back from its own notification when an admin replies. */
export interface NotificationDetails {
  id: string;
  email: string;
  lang: ConsultationLang;
  message: string | null;
  /** "2026-11-30 14:30" (Tashkent time) */
  date: string;
}
