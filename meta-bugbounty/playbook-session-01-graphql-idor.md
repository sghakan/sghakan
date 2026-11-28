# Playbook — Sesión 1: catálogo GraphQL + primeros IDOR (Track A)

Objetivo: salir de esta sesión con (a) un catálogo de operaciones GraphQL de Meta y
(b) 1-3 candidatos a IDOR para pasar por Gate 0. **Todo manual, cuentas de prueba, Burp.**

## 0. Setup (una vez)

- **Cuenta A** (atacante) y **Cuenta B** (víctima): dos cuentas de prueba de Facebook/IG
  creadas por ti (regla de Meta: solo test accounts). Anótalas en `scope.md`.
- Burp proxeando el navegador. HTTPS intercept activo para `*.facebook.com`,
  `*.instagram.com`, `graph.facebook.com`.
- **No toques datos de terceros reales.** Solo A ↔ B.

## 1. Cómo habla Meta (lo que vas a ver en Burp)

Meta NO usa queries GraphQL crudas con introspection — usa **persisted queries**:

```
POST /api/graphql/            (también www.instagram.com/graphql/query, i.instagram.com/graphql_www)
Content-Type: application/x-www-form-urlencoded

fb_api_req_friendly_name=<NombreDeLaOperacion>
&doc_id=<numero_largo>            <- la query persistida (no editable)
&variables={"...":"<ID_de_objeto>", ...}   <- AQUÍ está el juego
&fb_dtsg=...&__user=<tu_uid>&...
```

La superficie IDOR de Meta = **cambiar un ID dentro de `variables`** sobre un
`friendly_name`+`doc_id` legítimos, reenviado desde la sesión de A.

## 2. Catalogar (30-40 min como cuenta A)

Entra como A con Burp abierto y **ejecuta features que tocan objetos con ID propio**.
Por cada acción, en Burp HTTP history filtra por `/graphql` y apunta en `notes.md`:

| friendly_name | doc_id | variable(s) con ID de objeto | tipo de objeto | ¿devuelve datos privados? |
|---|---|---|---|---|

Features que tocar (ricas en object-ID):
- Posts / fotos / álbumes / comentarios (ver, editar, borrar)
- Mensajes / conversaciones (Messenger/IG DM)
- Eventos, grupos, **Pages que administras** (roles/admins ← categoría $5K)
- Business assets / Ads / audiencias
- Ajustes de privacidad, "Descargar tu información"
- Features de contacto/amigos, "find friends", invitaciones (← contact-point deanon $10K)
- Saved items, colecciones, notificaciones

Señales de que una variable es un ID jugable: FBID numérico largo, o un GID
base64 (`echo '<val>' | base64 -d` → `Type:123`). Decodifícalo y anota el `Type`.

## 3. Probar IDOR (la parte que me traes)

1. Como **B**, crea un objeto (un post, un álbum, un evento) y captura **su ID**.
2. Como **A** (Burp Repeater), toma un `friendly_name`+`doc_id` del catálogo cuya
   `variables` lleve un ID de ese mismo tipo. **Cambia el ID por el objeto de B.**
3. Mira la respuesta:
   - **200 + contenido privado de B al que A no tiene relación** → candidato. 📌
   - 200 con `null` / array vacío / campos redactados / "no access" en el body → **NO es IDOR** (es el #1 motivo de N/A — ojo).
   - 403/404 → bien protegido, siguiente.
4. Si un **read** aterriza, la regla de oro (`hunt-idor`): *¿qué cambio de estado
   acepta el mismo ID?* Busca la mutation gemela (editar/borrar/añadir-miembro/
   cambiar-rol) → ahí está el salto de Low a ATO/privilege-esc.

### Objetivos Meta de alto valor (prioriza estos friendly_names)
- Cualquiera que, dado un **uid**, devuelva/confirme **teléfono o email** → deanon ($10K)
- Cualquiera que revele **quién administra una Page** a un no-admin → page admin disclosure ($5K)
- Mutations de **Meta Pay / Ads billing** que acepten un ID ajeno → impacto financiero

## 4. Qué pegarme por cada candidato (para Gate 0)

Pega en el chat (redacta TU cookie/`fb_dtsg`/session — no los necesito):
1. El `friendly_name` + `variables` que mandaste (con el ID de B marcado).
2. La **respuesta** (status + body) desde la sesión de A.
3. Qué es B (p. ej. "post privado de B, A no es amigo de B").

Yo corro **Gate 0** (¿qué puede hacer el atacante? ¿qué pierde la víctima?
¿reproducible en 10 min?), descarto falsos positivos de Meta (perfil público,
Linkshim, CDN cruda), y si es real → siguiente request del chain + borrador de reporte.

## ⛔ Recordatorio
No `/autopilot`, no nuclei, no fuzzing masivo contra producción. No tocar usuarios
reales. Si ves PII de un tercero real: detente → notifica a Meta → borra → decláralo.
