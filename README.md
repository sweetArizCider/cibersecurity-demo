# Cibersecurity Demo — Login de 3 capas (VPN + contraseña + código por ntfy)

App **Next.js + TypeScript** (App Router, sin base de datos) con login en 3 capas:

1. **VPN (Tailscale)** — la app solo es accesible dentro de la tailnet; además el servidor exige que el **teléfono** del usuario esté *online* en la VPN.
2. **Usuario + contraseña** — verificados con `bcrypt`.
3. **Código de un solo uso** — el servidor genera un código de 6 dígitos y lo **envía por `ntfy`** a un servidor autohospedado accesible **solo** por la tailnet; el teléfono lo recibe únicamente si está en la VPN.

Sesión cifrada con `iron-session`. Se despliega en un droplet de Digital Ocean expuesto **solo** dentro de la tailnet con `tailscale serve` (HTTPS, sin puerto público).

> **Por qué un código entregado y no TOTP:** un código TOTP (Google Authenticator) se genera *offline* en el teléfono y funciona con o sin VPN. Aquí el código se **entrega** por un canal que solo existe dentro de la tailnet, así que **si apagas la VPN el código no llega y no puedes entrar**. Antes de enviarlo, el servidor consulta `tailscale status --json` y exige que el teléfono esté `Online` y que el origen venga del rango tailnet `100.64.0.0/10`.

---

## Estructura

```
app/
  page.tsx                     # redirige a /login o /dashboard
  login/page.tsx               # capa 2: usuario + contraseña
  verify/page.tsx              # capa 1 + 3: pide y valida el código
  dashboard/page.tsx           # protegido
  api/auth/login|request-code|verify|logout/route.ts
middleware.ts                  # protege /dashboard y /verify
src/config/users.ts            # usuarios fijos (hash, ntfyTopic, hostname del teléfono)
src/lib/session.ts             # iron-session (route handlers / server components)
src/lib/sessionConfig.ts       # opciones de sesión (sin next/headers, usable en middleware)
src/lib/otp.ts                 # genera/valida el código de un solo uso
src/lib/ntfy.ts                # envía el código por ntfy (tailnet)
src/lib/tailscale.ts           # gate de VPN
src/lib/rateLimit.ts           # rate-limit en memoria
scripts/enroll.ts              # genera hash + ntfyTopic
```

---

## Puesta en marcha local

Requisitos: **Node 20**.

```bash
npm install
cp .env.example .env        # en Windows: copy .env.example .env
```

Edita `.env`:

- `SESSION_SECRET` — cadena aleatoria de **≥ 32 caracteres**. Genera una con `openssl rand -base64 32`.
- `DISABLE_VPN_GATE=true` — **solo en local** para probar sin estar en la tailnet.
- `NTFY_URL` — déjala **vacía** en local: el código se imprime en la **consola del servidor**.

Crea/actualiza un usuario (genera hash + `ntfyTopic`):

```bash
npm run enroll
# o no interactivo:
npm run enroll -- --username admin --password "TuPass123!" --phone pixel-8
```

Pega el objeto que imprime dentro del array `users` en `src/config/users.ts`.

```bash
npm run dev     # http://localhost:3000
```

Flujo: `/login` (usuario+contraseña) → `/verify` (pide el código; en local aparece en la consola) → escribes el código → `/dashboard`.

**Usuario demo ya sembrado:** `admin` / `Demo1234!`.

---

## ⚠️ Lo que tienes que hacer tú (no lo puede hacer el agente)

> **¿Vercel?** No sirve para este diseño. Vercel es *serverless*: no puede correr el demonio de Tailscale ni `tailscale status`, no permite `tailscale serve`, y expondría la app **públicamente** (rompe la capa VPN). Tampoco puedes autohospedar ntfy ahí. Por eso se usa un **droplet de Digital Ocean** (un servidor de verdad, siempre encendido).

Estas cosas requieren tus cuentas, tus dispositivos físicos o acciones fuera del código:

### 1. Cuenta y tailnet de Tailscale
- Regístrate en <https://login.tailscale.com/start> (plan gratis: hasta 3 usuarios / 100 dispositivos).
- En **Admin console → DNS**: activa **MagicDNS** y **HTTPS Certificates** (necesario para `tailscale serve` con HTTPS).

### 2. Instalar Tailscale en tus dispositivos
- **Tu computadora** y **tu teléfono** (Android/iOS). Inicia sesión en ambos con la misma cuenta.
- Anota el **hostname** del teléfono tal como aparece en la Admin console (p. ej. `pixel-8`). Ese valor va en `tailscalePhoneHostname` del usuario. El gate exige que ese teléfono esté `Online`.

