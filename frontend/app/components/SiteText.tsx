"use client";

import { useLanguage } from "./LanguageProvider";

export default function SiteText({ id }: { id: string }) {
  const { t } = useLanguage();
  return <>{t(id)}</>;
}
