import countries from "i18n-iso-countries";
import enLocale from "i18n-iso-countries/langs/en.json";

countries.registerLocale(enLocale);

const getCountryName = (code: string) => countries.getName(code, "en") || code;

export default getCountryName;
