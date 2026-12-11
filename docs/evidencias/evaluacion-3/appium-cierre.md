# Cierre de pruebas Appium

## Entorno

- Android 14 / API 34.
- AVD `Small_Phone_API_34`, dispositivo `emulator-5554`.
- Expo Go `57.0.9`, compatible con el proyecto Expo SDK 57.
- Appium `4.1.0` y UiAutomator2 `10.8.0`.

## Resultado final por caso

| Caso | Resultado | Evidencia principal |
|---|---|---|
| TC-01 | Aprobado en ejecución individual: login válido mostró `Nueva tarea`, usuario y cierre de sesión. | `appium-tc-01-intento-1-resultados.json`, `appium-tc-01-intento-1.log`, `capturas-appium/TC-01-login-exitoso.png` |
| TC-02 | Aprobado: credenciales incorrectas mostraron error y no abrieron la lista. | `appium-tc-01-08-resultados.json`, `appium-tc-01-08.log`, `capturas-appium/TC-02-login-incorrecto.png` |
| TC-03 | Aprobado: la tarea válida apareció en la lista. | `appium-tc-01-08-resultados.json`, `appium-tc-01-08.log`, `capturas-appium/TC-03-crear-tarea.png` |
| TC-04 | Aprobado: guardar permaneció deshabilitado con campos obligatorios vacíos. | `appium-tc-01-08-resultados.json`, `appium-tc-01-08.log`, `capturas-appium/TC-04-validacion-campos.png` |
| TC-05 | Aprobado en el segundo intento individual sobre `Riego hortalizas`; el título actualizado apareció en la lista. | `appium-tc-05-intento-2-resultados.json`, `appium-tc-05-intento-2.log`, `capturas-appium/TC-05-editar-tarea.png` |
| TC-06 | Aprobado: la confirmación eliminó una tarea. | `appium-tc-06-intento-1-resultados.json`, `appium-tc-06-intento-1.log`, `capturas-appium/TC-06-Eliminar tarea-confirmacion.png` |
| TC-07 | Aprobado en el segundo intento: `Riego hortalizas` conservó título y descripción tras cerrar y reabrir Expo Go. | `appium-tc-07-intento-2-resultados.json`, `appium-tc-07-intento-2.log`, `capturas-appium/TC-07-persistencia-reinicio.png` |
| TC-08A | No aprobado: el único intento no alcanzó `Adjuntar foto` porque el estado manual no coincidía con el protocolo. | `appium-tc-08a-intento-1-resultados.json`, `appium-tc-08a-intento-1.log`, `capturas-appium/TC-08-perifericos-permisos-camara.png` |
| TC-08B | Aprobado: el formulario mostró la coordenada GPS inyectada. | `appium-tc-08b-intento-1-resultados.json`, `appium-tc-08b-intento-1.log`, `capturas-appium/TC-08-perifericos-permisos-gps.png` |
 
## Limitaciones conservadas

- No se realizarán más intentos del TC-08 completo ni de TC-08A, según la decisión vigente del plan.
- Se conservaron la corrida completa y los resultados finales por caso; se retiraron intentos repetitivos sin información adicional.
- El AVD generó JPEG negro aunque la vista previa mostró una escena; el original y el persistido coincidieron byte a byte. Se conserva como limitación del emulador, no como corrección pendiente de Hazlo.
- La cámara se comprobó satisfactoriamente desde un dispositivo físico mediante Expo Go. La limitación del JPEG negro no se extiende a esa comprobación.
- Los warnings visuales/runtime de Expo Go no bloquearon los casos aprobados.

## Fotografías definitivas del informe

Las capturas `TC-01` a `TC-09` conservadas en `capturas-appium/` son comprobaciones funcionales complementarias para el informe académico. No sustituyen los resultados automatizados de esta matriz ni convierten `TC-08A` en un caso Appium aprobado. `TC-09` documenta una tarea guardada con fotografía y ubicación GPS.


No se modificaron autenticación, dependencias, código funcional ni configuración nativa como parte del cierre Appium.
