import { format, isToday, isYesterday } from "date-fns";

export interface ParsedMessage {
  cleanContent: string;
  timestamp: string;
  formattedTime: string;
  formattedDateTime: string;
}

/**
 * Extrae el contenido limpio y la fecha incrustada en corchetes tipo [2026-06-26T21:18:06.567Z]
 */
export function parseMessageContent(
  rawContent?: string | null,
  fallbackTimestamp?: string | null
): ParsedMessage {
  if (!rawContent) {
    const ts = fallbackTimestamp || new Date().toISOString();
    return {
      cleanContent: "",
      timestamp: ts,
      formattedTime: formatTimestamp(ts),
      formattedDateTime: formatDateTime(ts),
    };
  }

  // Regex para detectar patrones como [2026-06-26T21:18:06.567Z] o [2026-06-26T21:18:06Z] al final o en el texto
  const timestampRegex = /\s*\[(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?)\]\s*$/i;
  const match = rawContent.match(timestampRegex);

  let cleanContent = rawContent;
  let finalTimestamp = fallbackTimestamp || new Date().toISOString();

  if (match) {
    finalTimestamp = match[1];
    cleanContent = rawContent.replace(timestampRegex, "").trim();
  }

  return {
    cleanContent,
    timestamp: finalTimestamp,
    formattedTime: formatTimestamp(finalTimestamp),
    formattedDateTime: formatDateTime(finalTimestamp),
  };
}

/**
 * Formatea la hora corta (ej. 17:45)
 */
export function formatTimestamp(dateString?: string | null): string {
  if (!dateString) return "";
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "";
    return format(date, "HH:mm");
  } catch {
    return "";
  }
}

/**
 * Formatea la fecha y hora completa o contextual (ej. "Hoy 17:45", "Ayer 10:20", "26/06 21:18")
 */
export function formatDateTime(dateString?: string | null): string {
  if (!dateString) return "";
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "";

    if (isToday(date)) {
      return format(date, "HH:mm");
    }
    if (isYesterday(date)) {
      return `Ayer ${format(date, "HH:mm")}`;
    }
    return format(date, "dd/MM HH:mm");
  } catch {
    return "";
  }
}
