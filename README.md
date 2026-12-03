# Vedara Web

## Proposito
Landing page estatica de lujo para Vedara (experiencias, villas, yates y concierge en Ibiza), desplegada en Vercel.

## Comandos
- Desarrollo local: abrir `web.html` en navegador.
- Deploy produccion: `vercel --prod --yes`
- Estado git: `git status`

## Variables de entorno
Para envio de formularios (API en Vercel):

- `RESEND_API_KEY`: API key de Resend.
- `MAIL_TO`: correo destino de leads (recomendado `sales@vedara.eu`).
- `MAIL_FROM`: remitente autorizado en Resend (ejemplo `Vedara Website <onboarding@resend.dev>` o dominio verificado propio).
- `SUPABASE_URL`: URL del proyecto Supabase.
- `SUPABASE_SERVICE_ROLE_KEY`: service role key de Supabase (solo servidor).
- `ADMIN_API_KEY`: clave para endpoints internos operativos.

## Base de datos operativa
- Esquema SQL: `db/schema.sql`
- Datos iniciales: `db/seed.sql`

Flujo recomendado:
1. Ejecutar `db/schema.sql` en Supabase SQL editor.
2. Ejecutar `db/seed.sql` para cargar productos/proveedores base.
3. Configurar variables de entorno en Vercel.
4. Redeploy de produccion.

Endpoint interno (solo operacion):
- `GET /api/internal/leads?limit=50`
- Header requerido: `x-admin-key: <ADMIN_API_KEY>`

Busqueda avanzada (home):
- API: `GET /api/search`
- Filtros soportados: `checkIn`, `checkOut`, `activity`, `conciergeMode`, `conciergeService`, `carClass`, `guests`, `north`, `south`, `east`, `west`
- Actividades: villas, yates, water sports, concierge (paquete + individual), car rental (standard, premium, luxury)

## Catalogo de villas y barcos de los PDFs
- Datos revisados: `lib/catalog.js` (11 villas y 6 barcos). `GET /api/search?catalog=all` devuelve solo los campos publicos sin consultar Supabase.
- El catalogo reutiliza la funcion del buscador para mantener el despliegue dentro del limite de 12 funciones del plan Hobby de Vercel.
- Las colecciones de la home y `/api/search` usan este catalogo para villas y barcos en lugar de las antiguas fichas de ejemplo. Los demas servicios conservan su fuente de Supabase.
- Esta primera incorporacion es local y versionada: no modifica Supabase ni crea proveedores. Las fichas de `/ops` no editan este catalogo; su sincronizacion con el panel queda pendiente.
- No se anuncian importes: ni fichas, ni resultados, ni campos de precio en las respuestas publicas del catalogo/buscador. Las tarifas internas de operaciones se conservan.
- Los puntos son centros aproximados de zonas, no coordenadas privadas. Alen: Sant Rafel; Amazonico: Sant Jordi (confirmados por el propietario).
- Can Goi no tiene una zona suficientemente concreta; varios barcos no tienen puerto base confirmado. Esas fichas se muestran sin marcador hasta confirmarlas.
- No se deduce capacidad a partir del numero de habitaciones. Los datos no confirmados se muestran como consulta.
- Los PDFs no son un calendario: las fechas solicitadas NO acreditan disponibilidad de villas/barcos. Se confirma personalmente. Capacidades desconocidas permanecen en resultados aunque se seleccione un numero de huespedes, indicando que deben consultarse.
- Los slugs elegidos se envian mediante el formulario existente y se guardan en la solicitud y las notas del interes. El endpoint interno autenticado incluye estos slugs; no se asigna un proveedor inventado.
- Los originales de `PDFs/` no se publican (`.vercelignore`): pueden contener tarifas, mapas privados o contactos de terceros. Solo se publican fotografias seleccionadas en `assets/catalog/`.
- El video MOV queda como material fuente privado, pendiente de conversion, revision y una futura integracion web.

