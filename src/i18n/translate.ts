import dayjs from "dayjs";
import "dayjs/locale/es";
import { DEFAULT_LOCALE, translations, type Locale } from "./translations";

export type TranslateParams = Record<string, string | number>;
export type Translate = (key: string, params?: TranslateParams) => string;

dayjs.locale(DEFAULT_LOCALE);

const isRecord = (value: unknown): value is Record<string, unknown> => {
    return typeof value === "object" && value !== null;
};

const interpolate = (template: string, params: TranslateParams = {}) => {
    return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
        const value = params[key];
        return value === undefined ? "" : String(value);
    });
};

/** Resolves a dot-separated key (e.g. `reservation.form.title`); returns the key itself when missing. */
export const translateFromLocale = (locale: Locale, key: string, params?: TranslateParams) => {
    let current: unknown = translations[locale];

    for (const segment of key.split(".")) {
        if (!isRecord(current) || !(segment in current)) {
            return key;
        }

        current = current[segment];
    }

    return typeof current === "string" ? interpolate(current, params) : key;
};

export const translate: Translate = (key, params) => translateFromLocale(DEFAULT_LOCALE, key, params);
