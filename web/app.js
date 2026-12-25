"use strict";

const $ = (id) => document.getElementById(id);
const upload = $("upload");
const dropArea = $("drop-area");
const status = $("capture-status");
const photo = $("photo-preview");
const video = $("video-preview");
const camera = $("camera-preview");
const cameraDevice = $("camera-device");
const robotSelect = $("robot-select");
const componentSelect = $("component-select");
const versionInput = $("component-version");
const analyzeButton = $("analyze");
const suggestionArea = $("suggestions");
const recordButton = $("record-video");

const maxFileBytes = 100 * 1024 * 1024;
const maxRecordingMs = 15000;
const severityNames = { LOW: "Baixa", MEDIUM: "Média", HIGH: "Alta", CRITICAL: "Crítica", UNKNOWN: "Em aberto" };

let catalog;
let media;
let mediaGeneration = 0;
let scanRequest;
let stream;
let recording;
let recordTimer;

function option(value, label) {
  const node = document.createElement("option");
  node.value = value;
  node.textContent = label;
  return node;
}

function textElement(tag, content, className = "") {
  const node = document.createElement(tag);
  node.textContent = content;
  if (className) node.className = className;
  return node;
}

function sourceLink(url, label) {
  const link = textElement("a", label);
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}

function renderRobot() {
  const details = $("robot-details");
  const robot = catalog?.robots.find(({ id }) => id === robotSelect.value);
  details.hidden = !robot;
  details.replaceChildren();
  if (robot) {
    details.append(textElement("h3", `${robot.manufacturer} · ${robot.model}`));
    if (robot.category) {
      details.append(textElement("p", robot.category, "equipment-category"), textElement("p", robot.overview));
    }
    const advisoryLink = textElement("a", "Consultar avisos por software");
    advisoryLink.href = "#avisos";
    const links = textElement("div", "", "equipment-links");
    links.append(sourceLink(robot.documentation, "Documentação oficial"), advisoryLink);
    details.append(links);
  }
}

function versionParts(value) {
  return /^\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(value) ? value.split(".").map(Number) : null;
}

function compareVersions(left, right) {
  return left[0] - right[0] || left[1] - right[1] || left[2] - right[2];
}

function versionStatus(advisory, input) {
  if (!input) return "Confirme a versão para comparar com as faixas.";
  const installed = versionParts(input);
  if (!installed) return "Compare esta versão manualmente com as faixas e fontes.";
  if (advisory.uncertain_versions?.includes(input)) return "As fontes divergem para esta versão.";

  let needsReview = false;
  for (const range of advisory.affected_versions) {
    const clauses = range.split(",").map((clause) => clause.trim().match(/^(<=|>=|<|>|=)?\s*(\d{1,6}\.\d{1,6}\.\d{1,6})$/));
    if (clauses.includes(null)) {
      needsReview = true;
      continue;
    }
    const matches = clauses.every(([, comparison, version]) => {
      const result = compareVersions(installed, versionParts(version));
      return { "<": result < 0, "<=": result <= 0, ">": result > 0, ">=": result >= 0, "=": result === 0 }[comparison || "="];
    });
    if (matches) return "A versão informada está na faixa afetada.";
  }
  return needsReview
    ? "Compare esta versão manualmente com as faixas e fontes."
    : "A versão informada está fora das faixas listadas neste aviso.";
}

function renderAdvisories() {
  const list = $("advisory-list");
  const notice = $("advisory-status");
  list.replaceChildren();
  if (!catalog) return;

  const component = componentSelect.value;
  versionInput.disabled = !component;
  if (!component) {
    notice.textContent = "Confirme qual software está instalado com o operador ou na documentação da sua versão. Consulte as fontes oficiais para alertas além dos já catalogados.";
    return;
  }
  const advisories = catalog.advisories.filter((advisory) => advisory.component === component);
  notice.textContent = `${advisories.length} avisos catalogados para ${component}. Consulte o fornecedor para boletins adicionais.`;
  const installed = versionInput.value.trim();
  for (const advisory of advisories) {
    const article = textElement("article", "", "advisory");
    const links = textElement("div", "", "links");
    for (const [index, url] of advisory.references.entries()) {
      links.append(sourceLink(url, index === 0 ? "Registro CVE" : `Fonte oficial ${index}`));
    }
    article.append(
      textElement("h3", advisory.id),
      textElement("p", `Severidade ${severityNames[advisory.severity] ?? advisory.severity}`, "severity"),
      textElement("p", versionStatus(advisory, installed)),
      textElement("p", advisory.summary),
      textElement("p", `Faixas publicadas: ${advisory.affected_versions.join(" · ")}`),
      textElement("p", advisory.mitigation),
      links,
    );
    list.append(article);
  }
}

