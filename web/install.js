"use strict";

const installButton = document.getElementById("install-app");
const installHelp = document.getElementById("install-help");
const standalone = window.matchMedia("(display-mode: standalone)");
let installEvent;

function updateInstallButton() {
  installButton.hidden = standalone.matches || navigator.standalone === true;
}

function installInstructions() {
  const device = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(device) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) {
    return "No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início. Se disponível, deixe Abrir como App da Web ativado.";
  }
  if (/Android/i.test(device)) {
    return "No menu do navegador, escolha Instalar app ou Adicionar à tela inicial. Abra o link no Chrome se essa opção não aparecer.";
  }
  return "No Chrome ou no Edge, procure o ícone de instalação na barra de endereço ou a opção de instalar o RoboGuard no menu.";
}

function showInstallHelp() {
  document.getElementById("install-guidance").textContent = installInstructions();
  installHelp.showModal();
}

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installEvent = event;
});
window.addEventListener("appinstalled", () => {
  installEvent = null;
  installButton.hidden = true;
});
standalone.addEventListener("change", updateInstallButton);
installButton.addEventListener("click", async () => {
  if (!installEvent) {
    showInstallHelp();
    return;
  }
  const prompt = installEvent;
  installEvent = null;
  try {
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice.outcome === "accepted") installButton.hidden = true;
  } catch {
    showInstallHelp();
  }
});
document.getElementById("close-install").addEventListener("click", () => installHelp.close());
updateInstallButton();
