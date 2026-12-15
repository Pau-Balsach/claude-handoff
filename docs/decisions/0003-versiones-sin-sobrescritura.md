# ADR-0003 Versiones: nunca eliminar ni sobrescribir
Estado: aceptada (decision 7). El motor crea una `FileVersion` por operacion, incluso fallidas o de contenido
desconocido. La eleccion de "version final" (fase 4) sera por puntuacion explicable con confirmacion humana si hay ambiguedad.
