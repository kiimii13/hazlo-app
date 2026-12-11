# Hazlo — plan de trabajo (Evaluación 3)

## Objetivo

Preparar la configuración, depuración y automatización de pruebas de Hazlo en emuladores Android, manteniendo las funciones de las evaluaciones anteriores y sin agregar infraestructura innecesaria.

## Alcance y restricciones

- Se mantienen las cinco etapas: auditoría y planificación; emuladores y compatibilidad; depuración, rendimiento y estabilidad; Appium y pruebas E2E; auditoría final, evidencias, documentación y GitHub.
- La Etapa 0 no instala herramientas, no modifica código funcional, no genera compilaciones nativas, no configura Appium y no realiza commits ni push.
- La autenticación, la persistencia local, el aislamiento por usuario, la cámara y la ubicación se auditan antes de proponer correcciones.
- Se conservan las pruebas Jest existentes y se agregan casos solo si una brecha comprobada lo justifica.

- Decisión aprobada: las pruebas automatizadas de esta evaluación se ejecutarán exclusivamente en Android `14` / API `34`, usando el AVD `Small_Phone_API_34` y Expo Go compatible con SDK 57. No se cubrirán otras versiones Android en esta etapa.

## Etapas

### Etapa 0 — Auditoría y planificación

**Actividades**

- Revisar estructura, arquitectura, dependencias, versiones y configuración Expo.
- Revisar los flujos de autenticación, sesión, tareas, cámara, ubicación y persistencia.
- Ejecutar `npx tsc --noEmit`, `npx expo lint`, `npm test -- --runInBand`, `npx expo-doctor` y `npm audit` sin correcciones automáticas.
- Diagnosticar sistema operativo, CPU, memoria, disco, virtualización, Java, Android Studio, SDK, ADB, emuladores, Appium y herramientas relacionadas.
- Identificar brechas frente a la rúbrica y riesgos de seguridad.
- Definir los casos E2E prioritarios TC-01 a TC-08 y la evidencia que debe producir cada uno.

**Criterios de aceptación**

- El estado actual, las versiones y los resultados de comandos quedan documentados.
- Las limitaciones del equipo determinan si un emulador Android es razonable y qué configuración liviana se recomienda.
- Los hallazgos distinguen hechos comprobados de pendientes que requieren hardware, instalación o autorización.
- La implementación de autenticación y permisos queda descrita sin exponer credenciales ni datos sensibles.
- Existe una rutina reproducible de auditoría de dependencias y seguridad.

**Evidencias**

- Salida de TypeScript, lint, Jest, Expo Doctor y `npm audit`.
- Diagnóstico no destructivo del equipo y detección de herramientas.
- Matriz de brechas por indicador y lista de riesgos.
- `BRIEF.md`, `PLAN.md`, `AGENTS.md` y `docs/MEMORY.md` actualizados.

### Brechas iniciales por indicador

| Indicador | Estado al cierre de Etapa 0 | Brecha comprobada |
|---|---|---|
| Configuración de emuladores (30%) | No disponible en el equipo auditado. | Faltan Android Studio, SDK, ADB y un AVD; tampoco se confirmó la aceleración efectiva. No hay validación física reciente de cámara, GPS ni SecureStore en este entorno. |
| Técnicas de depuración (40%) | BUG-03 corregido en el arnés Jest; TypeScript, lint y Jest completo pasan. | No hay debugger/perfilado ejecutado sobre la superficie nativa; BUG-02 queda cerrado como limitación del emulador. |
| Pruebas automatizadas (30%) | Parcial. Hay 3 suites Jest nativas con 10 pruebas aprobadas. | No hay Appium ni casos E2E TC-01 a TC-08. Faltan pruebas web y pruebas de seguridad para sesión inválida, fallos de almacenamiento, migraciones, permisos bloqueados y aislamiento web. |

### Corrección de BUG-03

- Causa: `__tests__/task-capture.native.test.tsx` esperaba mediante `waitFor` una referencia global asignada por el mock de `CameraView` dentro del `Modal` nativo. Esa sincronización podía quedar bloqueada y producir el timeout histórico.
- Corrección mínima: el mock ejecuta `onCameraReady` al montarse con `useEffect`; se eliminó el estado global y la espera de la referencia. No se aumentó el timeout ni se modificó código funcional.
- Verificación: `npm test -- --runInBand`, `npx tsc --noEmit` y `npx expo lint` terminan con código 0. Evidencias: `docs/evidencias/evaluacion-3/bug-03-jest-antes.txt` y `bug-03-resultados-despues.txt`.

