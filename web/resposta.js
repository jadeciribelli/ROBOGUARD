"use strict";

const offlineStatus = document.querySelector("[data-offline]");

async function prepareOffline() {
  if (!("serviceWorker" in navigator)) {
    offlineStatus.textContent = "Para preparar o acesso offline, abra em HTTPS ou em localhost.";
    return;
  }
  const ready = "Modo de emergência disponível offline neste navegador.";
  if (navigator.serviceWorker.controller) {
    offlineStatus.textContent = ready;
    return;
  }
  const wait = setTimeout(() => {
    offlineStatus.textContent = "O acesso offline ainda não foi confirmado neste navegador.";
  }, 10000);
  try {
    await navigator.serviceWorker.register("/offline.js");
    await navigator.serviceWorker.ready;
    offlineStatus.textContent = ready;
  } catch {
    offlineStatus.textContent = "O acesso offline está indisponível neste navegador.";
  } finally {
    clearTimeout(wait);
  }
}

async function copyChecklist() {
  const items = document.querySelectorAll("#emergency-checklist label span");
  const lines = Array.from(items, (item, index) => `${index + 1}. ${item.textContent.trim()}`);
  const status = document.getElementById("plan-status");
  try {
    await navigator.clipboard.writeText(["RoboGuard — Modo de emergência", ...lines].join("\n"));
    status.textContent = "Checklist copiado.";
  } catch {
    status.textContent = "Selecione o texto do checklist para copiar.";
  }
}

function downloadIncident() {
  const observation = document.getElementById("incident-observation");
  const status = document.getElementById("incident-status");
  if (!observation.value.trim()) {
    status.textContent = "Descreva o que você observou para criar o registro.";
    observation.focus();
    return;
  }

  const fields = [
    ["Data e horário local", "incident-time"],
    ["Local ou referência", "incident-location"],
    ["Equipamento observado", "incident-robot"],
  ];
  const metadata = fields.flatMap(([label, id]) => {
    const value = document.getElementById(id).value.trim();
    const formatted = id === "incident-time" ? value.replace("T", " ") : value;
    return value ? [`${label}: ${formatted}`] : [];
  });
  const text = ["RoboGuard — Registro de incidente", ...metadata, "", "Observações", observation.value.trim(), ""].join("\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "roboguard-incidente.txt";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  status.textContent = "Registro preparado. Confira os downloads do navegador.";
}

prepareOffline();

const backLink = document.getElementById("back-to-identification");
if (backLink) {
  const updateBackLink = () => { backLink.hidden = !navigator.onLine; };
  window.addEventListener("online", updateBackLink);
  window.addEventListener("offline", updateBackLink);
  updateBackLink();
}

document.getElementById("copy-plan")?.addEventListener("click", copyChecklist);
document.getElementById("save-incident")?.addEventListener("click", downloadIncident);
