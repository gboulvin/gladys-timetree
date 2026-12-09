# TimeTree

Muestra sus calendarios familiares compartidos de TimeTree (solo lectura) en la vista de calendario de Gladys y los pone a disposición de las escenas y del asistente.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **TimeTree** y haga clic en **Instalar**.
3. Espere a que el contenedor se inicie.

## Configuración

En el bloque **Mis calendarios** de la página de la integración, cada usuario introduce el correo y la contraseña de su cuenta de TimeTree y hace clic en **Activar** (activar equivale a dar su consentimiento). Use el acceso por correo de TimeTree: las cuentas creadas con Google, Apple o LINE necesitan antes una contraseña definida en TimeTree. El ajuste global **Intervalo de sincronización** es de 15 minutos por defecto (mínimo 5 minutos). Después elija qué calendarios sincronizar y cuáles compartir con el hogar.

## Límites

TimeTree ya no tiene API pública: la integración usa los puntos de acceso privados de la aplicación web, que pueden cambiar sin aviso. La sincronización es unidireccional (de TimeTree a Gladys) y abarca desde el mes pasado hasta 12 meses adelante. Los eventos recurrentes solo aparecen con su primera ocurrencia. El servicio es solo en la nube y está disponible en todo el mundo. Sin disparadores, acciones de escena ni widgets: Gladys no los ofrece para integraciones de calendario.
