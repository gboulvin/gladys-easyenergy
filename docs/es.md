# easyEnergy

Precios dinámicos de electricidad y gas en los Países Bajos (easyEnergy), por hora.

La integración lee las tarifas públicas de easyEnergy (nube, sin cuenta ni clave de API). Está pensada para contratos dinámicos neerlandeses.

## Instalación

1. En Gladys, abra **Integraciones** y después la tienda de integraciones externas.
2. Busque **easyEnergy** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración**:

- **Precios**: con o sin el IVA neerlandés del 21 % (con por defecto).
- **Intervalo de actualización**: frecuencia de las consultas a easyEnergy (15 minutos por defecto, mínimo 5 minutos).
- **Probar la conexión**: consulta easyEnergy y muestra el precio actual.

## Uso

En la pestaña Descubrimiento, añada los dos dispositivos:

- **easyEnergy electricity**: precio actual, de la hora siguiente, medio, más bajo y más alto del día, y precio de inyección, en EUR/kWh.
- **easyEnergy gas**: precio actual, de la hora siguiente y medio del día, en EUR/m³.

Los valores se actualizan cada minuto a partir de las tarifas obtenidas según su intervalo y se guardan en el historial. Los precios de la electricidad de mañana suelen publicarse a media tarde.

## Escenas y paneles

**Disparadores de escena**

- _Nivel de precio de la electricidad cambiado_: la hora actual es barata, normal o cara respecto a la media del día (±10 %). Filtro por nivel; variables: `level`, `price`, `average_price`.
- _Precios de mañana publicados_: variables `date`, `min_price`, `max_price`, `average_price`.

**Acciones de escena**

- _Actualizar los precios_: consulta easyEnergy ahora (electricidad o gas); salidas `price`, `average_price`, `level`.
- _Encontrar la hora de electricidad más barata_: hoy o mañana; salidas `hour` (HH:MM, hora de Ámsterdam), `price`, `average_price`.

**Widget**: _Precios de la energía_ muestra la curva horaria de hoy y mañana, los precios actuales de electricidad y gas, el nivel de precio, la hora más barata y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-easyenergy/issues).
