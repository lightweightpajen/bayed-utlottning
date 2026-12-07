# BAYED – FOR THIS MOMENT: utlottning med QR-koder

Kräver bara Node.js 18+ (inga paket att installera).

## Starta lokalt
    ADMIN_PASSWORD=välj-ett-lösenord node server.js
Öppna http://localhost:3000 (visningsskärm) och http://localhost:3000/admin (dragning).

## Publicera online (så att alla når den oavsett nät)
Lägg mappen på valfri Node-hosting (t.ex. Render, Railway eller Fly.io).
- Startkommando: `node server.js`
- Miljövariabler: `ADMIN_PASSWORD` (obligatorisk). Valfritt: `DATA_FILE` (sökväg till en beständig disk, så att deltagarna sparas om servern startar om).
- Öppna sedan din publika adress på visningsskärmen. QR-koden bygger automatiskt på den adressen.

## Under eventet
1. Visa startsidan (/) på en stor skärm. Efter varje registrering byts QR-koden ut.
2. Dra vinnare på /admin, en i taget (3 totalt). Vinnarna visas direkt på storskärmen.
3. "Nollställ allt" raderar deltagare och vinnare. Gör det efter testkörning, och radera uppgifterna efter eventet.
