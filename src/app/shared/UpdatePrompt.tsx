import { usePrefersReducedMotion } from "./usePrefersReducedMotion";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, DownloadCloud, X } from "lucide-react";
import { useI18n } from "../context/I18nContext";
import { PrimaryButton } from "./PrimaryButton";
import { HelpDisclosure } from "./HelpDisclosure";

interface UpdateEventDetail {
  worker: ServiceWorker;
  notes: string[];
}

export function UpdatePrompt({ defer = false }: { defer?: boolean }) {
  const { t } = useI18n();
  const reduceMotion = usePrefersReducedMotion();
  const [updateData, setUpdateData] = useState<UpdateEventDetail | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    const handleUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<UpdateEventDetail>;
      setUpdateData(customEvent.detail);
    };

    window.addEventListener("wp-update-available", handleUpdate);
    return () => window.removeEventListener("wp-update-available", handleUpdate);
  }, []);

  const handleUpdate = () => {
    if (!updateData?.worker) return;
    setIsUpdating(true);

    // Listen for the controller change, meaning the new worker has taken over
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      window.location.reload();
    });

    // Post message to the waiting worker to activate immediately
    updateData.worker.postMessage({ type: "SKIP_WAITING" });
  };

  const handleDismiss = () => {
    setUpdateData(null);
  };

  return (
    <AnimatePresence>
      {updateData && !defer && (
        <div className="fixed bottom-20 md:bottom-6 start-4 end-4 sm:start-auto sm:end-6 z-50 pointer-events-none flex justify-end">
          <motion.div
            initial={reduceMotion ? false : { y: 20 }}
            animate={{ y: 0 }}
            exit={reduceMotion ? undefined : { y: 20 }}
            className="bg-wp-card border border-primary/20 p-5 rounded-3xl shadow-2xl w-full max-w-sm pointer-events-auto relative"
          >
            <button
              onClick={handleDismiss}
              className="absolute top-2 end-2 text-muted-foreground hover:text-foreground transition-colors p-3 min-w-[44px] min-h-[44px] flex items-center justify-center"
              aria-label={t("updatePrompt.dismiss")}
            >
              <X className="size-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="size-10 rounded-full bg-wp-blue/10 flex items-center justify-center shrink-0">
                <DownloadCloud className="size-5 text-wp-blue-foreground" />
              </div>
              <div>
                <h3 className="font-sans font-bold text-foreground text-lg leading-tight">
                  {t("updatePrompt.title")}
                </h3>
                <p className="font-sans text-muted-foreground text-xs mt-0.5">
                  {t("updatePrompt.ready")}
                </p>
              </div>
            </div>

            {updateData.notes && updateData.notes.length > 0 && (
              <HelpDisclosure label={t("updatePrompt.whatsNew")} className="mb-4">
                <div className="rounded-xl border border-border/60 bg-muted/30 p-3 mt-2">
                  <div className="flex items-center gap-2 mb-2 text-wp-amber-foreground">
                    <Sparkles className="size-4 shrink-0" aria-hidden="true" />
                    <span className="font-sans font-bold text-xs uppercase tracking-wider">
                      {t("updatePrompt.whatsNew")}
                    </span>
                  </div>
                  <ul className="flex flex-col gap-1.5">
                    {updateData.notes.slice(0, 3).map((note, idx) => (
                      <li
                        key={idx}
                        className="font-sans text-sm text-foreground flex items-start gap-2"
                      >
                        <span
                          className="text-wp-blue-foreground shrink-0 mt-0.5"
                          aria-hidden="true"
                        >
                          •
                        </span>
                        <span className="leading-tight">{note}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </HelpDisclosure>
            )}

            <PrimaryButton
              label={isUpdating ? t("updatePrompt.refreshing") : t("updatePrompt.updateRefresh")}
              onClick={handleUpdate}
              disabled={isUpdating}
            />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
