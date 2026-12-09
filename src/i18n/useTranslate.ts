import { translate } from "./translate";

/**
 * The app ships a single locale (`es`), so the translate function is static.
 * Components still go through this hook so a locale switch can be added later in one place.
 */
export const useTranslate = () => translate;
