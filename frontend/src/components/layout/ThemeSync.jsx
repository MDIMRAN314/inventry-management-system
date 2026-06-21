import { useEffect } from "react";
import { useSelector } from "react-redux";

export function ThemeSync() {
  const theme = useSelector((state) => state.ui.theme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return null;
}
