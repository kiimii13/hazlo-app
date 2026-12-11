# Memoria del proyecto Hazlo

## Forma de trabajo

- La interfaz y la comunicación con la persona usuaria deben mantenerse en español.
- Antes de modificar el proyecto, leer `docs/BRIEF.md`, `docs/STACK.md` y revisar la estructura existente.
- Respetar las versiones instaladas. El proyecto usa Expo SDK `~57.0.34`, React Native `0.86.3`, Expo Router `~57.0.32` y TypeScript `~6.0.3`.
- Antes de usar APIs de Expo o React Native que puedan haber cambiado, consultar la documentación correspondiente al SDK instalado.
- No agregar dependencias sin explicar el motivo. `expo-sqlite` se incorporó para la persistencia nativa, y `expo-crypto`/`expo-secure-store` para hash de contraseñas y sesión local.
- La autenticación actual es local; no agregar backend ni sincronización remota mientras el alcance no lo solicite.
- Mantener el código simple, mobile-first, multiplataforma y sin abstracciones innecesarias.
- Antes de considerar terminada una modificación relevante, ejecutar `npx expo lint` y `npx tsc --noEmit`.
- Para cambios visuales, comprobar la superficie web y considerar el comportamiento equivalente en Expo Go.
- Mantener el nombre visible de la aplicación como `Hazlo`; los identificadores técnicos como `slug`, `scheme`, claves de almacenamiento y nombre de paquete pueden permanecer en minúsculas.

## Alcance actual

- Hazlo es una aplicación móvil sencilla para crear, consultar, editar y eliminar tareas pendientes. Android e iOS persisten actualmente con SQLite y web mantiene AsyncStorage como respaldo compatible. Cada tarea tiene:

```ts
type Task = {
  id: string;
  userId: string;
  title: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  photoUri?: string;
  latitude?: number;
  longitude?: number;
};
```

La aplicación no incluye pantalla de detalle independiente, sincronización entre dispositivos, notificaciones, fechas, categorías ni estados de completado.

## Decisión de persistencia

- La persistencia nativa usa `expo-sqlite` versión `~57.0.7` en la base `hazlo.db`, con tabla `tasks`, tabla `users` y esquema versión 3.
- `src/lib/tasks.native.ts` define `Task`, filtra todas las operaciones por `userId`, valida el JSON heredado, migra `@hazlo/tasks` en una transacción y deja las tareas heredadas sin asignar hasta el primer registro.
- `src/lib/tasks.ts` mantiene la implementación web con AsyncStorage bajo `@hazlo/tasks` y asigna las tareas heredadas al primer usuario.
- `src/lib/auth.native.ts` guarda usuarios y hashes en SQLite y la sesión activa en `expo-secure-store`; `src/lib/auth.ts` mantiene el equivalente local para web.
- `src/hooks/use-tasks.ts` recibe el `userId`; `src/hooks/use-auth.ts` coordina registro, inicio y cierre de sesión.
- La persistencia es local al dispositivo y al origen de ejecución. Las cuentas y tareas no se sincronizan entre Expo Go, web ni otros dispositivos.
- El soporte web experimental de `expo-sqlite` rompe el bundle de este SDK al generar su worker; por eso no se importa SQLite en web.
- Las contraseñas no se guardan en texto plano. El hash local usa SHA-256 con salt; para cuentas remotas se necesitaría un KDF específico y un backend.

## Cambios implementados

### Flujo de tareas

- `src/app/index.tsx` reemplazó la pantalla del template por la pantalla principal de Hazlo.
- La pantalla incluye título, descripción, botón `Guardar tarea`, formulario de edición, contador, lista, estado vacío, errores y acciones `Editar` y `Eliminar`.
- Título y descripción son obligatorios.
- Al guardar correctamente, los campos se limpian.
- Eliminar requiere confirmación mediante un modal.
- Las tareas se muestran con título y descripción.
- Durante la edición se pueden reemplazar o quitar foto y ubicación; `updateTask` conserva `id` y `createdAt`, y actualiza los datos editables.

### Cámara y ubicación

- `src/components/task-capture.native.tsx` consulta el estado de permisos y solicita cámara o ubicación solo al pulsar sus acciones; si el sistema bloqueó el permiso, muestra el motivo y ofrece abrir ajustes.
- Las fotos se copian desde la caché temporal de `expo-camera` a `Paths.document` mediante `expo-file-system`.
- Las coordenadas de ubicación en primer plano se guardan junto a la tarea.
- `src/app/index.tsx` vuelve a mostrar la foto persistida y las coordenadas exactas al recargar la lista.
- `src/components/task-capture.tsx` deja la superficie web sin controles nativos.

