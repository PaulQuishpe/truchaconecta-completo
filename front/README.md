# front · Capa de presentación (app móvil)

React Native + Expo SDK 58 + TypeScript + Expo Router.

Módulos (`src/modules/`): `auth`, `ventas`, `reservas`, `importaciones`, `historial`, `avisos` y
`perifericos` (GPS, cámara, QR, huella, vibración, notificaciones). Las pestañas cambian según el rol
(`src/app/(app)/(tabs)/_layout.tsx`). Cada módulo tiene sus capas:

```
domain/          entidades, reglas de validación y puertos (TypeScript puro, sin React)
application/     casos de uso (CrearLote, IniciarSesion, ...)
infrastructure/  repositorios que llaman a la API y adaptadores del teléfono
presentation/    pantallas, componentes y hooks de React
```

`src/core/api/` guarda el JWT en SecureStore y lo renueva solo; `VigilanteInactividad` cierra la
sesión tras `EXPO_PUBLIC_INACTIVIDAD_MIN` minutos sin uso. Instrucciones completas en el README de la raíz.
