# Plan de caza — Meta Bug Bounty

> Priorizado por **(valor del payout) × (accesibilidad para un hunter web/API solo)**.
> Todo es **manual, con cuentas de prueba y Burp**. Nada de escaneo automático contra producción.

## Cómo se ataca Meta (realidad del target)

- **Casi todo es GraphQL.** Web, IG, Messenger y las apps móviles hablan con `/api/graphql/` (y endpoints `fb_api_req_friendly_name`). El 80% de los bugs buenos de Meta salen de ahí: object-level authz (IDOR), mutations sin autorización, campos que filtran PII.
- **Introspection está apagada**, pero puedes mapear el schema desde el tráfico real: cada acción en la app dispara una query con un `doc_id` / `friendly_name`. Captura con Burp, cataloga, y manipula variables.
- **Dos cuentas de prueba** (A = atacante, B = víctima) son obligatorias para probar IDOR/privacidad sin tocar datos reales.
- **No hay QA público** → disciplina máxima de datos. Si ves PII de un tercero real, aplica el protocolo de /terms/ (detente/notifica/borra/declara).

---

## TRACK A — IDOR / object-level authz en GraphQL  ⭐ empezar aquí
**Paga:** Contact-point deanonymization **$10K** · Page admin disclosure **$5K** · bugs de privacidad.
**Por qué primero:** máxima superficie, más accesible, categorías explícitamente premiadas.
**Skills:** `hunt-graphql`, `hunt-idor`, `hunt-business-logic`

Qué buscar:
1. **Deanonymization de contact point** — cualquier feature que, dado un identificador (uid, username, Page, grupo, evento), devuelva o confirme el **teléfono/email** de un usuario. Flujos clásicos: "find friends / contact import", recuperación de cuenta (¿revela parte del tel/email sin auth?), audiencias de Ads, invitaciones, APIs de business.
2. **Page admin disclosure** — ¿alguna query/mutation revela **quién administra una Page** a un no-admin? Mira page roles, insights, business asset management.
3. **IDOR genérico** — en cada mutation/query con un ID de objeto (post, comment, álbum, mensaje, orden, asset de business), reemplázalo por un objeto de la cuenta B. ¿Lees/editas/borras algo que no es tuyo? → prueba con A↔B, nunca con terceros.

Método: navega la app con cuenta A + Burp → cataloga cada `friendly_name` + variables en `notes.md` → por cada uno, intercambia IDs por objetos de B → documenta diffs de respuesta.

---

## TRACK B — Account Takeover chains
**Paga:** ATO **$130K** · 2FA bypass **$20K** (categoría aparte).
**Skills:** `hunt-ato`, `hunt-oauth`, `hunt-forgot-password`, `hunt-mfa-bypass`, `hunt-session`, `hunt-jwt-crypto`

Qué buscar:
1. **OAuth / "Login with Facebook"** (`hunt-oauth`, 19 reports) — `redirect_uri` laxo, robo de `code`/token, `state` ausente/CSRF, account-linking CSRF. Ojo: Meta es el *IdP* — bugs en el flujo de FB Login que permitan robar el token de sesión de otro sitio o encadenar a ATO.
2. **Recuperación de cuenta** (`hunt-forgot-password`) — token en el body de la respuesta, token no invalidado tras uso, sin rate-limit en el envío, link que funciona desde otra IP/navegador.
3. **2FA bypass** (`hunt-mfa-bypass`) — OTP sin rate-limit (keyspace 10⁶), replay del código, salto del paso de MFA navegando directo al post-login, downgrade de factor, recovery-codes expuestos en `/api/me`.
4. **Chain ATO** — cookie/token leak + oráculo de contraseña + cambio de contraseña sin step-up = ATO persistente. Demuéstralo siempre tomando control de **tu propia** cuenta B desde la sesión de A.

---

## TRACK C — Business logic / dinero
**Paga:** variable, pero el impacto financiero sube severidad.
**Skills:** `hunt-business-logic`, `hunt-fintech-graphql`

Superficies: **Meta Pay**, facturación de **Ads** (Ads Manager, Business Suite), monetización de creators, créditos/cupones, stars/regalos. Busca: manipulación de precio/cantidad (negativos, decimales, overflow), race conditions en cupones/pagos (`hunt-race-condition`), idempotency-key bypass → double-spend, mass-assignment en campos de rol/verificación/precio.

---

## TRACK D — Meta AI / LLM  (superficie nueva)
**Paga:** Meta dice estar "interesado" en bugs de privacidad/seguridad en LLMs (p.ej. extracción de datos de entrenamiento).
**Skills:** `hunt-llm-ai`, `hunt-rag-vector`

Target: `meta.ai` y features de IA en IG/WhatsApp/Messenger. Busca: inyección indirecta que exfiltre datos vía tool-use, cross-tenant leak (IDOR-via-AI), extracción verificable de datos de entrenamiento o system-prompt. **Confabulación ≠ finding** — exige reproducibilidad.

---

## Pipeline de validación y reporte (por CADA lead, sin excepción)

1. `/triage` → **7-Question Gate** (`triage-validation`) antes de escribir nada. Mata falsos positivos.
   - ¿El asset está in-scope? ¿El impacto está en la lista premiada? ¿Lo reproduces con cuentas de prueba? ¿No es un false-positive conocido (Linkshim, perfil público, CDN cruda…)?
2. `/validate` → los 4 gates completos.
3. `evidence-hygiene` **antes** de cualquier screenshot — redacta cookies/PII, sanitiza HARs. Evidencia → `evidence/` (gitignored).
4. `/report` (`report-writing`) → cuerpo listo para el portal. Una issue por reporte. Envía en https://bugbounty.meta.com/report/
5. Apunta el ID en `submissions.txt`.

## 🚫 No hacer (= cierre + riesgo de ban)
- Nada de `/autopilot`, nuclei, fuzzing masivo o scanners contra producción de Meta.
- Nada de tocar cuentas/datos de usuarios reales. Solo A↔B.
- No reportar false positives: open redirect de Linkshim, foto/info de perfil pública, "puedo mensajear a cualquiera", URL cruda de CDN, password case-insensitive.
- Nada de DoS ni degradación del servicio. Nada de ingeniería social.
- Bugs en apps/sitios de terceros que integran con Meta → fuera (salvo observación pasiva).

## Primer movimiento sugerido
Monta A + B + Burp, entra a Facebook/IG con A, y durante 30-40 min **solo cataloga GraphQL**: cada `friendly_name` + sus variables → `notes.md`. De ahí sale el mapa de ataque de Track A. Cuando tengas el catálogo, dime y escogemos el primer `friendly_name` con olor a IDOR para trabajarlo paso a paso.