async function loadCatalog() {
  try {
    const response = await fetch("/api/catalogo");
    if (!response.ok) throw new Error("Falha ao carregar o catálogo.");
    catalog = await response.json();
    for (const robot of catalog.robots) {
      robotSelect.append(option(robot.id, `${robot.manufacturer} · ${robot.model}`));
    }
    for (const component of new Set(catalog.advisories.map((advisory) => advisory.component))) {
      componentSelect.append(option(component, component));
    }
    analyzeButton.disabled = !catalog.recognition;
    renderAdvisories();
  } catch {
    $("advisory-status").textContent = "O catálogo está indisponível. Recarregue a página para tentar novamente.";
    analyzeButton.disabled = true;
  }
}

function closeCamera() {
  clearTimeout(recordTimer);
  if (recording?.state === "recording") recording.stop();
  recording = null;
  stream?.getTracks().forEach((track) => track.stop());
  stream = null;
  camera.srcObject = null;
  camera.hidden = true;
  $("camera-controls").hidden = true;
  $("camera-source").hidden = true;
  cameraDevice.disabled = false;
  recordButton.textContent = "Gravar vídeo";
  $("take-photo").disabled = false;
}

function resetMedia() {
  mediaGeneration += 1;
  scanRequest?.abort();
  scanRequest = null;
  closeCamera();
  if (media) URL.revokeObjectURL(media.url);
  media = null;
  photo.removeAttribute("src");
  video.pause();
  video.removeAttribute("src");
  video.load();
  photo.hidden = true;
  video.hidden = true;
  $("media-area").hidden = true;
  $("media-controls").hidden = true;
  dropArea.hidden = false;
  suggestionArea.hidden = true;
  suggestionArea.replaceChildren();
  status.textContent = "";
  analyzeButton.disabled = !catalog?.recognition;
}

function readMedia(element, event, prepare, signal) {
  return new Promise((resolve, reject) => {
    const events = new AbortController();
    const finish = (error) => {
      events.abort();
      clearTimeout(timer);
      if (error) reject(error);
      else resolve();
    };
    const timer = setTimeout(() => finish(new Error("A mídia demorou para abrir. Tente outro arquivo.")), 10000);
    element.addEventListener(event, () => finish(), { once: true, signal: events.signal });
    element.addEventListener("error", () => finish(new Error("Este navegador não conseguiu abrir a mídia.")), {
      once: true, signal: events.signal,
    });
    if (signal?.aborted) {
      finish(signal.reason);
      return;
    }
    signal?.addEventListener("abort", () => finish(signal.reason), { once: true, signal: events.signal });
    prepare();
  });
}

function mediaKind(file) {
  if (file.type.startsWith("image/") || (!file.type && /\.(png|jpe?g|webp|gif|heic|avif)$/i.test(file.name))) return "photo";
  if (file.type.startsWith("video/") || (!file.type && /\.(mp4|webm|mov|m4v)$/i.test(file.name))) return "video";
  return null;
}

async function useMedia(file) {
  const kind = mediaKind(file);
  if (!kind || !file.size || file.size > maxFileBytes) {
    status.textContent = "Escolha uma foto ou um vídeo de até 100 MB.";
    return;
  }
  resetMedia();
  const generation = mediaGeneration;
  const url = URL.createObjectURL(file);
  media = { kind, url };
  dropArea.hidden = true;
  $("media-area").hidden = false;
  const element = kind === "photo" ? photo : video;
  element.hidden = false;
  status.textContent = "Abrindo mídia…";
  try {
    await readMedia(element, kind === "photo" ? "load" : "loadedmetadata", () => { element.src = url; });
    if (generation !== mediaGeneration) return;
    $("media-controls").hidden = false;
    status.textContent = catalog?.recognition
      ? "Mídia pronta para leitura."
      : "Leitura automática indisponível nesta instância. Selecione o modelo manualmente.";
  } catch (error) {
    if (generation !== mediaGeneration) return;
    resetMedia();
    status.textContent = error.message;
  }
}