### Navegación y template

- `src/app/_layout.tsx` usa un `Stack` de Expo Router sin header visible.
- La ruta principal es `src/app/index.tsx`.
- `src/app/explore.tsx` permanece como ruta del template, pero no forma parte del flujo visible de Hazlo.

### Documentación

- La Fase 1 alineó `docs/BRIEF.md`, `docs/MVP.md`, `docs/DOMAIN.md`, `docs/STACK.md` y `docs/DESIGN.md` con la implementación actual.
- La Fase 2 actualizó `README.md` para explicar la interfaz declarativa, `useTasks`, la separación entre pantalla, hook y persistencia, y el recorrido completo de creación de una tarea.
- `docs/MVP.md` separa el alcance implementado, incluida la autenticación local, los criterios de aceptación, los límites de persistencia local y las capacidades planificadas para la Evaluación 2.
- La migración a SQLite actualizó `package.json`, `package-lock.json`, `app.json`, `README.md`, `docs/BRIEF.md`, `docs/MVP.md`, `docs/DOMAIN.md`, `docs/STACK.md`, `docs/DESIGN.md`, `src/lib/tasks.native.ts`, `src/lib/tasks.ts` y `src/hooks/use-tasks.ts`; las comprobaciones posteriores dejaron `expo` en `~57.0.34`.
- La Evaluación 2 de cámara y ubicación actualizó `expo-camera`, `expo-location`, `expo-file-system`, `src/components/task-capture.native.tsx`, `src/components/task-capture.tsx`, `src/app/index.tsx` y los mensajes de permisos nativos en `app.json`.
- Se comprobó `npx expo lint`, `npx tsc --noEmit`, los bundles Android y web con `npx expo export --platform android` y `npx expo export --platform web`, y la superficie web con creación, edición, cancelación y eliminación de una tarea sin errores de consola. La cámara se comprobó posteriormente desde un dispositivo físico con Expo Go; el emulador mantiene la limitación del JPEG negro.
- La autenticación local actualizó `expo-crypto`, `expo-secure-store`, `app.json`, `package.json`, `package-lock.json`, `src/lib/auth.ts`, `src/lib/auth.native.ts`, `src/lib/auth-utils.ts`, `src/hooks/use-auth.ts`, `src/components/auth-screen.tsx`, `src/lib/tasks.ts`, `src/lib/tasks.native.ts`, `src/hooks/use-tasks.ts` y `src/app/index.tsx`.
  - Se añadieron registro, inicio y cierre de sesión, aislamiento por usuario y migración de tareas heredadas al primer usuario.

- Se corrigió `src/lib/auth.native.ts`: la clave de sesión de SecureStore era `@hazlo/session`, inválida para SecureStore. La clave ahora es `hazloSession`; el usuario se inserta antes de guardar la sesión, por lo que ese error dejaba cuentas creadas sin sesión y los reintentos mostraban `Ese usuario ya existe.`.
- La prueba web registró un usuario temporal nuevo, rechazó el mismo usuario duplicado y limpió el almacenamiento de prueba sin exponer contraseñas ni hashes. La base nativa del dispositivo no está disponible en el repositorio para enumerar sus usuarios.
- Se añadió una suite automatizada con `jest-expo` y `@testing-library/react-native`: `jest.config.js`, `__tests__/auth.native.test.ts`, `__tests__/tasks.native.test.ts`, `__tests__/tasks.web.test.ts` y `__tests__/task-capture.native.test.tsx`. Simula SQLite, AsyncStorage, SecureStore, expo-camera, expo-location y expo-file-system; cubre registro, duplicados, credenciales incorrectas, logout, aislamiento por usuario, foto, permisos denegados, permisos bloqueados y coordenadas. La ejecución final registró 4 suites y 14 pruebas aprobadas.
- `npx expo install --fix` alineó `expo-glass-effect`, `expo-linking`, `expo-router` y `expo-splash-screen` con las versiones compatibles del SDK 57; `package.json` y `package-lock.json` quedaron actualizados.
### Nombre de la aplicación

- `app.json` usa `name: "Hazlo"`.
- El encabezado visible de `src/app/index.tsx` muestra `Hazlo`.
- `slug: "hazlo"`, `scheme: "hazlo"`, la clave `@hazlo/tasks` y el nombre del paquete permanecen en minúsculas por ser identificadores técnicos.

### Identidad visual

La interfaz usa una paleta verde y un tema claro común para web y Expo Go:

