import uzbekinvestLogo from "@/assets/clients/uzbekinvest.png";
import xalqSugurtaLogo from "@/assets/clients/xalq-sugurta.png";
import myInsuranceLogo from "@/assets/clients/my-incurance.png";
import alskomLogo from "@/assets/clients/alskom.png";
import uzbekneftegazLogo from "@/assets/clients/usbekneftegaz.png";
import uztransgazLogo from "@/assets/clients/uztransgaz.png";
import shurtanLogo from "@/assets/clients/Shurtan-GKM.png";
import bukharaRefineryLogo from "@/assets/clients/Buxoro-NQIZ.png";
import agmkLogo from "@/assets/clients/AGMK.png";
import uztelecomLogo from "@/assets/clients/uztelecom.png";

export interface Client {
  id: string;
  /** Official company name, kept in its original form for all languages. */
  name: string;
  logo: string;
}

export const CLIENTS: Client[] = [
  { id: "uzbekinvest", name: "АО КЭИС «Узбекинвест»", logo: uzbekinvestLogo },
  { id: "xalq-sugurta", name: "АО «XALQ SUG‘URTA»", logo: xalqSugurtaLogo },
  { id: "my-insurance", name: "АО «My-Insurance»", logo: myInsuranceLogo },
  { id: "alskom", name: "АО «ALSKOM SUG‘URTA KOMPANIYASI»", logo: alskomLogo },
  { id: "uzbekneftegaz", name: "АО «Узбекнефтегаз»", logo: uzbekneftegazLogo },
  { id: "uztransgaz", name: "АО «Узтрансгаз»", logo: uztransgazLogo },
  { id: "shurtan-gcc", name: "ООО «Шуртанский газо-химический комплекс»", logo: shurtanLogo },
  {
    id: "bukhara-refinery",
    name: "АО «Бухарский нефтеперерабатывающий завод»",
    logo: bukharaRefineryLogo,
  },
  { id: "agmk", name: "АО «Алмалыкский горно-металлургический комбинат»", logo: agmkLogo },
  { id: "uztelecom", name: "АК «Узбектелеком»", logo: uztelecomLogo },
];
