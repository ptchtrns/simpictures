import { create } from "zustand";

interface AppState {
  value: number;
  setValue: (newValue: number) => void;
}

export const useAppState = create<AppState>((set) => ({
  value: 0,
  setValue: (newValue) =>
    set(() =>
      window.innerWidth >= 768 ? { value: newValue } : { value: 0 }
    ),
}));