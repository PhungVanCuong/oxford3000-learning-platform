import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

const LearningContext = createContext(null);

export function LearningProvider({ children }) {
  const [selectedWord, setSelectedWord] = useState(null);
  const [quickLookupVisible, setQuickLookupVisible] = useState(false);

  const openQuickLookup = useCallback((word) => {
    if (!word) return;
    setSelectedWord(String(word).trim());
    setQuickLookupVisible(true);
  }, []);

  const closeQuickLookup = useCallback(() => {
    setQuickLookupVisible(false);
    setSelectedWord(null);
  }, []);

  const value = useMemo(
    () => ({
      selectedWord,
      quickLookupVisible,
      openQuickLookup,
      closeQuickLookup,
    }),
    [selectedWord, quickLookupVisible, openQuickLookup, closeQuickLookup]
  );

  return <LearningContext.Provider value={value}>{children}</LearningContext.Provider>;
}

export function useLearning() {
  const ctx = useContext(LearningContext);
  if (!ctx) {
    throw new Error('useLearning phải được dùng bên trong LearningProvider');
  }
  return ctx;
}