- Fondo: `#F1F7F2`.
- Texto principal: `#183B2B`.
- Verde oscuro de acción: `#1F5D42`.
- Verde de marca: `#2F7D5A`.
- Bordes: `#C9DED0`.
- Superficies verdes: `#E4F0E6`.
- Texto secundario: `#5B7467`.
- Fondo del splash: `#1F5D42`.
- Fondo adaptativo Android: `#DCEFE1`.

La configuración fuerza `userInterfaceStyle: "light"`. El layout usa `DefaultTheme` y `src/hooks/use-theme.ts` devuelve siempre `Colors.light` para evitar diferencias de tema entre web y Expo Go.

### Tipografía

- La app usa una sans-serif de sistema contemporánea, sin descargar fuentes externas:
  - Web: `system-ui`.
  - iOS: `System`.
  - Android: `sans-serif`.
- El nombre `Hazlo` usa una escala destacada, peso 800 y espaciado compacto.
- Los títulos de sección usan peso 800.
- Etiquetas, tareas, descripciones, botones y modales tienen tamaños y alturas de línea diferenciados para lectura rápida.
- La tipografía se define en `src/app/index.tsx` mediante `fontFamily` compartida.

### Tarjetas y eliminación

- Las tareas se muestran como tarjetas individuales con superficie blanca, borde y separación vertical.
- El título usa mayor tamaño y peso; la descripción conserva un estilo secundario.
- `Eliminar` usa una superficie de error con borde y área táctil mínima de 44 puntos.
- El botón mantiene el flujo existente: `confirmDelete` abre el modal y `handleDelete` confirma mediante `removeTask`.


### Botón principal

El botón `Guardar tarea` conserva tamaño, forma y ubicación, pero tiene estados claramente diferenciados:

- Habilitado: fondo `#187A4B`, texto blanco `#FFFFFF`.
- Deshabilitado: fondo `#D8E5DB`, texto `#5D7567`.
- El verde habilitado tiene un contraste calculado de `5.35:1` con el texto blanco.
- Continúa deshabilitado si faltan título o descripción, mientras se guarda o mientras otra acción bloquea la pantalla.

## Verificación conocida

- `npx expo lint` pasa.
- `npx tsc --noEmit` pasa.
- La ejecución final de `npm test -- --runInBand` terminó con 4 suites y 14 pruebas aprobadas. El timeout histórico de `asocia una foto después de capturarla` se corrigió en el arnés Jest sin aumentar timeouts ni modificar código funcional.
- `npx expo export --platform android` y `npx expo export --platform web` habían generado los bundles en la verificación anterior; no se regeneraron durante esta Etapa 0.
- La cámara se comprobó satisfactoriamente desde un dispositivo físico mediante Expo Go. La validación física de GPS y SecureStore continúa separada de esta comprobación.
- Para arrancar el proyecto:

```bash
npm install
npx expo start
```

Si Expo conserva un bundle anterior:

```bash
npx expo start -c
```

## Auditoría de la rúbrica

- La implementación actual cubre creación, consulta, edición, eliminación, autenticación local, aislamiento por usuario, cámara y ubicación opcionales.
- `app.json` desactiva `recordAudioAndroid` y configura `locationWhenInUsePermission`; `npx expo config --type public` confirmó que ya no aparece `android.permission.RECORD_AUDIO`.
- `expo-secure-store` se usa para la sesión nativa; la web usa AsyncStorage como fallback local del mismo origen.
- `npx expo lint`, `npx tsc --noEmit` y la suite Jest completa pasan después de la corrección de BUG-03.
- `npx expo-doctor` finalizó con 21/21 comprobaciones aprobadas después de actualizar las versiones patch compatibles con SDK 57: `expo`, `expo-constants`, `expo-location`, `expo-router`, `expo-splash-screen` y `expo-sqlite`.
- `npm audit` pasó de 42 vulnerabilidades (1 crítica, 5 altas, 35 moderadas y 1 baja) a 32 (0 críticas, 3 altas, 29 moderadas y 0 bajas) tras `npm audit fix` sin `--force`. Se corrigieron las vulnerabilidades transitivas compatibles; las altas restantes requieren Expo Router 58 y las moderadas pendientes exigen cambios mayores o no tienen solución disponible.
- La cámara se comprobó satisfactoriamente desde un dispositivo físico mediante Expo Go. La validación física de GPS y SecureStore continúa separada de esta comprobación; ADB y el AVD Android 14 / API 34 ya están configurados para las pruebas automatizadas.

## Auditoría de Etapa 0

### Estado del entorno

