"use client";

import type { Locale } from "@/lib/locale";
import { useI18n } from "./language";
import PageShell, { MapButton } from "./page-shell";

/** Texts other than en and ru were written without a native speaker. */
const COPY: Record<Locale, { title: string; body: string }> = {
  en: { title: "Page not found", body: "This address is not on the map. The places and photos are one tap away." },
  ru: { title: "Страница не найдена", body: "Этого адреса нет на карте. Места и фото — в одном касании." },
  ar: { title: "الصفحة غير موجودة", body: "هذا العنوان غير موجود على الخريطة. الأماكن والصور على بُعد نقرة." },
  es: { title: "Página no encontrada", body: "Esta dirección no está en el mapa. Los lugares y las fotos están a un toque." },
  fr: { title: "Page introuvable", body: "Cette adresse n’est pas sur la carte. Les lieux et les photos sont à portée de clic." },
  hi: { title: "पेज नहीं मिला", body: "यह पता नक्शे पर नहीं है। जगहें और तस्वीरें बस एक टैप दूर हैं।" },
  ur: { title: "صفحہ نہیں ملا", body: "یہ پتا نقشے پر نہیں ہے۔ مقامات اور تصاویر بس ایک ٹیپ دور ہیں۔" },
  zh: { title: "页面不存在", body: "这个地址不在地图上。地点和照片只需轻点一下。" },
};

export default function NotFoundView() {
  const { locale, t } = useI18n();
  const copy = COPY[locale];
  return (
    <PageShell>
      <p className="font-mono text-sm text-sand">404</p>
      <h1 className="mt-2 font-display text-[2.6rem] leading-[1] sm:text-6xl">{copy.title}</h1>
      <p className="mt-4 max-w-xl text-lg text-mist">{copy.body}</p>
      <div className="mt-8">
        <MapButton label={t.howPage.open} />
      </div>
    </PageShell>
  );
}
