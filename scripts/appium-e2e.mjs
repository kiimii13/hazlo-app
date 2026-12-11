import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const APPIUM_URL = process.env.APPIUM_URL ?? 'http://127.0.0.1:4723';
const DEVICE_ID = process.env.APPIUM_DEVICE ?? 'emulator-5554';
const APP_PACKAGE = 'host.exp.exponent';
const APP_ACTIVITY = 'host.exp.exponent.experience.ExperienceActivity';
const ADB = process.env.ADB_PATH ?? 'D:/Android/Sdk/platform-tools/adb.exe';
const USERNAME = process.env.E2E_USERNAME;
const PASSWORD = process.env.E2E_PASSWORD;
const EVIDENCE_DIR = 'docs/evidencias/evaluacion-3';
const SCREENSHOT_DIR = `${EVIDENCE_DIR}/capturas-appium`;
const SELECTED_CASE = (process.env.APPIUM_CASE ?? '').trim().toUpperCase();
const ATTEMPT = process.env.APPIUM_ATTEMPT ?? '1';
const MANUAL_STATE = process.env.APPIUM_MANUAL_STATE === 'true';
const DELETE_TITLE = process.env.APPIUM_DELETE_TITLE ?? 'E2E TC-03 editada';
const EDIT_TARGET_TITLE = process.env.APPIUM_EDIT_TARGET_TITLE ?? 'E2E TC-03';
const EDITED_TITLE = process.env.APPIUM_EDITED_TITLE ?? 'E2E TC-03 editada';
const EDIT_DESCRIPTION = process.env.APPIUM_EDIT_DESCRIPTION ?? 'Descripción editada TC-03';
const PERSISTENCE_TITLE = process.env.APPIUM_PERSISTENCE_TITLE;
const PERSISTENCE_DESCRIPTION = process.env.APPIUM_PERSISTENCE_DESCRIPTION;
const RUN_SCREENSHOT_DIR = SELECTED_CASE
  ? `${SCREENSHOT_DIR}/individual/${SELECTED_CASE}/intento-${ATTEMPT}`
  : SCREENSHOT_DIR;
const RESULTS_FILE = SELECTED_CASE
  ? `${EVIDENCE_DIR}/appium-${SELECTED_CASE.toLowerCase()}-intento-${ATTEMPT}-resultados.json`
  : `${EVIDENCE_DIR}/appium-tc-01-08-resultados.json`;
const LOG_FILE = SELECTED_CASE
  ? `${EVIDENCE_DIR}/appium-${SELECTED_CASE.toLowerCase()}-intento-${ATTEMPT}.log`
  : `${EVIDENCE_DIR}/appium-tc-01-08.log`;

if (SELECTED_CASE && !/^(?:TC-(?:0[1-7]|08[AB])|TC-05-CENA)$/.test(SELECTED_CASE)) {
  throw new Error('APPIUM_CASE debe ser uno de TC-01 a TC-07, TC-08A, TC-08B o TC-05-CENA.');
}

if ((!USERNAME || !PASSWORD) && !MANUAL_STATE) {
  throw new Error('E2E_USERNAME y E2E_PASSWORD son obligatorios fuera del estado manual y no se registran en evidencias.');
}


mkdirSync(RUN_SCREENSHOT_DIR, { recursive: true });
const logLines = [];
const results = [];
let sessionId;

function log(message) {
  const line = `[${new Date().toISOString()}] ${message}`;
  logLines.push(line);
  console.log(line);
}

function elementId(value) {
  return value?.['element-6066-11e4-a52e-4f735466cecf'] ?? value?.ELEMENT ?? null;
}

function xpathLiteral(value) {
  if (!value.includes("'")) return `'${value}'`;
  if (!value.includes('"')) return `"${value}"`;
  return `concat('${value.replaceAll("'", "',\"'\",'")}')`;
}

async function request(path, options = {}) {
  const response = await fetch(`${APPIUM_URL}${path}`, {
    ...options,
    headers: { 'content-type': 'application/json', ...(options.headers ?? {}) },
  });
  const text = await response.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = { raw: text };
  }
  return { status: response.status, body };
}

async function driverRequest(path, options = {}) {
  if (!sessionId) throw new Error('No hay sesión Appium activa.');
  return request(`/session/${sessionId}${path}`, options);
}

