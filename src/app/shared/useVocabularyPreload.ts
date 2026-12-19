import { useCallback, useEffect, useRef, useState } from "react";
import { COURSE_UNITS } from "../data/courseCatalog";
import { loadUnitVocabulary } from "../data/vocabulary";
import { loadLessonStory } from "../data/lessonStoryLoader";
import { loadLexicon } from "../data/lexiconLoader";

/** In-session text preload. Durable preparation is handled by OfflineUnitDownload. */
export function useVocabularyPreload() {
  const [isPreloading, setIsPreloading] = useState(false);
  const [preloadProgress, setPreloadProgress] = useState(0);
  const [preloadDone, setPreloadDone] = useState(false);
  const [preloadError, setPreloadError] = useState(false);
  const generation = useRef(0);
  const running = useRef(false);
  useEffect(
    () => () => {
      generation.current += 1;
      running.current = false;
    },
    []
  );
  const handlePreloadAll = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    const run = ++generation.current;
    setIsPreloading(true);
    setPreloadDone(false);
    setPreloadError(false);
    setPreloadProgress(0);
    const ids = Object.keys(COURSE_UNITS);
    try {
      for (let i = 0; i < ids.length; i += 10) {
        if (run !== generation.current) return;
        const batch = ids.slice(i, i + 10);
        await Promise.all(
          batch.map(async (id) => {
            await Promise.all([
              loadUnitVocabulary(id),
              loadLexicon(COURSE_UNITS[id].wordIds),
              ...COURSE_UNITS[id].groups.map((group) => loadLessonStory(group.id)),
            ]);
          })
        );
        if (run !== generation.current) return;
        setPreloadProgress(Math.round((Math.min(i + batch.length, ids.length) / ids.length) * 100));
      }
      setPreloadDone(true);
    } catch {
      if (run === generation.current) setPreloadError(true);
    } finally {
      if (run === generation.current) {
        running.current = false;
        setIsPreloading(false);
      }
    }
  }, []);
  return { isPreloading, preloadProgress, preloadDone, preloadError, handlePreloadAll };
}