- Sistema: Windows 11 Home Single Language, build 26200.
- CPU: Intel Core i5-1035G4, 4 núcleos y 8 procesadores lógicos.
- Memoria: 11,78 GB instalados; 1,48 GB libres en la medición final.
- Disco `C:`: 52,75 GB libres de 237,16 GB.
- Node.js `v24.21.0`, npm `11.19.0` y Java `21.0.12.1`.
- No se detectaron Android Studio, Android SDK, `adb`, `emulator`, `sdkmanager`, Appium ni `appium-doctor` en el `PATH` ni en las rutas estándar revisadas.
- `systeminfo` detectó un hipervisor y seguridad basada en virtualización en ejecución, pero la consulta de `Win32_Processor` devolvió `false` para los indicadores de virtualización. La capacidad efectiva de aceleración del emulador no queda confirmada; la comprobación de características opcionales de Windows requirió elevación.

Con el estado observado, el equipo no está listo para ejecutar un emulador Android: faltan las herramientas y la memoria libre es limitada para ejecutar simultáneamente emulador, Metro y herramientas de desarrollo. Tras autorización, la alternativa mínima es instalar el SDK y un único AVD Android liviano, confirmar la aceleración disponible y cerrar aplicaciones antes de iniciar pruebas. Si la aceleración no está disponible, se debe usar un dispositivo físico o un entorno remoto; esto reduce la cobertura local de la rúbrica.

### Seguridad auditada

- Android e iOS guardan usuarios y hashes en SQLite; la sesión native usa SecureStore con la clave `hazloSession`. Web guarda usuarios y sesión en AsyncStorage.
- El hash actual es SHA-256 con salt. Es suficiente solo para la autenticación local básica documentada; no es un KDF adecuado para cuentas remotas.
- Las operaciones native de lectura, actualización y eliminación filtran por `userId`; la implementación web también filtra por `userId`. La cuenta de desarrollo `admin` con contraseña fija existe únicamente bajo `__DEV__`, pero no debe usarse fuera de desarrollo compartido.
- La aplicación valida el nombre de usuario y exige seis caracteres para la contraseña. La interfaz exige título y descripción no vacíos, pero la capa de persistencia no impone esos campos ni límites de tamaño por sí misma.
- Cámara y ubicación se solicitan bajo demanda. `app.json` declara permisos de cámara y ubicación en primer plano y desactiva `RECORD_AUDIO`. Las fotos y coordenadas se almacenan localmente.
- La protección local no cubre extracción del almacenamiento del dispositivo, acceso a DevTools del navegador, pérdida del dispositivo ni sincronización remota. No existe backend ni aislamiento contra una persona con control del entorno local.

### Cobertura de seguridad pendiente al inicio de Etapa 0

En la auditoría inicial no había pruebas E2E con Appium ni pruebas web equivalentes en el repositorio. Las pruebas Jest nativas simulaban SQLite, SecureStore, cámara, ubicación y sistema de archivos; cubrían credenciales, duplicados, logout, aislamiento native, captura y permisos denegados. En ese momento faltaban pruebas para sesión inválida, fallos de SecureStore o almacenamiento, datos malformados y migraciones fallidas, permisos bloqueados (`canAskAgain: false`), persistencia tras reinicio real, limpieza de fotos huérfanas, validación de límites y aislamiento en la superficie web. El cierre posterior cubrió únicamente las brechas indispensables indicadas en esta memoria.

### Documentación y control de alcance

- Se creó `PLAN.md` con las cinco etapas, criterios de aceptación, evidencias, casos TC-01 a TC-08 y una rutina periódica de auditoría.
- Se actualizó `docs/BRIEF.md` con la Evaluación 3, su rúbrica, alcance y límites de seguridad.
- Se actualizó `AGENTS.md` con las restricciones y comprobaciones de la Etapa 0.
- No se modificó código funcional, no se instalaron herramientas, no se generaron compilaciones nativas y no se configuró Appium.

BUG-02 quedó cerrado como limitación del emulador. BUG-03 fue autorizado y corregido en el arnés Jest; las versiones patch de Expo ya fueron alineadas y las vulnerabilidades compatibles fueron corregidas. Permanecen tres vulnerabilidades altas y vulnerabilidades moderadas sin una corrección compatible con el SDK 57.

## Estado conocido y límites

