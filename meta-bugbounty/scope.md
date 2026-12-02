# Scope — Meta Bug Bounty

> Programa **self-hosted** (NO HackerOne). Portal: https://bugbounty.meta.com
> Scope: https://bugbounty.meta.com/scope/ · Términos: https://bugbounty.meta.com/terms/
> Reportar: https://bugbounty.meta.com/report/ (una sola issue por reporte) · Anónimo: /report/anonymous/
>
> ⚠️ Datos capturados de las páginas oficiales el 2026-11-28. El scope cambia:
> **re-verifica en /scope/ y /terms/ antes de probar cualquier cosa.**

## In scope (lo que nombra la tabla "Program scope examples")

| Producto | Dominios web | Apps / HW / stack |
|---|---|---|
| **Facebook** | facebook.com, fb.com, fb.me, thefacebook.com, m.facebook.com | Facebook, Facebook Lite, Meta Business Suite, Meta Ads Manager |
| **WhatsApp** | www.whatsapp.com, web.whatsapp.com, whatsapp.net, blog/translate.whatsapp.com | WhatsApp, WhatsApp Business · **Private Processing** (solo por invitación) |
| **Instagram** | instagram.com, threads.com | Instagram, Threads, Instagram Lite, Boomerang, Hyperlapse, Layout |
| **Messenger** | messenger.com | Messenger, Messenger Kids |
| **Meta AI** | meta.ai | App Meta AI |
| **Muse** | muse.ai | App Muse |
| **Meta Quest** | meta.com/quest/, oculus.com, communityforums.atmeta.com | Todo el HW first-party + apps PC/móvil first-party |
| **Ray-Ban Meta** | — | HW first-party, firmware, app Meta View (ray-ban.com NO) |
| **Meta / Workplace / Free Basics** | meta.com, freebasics.com | Workplace, Free Basics |
| **Open source** | — | github.com/facebook/* y github.com/facebookincubator/* |
| **Mapillary** | mapillary.com | App Mapillary |

## Out of scope / False positives (NO reportar — cierre inmediato + daño a reputación)

**Out of scope:**
- Spam o ingeniería social · Ataques de denegación de servicio (DoS)
- Content injection (HTML injection, content spoofing) **salvo** que demuestres riesgo significativo
- Apps/sitios de terceros que integran con Meta (incl. la mayoría de `apps.facebook.com`)
- Ejecutar scripts en dominios sandbox: `fbrell.com`, `fbsbx.com`
- Crash reports móviles no reproducibles en OS actualizado / dispositivos de los últimos 2 años

**False positives (conocidos — ni los mires):**
- Open redirects (los redirects de **Linkshim** no son open redirect)
- Fotos de perfil públicas · Info de perfil pública (nombre, username, portada…)
- Poder enviar mensajes a cualquiera en Facebook · URLs crudas de CDN de imágenes
- Contraseñas case-insensitive · Falta de atribución en posts de páginas

**Terceros (caso especial):** solo en scope si lo hallas por *observación pasiva* de tráfico, o con autorización del propio tercero. SQLi/XSS/open-redirect/IDOR en terceros están **estrictamente fuera**. Aplica en general solo si pueden verse afectados >200,000 usuarios de FB.

## Focus areas / Bounty bands (máximos por categoría, USD, antes de bonus)

| Categoría | Máx. | Skills del bundle que aplican |
|---|---|---|
| Mobile RCE / WhatsApp Private Processing / Muse VM Escape | **$300K** | (binario/HW — fuera del alcance de este bundle) |
| **Account Takeover** | **$130K** | hunt-ato, hunt-oauth, hunt-forgot-password, hunt-session, hunt-jwt-crypto |
| Quest persistent full secure-boot bypass | $30K | (HW — fuera del bundle) |
| **2FA bypass** | **$20K** | hunt-mfa-bypass |
| **Contact-point deanonymization** (resolver tel/email de un user) | **$10K** | hunt-idor, hunt-graphql, hunt-business-logic |
| **Page admin disclosure** (quién administra una Page) | **$5K** | hunt-idor, hunt-graphql |
| Mínimo | $500 | — |

- **Hacker Plus:** auto-enroll; hasta **+30%** de bonus sobre el bounty. Términos: /hackerplus/terms/
- Bounty a discreción de Meta · duplicados → paga el primero · se revoca si no se reclama en 6 meses
- **Data Abuse Bounty** es un programa aparte: /data-abuse/

## Engagement rules / safe harbor (de /terms/ — OBLIGATORIO)

- **Cuentas de prueba SIEMPRE.** Cuenta real solo si no puedes reproducir con una de prueba — y **nunca para testing automatizado** ("except for automated testing"). Cuenta de otra persona = requiere **consentimiento escrito explícito**.
- **Datos de otros usuarios:** no accedas/modifiques sin consentimiento escrito. Si accedes por accidente → **detente, notifica a Meta con descripción completa, borra el dato, decláralo en el reporte.** No lo compartas. Seguir accediendo = pierdes safe harbor.
- **Explota solo para probar.** No pruebes fuera de tu cuenta / cuenta de prueba / cuenta con consentimiento escrito (esto incluye "demostrar riesgo extra" comprometiendo datos de la empresa).
- **Buena fe:** evita violaciones de privacidad y **degradación/interrupción del servicio**.
- **Divulgación:** da a Meta tiempo razonable para investigar y mitigar antes de publicar.
- **Elegibilidad:** no residir/enviar desde país sancionado por EEUU; no ser empleado/contratista/familiar de Meta; 14+ (menores con permiso parental).
- **No contactes al staff** directamente; las dudas van como un nuevo reporte.
- **Safe harbor:** Meta considera estos términos autorización (incl. bajo CFAA) para probar sistemas in-scope en cumplimiento. NO autoriza acceder a datos/cuentas de otros sin consentimiento.

### 🚫 Sobre escaneo automatizado
Las páginas NO publican un rate-limit explícito, pero la regla "**except for automated testing**" deja claro que el testing automatizado con cuenta real no está permitido. **No corras `/autopilot`, nuclei, ni fuzzing masivo contra producción de Meta.** Usa las skills del bundle como *conocimiento/metodología manual* con Burp y cuentas de prueba. Esto además es por qué no lancé escaneo autónomo desde el sandbox.

## Account / testing setup (rellenar antes de empezar)

- **Cuenta de prueba A (atacante):** uid / email:
- **Cuenta de prueba B (víctima):** uid / email:
- **Burp:** proxy capturando TODAS las sesiones de navegador/app de este target
- **App móvil:** Facebook/IG/WhatsApp APK — ¿interceptación configurada? (cert pinning)
- **Entorno:** producción (no hay QA público) — máxima disciplina de datos

## OOS clauses a pre-rebatir en submissions

- "Content injection fuera de scope" → aplica *salvo riesgo significativo*: si tu HTML injection encadena a robo de credenciales/ATO, arguméntalo.
- "Open redirect" → Linkshim NO cuenta; pero un redirect que NO pase por Linkshim y encadene a robo de token OAuth sí es impacto real.
- "User enumeration" → si lo que enumeras es un **contact point** (tel/email ↔ usuario), eso ES la categoría pagada de deanonymization ($10K), no un info-leak trivial.