async function createSession() {
  if (!MANUAL_STATE) {
    adb(['shell', 'am', 'start', '-a', 'android.intent.action.VIEW', '-d', 'exp://127.0.0.1:8100']);
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  const response = await request('/session', {
    method: 'POST',
    body: JSON.stringify({
      capabilities: {
        alwaysMatch: {
          platformName: 'Android',
          'appium:automationName': 'UiAutomator2',
          'appium:udid': DEVICE_ID,
          'appium:deviceName': 'Small_Phone_API_34',
          'appium:appPackage': APP_PACKAGE,
          'appium:appActivity': APP_ACTIVITY,
          'appium:noReset': true,
          'appium:dontStopAppOnReset': true,
          'appium:autoLaunch': false,
          'appium:newCommandTimeout': 180,
        },
      },
    }),
  });
  if (response.status !== 200) throw new Error(`No se pudo crear la sesión Appium: HTTP ${response.status}`);
  sessionId = response.body?.value?.sessionId ?? response.body?.sessionId;
  if (!sessionId) throw new Error('Appium no devolvió sessionId.');
  log('Sesión UiAutomator2 creada contra Expo Go.');
}

async function deleteSession() {
  if (!sessionId) return;
  await driverRequest('', { method: 'DELETE' });
  sessionId = undefined;
}

async function findElements(using, value) {
  const response = await driverRequest('/elements', {
    method: 'POST',
    body: JSON.stringify({ using, value }),
  });
  if (response.status !== 200) return [];
  return (response.body?.value ?? []).map(elementId).filter(Boolean);
}

async function findElement(using, value) {
  const response = await driverRequest('/element', {
    method: 'POST',
    body: JSON.stringify({ using, value }),
  });
  if (response.status !== 200) return null;
  return elementId(response.body?.value);
}

async function waitForElement(using, value, timeout = 15000) {
  const deadline = Date.now() + timeout;
  let lastError = `${using}=${value}`;
  while (Date.now() < deadline) {
    const id = await findElement(using, value);
    if (id) return id;
    lastError = `${using}=${value}`;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`No apareció el elemento ${lastError} en ${timeout} ms.`);
}

async function tryFind(using, value, timeout = 1000) {
  try {
    return await waitForElement(using, value, timeout);
  } catch {
    return null;
  }
}

async function clickElement(id) {
  const response = await driverRequest(`/element/${id}/click`, { method: 'POST', body: '{}' });
  if (response.status !== 200) throw new Error(`No se pudo pulsar el elemento. HTTP ${response.status}`);
}

async function tapPoint(x, y) {
  const response = await driverRequest('/actions', {
    method: 'POST',
    body: JSON.stringify({
      actions: [{
        type: 'pointer',
        id: 'tap',
        parameters: { pointerType: 'touch' },
        actions: [
          { type: 'pointerMove', duration: 0, origin: 'viewport', x, y },
          { type: 'pointerDown', button: 0 },
          { type: 'pointerUp', button: 0 },
        ],
      }],
    }),
  });
  if (response.status !== 200) throw new Error(`No se pudo pulsar la coordenada. HTTP ${response.status}`);
}

async function clickAccessibility(label, timeout = 15000) {
  let id = await tryFind('accessibility id', label, Math.min(2000, timeout));
  if (!id) {
    await scrollToAccessibility(label, timeout);
    id = await waitForElement('accessibility id', label, timeout);
  }
  await clickElement(id);
  return id;
}

async function scrollViewport(direction) {
  const startY = direction === 'down' ? 1050 : 250;
  const endY = direction === 'down' ? 250 : 1050;
  const response = await driverRequest('/actions', {
    method: 'POST',
    body: JSON.stringify({
      actions: [{
        type: 'pointer',
        id: 'finger',
        parameters: { pointerType: 'touch' },
        actions: [
          { type: 'pointerMove', duration: 0, origin: 'viewport', x: 360, y: startY },
          { type: 'pointerDown', button: 0 },
          { type: 'pointerMove', duration: 600, origin: 'viewport', x: 360, y: endY },
          { type: 'pointerUp', button: 0 },
        ],
      }],
    }),
  });
  if (response.status !== 200) throw new Error(`No se pudo desplazar la pantalla. HTTP ${response.status}`);
}

async function scrollToText(text, timeout = 10000) {
  const xpath = `//*[@text=${xpathLiteral(text)}]`;
  const direct = await tryFind('xpath', xpath, 500);
  if (direct) return direct;
  const deadline = Date.now() + timeout;
  for (const direction of ['down', 'up']) {
    while (Date.now() < deadline) {
      await scrollViewport(direction);
      const id = await tryFind('xpath', xpath, 500);
      if (id) return id;
    }
  }
  throw new Error(`No apareció el elemento xpath=${xpath} en ${timeout} ms.`);
}

async function scrollToAccessibility(label, timeout = 10000) {
  const xpath = `//*[@content-desc=${xpathLiteral(label)}]`;
  const direct = await tryFind('accessibility id', label, 500);
  if (direct) return direct;
  const deadline = Date.now() + timeout;
  for (const direction of ['up', 'down']) {
    while (Date.now() < deadline) {
      await scrollViewport(direction);
      const id = await tryFind('accessibility id', label, 500);
      if (id) return id;
    }
  }
  throw new Error(`No apareció el elemento accessibility id=${label} en ${timeout} ms.`);
}

async function buttonElements(text) {
  const literal = xpathLiteral(text);
  const selectors = [
    `//android.widget.Button[.//android.widget.TextView[@text=${literal}]]`,
    `//android.widget.Button[@text=${literal}]`,
    `//*[@text=${literal} and @clickable='true']`,
    `//android.widget.TextView[@text=${literal}]/..`,
  ];
  for (const selector of selectors) {
    const ids = await findElements('xpath', selector);
    if (ids.length) return ids;
  }
  return [];
}

async function clickButton(text, { last = false, timeout = 15000 } = {}) {
  let ids = await buttonElements(text);
  if (!ids.length) {
    await scrollToText(text, timeout);
    const deadline = Date.now() + timeout;
    while (!ids.length && Date.now() < deadline) {
      ids = await buttonElements(text);
      if (!ids.length) await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  if (!ids.length) throw new Error(`No se encontró el botón ${text}.`);
  await clickElement(last ? ids.at(-1) : ids[0]);
}

async function inputElement(label) {
  let id = await tryFind('accessibility id', label, 1500);
  if (!id) {
    await scrollToAccessibility(label, 20000);
    id = await waitForElement('accessibility id', label, 20000);
  }
  return id;
}


async function clearInput(label) {
  const id = await inputElement(label);
  await driverRequest(`/element/${id}/clear`, { method: 'POST', body: '{}' });
}

async function setInput(label, value) {
  const id = await inputElement(label);
  await driverRequest(`/element/${id}/clear`, { method: 'POST', body: '{}' });
  const response = await driverRequest(`/element/${id}/value`, {
    method: 'POST',
    body: JSON.stringify({ text: value }),
  });
  if (response.status !== 200) throw new Error(`No se pudo escribir en ${label}.`);
}

async function getAttribute(id, attribute) {
  const response = await driverRequest(`/element/${id}/attribute/${attribute}`);
  return response.body?.value;
}

async function waitForEnabledButton(text, timeout = 15000) {
  await scrollToText(text, timeout);
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const ids = await buttonElements(text);
    const id = ids[0];
    if (id && String(await getAttribute(id, 'enabled')) === 'true') return id;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`El botón ${text} no se habilitó.`);
}

async function waitForText(text, timeout = 15000) {
  return scrollToText(text, timeout);
}

async function waitForTextContaining(text, timeout = 15000) {
  const xpath = `//*[contains(@text,${xpathLiteral(text)})]`;
  const direct = await tryFind('xpath', xpath, 500);
  if (direct) return direct;
  const deadline = Date.now() + timeout;
  for (const direction of ['down', 'up']) {
    while (Date.now() < deadline) {
      await scrollViewport(direction);
      const id = await tryFind('xpath', xpath, 500);
      if (id) return id;
    }
  }
  throw new Error(`No apareció el elemento xpath=${xpath} en ${timeout} ms.`);
}

async function screenshot(name) {
  const response = await driverRequest('/screenshot');
  if (response.status !== 200 || !response.body?.value) throw new Error(`No se pudo capturar ${name}.`);
  writeFileSync(`${RUN_SCREENSHOT_DIR}/${name}`, Buffer.from(response.body.value, 'base64'));
  return `${RUN_SCREENSHOT_DIR}/${name}`;
}

async function hideKeyboard() {
  try {
    await driverRequest('/appium/device/hide_keyboard', { method: 'POST', body: '{}' });
  } catch {
    // El teclado puede no estar abierto.
  }
}

async function clearPasswordForEvidence() {
  const password = await tryFind('accessibility id', 'Contraseña', 500);
  if (password) {
    await driverRequest(`/element/${password}/clear`, { method: 'POST', body: '{}' });
    await hideKeyboard();
  }
}

async function mobile(script, args = []) {
  const response = await driverRequest('/execute/sync', {
    method: 'POST',
    body: JSON.stringify({ script, args }),
  });
  if (response.status !== 200) throw new Error(`${script} falló: HTTP ${response.status}`);
  return response.body?.value;
}

async function restartExpoGo() {
  await mobile('mobile: terminateApp', [{ appId: APP_PACKAGE }]);
  await new Promise((resolve) => setTimeout(resolve, 1000));
  adb(['shell', 'am', 'start', '-a', 'android.intent.action.VIEW', '-d', 'exp://127.0.0.1:8100']);
  await new Promise((resolve) => setTimeout(resolve, 5000));
}

async function logoutIfLoggedIn() {
  let logout = await tryFind('accessibility id', 'Cerrar sesión', 1000);
  if (!logout) {
    try {
      await scrollToAccessibility('Cerrar sesión', 5000);
      logout = await tryFind('accessibility id', 'Cerrar sesión', 1000);
    } catch {
      const buttons = await buttonElements('Cerrar sesión');
      logout = buttons[0] ?? null;
    }
  }
  if (!logout) return;
  await clickElement(logout);
  if (await tryFind('accessibility id', 'Usuario', 5000)) return;
  await tapPoint(575, 145);
  if (await tryFind('accessibility id', 'Usuario', 5000)) return;
  const fallback = await tryFind('accessibility id', 'Cerrar sesión', 500);
  if (fallback) await clickElement(fallback);
  await waitForElement('accessibility id', 'Usuario', 30000);
}

async function login() {
  await setInput('Usuario', USERNAME);
  await setInput('Contraseña', PASSWORD);
  await clickButton('Iniciar sesión');
  await waitForElement('accessibility id', 'Cerrar sesión', 15000);
}

async function waitForAppState(timeout = 30000) {
  const deadline = Date.now() + timeout;
  let nextSwipe = Date.now() + 1500;
  while (Date.now() < deadline) {
    if (await tryFind('accessibility id', 'Cerrar sesión', 500)) return 'home';
    if (await tryFind('accessibility id', 'Usuario', 500)) return 'auth';
    if (Date.now() >= nextSwipe) {
      await scrollViewport('up').catch(() => {});
      nextSwipe = Date.now() + 1000;
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  return null;
}

async function ensureLoggedIn() {
  let state = await waitForAppState(10000);
  if (state === 'home') return;
  if (!state) {
    await restartExpoGo();
    state = await waitForAppState(30000);
  }
  if (state !== 'auth') throw new Error('Expo Go no mostró Hazlo en estado autenticado ni en pantalla de acceso.');
  await login();
}

async function createTask(title, description) {
  await setInput('Título de la tarea', title);
  await setInput('Descripción de la tarea', description);
  await hideKeyboard();
  await waitForEnabledButton('Guardar tarea');
  await clickButton('Guardar tarea');
  await waitForText(title);
}

async function deleteTask(title) {
  await scrollToText(title, 10000);
  await clickAccessibility(`Eliminar tarea ${title}`);
  await waitForTextContaining(`¿Quieres eliminar «${title}»`);
  await clickButton('Eliminar', { last: true });
  await new Promise((resolve) => setTimeout(resolve, 500));
}

async function removeTaskIfPresent(title) {
  try {
    await scrollToText(title, 2500);
    const deleteButton = await tryFind('accessibility id', `Eliminar tarea ${title}`, 1000);
    if (deleteButton) await deleteTask(title);
  } catch {
    // La tarea de prueba no existe; no hay nada que limpiar.
  }
}

function adb(args) {
  execFileSync(ADB, ['-s', DEVICE_ID, ...args], { stdio: 'ignore' });
}


async function runCase(id, name, expected, fn, cleanup) {
  if (SELECTED_CASE && SELECTED_CASE !== id) return;
  const screenshotName = `${id}-${name}.png`;
  const failureName = `${id}-${name}-fallo.png`;
  const result = { id, name, expected, status: 'falló', obtained: '', screenshot: screenshotName };
  try {
    const obtained = await fn();
    result.status = 'aprobado';
    result.obtained = obtained;
    await screenshot(screenshotName);
    log(`${id} aprobado: ${obtained}`);
  } catch (error) {
    result.obtained = error instanceof Error ? error.message : String(error);
    try {
      await clearPasswordForEvidence();
      await screenshot(screenshotName);
      await screenshot(failureName);
      result.failureScreenshot = failureName;
    } catch (screenshotError) {
      result.failureScreenshotError = screenshotError instanceof Error ? screenshotError.message : String(screenshotError);
    }
    log(`${id} falló: ${result.obtained}`);
  } finally {
    if (cleanup) {
      try {
        await cleanup();
      } catch (error) {
        result.cleanupError = error instanceof Error ? error.message : String(error);
      }
    }
  }
  results.push(result);
}

async function main() {
  await createSession();
  if (!SELECTED_CASE && !MANUAL_STATE) {
    await ensureLoggedIn();
    await removeTaskIfPresent('E2E TC-03');
    await removeTaskIfPresent('E2E TC-03 editada');
    await removeTaskIfPresent('E2E TC-07');
    await removeTaskIfPresent('E2E TC-08');
  }

  await runCase(
    'TC-01',
    'login-exitoso',
    'La sesión válida muestra la pantalla principal de Hazlo.',
    async () => {
      await logoutIfLoggedIn();
      await login();
      await waitForText('Nueva tarea');
      return 'Se mostró Nueva tarea, el usuario admin y Cerrar sesión.';
    },
  );

  await runCase(
    'TC-02',
    'login-incorrecto',
    'Las credenciales incorrectas muestran un error y no abren la lista.',
    async () => {
      await logoutIfLoggedIn();
      await setInput('Usuario', USERNAME);
      await setInput('Contraseña', `${PASSWORD}-incorrecta`);
      await clickButton('Iniciar sesión');
      await waitForTextContaining('Usuario o contraseña incorrectos.');
      await clearPasswordForEvidence();
      return 'Se mostró el error de credenciales y la sesión no se abrió.';
    },
    async () => login(),
  );

  await runCase(
    'TC-03',
    'crear-tarea',
    'Una tarea válida aparece en la lista después de guardarla.',
    async () => {
      await ensureLoggedIn();
      await createTask('E2E TC-03', 'Descripción de prueba TC-03');
      return 'La tarea E2E TC-03 apareció en Tus tareas.';
    },
  );

  await runCase(
    'TC-04',
    'validacion-campos-obligatorios',
    'Guardar tarea permanece deshabilitado sin título ni descripción.',
    async () => {
      await ensureLoggedIn();
      await setInput('Título de la tarea', '');
      await setInput('Descripción de la tarea', '');
      const saveButton = await waitForEnabledButton('Guardar tarea').catch(() => null);
      if (saveButton) throw new Error('Guardar tarea quedó habilitado con campos vacíos.');
      await waitForTextContaining('Completa el título y la descripción para guardar.');
      return 'Guardar tarea permaneció deshabilitado y se mostró la ayuda de validación.';
    },
  );

  await runCase(
    'TC-05',
    'editar-tarea',
    'Editar conserva la tarea y muestra el título y descripción nuevos.',
    async () => {
      if (!MANUAL_STATE) await ensureLoggedIn();
      await scrollToText(EDIT_TARGET_TITLE);
      await clickAccessibility(`Editar tarea ${EDIT_TARGET_TITLE}`);
      await setInput('Título de la tarea', EDITED_TITLE);
      if (EDIT_DESCRIPTION) await setInput('Descripción de la tarea', EDIT_DESCRIPTION);
      await hideKeyboard();
      await waitForEnabledButton('Guardar cambios');
      await clickButton('Guardar cambios');
      await waitForText(EDITED_TITLE);
      return 'La tarea editada apareció con su nuevo título.';
    },
  );

  await runCase(
    'TC-05-CENA',
    'editar-preparar-cena',
    'La tarea preparar cena cambia su título a ir a comprar cena y conserva su descripción.',
    async () => {
      if (!MANUAL_STATE) await ensureLoggedIn();
      await scrollToText('preparar cena');
      await clickAccessibility('Editar tarea preparar cena');
      await setInput('Título de la tarea', 'ir a comprar cena');
      await hideKeyboard();
      await waitForEnabledButton('Guardar cambios');
      await clickButton('Guardar cambios');
      await waitForText('ir a comprar cena');
      return 'La tarea pasó de preparar cena a ir a comprar cena.';
    },
  );

  await runCase(
    'TC-06',
    'eliminar-tarea',
    'La confirmación elimina la tarea de la lista.',
    async () => {
      if (!MANUAL_STATE) await ensureLoggedIn();
      await deleteTask(DELETE_TITLE);
      const deleted = await tryFind('xpath', `//*[@text=${xpathLiteral(DELETE_TITLE)}]`, 1000);
      if (deleted) throw new Error(`La tarea ${DELETE_TITLE} siguió visible después de eliminarla.`);
      return `La tarea ${DELETE_TITLE} dejó de aparecer después de confirmar la eliminación.`;
    },
  );

  await runCase(
    'TC-07',
    'persistencia-reinicio',
    'Una tarea guardada permanece después de reiniciar Expo Go.',
    async () => {
      if (PERSISTENCE_TITLE) {
        if (!MANUAL_STATE) await ensureLoggedIn();
        await scrollToText(PERSISTENCE_TITLE, 45000);
        await waitForText(PERSISTENCE_DESCRIPTION, 45000);
        await restartExpoGo();
        await waitForText(PERSISTENCE_TITLE, 45000);
        await waitForText(PERSISTENCE_DESCRIPTION, 45000);
        return `${PERSISTENCE_TITLE} conservó título y descripción después de reabrir Expo Go.`;
      }
      await ensureLoggedIn();
      await createTask('E2E TC-07', 'Persistencia después del reinicio');
      await restartExpoGo();
      await ensureLoggedIn();
      await scrollToText('E2E TC-07');
      await waitForText('E2E TC-07');
      return 'E2E TC-07 siguió visible después de reiniciar Expo Go.';
    },
  );

  if (SELECTED_CASE === 'TC-08A' || SELECTED_CASE === 'TC-08B') {
    await runCase(
      'TC-08A',
      'captura-adjunto-foto',
      'Una fotografía capturada queda adjunta en el formulario de creación.',
      async () => {
        await clickAccessibility('Adjuntar foto');
        await waitForEnabledButton('Tomar foto');
        await clickButton('Tomar foto');
        await waitForText('Foto adjunta');
        return 'La foto se capturó y el formulario mostró Foto adjunta.';
      },
    );

    await runCase(
      'TC-08B',
      'ubicacion-gps',
      'La ubicación GPS se obtiene y queda visible en el formulario de creación.',
      async () => {
        await clickAccessibility('Registrar ubicación');
        await waitForTextContaining('Ubicación registrada:');
        return 'El formulario mostró una ubicación GPS registrada.';
      },
    );
  }

  writeFileSync(RESULTS_FILE, `${JSON.stringify({ case: SELECTED_CASE || 'suite', attempt: ATTEMPT, manualState: MANUAL_STATE, device: DEVICE_ID, android: '14 / API 34', appium: '4.1.0', driver: 'uiautomator2@10.8.0', screenshots: RUN_SCREENSHOT_DIR, results }, null, 2)}\n`);
  writeFileSync(LOG_FILE, `${logLines.join('\n')}\n`);
}

try {
  await main();
} finally {
  await deleteSession();
  writeFileSync(RESULTS_FILE, `${JSON.stringify({ case: SELECTED_CASE || 'suite', attempt: ATTEMPT, manualState: MANUAL_STATE, device: DEVICE_ID, android: '14 / API 34', appium: '4.1.0', driver: 'uiautomator2@10.8.0', screenshots: RUN_SCREENSHOT_DIR, results }, null, 2)}\n`);
  writeFileSync(LOG_FILE, `${logLines.join('\n')}\n`);
}

if (results.some(({ status }) => status !== 'aprobado')) process.exitCode = 1;
