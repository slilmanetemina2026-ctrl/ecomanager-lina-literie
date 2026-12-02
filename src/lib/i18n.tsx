"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

export type Lang = "fr" | "ar";

const dictionary = {
  fr: {
    appName: "EcoManager",
    subtitle: "Gestion E-commerce, Stock & Livraison",
    role: "Rôle actif",
    roles: {
      admin: "Admin (Gérant)",
      confirmateur: "Confirmateur (Call Center)",
      preparateur: "Préparateur (Dépôt)",
      livreur: "Livreur (Mobile)",
    },
    nav: {
      dashboard: "Tableau de bord",
      orders: "Commandes",
      dispatch: "Dispatch & Livreurs",
      stock: "Stock & Produits",
      driverApp: "Espace Livreur",
    },
    statuses: {
      nouvelle: "Nouvelle",
      confirmation: "Confirmation",
      preparation: "Préparation",
      dispatch: "Dispatch",
      en_livraison: "En livraison",
      livree: "Livrée",
      retour: "Retour",
      annulee: "Annulée",
    },
    actions: {
      newOrder: "+ Nouvelle Commande",
      confirm: "Confirmer",
      prepare: "Marquer Préparée",
      dispatch: "Dispatcher (Déduire Stock)",
      deliver: "Marquer Livrée (COD)",
      returnOrder: "Déclarer Retour",
      receiveReturn: "Réceptionner Retour au Dépôt",
      printLabel: "Étiquette 10x15",
      printBL: "Bon de Livraison",
      printManifest: "Manifeste Livreur",
    },
  },
  ar: {
    appName: "إيكو ماناجر",
    subtitle: "إدارة التجارة الإلكترونية والمخزون والتوصيل",
    role: "الدور الحالي",
    roles: {
      admin: "المدير (Admin)",
      confirmateur: "مؤكد الطلبيات (Call Center)",
      preparateur: "محضر الطلبيات (المخزن)",
      livreur: "عامل التوصيل (Livreur)",
    },
    nav: {
      dashboard: "لوحة القيادة",
      orders: "الطلبيات",
      dispatch: "التوزيع والموزعون",
      stock: "المخزون والمنتجات",
      driverApp: "واجهة الموزع",
    },
    statuses: {
      nouvelle: "جديدة",
      confirmation: "قيد التأكيد",
      preparation: "قيد التحضير",
      dispatch: "تم التوزيع",
      en_livraison: "قيد التوصيل",
      livree: "تم التوصيل",
      retour: "مسترجعة",
      annulee: "ملغاة",
    },
    actions: {
      newOrder: "+ طلبية جديدة",
      confirm: "تأكيد الطلبية",
      prepare: "جاهزة للتوزيع",
      dispatch: "توزيع (خصم المخزون)",
      deliver: "تأكيد التوصيل والدفع",
      returnOrder: "تصريح بالاسترجاع",
      receiveReturn: "استلام المرتجع في المخزن",
      printLabel: "ملصق 10x15",
      printBL: "وصل التسليم",
      printManifest: "كشف تسليم الموزع",
    },
  },
};

type I18nContextType = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: typeof dictionary.fr;
  dir: "ltr" | "rtl";
};

const I18nContext = createContext<I18nContextType | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("fr");
  const dir = lang === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    document.documentElement.dir = dir;
    document.documentElement.lang = lang;
  }, [dir, lang]);

  return (
    <I18nContext.Provider value={{ lang, setLang, t: dictionary[lang], dir }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}