### Etapa 1 — Emuladores y compatibilidad

**Actividades**

- Instalar o habilitar únicamente las herramientas aprobadas después de la Etapa 0.
- Configurar un AVD Android liviano con una versión compatible con Expo SDK 57.
- Comprobar arranque, conexión ADB, ejecución de la app y permisos de cámara y ubicación.
- Comparar el flujo en emulador Android, Expo Go o development build y web cuando corresponda.

**Criterios de aceptación**

- El AVD inicia de forma reproducible y ADB lo detecta.
- La app carga y conserva sus flujos existentes.
- Se registra el resultado de cada escenario de compatibilidad y permiso.

**Evidencias**

- Configuración del AVD, versiones instaladas, capturas y bitácora de escenarios.

### Etapa 2 — Depuración, rendimiento y estabilidad

**Actividades**

- Reproducir errores observados en Etapa 1.
- Usar logs, debugger y herramientas de rendimiento disponibles en el entorno aprobado.
- Revisar carga de tareas, persistencia, migración, archivos de fotos y permisos.
- Corregir solo defectos confirmados y verificar regresiones con Jest y el emulador.

**Criterios de aceptación**

- Cada defecto tiene reproducción, causa, corrección mínima y comprobación posterior.
- No se introducen cambios de arquitectura sin necesidad demostrada.

**Evidencias**

- Registro de reproducción antes/después, logs relevantes y resultados de comprobación.

### Etapa 3 — Appium y pruebas automatizadas E2E

**Actividades**

- Configurar Appium y el driver UiAutomator2 aprobado para Android 14 / API 34.
- Automatizar los casos prioritarios:
  - TC-01: inicio de sesión correcto.
  - TC-02: inicio de sesión incorrecto.
  - TC-03: creación de tarea.
  - TC-04: validación de campos obligatorios.
  - TC-05: edición de tarea.
  - TC-06: eliminación de tarea.
  - TC-07: persistencia al reiniciar la aplicación.
  - TC-08A: captura y adjunto de fotografía desde el formulario de creación preparado manualmente.
  - TC-08B: obtención de ubicación GPS desde el formulario de creación preparado manualmente.
  - No se realizarán más intentos del TC-08 completo.
- Mantener Jest como prueba rápida de unidades y módulos aislados.
- Añadir comprobaciones de seguridad E2E para sesión, aislamiento, datos sensibles y permisos.

**Criterios de aceptación**

- Los casos E2E son repetibles únicamente en el AVD Android 14 / API 34 seleccionado y no dependen de datos personales.
- Los casos de seguridad verifican que una sesión no lea ni modifique tareas de otra cuenta.
- Los permisos denegados no exponen datos ni impiden guardar una tarea sin el dato opcional.

**Evidencias**

- Scripts de Appium, logs, resultados por caso, capturas y reporte de fallos.

### Estado de inicio de la Etapa 3

- Entorno operativo: Android `14` / API `34`, AVD `Small_Phone_API_34`, emulador `emulator-5554`, Expo Go `57.0.9` y Metro conectado por `adb reverse tcp:8100 tcp:8100`.
- Appium `4.1.0` y UiAutomator2 `10.8.0` instalados. `appium driver doctor uiautomator2` reporta 0 correcciones requeridas; bundletool, FFmpeg y GStreamer quedan como opcionales no necesarios para la prueba básica.
- Prueba básica aprobada: sesión UiAutomator2 contra `host.exp.exponent`, detección del control `Adjuntar foto`, verificación de visibilidad y captura de pantalla.
- No se generó compilación nativa ni se modificó código funcional. Se implementó el runner de evidencia `scripts/appium-e2e.mjs` y se ejecutó la suite en el AVD aprobado.
- Resultado de la corrida completa: TC-02, TC-03 y TC-04 aprobados; el resto quedó condicionado por el estado de Expo Go y se verificó después con ejecuciones individuales.
- Evidencias conservadas: `docs/evidencias/evaluacion-3/appium-tc-01-08-resultados.json`, `appium-tc-01-08.log`, los resultados/logs finales por caso y las capturas visibles bajo `capturas-appium/`.
- El runner admite ejecución individual con `APPIUM_CASE`, `APPIUM_ATTEMPT` y `APPIUM_MANUAL_STATE=true`. Los intentos repetitivos sin información adicional se retiraron de la carpeta de evidencias.
- La división aprobada de periféricos mantiene la trazabilidad del runner: `TC-08A` solo captura y adjunta una foto; `TC-08B` solo obtiene GPS. Estos identificadores no equivalen a las etiquetas `TC-08` de las fotografías definitivas del informe.
- Resultado `TC-08A`, único intento: no aprobado antes de pulsar `Adjuntar foto` porque el estado manual no coincidía con el protocolo. Evidencias: `appium-tc-08a-intento-1-resultados.json`, su log y `capturas-appium/TC-08-perifericos-permisos-camara.png`.
- Resultado `TC-08B`, único intento: aprobado; mostró `Ubicación registrada: -33.4489, -70.6693`. Evidencias: `appium-tc-08b-intento-1-resultados.json`, su log y `capturas-appium/TC-08-perifericos-permisos-gps.png`.
### Cierre de Appium y seguridad automatizada

