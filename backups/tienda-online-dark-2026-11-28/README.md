# Respaldo · Tienda online tema oscuro (28 nov 2026)

Copia del diseño anterior de la Tienda online (tema oscuro) antes del cambio a tema claro.

## Contenido
- `tienda-online/` → copia completa de `src/features/tienda-online/`.
- `shared-ui/` → copia de los componentes compartidos usados por la tienda.
- `tailwind.config.js` → configuración anterior.

## Cómo restaurar
Copiar de vuelta:

```powershell
Copy-Item "$PSScriptRoot\tienda-online\*" "D:\Work\Proyectos\front-pm\src\features\tienda-online\" -Recurse -Force
Copy-Item "$PSScriptRoot\shared-ui\*" "D:\Work\Proyectos\front-pm\src\shared\components\ui\" -Force
Copy-Item "$PSScriptRoot\tailwind.config.js" "D:\Work\Proyectos\front-pm\tailwind.config.js" -Force
```

Después ejecutar `npm run build` para validar.