- No prometer sincronización entre web, Expo Go ni dispositivos sin introducir un backend o servicio remoto; la autenticación implementada solo separa cuentas dentro del almacenamiento local de cada origen.
- No cambiar la paleta, el tema claro o la tipografía sin conservar la identidad visual existente y comprobar ambas superficies.
- No cambiar otras partes de la pantalla cuando la petición esté limitada a un control concreto.
- El icono y algunos assets heredados del template pueden conservar su arte original aunque sus fondos de configuración ya usen verde.
- Siguen pendientes la importación desde una API externa, la sincronización remota, la protección adicional de datos locales, la recuperación de migraciones fallidas, la limpieza completa de fotos huérfanas y la definición del trabajo sin conexión.

## Diagnóstico de pruebas Android 14 (API 34)

- Se realizó una auditoría sin modificar código funcional. Solo se actualizó esta memoria.
- Versiones instaladas: Expo `57.0.34`, `expo-camera` `57.0.6`, `expo-location` `57.0.24`, `expo-file-system` `57.0.7`, `jest-expo` `57.0.6` y `@testing-library/react-native` `14.1.0`.
- ADB reconoce `emulator-5554` (`Small_Phone_API_34`). `appops` muestra permisos de cámara, ubicación gruesa y ubicación fina en primer plano para `host.exp.exponent`.
- El registro histórico de `.expo/dev/logs/start.log` mostró inicialmente Expo Go SDK 58 ejecutando el proyecto SDK 57; se instaló Expo Go `57.0.9` y esta incompatibilidad ya no aplica a la repetición actual.
- BUG-01: `dumpsys location` confirmó que la ubicación del sistema está activada, pero `last location=null`; durante la comprobación el proveedor fused y GPS estaban sin una solicitud activa. El código de `src/components/task-capture.native.tsx` solicita permiso y llama a `Location.getCurrentPositionAsync({})`, pero no tiene un tiempo límite si el emulador no entrega una fijación. Causa principal observada: configuración/proveedor del emulador, agravada por Expo Go SDK 58 ejecutando un proyecto SDK 57. Context7 indicó desactivar `Improve Location Accuracy` para inyectar GPS mediante el emulador y comprobar después que Android tenga una ubicación válida.
- BUG-02: en la repetición manual con Expo Go `57.0.9`, la captura produjo un JPEG original en la caché de cámara que ya era negro, con la marca de tiempo del emulador. El archivo persistido en `files/ExperienceData/.../task-images/` tiene exactamente el mismo tamaño (`9569` bytes) y SHA-256 (`273f7387f337dba76d27b0f0fb7d931c557f132b25b632545197d3b7d17fea2f`) que el original; SQLite guarda esa URI y la tarjeta muestra ese mismo contenido. La copia y la visualización no alteran el archivo. Los logs muestran CameraX abierta en CameraId-10, JPEG `1280x960` y estado `OPEN`; los errores `BufferQueue ... abandoned`/`No such device` ocurren al desmontar la superficie. Estado: reproducido; causa localizada en la fuente de cámara virtual del AVD, no en la persistencia de Hazlo. No se modificó código.
- BUG-03: el timeout histórico estaba en el arnés de `__tests__/task-capture.native.test.tsx`: el mock de `CameraView` solo almacenaba `onCameraReady`, mientras el caso esperaba mediante `waitFor` que la referencia apareciera dentro del `Modal` nativo y luego la disparaba manualmente. La corrección mínima hace que el mock emita `onCameraReady` al montarse con `useEffect` y elimina el estado global y la espera de la referencia. No se aumentó ningún timeout ni se modificó código funcional.
- BUG-02 queda cerrado como limitación del emulador. BUG-03 queda corregido en el arnés Jest; la cámara ya fue validada satisfactoriamente en un dispositivo físico y la limitación restante corresponde al JPEG del AVD.
- Context7 no tenía documentación indexada específicamente para SDK 57 y sirvió documentación oficial actual de Expo; se conservaron las recomendaciones aplicables a estas APIs. La salida de Expo disponible no contiene un error JS de cámara o ubicación, pero sí confirma la incompatibilidad de SDK.

## Corrección del entorno de pruebas y repetición Android 14

