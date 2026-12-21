import { createContext, useContext } from "react";
import { DICTS, type Dict } from "./i18n";
import type { Lang } from "./types";

export const LangContext = createContext<{ lang: Lang; t: Dict }>({ lang: "fr", t: DICTS.fr });
export const useLang = () => useContext(LangContext);