Fichas individuales de producto:
- Las imagenes y los titulos del catalogo y del buscador enlazan a `/experiencias/<slug>?lang=es` (tambien EN/AR). Las galerias de coches y deportes acuaticos de la home abren sus fichas.
- `producto.html`, `assets/product.css` y `assets/product.js` muestran un unico producto, sin recomendaciones de otros productos ni tarifas.
- Las descripciones revisadas de villas y barcos estan en `lib/catalog-descriptions.js`. Los datos desconocidos siguen pendientes de consulta.
- `GET /api/search?listing=<slug>` reutiliza el buscador: no agrega funciones serverless. Valida el slug y devuelve `400`, `404` o `503` segun el caso.
- Los servicios de Supabase solo se muestran si estan activos; no se publican datos de proveedor, campos de precio ni JSON interno. Sus descripciones operativas de texto libre no se publican: hasta revisarlas, la ficha utiliza un texto de consulta traducido y sin tarifas.
- El boton de solicitud vuelve a `/?product=<slug>&lang=es#booking`, conserva el producto seleccionado y el idioma. La ruta de detalle funciona al abrir enlaces directamente o recargar.

Regenerar fotografias (Node con las dependencias actuales; optimizacion en Windows):
1. `node scripts/extract-catalog-images.js`
2. `pwsh -File scripts/optimize-catalog-images.ps1`
3. Revisar visualmente todas las fotografias antes de publicar: algunas portadas contienen composiciones o nombres inconsistentes.

Pruebas locales, sin escrituras de datos ni servicios externos:
- `node --test tests/catalog.test.js`
- `tests/browser-smoke.js` comprueba la home en Edge con Playwright instalado aparte. Usar `PLAYWRIGHT_PATH` para indicar su modulo y `SMOKE_OUTPUT` para guardar capturas opcionales. No requiere dependencias adicionales de produccion.
- `node tests/product-browser-smoke.js` comprueba enlaces de imagen, teclado, fichas individuales, recarga, solicitud, arabe RTL, errores y movil con la misma configuracion de Playwright.

## Portal operativo seguro
- URL interna: `/ops` (rewrite a `ops.html`).
- Endpoints auth: `POST /api/ops/auth/login`, `GET /api/ops/auth/me`, `POST /api/ops/auth/logout`.
- Endpoints CRUD listings: `GET|POST /api/ops/listings`, `POST /api/ops/listings-update`, `POST /api/ops/listings-delete`.
- Endpoints CRUD providers: `GET|POST /api/ops/providers`, `POST /api/ops/providers-update`, `POST /api/ops/providers-delete`.

Variables adicionales recomendadas:
- `OPS_SESSION_COOKIE` (opcional, default `vedara_ops_session`)
- `OPS_SESSION_TTL_HOURS` (opcional, default `12`)

Bootstrapping de usuario operativo:
1. Generar hash de password local:
   - `node -e "const {hashPassword}=require('./lib/ops-auth'); console.log(hashPassword('TU_PASSWORD_SEGURA'))"`
2. Insertar usuario en Supabase (ejemplo admin):
   - `insert into ops_users (email, role, password_hash, mfa_enabled, mfa_secret, active) values ('ops-admin@vedara.eu','admin','<HASH>',true,'<BASE32_TOTP_SECRET>',true);`
3. Para roles `editor` o `viewer`, `mfa_enabled` puede ser `false`.

Notas de seguridad:
- Admin requiere MFA TOTP habilitado (`mfa_enabled=true` + `mfa_secret` base32).
- Sesiones con cookie `HttpOnly`, `Secure`, `SameSite=Strict`.
- Endpoints mutables exigen `x-csrf-token`.
- Borrado de listings es soft delete (`active=false`, `deleted_at` no nulo).

SQL adicional sugerido:
- Ejecutar nuevamente `db/schema.sql` para aplicar campos nuevos de `providers` y `listings`.
- Bootstrap opcional de usuarios operativos: `db/ops_bootstrap.sql`.

## Dependencias
- Runtime: navegador web moderno
- Infra deploy: Vercel CLI
- Control de versiones: Git + GitHub

## Riesgos operativos
- Cambios globales de texto por reemplazo masivo pueden alterar copy no deseado.
- Cambios de branding pueden desalinear textos en i18n si no se valida en los 3 idiomas.
- Cambios en `vercel.json` pueden romper enrutamiento de la ruta raiz (`/`).
