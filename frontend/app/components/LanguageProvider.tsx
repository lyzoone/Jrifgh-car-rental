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
  "checkout.kicker": { en: "ONE STEP CLOSER TO YOUR JOURNEY", fr: "PLUS PRÈS DE VOTRE VOYAGE", ar: "خطوة واحدة تفصلك عن رحلتك" },
  "checkout.title": { en: "Review Your Reservation", fr: "Vérifiez votre réservation", ar: "راجع حجزك" },
  "checkout.intro": { en: "Check your details and the price calculated by JRIFGH before continuing. Requesting a quote does not create a reservation or take payment.", fr: "Vérifiez vos informations et le prix calculé par JRIFGH avant de continuer. Demander un devis ne crée pas de réservation et n’entraîne aucun paiement.", ar: "راجع بياناتك والسعر الذي حسبته JRIFGH قبل المتابعة. طلب عرض سعر لا ينشئ حجزاً ولا يستوجب الدفع." },
  "checkout.noBooking": { en: "No booking details found", fr: "Aucun détail de réservation trouvé", ar: "لم يتم العثور على تفاصيل الحجز" },
  "checkout.noBookingText": { en: "Please complete the Booking page first. Your booking details will appear here after you continue to checkout.", fr: "Veuillez d’abord remplir la page de réservation. Vos informations apparaîtront ici après avoir continué vers le paiement.", ar: "يرجى إكمال صفحة الحجز أولاً. ستظهر تفاصيل حجزك هنا بعد المتابعة إلى الدفع." },
  "checkout.goBooking": { en: "Go to Booking", fr: "Aller à la réservation", ar: "العودة إلى الحجز" },
  "checkout.resDetails": { en: "1. Reservation details", fr: "1. Détails de la réservation", ar: "1. تفاصيل الحجز" },
  "checkout.vehicle": { en: "SELECTED VEHICLE", fr: "VÉHICULE SÉLECTIONNÉ", ar: "السيارة المختارة" },
  "checkout.pickup": { en: "Pick-up location", fr: "Lieu de prise en charge", ar: "موقع الاستلام" },
  "checkout.return": { en: "Return location", fr: "Lieu de retour", ar: "موقع الإرجاع" },
  "checkout.pickupDate": { en: "Pick-up date & time", fr: "Date et heure de prise en charge", ar: "تاريخ ووقت الاستلام" },
  "checkout.returnDate": { en: "Return date & time", fr: "Date et heure de retour", ar: "تاريخ ووقت الإرجاع" },
  "checkout.additional": { en: "Additional information", fr: "Informations complémentaires", ar: "معلومات إضافية" },
  "checkout.edit": { en: "← Edit booking details", fr: "← Modifier les détails", ar: "← تعديل تفاصيل الحجز" },
  "checkout.customer": { en: "2. Customer information", fr: "2. Informations client", ar: "2. معلومات العميل" },
  "checkout.fullName": { en: "Full name", fr: "Nom complet", ar: "الاسم الكامل" },
  "checkout.email": { en: "Email address", fr: "Adresse e-mail", ar: "البريد الإلكتروني" },
  "checkout.phone": { en: "Phone number", fr: "Numéro de téléphone", ar: "رقم الهاتف" },
  "checkout.payment": { en: "3. Payment", fr: "3. Paiement", ar: "3. الدفع" },
  "checkout.paymentIntro": { en: "Submit your reservation and continue directly to its secure payment page. You can book as a guest or while signed in.", fr: "Envoyez votre réservation et accédez directement à sa page de paiement sécurisée. Vous pouvez réserver en tant qu’invité ou connecté.", ar: "أرسل حجزك وانتقل مباشرة إلى صفحة الدفع الآمنة. يمكنك الحجز كضيف أو بعد تسجيل الدخول." },
  "checkout.secure": { en: "Secure payment step follows reservation", fr: "Le paiement sécurisé suit la réservation", ar: "تتم خطوة الدفع الآمن بعد الحجز" },
  "checkout.pending": { en: "Your reservation is saved as Pending. You will be taken straight to the payment page to complete checkout.", fr: "Votre réservation est enregistrée en attente. Vous serez redirigé vers la page de paiement pour terminer.", ar: "سيتم حفظ حجزك بحالة قيد الانتظار. ستنتقل مباشرة إلى صفحة الدفع لإكمال العملية." },
  "checkout.summary": { en: "Price summary", fr: "Récapitulatif du prix", ar: "ملخص السعر" },
  "checkout.calculating": { en: "Calculating your quote using JRIFGH pricing...", fr: "Calcul de votre devis selon les tarifs JRIFGH...", ar: "جارٍ حساب عرض السعر وفق أسعار JRIFGH..." },
  "checkout.daily": { en: "Daily vehicle rate", fr: "Tarif journalier du véhicule", ar: "السعر اليومي للسيارة" },
  "checkout.duration": { en: "Rental duration", fr: "Durée de location", ar: "مدة الإيجار" },
  "checkout.base": { en: "Base rental", fr: "Prix de base", ar: "السعر الأساسي" },
  "checkout.discounts": { en: "Discounts", fr: "Remises", ar: "الخصومات" },
  "checkout.charges": { en: "Additional charges", fr: "Frais supplémentaires", ar: "رسوم إضافية" },
  "checkout.taxes": { en: "Taxes", fr: "Taxes", ar: "الضرائب" },
  "checkout.total": { en: "Estimated total", fr: "Total estimé", ar: "الإجمالي التقديري" },
  "checkout.notAvailable": { en: "Not available", fr: "Indisponible", ar: "غير متاح" },

  "checkout.received": { en: "Reservation request received", fr: "Demande de réservation reçue", ar: "تم استلام طلب الحجز" },
  "checkout.secureFooter": { en: "Your reservation is saved first, then you continue directly to its secure payment page.", fr: "Votre réservation est d’abord enregistrée, puis vous accédez directement à sa page de paiement sécurisée.", ar: "يتم حفظ حجزك أولاً، ثم تنتقل مباشرة إلى صفحة الدفع الآمنة." },
  "checkout.unavailable": { en: "Unavailable", fr: "Indisponible", ar: "غير متاح" },
  "vehicle.loading": { en: "Loading details...", fr: "Chargement des détails...", ar: "جارٍ تحميل التفاصيل..." },
  "vehicle.errorTitle": { en: "Vehicle details unavailable", fr: "Détails du véhicule indisponibles", ar: "تفاصيل السيارة غير متاحة" },
  "vehicle.errorText": { en: "We couldn’t load this vehicle right now. Please try again shortly.", fr: "Nous ne pouvons pas charger ce véhicule pour le moment. Veuillez réessayer bientôt.", ar: "تعذر تحميل هذه السيارة حالياً. يرجى المحاولة مرة أخرى لاحقاً." },
  "vehicle.notFound": { en: "Vehicle not found", fr: "Véhicule introuvable", ar: "لم يتم العثور على السيارة" },
  "vehicle.notFoundText": { en: "This vehicle could not be found in our fleet.", fr: "Ce véhicule est introuvable dans notre flotte.", ar: "لم يتم العثور على هذه السيارة ضمن أسطولنا." },
  "vehicle.back": { en: "← Back to Our Fleet", fr: "← Retour à notre flotte", ar: "← العودة إلى أسطولنا" },
  "vehicle.details": { en: "Vehicle details", fr: "Détails du véhicule", ar: "تفاصيل السيارة" },
  "vehicle.year": { en: "Year", fr: "Année", ar: "سنة الصنع" },
  "vehicle.transmission": { en: "Transmission", fr: "Transmission", ar: "ناقل الحركة" },
  "vehicle.fuel": { en: "Fuel", fr: "Carburant", ar: "الوقود" },
  "vehicle.seats": { en: "Seats", fr: "Places", ar: "المقاعد" },
  "vehicle.luggage": { en: "Luggage capacity", fr: "Capacité des bagages", ar: "سعة الأمتعة" },
  "vehicle.availability": { en: "Availability", fr: "Disponibilité", ar: "التوفر" },
  "vehicle.book": { en: "Book This Car", fr: "Réserver cette voiture", ar: "احجز هذه السيارة" },
  "vehicle.perDay": { en: " / day", fr: " / jour", ar: " / اليوم" },

  "checkout.notProvided": { en: "Not provided", fr: "Non renseigné", ar: "غير مقدم" },
  "checkout.submit": { en: "Submit Reservation", fr: "Envoyer la réservation", ar: "إرسال الحجز" },
  "checkout.submitting": { en: "Submitting...", fr: "Envoi en cours...", ar: "جارٍ الإرسال..." },
  "checkout.quoteError": { en: "The booking could not be priced. Please review your dates and selections.", fr: "Le prix de la réservation n’a pas pu être calculé. Vérifiez vos dates et vos choix.", ar: "تعذر حساب سعر الحجز. يرجى مراجعة التواريخ والاختيارات." },
  "checkout.accountError": { en: "We could not verify your account. Please refresh the page and try again.", fr: "Impossible de vérifier votre compte. Actualisez la page et réessayez.", ar: "تعذر التحقق من حسابك. يرجى تحديث الصفحة والمحاولة مجدداً." },
  "checkout.submitError": { en: "Your reservation could not be submitted. Please review your details and try again.", fr: "Votre réservation n’a pas pu être envoyée. Vérifiez vos informations et réessayez.", ar: "تعذر إرسال حجزك. يرجى مراجعة بياناتك والمحاولة مجدداً." },
  "forgot.kicker": { en: "ACCOUNT RECOVERY", fr: "RÉCUPÉRATION DU COMPTE", ar: "استعادة الحساب" },
  "forgot.title": { en: "Forgot Your Password?", fr: "Mot de passe oublié ?", ar: "هل نسيت كلمة المرور؟" },
  "forgot.intro": { en: "Enter your email address and we’ll send you a password reset link.", fr: "Saisissez votre adresse e-mail et nous vous enverrons un lien de réinitialisation.", ar: "أدخل بريدك الإلكتروني وسنرسل إليك رابط إعادة تعيين كلمة المرور." },
  "forgot.email": { en: "Email address", fr: "Adresse e-mail", ar: "البريد الإلكتروني" },
  "forgot.sending": { en: "Sending...", fr: "Envoi...", ar: "جارٍ الإرسال..." },
  "forgot.send": { en: "Send Reset Link", fr: "Envoyer le lien", ar: "إرسال رابط إعادة التعيين" },
  "forgot.back": { en: "Back to Sign In", fr: "Retour à la connexion", ar: "العودة إلى تسجيل الدخول" },
  "forgot.sent": { en: "If an account exists for that email, a password reset link has been sent.", fr: "Si un compte existe pour cette adresse, un lien de réinitialisation a été envoyé.", ar: "إذا كان هناك حساب مرتبط بهذا البريد، فقد تم إرسال رابط إعادة تعيين كلمة المرور." },
  "forgot.error": { en: "Unable to process your request. Please try again.", fr: "Impossible de traiter votre demande. Veuillez réessayer.", ar: "تعذرت معالجة طلبك. يرجى المحاولة مرة أخرى." },
  "reset.kicker": { en: "ACCOUNT SECURITY", fr: "SÉCURITÉ DU COMPTE", ar: "أمان الحساب" },
  "reset.title": { en: "Reset Your Password", fr: "Réinitialiser votre mot de passe", ar: "إعادة تعيين كلمة المرور" },
  "reset.intro": { en: "Choose a new password for your JRIFGH account.", fr: "Choisissez un nouveau mot de passe pour votre compte JRIFGH.", ar: "اختر كلمة مرور جديدة لحسابك لدى JRIFGH." },
  "reset.new": { en: "New password", fr: "Nouveau mot de passe", ar: "كلمة المرور الجديدة" },
  "reset.confirm": { en: "Confirm new password", fr: "Confirmer le nouveau mot de passe", ar: "تأكيد كلمة المرور الجديدة" },
  "reset.hint": { en: "At least 12 characters", fr: "12 caractères minimum", ar: "12 حرفاً على الأقل" },
  "reset.again": { en: "Enter your new password again", fr: "Saisissez à nouveau votre mot de passe", ar: "أدخل كلمة المرور الجديدة مرة أخرى" },
  "reset.updating": { en: "Updating password...", fr: "Mise à jour du mot de passe...", ar: "جارٍ تحديث كلمة المرور..." },
  "reset.button": { en: "Reset Password", fr: "Réinitialiser", ar: "إعادة تعيين كلمة المرور" },
  "reset.success": { en: "Password updated successfully", fr: "Mot de passe mis à jour avec succès", ar: "تم تحديث كلمة المرور بنجاح" },
  "reset.successText": { en: "Your password has been changed. You can now sign in with your new password.", fr: "Votre mot de passe a été modifié. Vous pouvez maintenant vous connecter.", ar: "تم تغيير كلمة المرور. يمكنك الآن تسجيل الدخول باستخدام كلمة المرور الجديدة." },
  "reset.goSignIn": { en: "Go to Sign In", fr: "Se connecter", ar: "الانتقال إلى تسجيل الدخول" },
  "reset.missing": { en: "Your reset link is missing its token. Request a new one.", fr: "Le lien de réinitialisation ne contient pas de jeton. Demandez-en un nouveau.", ar: "رابط إعادة التعيين لا يحتوي على رمز. اطلب رابطاً جديداً." },
  "reset.short": { en: "Your password must contain at least 12 characters.", fr: "Votre mot de passe doit contenir au moins 12 caractères.", ar: "يجب ألا تقل كلمة المرور عن 12 حرفاً." },
  "reset.mismatch": { en: "The passwords do not match.", fr: "Les mots de passe ne correspondent pas.", ar: "كلمتا المرور غير متطابقتين." },
  "reset.error": { en: "Unable to reset your password.", fr: "Impossible de réinitialiser votre mot de passe.", ar: "تعذرت إعادة تعيين كلمة المرور." },



  "home.bookNow": { en: "Book Now", fr: "Réserver", ar: "احجز الآن" },
  "home.seeCars": { en: "See All Cars", fr: "Voir tous les véhicules", ar: "عرض جميع السيارات" },
  "home.bookingPickup": { en: "PICK-UP LOCATION", fr: "LIEU DE PRISE EN CHARGE", ar: "موقع الاستلام" },
  "home.bookingDate": { en: "PICK-UP DATE", fr: "DATE DE PRISE EN CHARGE", ar: "تاريخ الاستلام" },
  "home.time": { en: "TIME", fr: "HEURE", ar: "الوقت" },
  "home.drop": { en: "DROP-OFF LOCATION", fr: "LIEU DE RETOUR", ar: "موقع الإرجاع" },
  "home.returnDate": { en: "RETURN DATE", fr: "DATE DE RETOUR", ar: "تاريخ الإرجاع" },
  "home.search": { en: "SEARCH", fr: "RECHERCHER", ar: "بحث" },
  "home.whyKicker": { en: "THE JRIFGH DIFFERENCE", fr: "LA DIFFÉRENCE JRIFGH", ar: "ما يميز JRIFGH" },
  "home.whyTitle": { en: "Why Choose Us?", fr: "Pourquoi nous choisir ?", ar: "لماذا تختارنا؟" },
  "home.whyIntro": { en: "We take care of the details so you can focus on enjoying the journey.", fr: "Nous nous occupons des détails pour que vous puissiez profiter pleinement du voyage.", ar: "نهتم بالتفاصيل لتتمكن من الاستمتاع برحلتك." },
  "home.benefit1": { en: "Unbeatable pricing", fr: "Des tarifs imbattables", ar: "أسعار منافسة" },
  "home.benefit1Text": { en: "Clear, competitive rates with no surprises.", fr: "Des tarifs clairs et compétitifs, sans surprise.", ar: "أسعار واضحة وتنافسية دون مفاجآت." },
  "home.benefit2": { en: "Friendly local support", fr: "Une équipe locale à votre écoute", ar: "دعم محلي ودود" },
  "home.benefit2Text": { en: "Our team is here before, during and after your rental.", fr: "Notre équipe vous accompagne avant, pendant et après votre location.", ar: "فريقنا معك قبل الإيجار وأثناءه وبعده." },
  "home.benefit3": { en: "Flexible pick-up", fr: "Prise en charge flexible", ar: "استلام مرن" },
  "home.benefit3Text": { en: "Choose airport delivery or collect from our office.", fr: "Choisissez la livraison à l’aéroport ou le retrait à notre agence.", ar: "اختر التوصيل إلى المطار أو الاستلام من مكتبنا." },
  "home.ready": { en: "READY FOR THE ROAD", fr: "PRÊT À PRENDRE LA ROUTE", ar: "جاهز للطريق" },
  "home.fleetKicker": { en: "FIND YOUR PERFECT RIDE", fr: "TROUVEZ LA VOITURE IDÉALE", ar: "اعثر على سيارتك المثالية" },
  "home.fleetTitle": { en: "Our Exclusive Collection", fr: "Notre collection exclusive", ar: "مجموعتنا المميزة" },
  "home.fleetIntro": { en: "Choose a car that fits your plans, your comfort and your budget.", fr: "Choisissez une voiture adaptée à vos projets, à votre confort et à votre budget.", ar: "اختر سيارة تناسب خططك وراحتك وميزانيتك." },
  "home.loadingVehicles": { en: "Loading our vehicles...", fr: "Chargement de nos véhicules...", ar: "جارٍ تحميل سياراتنا..." },
  "home.loadError": { en: "We couldn’t load our vehicles right now. Please try again shortly.", fr: "Nous ne pouvons pas charger nos véhicules pour le moment. Veuillez réessayer bientôt.", ar: "تعذر تحميل سياراتنا حالياً. يرجى المحاولة مرة أخرى لاحقاً." },
  "home.empty": { en: "Our vehicles are being added to the fleet. Please check back soon.", fr: "Nos véhicules sont en cours d’ajout à la flotte. Revenez bientôt.", ar: "نعمل على إضافة السيارات إلى الأسطول. يرجى العودة قريباً." },
  "home.photo": { en: "PHOTO COMING SOON", fr: "PHOTO À VENIR", ar: "الصورة قريباً" },
  "home.viewDetails": { en: "View Details", fr: "Voir les détails", ar: "عرض التفاصيل" },
  "home.viewAll": { en: "View All Vehicles", fr: "Voir tous les véhicules", ar: "عرض جميع السيارات" },
  "home.perDay": { en: " / day", fr: " / jour", ar: " / اليوم" },
  "home.reviewLoading": { en: "Loading customer reviews...", fr: "Chargement des avis clients...", ar: "جارٍ تحميل آراء العملاء..." },
  "home.reviewKicker": { en: "CUSTOMER STORIES", fr: "TÉMOIGNAGES CLIENTS", ar: "قصص العملاء" },
  "home.reviewTitle": { en: "What Our Happy Customers Say", fr: "Ce que disent nos clients satisfaits", ar: "آراء عملائنا السعداء" },
  "home.reviewIntro": { en: "Good service makes every journey better.", fr: "Un bon service rend chaque voyage meilleur.", ar: "الخدمة الجيدة تجعل كل رحلة أفضل." },
  "home.discoverKicker": { en: "MADE FOR DISCOVERY", fr: "FAIT POUR LA DÉCOUVERTE", ar: "صُممت للاكتشاف" },
  "home.discoverTitle": { en: "Discover Morocco. Make it yours.", fr: "Découvrez le Maroc. Vivez-le à votre façon.", ar: "اكتشف المغرب. عش التجربة بطريقتك." },
  "home.discoverText": { en: "From the Atlantic coast to the Atlas Mountains, take the scenic route and make every mile memorable.", fr: "De la côte atlantique aux montagnes de l’Atlas, choisissez les plus belles routes et rendez chaque kilomètre inoubliable.", ar: "من ساحل المحيط الأطلسي إلى جبال الأطلس، اختر الطريق الأجمل واجعل كل كيلومتر ذكرى لا تُنسى." },
  "home.start": { en: "Start Your Journey", fr: "Commencez votre voyage", ar: "ابدأ رحلتك" },
  "home.fleetError": { en: "We couldn’t load our vehicles right now. Please try again shortly.", fr: "Nous ne pouvons pas charger nos véhicules pour le moment. Veuillez réessayer bientôt.", ar: "تعذر تحميل سياراتنا حالياً. يرجى المحاولة مرة أخرى لاحقاً." },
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
