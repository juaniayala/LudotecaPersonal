# Ludoteca Personal — Estantería Digital

Aplicación web open-source de **uso personal y no comercial** para gestionar una colección propia de juegos de mesa con estética de estantería de madera, portadas completas sin recortes e integración con la API oficial de **BoardGameGeek (BGG XML API2)** (*Powered by BoardGameGeek*).

## Características principales

- **Estantería visual 3D (Madera Nogal y Madera Roble)**: Cada caja descansa sobre repisas de madera mostrando su **portada completa** en proporción original, con insignias de nota BGG, estrellas personales, disponibilidad y manual.
- **Integración con BoardGameGeek (XML API2)**:
  - Buscador en vivo desde BGG con descarga y caché local automática de la portada en alta resolución.
  - Importación automática de nota BGG, ranking global, dificultad/peso (`1.0–5.0`), cantidad de jugadores (mín, máx e ideal), duración, categorías y mecánicas traducidas al español.
  - **Importador masivo de colección**: traé de una sola vez todos los juegos marcados como *Owned* en tu usuario de BGG.
- **Control de disponibilidad y préstamos**: Sabé siempre qué está disponible en casa y qué juego prestaste (con nombre y fecha de préstamo + devolución en 1 clic).
- **Ranking personal de estrellas**: Calificá cada juego de `0.5` a `5` estrellas directamente desde la ficha o la vista de lista.
- **Gestión y visor integrado de manuales PDF**:
  - Subí el archivo `.pdf` del reglamento para leerlo dentro de la app (ideal en tablet o celular junto a la mesa).
  - O guardá una URL externa, marcá si tenés el manual físico en la caja o accedé en 1 clic a `BGG Files` del juego.
- **Filtros "¿Qué jugamos hoy?" y Dado al azar**: Filtrá por disponibles, número exacto de jugadores (*"Somos 4"*), tiempo disponible, dificultad, categoría, estrellas o manual, y tirá el dado virtual cuando no se decidan.
- **Lista para Cloudflare Tunnel**:
  - Incluye **protección opcional por PIN** (`LUDOTECA_PIN` o configurable desde Ajustes) para que tus amigos puedan ver la estantería online en modo lectura mientras solo vos editás.
  - Respaldo completo e importación en formato `.json`.

---

## 1. Obtener el Token de BoardGameGeek

1. Iniciá sesión en BoardGameGeek y entrá a: https://boardgamegeek.com/applications
2. Registrá tu aplicación personal y generá un **Access Token** en la sección *Tokens*.
3. Podés pegar el token directamente desde el navegador entrando al botón **Ajustes** (arriba a la derecha), o definirlo en `.env.local`:

```env
BGG_API_TOKEN=tu_access_token_aqui
NEXT_PUBLIC_LUDOTECA_NAME="Mi Ludoteca"
LUDOTECA_PIN=
PORT=3000
```

---

## 2. Ejecución local / en tu servidor Linux

Requisitos: **Node.js 22.5+** (usa `node:sqlite` integrado, sin dependencias nativas C++).

### Modo desarrollo
```bash
npm install
npm run dev
```
Abrí `http://localhost:3000`.

### Modo producción en tu servidor
```bash
npm install
npm run build
npm start
```

### Con Docker Compose
```bash
docker compose up -d --build
```
Los datos persisten automáticamente en `./data/ludoteca.db` y los archivos (portadas cacheadas y manuales PDF) en `./storage/`.

---

## 3. Exponer con Cloudflare Tunnel

Apuntá tu túnel de Cloudflare (`cloudflared`) al servicio HTTP local en el puerto `3000`:

- **Service Type**: `HTTP`
- **URL**: `localhost:3000` (o `ludoteca:3000` si `cloudflared` corre en la misma red de Docker).

> **Consejo**: Si la URL va a ser pública, entrá a **Ajustes → Protección con PIN** (o configurá `LUDOTECA_PIN=tu_pin` en `.env.local`) para proteger la edición manteniendo visible el catálogo de juegos disponibles.
