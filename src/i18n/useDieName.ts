import { useCallback } from "react";
import type { Sides } from "@/lib/dice";
import { useTranslation } from "./index";

export const useDieName = () => {
  const { t } = useTranslation();
  return useCallback((sides: Sides) => t("die", { sides }), [t]);
};