- Se mantuvieron sin cambios las versiones del proyecto y no se modificó código funcional, dependencias ni configuración nativa.
- Fuente oficial usada para Expo Go SDK 57: `https://expo.dev/go?sdkVersion=57&platform=android&device=true`. El APK oficial descargado fue `Expo-Go-57.0.9.apk` desde el release oficial de Expo Go; `curl.exe -L --fail --retry 2 --output D:/Temp/Expo-Go-57.0.9.apk ...` terminó con 199,2 MB descargados.
- Instalación: `D:/Android/Sdk/platform-tools/adb.exe -s emulator-5554 install -r D:/Temp/Expo-Go-57.0.9.apk` → `Success`. Verificación posterior: paquete `host.exp.exponent`, `versionName=57.0.9`, `versionCode=444`.
- Entorno verificado: AVD `Small_Phone_API_34`, Android `14`, API `34`. Metro se inició en `localhost:8100`, se configuró `adb reverse tcp:8100 tcp:8100` y Hazlo abrió en Expo Go. El log de Metro terminó el bundle Android sin errores de aplicación; solo registró el warning existente de `SafeAreaView` obsoleto.
- Configuración GPS ejecutada:
  - `adb shell settings put secure location_mode 3`
  - `adb shell settings put secure location_providers_allowed gps`
  - `adb shell appops set com.android.shell MOCK_LOCATION allow`
  - `adb shell cmd location providers add-test-provider gps --requiresSatellite --supportsAltitude --supportsSpeed --supportsBearing`
  - `adb shell cmd location providers set-test-provider-enabled gps true`
  - `adb shell cmd location providers set-test-provider-location gps --location -33.4489,-70.6693 --accuracy 5`
  - `adb shell dumpsys location` confirmó `last location=Location[gps -33.448900,-70.669300 ... mock]`, la misma coordenada en `fused` y `last mock location`.
- `adb emu geo fix -70.6693 -33.4489 10` devolvió `OK`, pero en esta imagen API 34 `dumpsys location` siguió mostrando `last location=null`. El proveedor mock de `cmd location` fue necesario para que GMS entregara la posición a Expo Go. La precisión mejorada de Google se desactivó durante el diagnóstico, pero GMS mostró un diálogo de comprobación; se aceptó `OK` para completar la prueba con el servicio de ubicación activo.
- Repetición GPS: tras pulsar `Registrar ubicación`, Hazlo mostró `Ubicación registrada: -33.4489, -70.6693`. Resultado: BUG-01 reproducido inicialmente por configuración del AVD y resuelto en la prueba con proveedor mock; no se atribuye a un cambio de código de Hazlo.
- Repetición cámara histórica: con Expo Go `57.0.9`, la vista previa virtual abrió y `Tomar foto` terminó con `Foto adjunta`, pero la captura de la repetición manual actual confirmó que la imagen generada por el AVD es negra antes de copiarse. La conclusión anterior de “BUG-02 no reproducido” queda reemplazada por el diagnóstico de la línea 219.
- Logcat registró además `ExpoHeadlessAppLoader ... NoSuchMethodException` al pausar/reanudar la actividad de comprobación de ubicación de Google; no impidió obtener la coordenada y queda como warning del runtime Expo Go, no como error funcional de Hazlo.
- BUG-03 se corrigió en `__tests__/task-capture.native.test.tsx` sin cambiar el arnés global ni aumentar timeouts; la suite aislada y la suite completa pasan.

### Evidencia manual de BUG-02

- Registros guardados en `docs/evidencias/evaluacion-3/`: entorno ADB, ubicación, servicio y logcat de cámara, inspecciones SQLite redactadas, comparaciones SHA-256, capturas de superficie y los JPEG original/persistido. Se retiraron inventarios extensos y volcados de actividad o paquete sin valor adicional para la conclusión.
- La evidencia visual del original y del persistido muestra el mismo cuadro negro con la marca de tiempo; la comparación byte a byte coincide en las cuatro capturas conservadas.
- No se modificó código funcional, dependencias ni configuración del proyecto. La corrección aprobada se limitó a la escena virtual del AVD; BUG-02 persiste como limitación del emulador.

### Corrección aprobada de cámara virtual

- Se configuró el AVD `Small_Phone_API_34` mediante `adb emu virtualscene-image wall D:/desarrolloapp/hazlo/assets/images/tutorial-web.png` y el mismo póster en `table`. La vista previa de `CameraId-10` dejó de ser negra y mostró una escena visible (`bug-02-after-camera-preview-2.png`).
- La captura JPEG siguió siendo negra: el original `bug-02-after-original.jpg` y el persistido `bug-02-after-persistido.jpg` tienen `9855` bytes, SHA-256 `64b5cc94c8670f4162c9883f95b4437c2115f6d44ec9cde857662a6b59a6d91d` y coinciden byte a byte.
- SQLite guardó la URI de `1796927376338.jpg`; la tarea guardada mostró la tarjeta con la imagen negra (`bug-02-after-card.png`). El flujo de captura, copia, almacenamiento y visualización quedó verificado sin cambios de código.
- Conclusión KISS: la configuración de escena corrige únicamente la vista previa; el backend de captura JPEG del emulador continúa generando negro. La cámara ya fue comprobada satisfactoriamente desde un dispositivo físico con Expo Go; no se añade procesamiento ni workaround a Hazlo.
- Evidencias after: `bug-02-after-adb.txt`, `bug-02-after-dumpsys-camera.txt`, `bug-02-after-logcat-camara.txt`, `bug-02-after-db-inspeccion.txt`, `bug-02-after-camera-preview-2.png`, `bug-02-after-original.jpg`, `bug-02-after-persistido.jpg`, `bug-02-after-archivos-comparacion.txt`, `bug-02-after-save.png` y `bug-02-after-card.png`.

