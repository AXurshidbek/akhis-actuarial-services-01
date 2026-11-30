import type { Lang } from "@/lib/i18n/translations";
import shamsuddinovImg from "@/assets/Shamsuddinov_Bahodir_Raximovich.jpg";
import kalininImg from "@/assets/Kalinin_Nikolay_Nikolaevich.png";
import lelchukImg from "@/assets/Lelchuk_Aleksandr_Lvovich.png";

/** Localized content for a single team member. Source of truth: /team.md */
export interface TeamMemberContent {
  name: string;
  /** Short credentials / position line, when provided in team.md. */
  headline?: string;
  bio: string;
}

export interface TeamMember {
  id: string;
  photo: string;
  content: Record<Lang, TeamMemberContent>;
}

export const TEAM: TeamMember[] = [
  {
    id: "shamsuddinov",
    photo: shamsuddinovImg,
    content: {
      uz: {
        name: "Shamsuddinov Bahodir Raximovich",
        headline:
          "Iqtisod fanlari doktori, fizika-matematika fanlari nomzodi, Actuary Service MChJ bosh direktori, O'zbekiston Aktuarilar Jamiyati bosh direktori, sertifikatlangan aktuariy.",
        bio: "Bahodir Shamsuddinov Lomonosov nomidagi Moskva Davlat universiteti va Aktuarlar instituti (Buyuk Britaniya) tomonidan tashkil etilgan qo'shma aktuar fanlari dasturi bitiruvchisi (1994-1997). U Oksford Aktuarlar institutida amaliyot o'tagan (2026). O'zbekiston Respublikasi, Rossiya, Fransiya, Germaniya, AQSh va Indoneziya ilmiy jurnallarida chop etilgan 40 dan ortiq maqolalar muallifi. Sug’urta, risklarni boshqarish va aktuar hisoblar muammolariga bag’ishlab o’tkazilgan qator xalqaro ilmiy-amaliy konferensiyalar va forumlar ishtirokchisi (O'zbekiston (1997-2026), Rossiya (1993, 2002, 2008, 2009, 2019, 2022, 2023, 2024, 2025, 2026), Belarus (1995, 2024), Latviya (2000), Vengriya (2000), Portugaliya (2001), Litva (2002), Germaniya (2003, 2018), Xorvatiya (2004), Buyuk Britaniya (2005, 2006), Fransiya (2006), Janubiy Afrika (2010), Qozog'iston (2010), Armaniston (2013), AQSh (2014), Ozarbayjon (2015), Gruziya (2019)). Hozirda Rossiya Federatsiyasi hukumati qoshidagi Moliya universiteti va Mirzo Ulug'bek nomidagi O'zbekiston Milliy universitetida taklif etilgan professor sifatida aktuar nazariyasi bo'yicha ma'ruzalar o'qiydi. Sertifikatlangan aktuar sifatida O'zbekiston Respublikasidagi sug'urta tashkilotlariga moliyaviy hisobotlarning xalqaro standartlari IFRS 4 va IFRS 17, neft-gaz sohasi tashkilotlariga esa IAS 19 standarti bo’yicha aktuar xizmatlari ko'rsatib kelmoqda.",
      },
      ru: {
        name: "Шамсуддинов Баходир Рахимович",
        headline:
          "Д.э.н., к.ф.-м.н., генеральный директор ООО “Actuary Service”, генеральный директор Общества Актуариев Узбекистана, сертифицированный актуарий.",
        bio: "Баходир Шамсуддинов – выпускник совместной программы по актуарной науке, организованной Московским университетом имени М.В.Ломоносова и Институтом актуариев Великобритании (1994-1997 гг.). Проходил стажировку в Институте актуариев Оксфорда (2026 г.). Автор более 40 статей опубликованных в научных журналах Республики Узбекистан, России, Франции, Германии, США и Индонезии. Участник ряда международных научно-практических конференций и форумов (Узбекистан, Россия (1993, 2002, 2008, 2009, 2019, 2022, 2023, 2024, 2025, 2026), Беларусь (1995, 2024), Латвия (2000), Венгрия (2000), Португалия (2001), Литва (2002), Германия (2003, 2018), Хорватия (2004), Великобритания (2005, 2006), Франция (2006), ЮАР (2010), Казахстан (2010), Армения (2013), США (2014), Азербайджан (2015), Грузия (2019)). В настоящее время в качестве приглашенного профессора читает лекции по актуарной мсатематике в Финансовом университете при Правительстве Российской Федерации и Национальном университете Узбекистана имени Мирзо Улугбека. В качестве сертифицированного актуария оказывает актуарные услуги страховым организациям (по стандартам МСФО 4 и МСФО 17) и компаниям нефтегазовой отрасли (МСФО 19) Республики Узбекистан.",
      },
      en: {
        name: "Bakhodir Shamsuddinov",
        headline:
          "DSc (Economics), PhD (Physics and Mathematics), Chief Executive Officer of Actuary Service LLC, Executive Director of the Society of Actuaries of Uzbekistan, Certified Actuary.",
        bio: "Bakhodir Shamsuddinov is a graduate of the joint actuarial science programme run by Lomonosov Moscow State University and the Institute of Actuaries (UK) (1994–1997). He completed an internship at the Institute of Actuaries in Oxford (2026). He is the author of more than 40 articles published in academic journals in Uzbekistan, Russia, France, Germany, the USA and Indonesia. He has participated in a number of international research and practice conferences and forums in Uzbekistan, Russia (1993, 2002, 2008, 2009, 2019, 2022, 2023, 2024, 2025, 2026), Belarus (1995, 2024), Latvia (2000), Hungary (2000), Portugal (2001), Lithuania (2002), Germany (2003, 2018), Croatia (2004), the United Kingdom (2005, 2006), France (2006), South Africa (2010), Kazakhstan (2010), Armenia (2013), the USA (2014), Azerbaijan (2015) and Georgia (2019). Currently lectures in actuarial mathematics as a visiting professor at the Financial University under the Government of the Russian Federation and the National University of Uzbekistan named after Mirzo Ulugbek. As a certified actuary, he provides actuarial services to insurance companies (under IFRS 4 and IFRS 17) and to oil and gas companies (under IAS 19) in the Republic of Uzbekistan.",
      },
    },
  },
  {
    id: "kalinin",
    photo: kalininImg,
    content: {
      uz: {
        name: "Kalinin Nikolay Nikolaevich",
        bio: "Lomonosov nomidagi Moskva universitetining amaliy matematika fakulteti (1994-1999), Oliy iqtisodiyot maktabi (2001-2004), Buyuk Britaniya aktuariylari instituti (2007-2010) bitiruvchisi. Rossiya Federatsiyasi Aktuariylar Gildiyasida IFRS 17 standarti bo'yicha ishchi guruh rahbari (2025). Rossiya Federatsiyasining CARDIF (BNP Paribas Group, 2010-2019), Sberbank Life Insurance (2019-2020) kabi yirik sug’urta tashkilotlarida Risklar bo'yicha direktor lavozimida faoliyat ko’rsatgan. ROSGOSSTRAX, SOGAZ (Rossiya), HALYK (Qozog'iston), Xalq sugurta, My-Insurance (O'zbekiston) kabi sug'urta tashkilotlarida IFRS 17 stansdartini joriy etish loyihalari aktiv ishtirokchisi. Butunrossiya sug'urtachilar ittifoqi (ВСС) va Yevropa sug'urta uyushmasi bilan hamkorlikda tuzilgan Unit-linked bo'yicha ishchi guruh rahbari (2005-2008). Amerika Savdo-sanoat palatasi tomonidan tashkil etilgan MBA Case tanlovi g'olibi.",
      },
      ru: {
        name: "Калинин Николай Николаевич",
        bio: "Выпускник факультета прикладной математики Московского университета имени М.В.Ломоносова (1994-1999 г.) и Высшей Школы экономики (2001 - 2004 г.). Имеет диплом Института актуариев Великобритании (2007-2010 гг.). Руководитель рабочей группы по рекомендациям МСФО 17 в Гильдии актуариев РФ (2025). В качестве директора по рискам работал в таких крупных компаниях Российской Федерации как, СК КАРДИФ (BNP Paribas Group, 2010-2019), СК СК Сбербанк Страхование Жизни (2019-2020). Руководил проектами по внедрению МСФО 17 в таких страховых компаниях, как Росгосстрах, СОГАЗ (Россия), HALYK(Казахстан), “Xalq sugurta”, “My-Insurance” (Узбекистан). Руководитель рабочей группы по Unit-linked, созданной Всероссийским союзом страховщиков совместно с Европейской страховой ассоциацией (2005-2008). Победитель Конкурса “МBA Case Competition”, организованного Американской Торгово-промышленной палатой.",
      },
      en: {
        name: "Nikolay Nikolaevich Kalinin",
        bio: "Graduate of the Faculty of Applied Mathematics of Lomonosov Moscow State University (1994–1999) and the Higher School of Economics (2001–2004). Holds a diploma of the Institute of Actuaries (UK) (2007–2010). Head of the IFRS 17 Guidance Working Group at the Russian Guild of Actuaries (2025). Has served as Chief Risk Officer at major Russian insurers, including BNP Paribas CARDIF Insurance (BNP Paribas Group, 2010–2019), AIG Life Insurance (AIG Group, 1999-2008), Ingosstrakh Life Insurance (2008-2010), Sberbank Life Insurance (2019–2020). Has led IFRS 17 implementation projects at major insurance companies including Rosgosstrakh (Russia), SOGAZ (Russia), Halyk (Kazakhstanh), Xalq Sug‘urta and My-Insurance (Uzbekistan), Baloise (Switzerland). Performed as a head of the Unit-Linked Working Group established by the All-Russian Insurance Association jointly with the European Insurance and Reinsurance Association (2005–2008). Winner of the MBA Case Competition organized by the American Chamber of Commerce.",
      },
    },
  },
  {
    id: "lelchuk",
    photo: lelchukImg,
    content: {
      uz: {
        name: "Lelchuk Aleksandr Lvovich",
        bio: "Moskva avtomobil va yo'l qurilishi instituti(1977), Kalinin davlat universitetini (1983) va Buyuk Britaniya aktuarlari instituti va fakultetini (1997) bitiruvchisi. Texnika fanlari nomzodi (1987). Rossiya Federatsiyasining mas'ul (ответственный) aktuari. Rossiya aktuarlari gildiyasi boshqaruvi a'zosi va Rossiya Federatsiyasi Markaziy banki qoshidagi aktuar faoliyati bo'yicha kengash a'zosi. Rossiyaning \"Harbiy sug'urta kompaniyasi\" (1994-1997), AIG-Rossiya, Renessance-Insurance (1997-1998), Sogaz-Life (2004-2006) kabi yirik sug'urta kompaniyalarida aktuar sifatida ish tajribasiga ega. Sberbank Life Insurance, Alfa Life Insurance, Renaissance Life Insurance, Swiss Re, AIG, Ingosstrax va boshqa sug’urta tashkilatlarida maslahatchi sifatida faoliyat yurg’izgan. Rosseti, Shchekin azot, Sibcement va boshqa yirik Rossiya korxonalariga MHXS (IAS) 19 standartiga muvofiq aktuar xizmatlarini ko'rsatgan. U Rossiya sug'urta va pensiya qonunchiligini takomillashtirish va Rossiya pensiya tizimi uchun simulyatsiya modelini ishlab chiqishda faol ishtirok etgan. U Federal aktuar standartlarini ishlab chiqishda ishtirok etgan. Aleksandr Lelchuk aktuar fani bo'yicha bir nechta darsliklar va o’quv qo'llanmalari muallifidir.",
      },
      ru: {
        name: "Лельчук Александр Львович",
        bio: "Выпускник Московского автомобильно-дорожного иститута (1977 г.) и Калининского государственного университета (1983). Имеет диплом Института и Факультета актуариев Великобритании (1997 г.). Кандидат технических наук (1987 г.). Ответственный актуарий Российской Федерации. Член Правления Гильдии актуариев России и член Совета по актуарной деятельности при ЦБ РФ. Имеет опыт работы в качестве актуария в таких страховых компаниях России, как Военно-страховая компания (1994-1997 гг.), AIG-Россия, Ренессанс-страхование (1997-1998 гг.), Согаз-жизнь (2004-2006). В настоящее время – независимый актуарный консультант. Клиентами в разные годы являлись Сбербанк страхование жизни, Альфа страхование жизни, Ренессанс страхование жизни, Swiss Re, AIG, Ингосстрах и др. Оказывал актуарные услуги в соответствии с МСФО 19 в таких крупных предприятиях Российской Федерации, как ПАО Россети, Щекиноазот, Сибцемент и др. Принимал активное участие в мероприятиях по совершенствованию страхового и пенсионного законодательства РФ и в разработка имитационной модели пенсионной системы России. Участвовал в подготовке Федеральных стандартов актуарной деятельности. Автор ряда базовых учебников и учебников пособий по актуарной науке.",
      },
      en: {
        name: "Alexander Lvovich Lelchuk",
        bio: "Graduate of the Moscow Automobile and Road Institute (1977) and Kalinin State University (1983). Holds a diploma of the Institute and Faculty of Actuaries (UK) (1997). PhD in Engineering (Candidate of Technical Sciences, 1987). Appointed Actuary of the Russian Federation. Member of the Board of the Russian Guild of Actuaries and member of the Council on Actuarial Activity under the Bank of Russia. Worked as an actuary at Russian insurance companies including Military Insurance Company (1994–1997), AIG Russia, Renaissance Insurance (1997–1998) and SOGAZ-Life (2004–2006). Currently performs an independent actuarial consultant. For the past years his clients pool includes Sberbank Life Insurance, Alfa Life Insurance, Renaissance Life, Swiss Re, AIG, Ingosstrakh and others. Has provided actuarial services under IAS 19 to major Russian companies such as Rosseti PJSC, Shchekinoazot, Sibcement and others. Took an active part in initiatives to improve Russian insurance and pension legislation and in developing a simulation model of the Russian pension system. Contributed to the drafting of the Federal Standards of Actuarial Activity. Author of a number of core textbooks and study guides on actuarial science.",
      },
    },
  },
];
