# Valora Inmo Smart — Stack Propio (Next.js + Supabase + Vercel + Gemini API)

Réplica completa e independiente de **Valora Inmo Smart** (sin límites de créditos de Base44), preparada para continuar con las **Semanas 2–8** del Caso de Estudio.

## Arquitectura

- **Frontend Mobile-First (`src/app/`)**:
  - `/` (`page.tsx`): Landing corporativa dual (Propietarios + Compradores) con valor UF del día y vista previa del Pool C2C.
  - `/tasador` (`tasador/page.tsx`): Wizard en 3 pasos → Teaser en UF/CLP + demanda diferenciada → Gate de contacto → Reporte completo con `asesor_tasacion` + botón *"Publicar en el Pool (sin exclusividad)"*.
  - `/compradores` (`compradores/page.tsx`): Simulador de capacidad de compra (tope dividendo 25% de renta + **3 escenarios de tasa: 3,5% / 4,0% / 4,5%**) + resumen con `analista_mercado` + Pool compatible + modal *"Manifestar interés"*.
  - `/admin` (`admin/page.tsx`) y `/login` (`login/page.tsx`): Panel protegido con Supabase Auth para aprobar propiedades del Pool, revisar leads y gestionar matches.
- **Backend & Agentes (`src/app/api/`)**:
  - `/api/uf`: Valor diario de la UF desde `mindicador.cl/api/uf` con respaldo en tabla `uf_cache` de Supabase y fallback local.
  - `/api/agents/asesor-tasacion`: Cálculo paramétrico determinista + redacción ejecutiva con Gemini (`gemini-3.5-flash-lite` con respaldo en cascada).
  - `/api/agents/analista-mercado`: Cálculo financiero determinista + matching C2C + análisis con Gemini.
  - `/api/pool/publish` y `/api/matches`: Persistencia en Supabase + disparo de webhooks (`N8N_WEBHOOK_URL`, `MAKE_WEBHOOK_URL`, `HUBSPOT_WEBHOOK_URL`).
- **Analítica (`src/lib/analytics.ts` + `src/app/layout.tsx`)**:
  - Contenedor Google Tag Manager (`NEXT_PUBLIC_GTM_ID`) y eventos exactos del embudo (`step_1_location`, `step_2_sqm_condition`, `teaser_viewed`, `contact_submitted`, `pool_opt_in`, `buyer_capacity_calculated`, `buyer_interest_submitted`).

## Puesta en marcha

1. **Supabase**:
   - Crea un proyecto en Supabase.
   - En **SQL Editor**, ejecuta primero [`supabase/schema.sql`](./supabase/schema.sql) y luego [`supabase/seed.sql`](./supabase/seed.sql).
   - En **Authentication → Users**, crea al menos 1 usuario para ingresar a `/admin`.
2. **Google AI Studio**:
   - Genera una API key gratuita (`GEMINI_API_KEY`).
3. **Variables de entorno**:
   - Copia `.env.example` a `.env.local` y completa tus claves.
4. **Desarrollo local**:
   ```bash
   npm run dev
   ```
5. **Deploy en Vercel**:
   - Sube este repositorio a GitHub e impórtalo en Vercel.
   - Agrega las variables de `.env.example` en Vercel → Settings → Environment Variables y despliega.