async function listCameras() {
  const current = stream;
  if (!current || !navigator.mediaDevices.enumerateDevices) return;
  try {
    const devices = (await navigator.mediaDevices.enumerateDevices()).filter(({ kind, deviceId }) => kind === "videoinput" && deviceId);
    if (current !== stream) return;
    const track = current.getVideoTracks()[0];
    const active = track.getSettings().deviceId;
    const available = devices.map(({ deviceId, label }, index) => option(deviceId, label || `Câmera ${index + 1}`));
    const hasActive = devices.some(({ deviceId }) => active === deviceId);
    if (!hasActive) {
      available.unshift(option("", track.label || "Câmera atual"));
    }
    cameraDevice.replaceChildren(...available);
    cameraDevice.value = hasActive ? active : "";
    $("camera-source").hidden = !devices.length;
  } catch {
    if (current === stream) $("camera-source").hidden = true;
  }
}

async function openCamera(deviceId = "") {
  if (!navigator.mediaDevices?.getUserMedia) {
    status.textContent = "Câmera indisponível aqui. Use HTTPS ou envie a mídia da câmera do aparelho.";
    return;
  }
  resetMedia();
  const generation = mediaGeneration;
  status.textContent = "Aguardando acesso à câmera…";
  try {
    const input = await navigator.mediaDevices.getUserMedia({
      video: deviceId ? { deviceId: { exact: deviceId } } : {
        facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 },
      },
      audio: false,
    });
    if (generation !== mediaGeneration) {
      input.getTracks().forEach((track) => track.stop());
      return;
    }
    stream = input;
    camera.srcObject = stream;
    camera.hidden = false;
    $("media-area").hidden = false;
    dropArea.hidden = true;
    $("camera-controls").hidden = false;
    status.textContent = "A câmera está ativa. Observe de um local seguro.";
    input.getVideoTracks()[0].addEventListener("ended", () => {
      if (stream !== input) return;
      resetMedia();
      status.textContent = "A câmera foi desconectada. Reconecte a fonte ou envie a mídia salva.";
    });
    listCameras();
  } catch {
    if (generation === mediaGeneration) status.textContent = "Acesso à câmera indisponível. Verifique a permissão ou envie uma foto.";
  }
}