### 3. Instalar ntfy en el teléfono (capa 3)
- Instala la app **ntfy** (Android/iOS, gratis) en tu teléfono.
- Suscríbela a `<NTFY_URL>/<ntfyTopic>` (el `ntfyTopic` sale de `npm run enroll`; `NTFY_URL` es tu servidor ntfy autohospedado del paso 5).
- El teléfono solo recibe el código si está en la VPN: **el agente no puede recibir la notificación por ti**.

### 4. Droplet en Digital Ocean
- Crea un droplet **Ubuntu 22.04/24.04** (el más barato sirve para la demo).
- **No** abras puertos 80/443 al público: la app se expondrá solo por la tailnet.

### 5. Desplegar en el droplet
SSH al droplet y:

```bash
# Node 20 + Docker
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs git docker.io

# Tailscale
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up            # abre la URL que imprime y autoriza el droplet
TS_IP=$(tailscale ip -4)     # IP del droplet en la tailnet (100.x.y.z)

# ntfy autohospedado, escuchando SOLO en la IP de la tailnet
sudo docker run -d --name ntfy --restart unless-stopped \
  -p ${TS_IP}:8080:80 binwiederhier/ntfy serve

# App
git clone <tu-repo> app && cd app
npm ci
cp .env.example .env         # edita SESSION_SECRET, DISABLE_VPN_GATE=false, NTFY_URL (abajo)
npm run build

# Servicio con pm2
sudo npm i -g pm2
pm2 start "npm run start" --name cibersec
pm2 save && pm2 startup      # sigue la instrucción que imprime

# Exponer la APP solo en la tailnet, con HTTPS, sin puerto público
sudo tailscale serve --bg 3000
sudo tailscale serve status  # https://<droplet>.<tailnet>.ts.net
```

En el `.env` del droplet:

```
DISABLE_VPN_GATE=false
NTFY_URL=http://<droplet>.<tu-tailnet>.ts.net:8080
```

- App: `https://<droplet>.<tailnet>.ts.net` (solo tailnet). ntfy: `http://<droplet>.<tailnet>.ts.net:8080` (solo tailnet, cifrado por WireGuard).
- En el teléfono, en la app ntfy añade el servidor `http://<droplet>.<tu-tailnet>.ts.net:8080` y suscríbete al topic `<ntfyTopic>`.
- Apagas la VPN del teléfono → ntfy no entrega → **no llega el código**.

### 6. Invitar usuarios
- Admin console → **Users → Invite**. Cada persona instala Tailscale en su compu + teléfono.
- Da de alta su usuario con `npm run enroll` y su `tailscalePhoneHostname`.

---

## Verificación

1. `npm run dev`: contraseña incorrecta → rechaza; correcta → pasa a `/verify`.
2. En `/verify` se pide el código; en local aparece en la **consola del servidor**. Lo escribes → entra al dashboard.
3. Código expirado (>2 min) o 5 intentos fallidos → pide uno nuevo.
4. Teléfono **fuera** de la VPN → ntfy no entrega el código → no puedes entrar. (En local, con `DISABLE_VPN_GATE=true` y `NTFY_URL` vacía, el código va a la consola.)
5. Alcanzar la app por IP pública sin Tailscale → no responde; con Tailscale → carga por MagicDNS con HTTPS.

---

## Notas de seguridad (hardening)

- Cookies `httpOnly` + `secure` (en prod) + `sameSite=lax` → mitiga CSRF en los POST de auth.
- `SESSION_SECRET` y todo secreto viven en `.env` (nunca se commitea; está en `.gitignore`).
- Rate-limit en `/api/auth/login` y `/verify` (en memoria; para varias instancias usa Redis).
- Hash bcrypt (coste 12) y comparación de tiempo constante contra un hash dummy para evitar enumeración de usuarios.
- El código es de un solo uso, expira en 2 min, máx. 5 intentos, y se guarda **hasheado** (SHA-256) en la sesión cifrada.
- El `ntfyTopic` es un secreto por usuario; para más seguridad activa auth en ntfy y pon `NTFY_TOKEN`.
- La superficie real de ataque se reduce porque la app **no tiene puerto público**: solo la tailnet llega a ella.
- `npm audit` reporta avisos de `next`/`postcss` (DoS/cache-poisoning). Afectan a features que esta app **no usa** (Image Optimizer, i18n, rewrites, Server Actions) y la app no está expuesta públicamente. Para eliminarlos hay que subir a **Next 16** (`npm audit fix --force`), que es un cambio mayor: `cookies()` pasa a ser `async` (habría que usar `await cookies()`) y requiere React 19.
