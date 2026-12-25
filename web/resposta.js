"use strict";

const offlineStatus = document.querySelector("[data-offline]");

async function prepareOffline() {
  if (!("serviceWorker" in navigator)) {
    offlineStatus.textContent = "Para preparar o acesso offline, abra em HTTPS ou em localhost.";
    return;
  }
  const ready = "Modo de emergência disponível offline neste navegador.";
  const alreadyReady = Boolean(navigator.serviceWorker.controller);
  if (alreadyReady) offlineStatus.textContent = ready;
  if (alreadyReady && !navigator.onLine) return;
  const wait = setTimeout(() => {
    if (!alreadyReady) offlineStatus.textContent = "O acesso offline ainda não foi confirmado neste navegador.";
  }, 10000);
  try {
    await navigator.serviceWorker.register("/offline.js");
    await navigator.serviceWorker.ready;
    offlineStatus.textContent = ready;
  } catch {
    if (!alreadyReady) offlineStatus.textContent = "O acesso offline está indisponível neste navegador.";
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

function prepareEvacuationPlan() {
  const editor = document.getElementById("evacuation-edit");
  if (!editor) return;
  const key = "roboguard-evacuation-plan";
  const labels = [["primary", "Saída principal"], ["alternative", "Saída alternativa"], ["meeting", "Ponto de encontro"]];
  const fields = labels.map(([id, label]) => [id, label, document.getElementById(`evacuation-${id}`)]);
  const list = document.getElementById("evacuation-saved");
  const empty = document.getElementById("evacuation-empty");
  const status = document.getElementById("evacuation-status");

  function render(plan) {
    list.replaceChildren();
    for (const [id, label, input] of fields) {
      const value = typeof plan?.[id] === "string" ? plan[id] : "";
      input.value = value;
      if (!value) continue;
      const group = document.createElement("div");
      const title = document.createElement("dt");
      title.textContent = label;
      const description = document.createElement("dd");
      description.textContent = value;
      group.append(title, description);
      list.append(group);
    }
    list.hidden = !list.childElementCount;
    empty.hidden = !list.hidden;
  }

  try {
    render(JSON.parse(localStorage.getItem(key)));
  } catch {
    status.textContent = "O plano salvo está indisponível neste navegador.";
  }

  document.getElementById("evacuation-save").addEventListener("click", () => {
    const plan = Object.fromEntries(fields.map(([id, , input]) => [id, input.value.trim()]));
    const hasRoutes = Object.values(plan).some(Boolean);
    try {
      if (hasRoutes) localStorage.setItem(key, JSON.stringify(plan));
      else localStorage.removeItem(key);
      render(plan);
      editor.open = false;
      editor.querySelector("summary").focus();
      status.textContent = hasRoutes ? "Plano salvo neste navegador." : "Plano removido deste navegador.";
    } catch {
      status.textContent = "Não foi possível salvar o plano neste navegador.";
    }
  });
}

prepareOffline();
prepareEvacuationPlan();

const backLink = document.getElementById("back-to-identification");
if (backLink) {
  const updateBackLink = () => { backLink.hidden = !navigator.onLine; };
  window.addEventListener("online", updateBackLink);
  window.addEventListener("offline", updateBackLink);
  updateBackLink();
}

document.getElementById("copy-plan")?.addEventListener("click", copyChecklist);
document.getElementById("save-incident")?.addEventListener("click", downloadIncident);
