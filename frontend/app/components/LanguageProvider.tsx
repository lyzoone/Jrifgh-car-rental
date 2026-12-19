"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Language = "en" | "fr" | "ar";

const translations: Record<string, Record<Language, string>> = {
  "nav.home": { en: "Home", fr: "Accueil", ar: "الرئيسية" },
  "nav.howItWorks": { en: "How It Works", fr: "Comment ça marche", ar: "كيف تعمل الخدمة" },
  "nav.fleet": { en: "Our Fleet", fr: "Nos véhicules", ar: "أسطولنا" },
  "nav.whyUs": { en: "Why Choose Us", fr: "Pourquoi nous choisir", ar: "لماذا تختارنا" },
  "nav.testimonials": { en: "Testimonials", fr: "Témoignages", ar: "آراء العملاء" },
  "nav.admin": { en: "Admin Dashboard", fr: "Tableau de bord", ar: "لوحة الإدارة" },
  "nav.reviews": { en: "Reviews", fr: "Avis", ar: "التقييمات" },
  "nav.account": { en: "My Account", fr: "Mon compte", ar: "حسابي" },
  "nav.signIn": { en: "Sign In", fr: "Connexion", ar: "تسجيل الدخول" },
  "nav.signOut": { en: "Sign Out", fr: "Déconnexion", ar: "تسجيل الخروج" },
  "nav.signingOut": { en: "Signing Out...", fr: "Déconnexion...", ar: "جارٍ تسجيل الخروج..." },
  "nav.book": { en: "Book Now", fr: "Réserver", ar: "احجز الآن" },
  "language.label": { en: "Language", fr: "Langue", ar: "اللغة" },

  "booking.kicker": { en: "LET'S PLAN YOUR JOURNEY", fr: "PLANIFIONS VOTRE VOYAGE", ar: "لنخطط لرحلتك" },
  "booking.title": { en: "Book Your Rental", fr: "Réserver votre voiture", ar: "احجز سيارتك" },
  "booking.intro": { en: "Choose your pickup and return locations from JRIFGH's service network and select a vehicle from the current fleet.", fr: "Choisissez vos lieux de prise en charge et de retour parmi les points de service JRIFGH, puis sélectionnez un véhicule de notre flotte.", ar: "اختر موقعي استلام السيارة وإعادتها من شبكة خدمات JRIFGH، ثم اختر سيارة من أسطولنا الحالي." },
  "booking.load": { en: "Loading JRIFGH locations and vehicles...", fr: "Chargement des agences et des véhicules JRIFGH...", ar: "جارٍ تحميل مواقع وسيارات JRIFGH..." },
  "booking.step1": { en: "1. Your journey", fr: "1. Votre trajet", ar: "1. رحلتك" },
  "booking.step1help": { en: "Where and when would you like to collect and return the car?", fr: "Où et quand souhaitez-vous récupérer et rendre la voiture ?", ar: "أين ومتى ترغب في استلام السيارة وإعادتها؟" },
  "booking.pickup": { en: "Pick-up location", fr: "Lieu de prise en charge", ar: "موقع الاستلام" },
  "booking.pickupSelect": { en: "Select pick-up location", fr: "Choisissez le lieu de prise en charge", ar: "اختر موقع الاستلام" },
  "booking.return": { en: "Return location", fr: "Lieu de retour", ar: "موقع الإرجاع" },
  "booking.returnSelect": { en: "Select return location", fr: "Choisissez le lieu de retour", ar: "اختر موقع الإرجاع" },
  "booking.pickupDate": { en: "Pick-up date", fr: "Date de prise en charge", ar: "تاريخ الاستلام" },
  "booking.pickupTime": { en: "Pick-up time", fr: "Heure de prise en charge", ar: "وقت الاستلام" },
  "booking.returnDate": { en: "Return date", fr: "Date de retour", ar: "تاريخ الإرجاع" },
  "booking.returnTime": { en: "Return time", fr: "Heure de retour", ar: "وقت الإرجاع" },
  "booking.step2": { en: "2. Choose a vehicle", fr: "2. Choisissez un véhicule", ar: "2. اختر السيارة" },
  "booking.step2help": { en: "Vehicles are loaded from the live JRIFGH fleet and only available vehicles are shown.", fr: "Les véhicules proviennent de la flotte JRIFGH en temps réel. Seuls les véhicules disponibles sont affichés.", ar: "يتم تحميل السيارات من أسطول JRIFGH مباشرة، وتظهر السيارات المتاحة فقط." },
  "booking.vehicle": { en: "Preferred vehicle", fr: "Véhicule souhaité", ar: "السيارة المفضلة" },
  "booking.vehicleSelect": { en: "Select a vehicle", fr: "Choisissez un véhicule", ar: "اختر سيارة" },
  "booking.none": { en: "There are currently no available vehicles listed. Please check back later.", fr: "Aucun véhicule n’est actuellement disponible. Veuillez revenir plus tard.", ar: "لا توجد سيارات متاحة حالياً. يرجى العودة لاحقاً." },
  "booking.step3": { en: "3. Your contact details", fr: "3. Vos coordonnées", ar: "3. معلومات الاتصال" },
  "booking.step3help": { en: "We need these details to identify your request.", fr: "Nous avons besoin de ces informations pour identifier votre demande.", ar: "نحتاج إلى هذه المعلومات لتحديد طلبك." },
  "booking.fullName": { en: "Full name", fr: "Nom complet", ar: "الاسم الكامل" },
  "booking.fullNamePlaceholder": { en: "Your full name", fr: "Votre nom complet", ar: "اسمك الكامل" },
  "booking.email": { en: "Email address", fr: "Adresse e-mail", ar: "البريد الإلكتروني" },
  "booking.phone": { en: "Phone number", fr: "Numéro de téléphone", ar: "رقم الهاتف" },
  "booking.phonePlaceholder": { en: "Your phone number", fr: "Votre numéro de téléphone", ar: "رقم هاتفك" },
  "booking.extra": { en: "Additional information (optional)", fr: "Informations complémentaires (facultatif)", ar: "معلومات إضافية (اختياري)" },
  "booking.extraPlaceholder": { en: "Flight details, delivery requests, or questions...", fr: "Détails du vol, demandes de livraison ou questions...", ar: "تفاصيل الرحلة أو طلبات التوصيل أو الأسئلة..." },
  "booking.noticeTitle": { en: "Development step:", fr: "Étape de développement :", ar: "تنبيه بخصوص مرحلة التطوير:" },
  "booking.notice": { en: "Pickup locations, return locations, and vehicles now come from the JRIFGH database. Continuing saves a temporary review draft in this browser only; it does not create a reservation or take payment yet.", fr: "Les lieux de prise en charge, de retour et les véhicules proviennent maintenant de la base de données JRIFGH. Continuer enregistre uniquement un brouillon temporaire dans ce navigateur ; aucune réservation ni aucun paiement n’est encore créé.", ar: "تأتي مواقع الاستلام والإرجاع والسيارات الآن من قاعدة بيانات JRIFGH. عند المتابعة، يتم حفظ مسودة مؤقتة في هذا المتصفح فقط؛ ولا يتم إنشاء حجز أو تحصيل أي دفعة حالياً." },
  "booking.continue": { en: "Continue to Checkout", fr: "Continuer vers le paiement", ar: "المتابعة إلى إتمام الحجز" },

  "auth.welcome": { en: "WELCOME BACK", fr: "BON RETOUR", ar: "مرحباً بعودتك" },
  "auth.signInTitle": { en: "Sign In to Your Account", fr: "Connectez-vous à votre compte", ar: "تسجيل الدخول إلى حسابك" },
  "auth.signInIntro": { en: "Access your reservations and manage your JRIFGH account.", fr: "Consultez vos réservations et gérez votre compte JRIFGH.", ar: "اطلع على حجوزاتك وأدر حسابك لدى JRIFGH." },
  "auth.email": { en: "Email address", fr: "Adresse e-mail", ar: "البريد الإلكتروني" },
  "auth.password": { en: "Password", fr: "Mot de passe", ar: "كلمة المرور" },
  "auth.forgot": { en: "Forgot password?", fr: "Mot de passe oublié ?", ar: "هل نسيت كلمة المرور؟" },
  "auth.signingIn": { en: "Signing in...", fr: "Connexion...", ar: "جارٍ تسجيل الدخول..." },
  "auth.signIn": { en: "Sign In", fr: "Se connecter", ar: "تسجيل الدخول" },
  "auth.new": { en: "New to JRIFGH?", fr: "Nouveau chez JRIFGH ?", ar: "هل أنت جديد في JRIFGH؟" },
  "auth.create": { en: "Create an account", fr: "Créer un compte", ar: "إنشاء حساب" },
  "auth.join": { en: "JOIN JRIFGH", fr: "REJOIGNEZ JRIFGH", ar: "انضم إلى JRIFGH" },
  "auth.createTitle": { en: "Create Your Account", fr: "Créez votre compte", ar: "أنشئ حسابك" },
  "auth.createIntro": { en: "Create an account to manage your car rental reservations in one place.", fr: "Créez un compte pour gérer toutes vos réservations de location au même endroit.", ar: "أنشئ حساباً لإدارة حجوزات تأجير السيارات في مكان واحد." },
  "auth.firstName": { en: "First name", fr: "Prénom", ar: "الاسم الأول" },
  "auth.lastName": { en: "Last name", fr: "Nom", ar: "اسم العائلة" },
  "auth.phone": { en: "Phone number", fr: "Numéro de téléphone", ar: "رقم الهاتف" },
  "auth.confirmPassword": { en: "Confirm password", fr: "Confirmer le mot de passe", ar: "تأكيد كلمة المرور" },
  "auth.passwordHint": { en: "At least 12 characters", fr: "12 caractères minimum", ar: "12 حرفاً على الأقل" },
  "auth.passwordAgain": { en: "Enter your password again", fr: "Saisissez à nouveau votre mot de passe", ar: "أدخل كلمة المرور مرة أخرى" },
  "auth.creating": { en: "Creating account...", fr: "Création du compte...", ar: "جارٍ إنشاء الحساب..." },
  "auth.createButton": { en: "Create Account", fr: "Créer un compte", ar: "إنشاء حساب" },
  "auth.already": { en: "Already have an account?", fr: "Vous avez déjà un compte ?", ar: "هل لديك حساب بالفعل؟" },
  "auth.goSignIn": { en: "Go to sign in", fr: "Aller à la connexion", ar: "الانتقال إلى تسجيل الدخول" },
  "fleet.kicker": { en: "FIND THE RIGHT CAR FOR YOUR JOURNEY", fr: "TROUVEZ LA VOITURE IDÉALE POUR VOTRE VOYAGE", ar: "اعثر على السيارة المناسبة لرحلتك" },
  "fleet.title": { en: "Our Fleet", fr: "Notre flotte", ar: "أسطولنا" },
  "fleet.intro": { en: "Explore the vehicles in the JRIFGH fleet and choose the one that suits your trip.", fr: "Découvrez les véhicules de la flotte JRIFGH et choisissez celui qui convient à votre voyage.", ar: "اكتشف سيارات أسطول JRIFGH واختر السيارة المناسبة لرحلتك." },
  "fleet.loading": { en: "Loading our fleet...", fr: "Chargement de notre flotte...", ar: "جارٍ تحميل أسطولنا..." },
  "fleet.discoverKicker": { en: "READY TO HIT THE ROAD?", fr: "PRÊT À PRENDRE LA ROUTE ?", ar: "هل أنت مستعد للانطلاق؟" },
  "fleet.discoverTitle": { en: "Your Morocco journey starts with the right car.", fr: "Votre voyage au Maroc commence avec la bonne voiture.", ar: "رحلتك في المغرب تبدأ باختيار السيارة المناسبة." },
  "fleet.discoverText": { en: "Tell us your travel dates and preferred pick-up location. Our team can help you choose a vehicle.", fr: "Indiquez vos dates de voyage et votre lieu de prise en charge préféré. Notre équipe vous aidera à choisir un véhicule.", ar: "أخبرنا بمواعيد رحلتك وموقع الاستلام المفضل لديك. سيساعدك فريقنا في اختيار السيارة." },
  "fleet.plan": { en: "Plan Your Rental", fr: "Planifier votre location", ar: "خطط لاستئجار سيارتك" },
  "fleet.photoSoon": { en: "PHOTO COMING SOON", fr: "PHOTO À VENIR", ar: "الصورة قريباً" },
  "fleet.viewDetails": { en: "View Details", fr: "Voir les détails", ar: "عرض التفاصيل" },
  "fleet.perDay": { en: " / day", fr: " / jour", ar: " / اليوم" },
  "fleet.loadError": { en: "We couldn’t load the fleet right now. Please try again shortly.", fr: "Nous ne pouvons pas charger la flotte pour le moment. Veuillez réessayer bientôt.", ar: "تعذر تحميل الأسطول حالياً. يرجى المحاولة مرة أخرى لاحقاً." },
  "fleet.empty": { en: "Our vehicles are being added to the fleet. Please check back soon or contact us for assistance.", fr: "Nos véhicules sont en cours d’ajout à la flotte. Revenez bientôt ou contactez-nous pour obtenir de l’aide.", ar: "نعمل على إضافة السيارات إلى الأسطول. يرجى العودة قريباً أو التواصل معنا للمساعدة." },



  "footer.tagline": { en: "Reliable car rental for discovering Morocco at your own pace.", fr: "Une location de voiture fiable pour découvrir le Maroc à votre rythme.", ar: "تأجير سيارات موثوق لاكتشاف المغرب على راحتك." },
  "footer.about": { en: "About Us", fr: "À propos", ar: "من نحن" },
  "footer.faq": { en: "FAQ", fr: "FAQ", ar: "الأسئلة الشائعة" },
  "footer.terms": { en: "Terms and Conditions", fr: "Conditions générales", ar: "الشروط والأحكام" },
  "footer.privacy": { en: "Privacy Policy", fr: "Politique de confidentialité", ar: "سياسة الخصوصية" },
  "footer.cancellation": { en: "Cancellation and Refund Policy", fr: "Politique d’annulation et de remboursement", ar: "سياسة الإلغاء واسترداد الأموال" },
  "footer.cookies": { en: "Cookie Policy", fr: "Politique relative aux cookies", ar: "سياسة ملفات تعريف الارتباط" },
  "footer.rentalPolicies": { en: "Rental Requirements and Policies", fr: "Conditions et règles de location", ar: "متطلبات وسياسات التأجير" },
  "footer.contact": { en: "Contact Us", fr: "Contactez-nous", ar: "اتصل بنا" },
  "footer.copyright": { en: "© 2026 JRIFGH Car Rental. All rights reserved.", fr: "© 2026 JRIFGH Car Rental. Tous droits réservés.", ar: "© 2026 JRIFGH لتأجير السيارات. جميع الحقوق محفوظة." },
};

type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: string) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);
const STORAGE_KEY = "jrifgh-language";

function detectBrowserLanguage(): Language {
  const preferences = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const preference of preferences) {
    const normalized = preference.toLowerCase();
    if (normalized.startsWith("ar")) return "ar";
    if (normalized.startsWith("fr")) return "fr";
    if (normalized.startsWith("en")) return "en";
  }
  return "en";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");

  useEffect(() => {
    let preferred: Language;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      preferred = saved === "en" || saved === "fr" || saved === "ar"
        ? saved
        : detectBrowserLanguage();
    } catch {
      preferred = detectBrowserLanguage();
    }
    setLanguageState(preferred);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }, [language]);

  const setLanguage = (nextLanguage: Language) => {
    setLanguageState(nextLanguage);
    try {
      window.localStorage.setItem(STORAGE_KEY, nextLanguage);
    } catch {
      // The selected language still applies for this visit if storage is unavailable.
    }
  };

  const value = useMemo<LanguageContextValue>(() => ({
    language,
    setLanguage,
    t: (key: string) => translations[key]?.[language] ?? translations[key]?.en ?? key,
  }), [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used inside LanguageProvider");
  return context;
}
