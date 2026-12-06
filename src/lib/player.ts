"use client";

import * as React from "react";

export interface PlayerControls {
  index: number;
  playing: boolean;
  atEnd: boolean;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  reset: () => void;
  end: () => void;
  goto: (i: number) => void;
}

/**
 * Playback engine for step-by-step visualization. Advances `index` on a
 * timer while `playing` is true, with manual stepping controls.
 */
export function usePlayer(total: number, intervalMs: number): PlayerControls {
  const safeTotal = Math.max(1, total);
  const [index, setIndex] = React.useState(0);
  const [playing, setPlaying] = React.useState(false);

  // Reset when the underlying sequence changes.
  React.useEffect(() => {
    setIndex(0);
    setPlaying(false);
  }, [safeTotal]);

  React.useEffect(() => {
    if (!playing) return;
    if (index >= safeTotal - 1) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(
      () => setIndex((i) => Math.min(i + 1, safeTotal - 1)),
      intervalMs,
    );
    return () => clearTimeout(t);
  }, [playing, index, safeTotal, intervalMs]);

  const play = React.useCallback(() => {
    setIndex((i) => (i >= safeTotal - 1 ? 0 : i));
    setPlaying(true);
  }, [safeTotal]);

  const pause = React.useCallback(() => setPlaying(false), []);

  const toggle = React.useCallback(() => {
    if (playing) {
      setPlaying(false);
    } else {
      setIndex((i) => (i >= safeTotal - 1 ? 0 : i));
      setPlaying(true);
    }
  }, [playing, safeTotal]);

  const next = React.useCallback(() => {
    setPlaying(false);
    setIndex((i) => Math.min(i + 1, safeTotal - 1));
  }, [safeTotal]);

  const prev = React.useCallback(() => {
    setPlaying(false);
    setIndex((i) => Math.max(i - 1, 0));
  }, []);

  const reset = React.useCallback(() => {
    setPlaying(false);
    setIndex(0);
  }, []);

  const end = React.useCallback(() => {
    setPlaying(false);
    setIndex(safeTotal - 1);
  }, [safeTotal]);

  const goto = React.useCallback(
    (i: number) => {
      setPlaying(false);
      setIndex(Math.min(Math.max(0, i), safeTotal - 1));
    },
    [safeTotal],
  );

  return {
    index,
    playing,
    atEnd: index >= safeTotal - 1,
    play,
    pause,
    toggle,
    next,
    prev,
    reset,
    end,
    goto,
  };
}