async function frameFrom(element) {
  const width = element.videoWidth || element.naturalWidth;
  const height = element.videoHeight || element.naturalHeight;
  if (!width || !height) throw new Error("O quadro ainda não está disponível.");
  const scale = Math.min(1, 1100 / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(element, 0, 0, canvas.width, canvas.height);

  let frame = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  if (frame?.size > 2 * 1024 * 1024) {
    const smaller = document.createElement("canvas");
    smaller.width = Math.max(1, Math.round(canvas.width * .75));
    smaller.height = Math.max(1, Math.round(canvas.height * .75));
    smaller.getContext("2d").drawImage(canvas, 0, 0, smaller.width, smaller.height);
    frame = await new Promise((resolve) => smaller.toBlob(resolve, "image/png"));
  }
  if (!frame) throw new Error("Não foi possível preparar o quadro.");
  return frame;
}

async function takePhoto() {
  const input = stream;
  try {
    const file = await frameFrom(camera);
    if (input === stream && input) await useMedia(file);
  } catch (error) {
    if (input === stream) status.textContent = error.message;
  }
}

function toggleRecording() {
  if (!stream) return;
  if (recording?.state === "recording") {
    recording.stop();
    return;
  }

  try {
    const recorder = new MediaRecorder(stream);
    const chunks = [];
    recorder.addEventListener("dataavailable", ({ data }) => {
      if (data.size) chunks.push(data);
    });
    recorder.addEventListener("stop", () => {
      if (recording !== recorder) return;
      clearTimeout(recordTimer);
      recording = null;
      recordButton.textContent = "Gravar vídeo";
      $("take-photo").disabled = false;
      cameraDevice.disabled = false;
      const clip = new Blob(chunks, { type: recorder.mimeType || "video/webm" });
      if (clip.size) useMedia(clip);
      else status.textContent = "Nenhum quadro foi gravado. Tente novamente.";
    });
    recorder.addEventListener("error", () => {
      if (recording !== recorder) return;
      clearTimeout(recordTimer);
      recording = null;
      recordButton.textContent = "Gravar vídeo";
      $("take-photo").disabled = false;
      cameraDevice.disabled = false;
      status.textContent = "Falha na gravação. Tente tirar uma foto ou enviar um vídeo.";
    });
    recorder.start();
    recording = recorder;
    recordButton.textContent = "Encerrar gravação";
    $("take-photo").disabled = true;
    cameraDevice.disabled = true;
    status.textContent = "Gravando sem áudio. Limite de 15 segundos.";
    recordTimer = setTimeout(() => {
      if (recorder.state === "recording") recorder.stop();
    }, maxRecordingMs);
  } catch {
    status.textContent = "Este navegador não conseguiu gravar vídeo. Tire uma foto ou envie um vídeo.";
  }
}

async function scanFrame(frame, signal) {
  const response = await fetch("/api/identificar", {
    method: "POST", headers: { "Content-Type": "image/png" }, body: frame, signal,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result.matches;
}

async function scanVideo(url, signal) {
  const reader = document.createElement("video");
  reader.preload = "auto";
  reader.muted = true;
  reader.playsInline = true;
  try {
    await readMedia(reader, "loadeddata", () => { reader.src = url; }, signal);
    const matches = new Set();
    const duration = reader.duration;
    const times = duration > 1 && Number.isFinite(duration) ? [0, duration * .3, duration * .65] : [0];
    for (const time of times) {
      if (time !== reader.currentTime) {
        await readMedia(reader, "seeked", () => { reader.currentTime = time; }, signal);
      }
      for (const id of await scanFrame(await frameFrom(reader), signal)) matches.add(id);
    }
    return [...matches];
  } finally {
    reader.removeAttribute("src");
    reader.load();
  }
}

async function analyzeMedia() {
  if (!media || !catalog?.recognition || scanRequest) return;
  const request = new AbortController();
  scanRequest = request;
  analyzeButton.disabled = true;
  suggestionArea.replaceChildren();
  suggestionArea.hidden = true;
  status.textContent = media.kind === "photo" ? "Lendo a etiqueta…" : "Lendo a etiqueta em quadros do vídeo…";
  try {
    const matches = media.kind === "photo"
      ? await scanFrame(await frameFrom(photo), request.signal)
      : await scanVideo(media.url, request.signal);
    if (request.signal.aborted) return;
    if (!matches.length) {
      status.textContent = "Nenhum modelo do catálogo foi reconhecido. Tente uma foto mais próxima da etiqueta ou selecione manualmente.";
      return;
    }
    status.textContent = "Confira as sugestões abaixo e confirme o modelo visível na etiqueta.";
    for (const robot of catalog.robots.filter(({ id }) => matches.includes(id))) {
      const button = textElement("button", `${robot.manufacturer} · ${robot.model}`, "button secondary");
      button.type = "button";
      button.addEventListener("click", () => {
        robotSelect.value = robot.id;
        renderRobot();
        robotSelect.focus();
      });
      suggestionArea.append(button);
    }
    suggestionArea.hidden = false;
  } catch (error) {
    if (!request.signal.aborted) status.textContent = error.message || "A leitura falhou. Selecione o modelo manualmente.";
  } finally {
    if (scanRequest === request) {
      scanRequest = null;
      analyzeButton.disabled = !catalog?.recognition;
    }
  }
}

$("choose-file").addEventListener("click", () => upload.click());
upload.addEventListener("change", () => {
  if (upload.files[0]) useMedia(upload.files[0]);
  upload.value = "";
});
dropArea.addEventListener("dragover", (event) => {
  event.preventDefault();
  dropArea.classList.add("dragging");
});
dropArea.addEventListener("dragleave", () => dropArea.classList.remove("dragging"));
dropArea.addEventListener("drop", (event) => {
  event.preventDefault();
  dropArea.classList.remove("dragging");
  if (event.dataTransfer.files[0]) useMedia(event.dataTransfer.files[0]);
});
$("open-camera").addEventListener("click", () => openCamera());
cameraDevice.addEventListener("change", () => openCamera(cameraDevice.value));
navigator.mediaDevices?.addEventListener("devicechange", listCameras);
$("close-camera").addEventListener("click", resetMedia);
$("remove-media").addEventListener("click", resetMedia);
$("take-photo").addEventListener("click", takePhoto);
recordButton.addEventListener("click", toggleRecording);
analyzeButton.addEventListener("click", analyzeMedia);
robotSelect.addEventListener("change", renderRobot);
componentSelect.addEventListener("change", () => {
  versionInput.value = "";
  renderAdvisories();
});
versionInput.addEventListener("input", renderAdvisories);
window.addEventListener("pagehide", resetMedia);
loadCatalog();