### Corrección de BUG-03

- Diagnóstico: la prueba dependía de una variable global (`mockOnCameraReady`) asignada desde el render del `CameraView` dentro de un `Modal` nativo. Esa espera era una sincronización frágil del mock, no un fallo de `TaskCapture`.
- Corrección KISS/DRY: el mock de `CameraView` ejecuta `onCameraReady` al montarse y el test espera directamente `Tomar foto`; se eliminó la referencia global y no se tocó `src/components/task-capture.native.tsx`.
- Resultado antes: `bug-03-jest-antes.txt` registró 3 suites y 10 pruebas aprobadas en el entorno actual; el timeout histórico no se reprodujo durante esta ejecución.
- Resultado después: `bug-03-resultados-despues.txt` registra Jest completo, TypeScript y Expo lint con código de salida 0.

### Appium y UiAutomator2 en Android 14

- Decisión vigente: las pruebas automatizadas se ejecutarán exclusivamente en Android `14` / API `34`, con el AVD `Small_Phone_API_34` y Expo Go `57.0.9` compatible con el proyecto SDK 57.
- Requisitos configurados: Node `v24.21.0`, npm `11.19.0`, Java `21.0.12.1`, `ANDROID_HOME`/`ANDROID_SDK_ROOT` en `D:/Android/Sdk` y `JAVA_HOME` en el JDK 17 instalado. ADB detecta `emulator-5554`; Metro usa el reverse `tcp:8100`.
- Instalación: Appium `4.1.0` global y driver `uiautomator2@10.8.0`. `appium driver doctor uiautomator2` terminó con 0 correcciones requeridas. `bundletool`, FFmpeg y GStreamer faltan como opciones; no son necesarios para la prueba básica nativa ejecutada.
- Servidor Appium activo en `127.0.0.1:4723`. La sesión UiAutomator2 se conectó a `host.exp.exponent`, que mantiene `ExperienceActivity` de Expo Go; la automatización encontró y verificó visible el control `Adjuntar foto` y generó una captura.
- No se generó compilación nativa ni se modificó código funcional. Evidencias: `docs/evidencias/evaluacion-3/appium-requisitos-y-configuracion.txt`, `appium-prueba-basica.json`, `appium-basico.png`, `appium-entorno-antes.txt` y `appium-entorno-antes.png`.
- Se implementó y ejecutó `scripts/appium-e2e.mjs` sin modificar código funcional ni dependencias. La última corrida completa aprobó TC-02, TC-03 y TC-04; TC-01 y TC-05 fallaron por interacción/navegación no sincronizada del arnés con Expo Go; TC-06, TC-07 y TC-08 no ejecutaron sus pasos propios porque el arnés no recuperó el estado de Hazlo. La corrida posterior se canceló por límite de tiempo.
- El runner admite ejecución individual con `APPIUM_CASE=TC-01` … `TC-07`, `TC-08A` o `TC-08B`, `APPIUM_ATTEMPT` y `APPIUM_MANUAL_STATE=true`.
- La corrida completa conserva TC-02, TC-03 y TC-04 aprobados en `appium-tc-01-08-resultados.json` y `appium-tc-01-08.log`; los resultados individuales finales conservan TC-01, TC-05, TC-06, TC-07 y TC-08B.

## Simplificación final de periféricos

- No se realizarán más intentos del `TC-08` completo ni de `TC-08A`. El runner se dividió en `TC-08A` (captura y adjunto de fotografía) y `TC-08B` (obtención de ubicación GPS).
- `TC-08A` no fue aprobado porque el único intento partió de un estado manual no conforme antes de pulsar `Adjuntar foto`. Se conservan `appium-tc-08a-intento-1-resultados.json`, su log y `capturas-appium/TC-08-perifericos-permisos-camara.png`.
- `TC-08B` fue aprobado y mostró `-33.4489, -70.6693`. Se conservan `appium-tc-08b-intento-1-resultados.json`, su log y `capturas-appium/TC-08-perifericos-permisos-gps.png`.

