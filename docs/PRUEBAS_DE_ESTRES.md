# Pruebas de estrés

> En curso. Falta agregar: 50 clientes pidiendo a la vez, 10 motorizados tomando el mismo pedido y 100 pantallas en tiempo real.

## 1. Lecturas a la vez (26/12/2026)

**Computadora:** Mac con Apple M2 y 8 GB de memoria, Node 24 y PostgreSQL 18. El servidor, la base y la prueba corrieron en la misma máquina.
**Comando:** `node herramientas/pruebas.cjs carga`. Cada fila dura 4 segundos. "Lento" es el tiempo que no superó el 95 % de las respuestas.

| Consulta | Personas a la vez | Por segundo | Normal | Lento | Errores |
|---|---|---|---|---|---|
| Lista de locales | 20 | 7093 | 2 ms | 5 ms | 0 |
| Lista de locales | 100 | 7861 | 12 ms | 15 ms | 0 |
| Lista de locales | 300 | 7887 | 35 ms | 46 ms | 0 |
| Carta | 20 | 384 | 51 ms | 66 ms | 0 |
| Carta | 100 | 403 | 254 ms | 282 ms | 0 |
| Carta | 300 | 440 | 762 ms | 851 ms | 0 |
| Pedidos del dueño | 20 | 41 | 525 ms | 677 ms | 0 |
| Pedidos del dueño | 100 | 54 | 2367 ms | 2520 ms | 0 |

**Qué se ve**
- Nada falló: todas las respuestas fueron correctas.
- La lista de locales es rápida porque el servidor la guarda 30 segundos en memoria.
- Lo más lento es "Pedidos del dueño". La prueba pide `/orders` sin filtros y recibe todo el historial: más de 400 pedidos cada vez.
- Las pantallas no lo piden así: usan `active=1` (solo los abiertos) o `closed=N` (los últimos). Conviene medir también esas dos, que son las reales.