- Se cerraron los casos con el resumen reproducible `appium-cierre.md` y los resultados finales conservados en `docs/evidencias/evaluacion-3/`.
- Resultado final: TC-01, TC-02, TC-03, TC-04, TC-05, TC-06, TC-07 y TC-08B aprobados; TC-08A no aprobado por estado manual no conforme. No se harán más intentos de TC-08A ni del flujo TC-08 completo.
- Se añadieron únicamente comprobaciones de seguridad para validación de credenciales, sesión nativa inválida, permiso de cámara bloqueado y aislamiento web de tareas.
- Jest final: 4 suites y 14 pruebas aprobadas. TypeScript y Expo lint también terminaron con código 0.
- Expo Doctor final: 21/21 comprobaciones aprobadas después de actualizar los paquetes patch compatibles con SDK 57.
- `npm audit` pasó de 42 vulnerabilidades (1 crítica, 5 altas, 35 moderadas y 1 baja) a 32 (0 críticas, 3 altas, 29 moderadas y 0 bajas) tras `npm audit fix` sin `--force`.
- Se corrigieron las vulnerabilidades transitivas compatibles. No se forzaron cambios mayores: las altas restantes dependen de Expo Router 58; `glob`/`minimatch` requieren cambios incompatibles y `uuid` no ofrece corrección.
- Las fotografías `TC-01` a `TC-09` son comprobaciones funcionales complementarias definitivas para el informe; no sustituyen la matriz Appium. La cámara se comprobó satisfactoriamente desde un dispositivo físico mediante Expo Go.
- La limitación pendiente se restringe al JPEG negro producido por el emulador; no queda pendiente una validación física de cámara.


### Etapa 4 — Auditoría final, evidencias, documentación y GitHub

**Actividades**

- Ejecutar las comprobaciones finales y revisar el estado de dependencias.
- Consolidar evidencias de emuladores, depuración, Jest, Appium y seguridad.
- Actualizar la documentación final y revisar que no haya secretos ni datos personales.
- Preparar cambios para GitHub únicamente con autorización explícita.

**Criterios de aceptación**

- La matriz de rúbrica tiene evidencia para los tres indicadores.
- Las pruebas automatizadas, las limitaciones y los riesgos están declarados sin inventar resultados.
- La documentación y el estado del repositorio son reproducibles por otra persona.

**Evidencias**

- Informe final, matriz de cobertura, bitácora de comandos, capturas y enlaces autorizados.

## Rutina periódica de seguridad

La auditoría automática semanal se ejecuta en GitHub Actions mediante [`.github/workflows/security-audit.yml`](.github/workflows/security-audit.yml), cada lunes a las 09:00 UTC, y también puede iniciarse manualmente. Usa `npm ci` y falla ante vulnerabilidades altas o críticas.

Para la comprobación local, ejecutar desde la raíz del proyecto:

```bash
npm audit
npx expo-doctor
npm test -- --runInBand
npx tsc --noEmit
npx expo lint
```

Las correcciones de dependencias se aplican solo después de revisar compatibilidad con Expo; no ejecutar `npm audit fix --force` ni actualizar versiones mayores del SDK.

## Estado de cierre documental

La Evaluación III queda documentada con resultados de Jest, Appium, seguridad, auditorías y limitaciones. No se repite Appium durante este cierre. La publicación en GitHub y cualquier commit o push requieren autorización explícita.
