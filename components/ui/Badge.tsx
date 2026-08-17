import React from "react";
import { View, Text } from "react-native";
import { SenderType, InteractionStatus } from "../../types";

interface BadgeProps {
  status?: string;
  senderType?: SenderType;
  interactionStatus?: InteractionStatus | string;
  customLabel?: string;
  variant?:
    | "success"
    | "danger"
    | "warning"
    | "info"
    | "purple"
    | "neutral"
    | "hot"
    | "warm"
    | "cold";
  size?: "sm" | "md";
}

export function Badge({
  status,
  senderType,
  interactionStatus,
  customLabel,
  variant,
  size = "sm",
}: BadgeProps) {
  let label = customLabel || "";
  let badgeStyle = "bg-slate-800 text-slate-300 border-slate-700";

  // Interaction Status (HOT, WARM, COLD)
  if (interactionStatus) {
    switch (interactionStatus.toUpperCase()) {
      case "HOT":
        label = label || "🔥 HOT";
        badgeStyle = "bg-rose-950/80 text-rose-300 border-rose-800/60";
        break;
      case "WARM":
        label = label || "⚡ WARM";
        badgeStyle = "bg-amber-950/80 text-amber-300 border-amber-800/60";
        break;
      case "COLD":
        label = label || "❄️ COLD";
        badgeStyle = "bg-slate-800 text-slate-400 border-slate-700";
        break;
    }
  } else if (senderType) {
    switch (senderType) {
      case "bot":
        label = label || "🤖 Bot";
        badgeStyle =
          "bg-emerald-950/80 text-emerald-300 border-emerald-800/60";
        break;
      case "executive":
        label = label || "👤 Ejecutivo";
        badgeStyle =
          "bg-purple-950/80 text-purple-300 border-purple-800/60";
        break;
      case "lead":
        label = label || "💬 WhatsApp";
        badgeStyle = "bg-sky-950/80 text-sky-300 border-sky-800/60";
        break;
      case "system":
        label = label || "⚙️ Sistema";
        badgeStyle = "bg-slate-800 text-slate-400 border-slate-700";
        break;
    }
  } else if (status) {
    switch (status) {
      case "visita_agendada":
        label = label || "Visita Agendada";
        badgeStyle =
          "bg-emerald-950/80 text-emerald-300 border-emerald-800/60";
        break;
      case "visita_denegada":
        label = label || "Visita Denegada";
        badgeStyle = "bg-rose-950/80 text-rose-300 border-rose-800/60";
        break;
      case "seguimiento":
        label = label || "Seguimiento";
        badgeStyle = "bg-amber-950/80 text-amber-300 border-amber-800/60";
        break;
      case "calificado":
        label = label || "Calificado";
        badgeStyle = "bg-blue-950/80 text-blue-300 border-blue-800/60";
        break;
      case "active":
        label = label || "Activo";
        badgeStyle =
          "bg-emerald-950/80 text-emerald-300 border-emerald-800/60";
        break;
      case "completed":
        label = label || "Completado";
        badgeStyle =
          "bg-purple-950/80 text-purple-300 border-purple-800/60";
        break;
      case "archived":
        label = label || "Archivado";
        badgeStyle = "bg-slate-800 text-slate-400 border-slate-700";
        break;
      default:
        label = label || status;
        badgeStyle = "bg-slate-800 text-slate-300 border-slate-700";
    }
  } else if (variant) {
    switch (variant) {
      case "success":
        badgeStyle =
          "bg-emerald-950/80 text-emerald-300 border-emerald-800/60";
        break;
      case "danger":
      case "hot":
        badgeStyle = "bg-rose-950/80 text-rose-300 border-rose-800/60";
        break;
      case "warning":
      case "warm":
        badgeStyle = "bg-amber-950/80 text-amber-300 border-amber-800/60";
        break;
      case "info":
        badgeStyle = "bg-sky-950/80 text-sky-300 border-sky-800/60";
        break;
      case "purple":
        badgeStyle =
          "bg-purple-950/80 text-purple-300 border-purple-800/60";
        break;
      default:
        badgeStyle = "bg-slate-800 text-slate-300 border-slate-700";
    }
  }

  const padding = size === "sm" ? "px-1.5 py-0.5" : "px-2.5 py-1";
  const textSize = size === "sm" ? "text-[10px]" : "text-xs";

  return (
    <View
      className={`rounded-full border flex-row items-center justify-center ${padding} ${
        badgeStyle.split(" ")[0]
      } ${badgeStyle.split(" ")[2]}`}
    >
      <Text
        className={`font-semibold tracking-wide ${textSize} ${
          badgeStyle.split(" ")[1]
        }`}
      >
        {label}
      </Text>
    </View>
  );
}