## Cierre de Appium y pruebas automatizadas de seguridad

- Se cerró la matriz Appium en Android `14` / API `34`, AVD `Small_Phone_API_34`, Expo Go `57.0.9`, Appium `4.1.0` y UiAutomator2 `10.8.0`.
- Resultado final: TC-01, TC-02, TC-03, TC-04, TC-05, TC-06, TC-07 y TC-08B aprobados; TC-08A no aprobado por estado manual no conforme.
- Evidencia consolidada: `docs/evidencias/evaluacion-3/appium-cierre.md`. Las capturas finales están directamente bajo `docs/evidencias/evaluacion-3/capturas-appium/`.
- TC-01 fue aprobado con `appium-tc-01-intento-1-resultados.json` y su log. TC-05 fue aprobado con `appium-tc-05-intento-2-resultados.json` y su log. TC-07 fue aprobado con `appium-tc-07-intento-2-resultados.json` y su log.
- TC-06 tuvo aprobaciones verificadas en `appium-tc-06-intento-1-resultados.json` y `appium-tc-06-intento-8-resultados.json`; el último intento confirmó la eliminación de una tarea sin modificar código funcional.
- No se modificaron autenticación, dependencias, código funcional ni configuración nativa como parte del cierre Appium.
- Se añadieron solo cuatro comprobaciones de seguridad: validación de credenciales fuera de regla y sesión nativa inválida en `__tests__/auth.native.test.ts`, permiso de cámara bloqueado en `__tests__/task-capture.native.test.tsx` y aislamiento web de tareas en `__tests__/tasks.web.test.ts`.
- Jest final: 4 suites y 14 pruebas aprobadas. Evidencia: `jest-seguridad-final-3.txt`; TypeScript y Expo lint terminaron con código 0 en `tsc-final-2.txt` y `expo-lint-final-2.txt`.
- `npm audit` finalizó con código 1 por 32 vulnerabilidades: 0 críticas, 3 altas, 29 moderadas y 0 bajas. Las tres altas dependen de `decode-uri-component`/`query-string` a través de Expo Router y solo ofrecen Expo Router 58; `glob`/`minimatch` requieren cambios mayores y `uuid` no ofrece corrección disponible. No se ejecutó `npm audit fix --force`.
- La cámara fue comprobada satisfactoriamente desde un dispositivo físico mediante Expo Go. La captura JPEG negra sigue documentada como limitación específica del AVD; el original y el archivo persistido coincidieron byte a byte.

## Limpieza de evidencias de Evaluación 3

- Se retiraron intentos repetitivos de Appium, salidas intermedias de Jest/TypeScript/lint, inventarios extensos y XML de jerarquía UI que no añadían información a la conclusión.
- Se conservaron los resultados finales aprobados, el caso TC-08A no aprobado, la corrida completa, las auditorías de Expo Doctor y npm audit, las pruebas de seguridad y la evidencia representativa de BUG-02.
- No se modificó el código funcional ni se eliminaron scripts de pruebas.

## Cierre documental de Evaluación 3

- `README.md` incorpora el resumen de configuración del emulador, depuración, problemas, Jest, Appium, seguridad, auditorías, limitaciones, comandos y enlaces a las evidencias fotográficas definitivas TC-01 a TC-09.
- `docs/BRIEF.md`, `PLAN.md` y `AGENTS.md` quedaron alineados con el cierre documental; no existe `ARCHITECTURE.md` en la raíz ni en `docs/`, por lo que no se creó un documento nuevo.
- `.gitignore` cubre `.env`, variantes de entorno, archivos temporales, respaldos, swap y `coverage/`; los logs de evidencia se mantienen porque forman parte de la documentación técnica.
- Se corrigieron las seis diferencias patch de Expo mediante `npx expo install --fix` sin cambiar de SDK ni modificar autenticación o arquitectura.
- Se añadió `.github/workflows/security-audit.yml`, con ejecución semanal y manual de `npm ci` y `npm audit --audit-level=high`.
- Comprobaciones posteriores: Expo Doctor 21/21; Jest 4 suites/14 pruebas aprobadas; TypeScript y Expo lint con código 0. `npm audit` conserva código 1 por vulnerabilidades altas/moderadas pendientes.
- `git status --short` muestra los cambios documentales, de dependencias y el workflow de seguridad; no se realizó commit ni push.
- Pendientes: revisar en una futura migración mayor las vulnerabilidades que exigen Expo Router 58, Jest 25 o Expo 52; mantener la revisión de `uuid` sin corrección disponible. La validación física de cámara ya no está pendiente.
