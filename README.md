# Yaqiin Studio

En gratis, mobilanpassad app för korta Koranvideor (Reels, TikTok, Shorts).
Välj sura och verser, välj qari eller ladda upp eget ljud, välj bakgrund
(animerad eller videoklipp från Pexels/Pixabay) och tryck **Skapa video**.
Videon görs direkt i din mobil, så ingen server behöver rendera något.

## Vad som finns i mappen

| Fil | Vad den gör |
|---|---|
| `index.html` | Själva appen |
| `manifest.json`, `sw.js`, ikoner och `logo-*.png` | Gör att appen kan läggas på hemskärmen |
| `worker.js` | En liten gratis "mellanhand" hos Cloudflare: söker klipp och låter appen hämta ljud och video |

## Kom igång (ungefär 20 minuter, allt gratis)

### 1. Skaffa gratis API-nycklar för videoklipp
- **Pexels:** skapa konto på pexels.com → gå till pexels.com/api → "Your API Key". Kopiera nyckeln.
- **Pixabay (valfritt):** skapa konto på pixabay.com → pixabay.com/api/docs → nyckeln står under "Parameters" när du är inloggad.

### 2. Lägg upp din Worker hos Cloudflare
1. Skapa ett gratiskonto på dash.cloudflare.com.
2. Gå till **Workers & Pages → Create → Create Worker**. Ge den ett namn, t.ex. `yaqiin-proxy`, och tryck **Deploy**.
3. Tryck **Edit code**, radera allt och klistra in hela innehållet i `worker.js`. Tryck **Deploy**.
4. Gå till Workerns **Settings → Variables and Secrets → Add**:
   - `PEXELS_KEY` = din Pexels-nyckel (typ *Secret*)
   - `PIXABAY_KEY` = din Pixabay-nyckel (typ *Secret*)
5. Kopiera Workerns adress, t.ex. `https://yaqiin-proxy.dittnamn.workers.dev`.

### 3. Lägg upp appen på GitHub Pages
1. Skapa ett gratiskonto på github.com.
2. **New repository**, t.ex. `yaqiin-studio`, välj *Private* → **Create**.
3. **Add file → Upload files**: dra in alla filer från mappen (utom `README.md` om du vill) → **Commit**.
4. **Settings → Pages → Branch: main → Save**. Efter någon minut finns appen på
   `https://dittnamn.github.io/yaqiin-studio/`.

### 4. Koppla ihop och installera på mobilen
1. Öppna appens adress i mobilen (Chrome på Android, Safari på iPhone).
2. Tryck **⚙**, klistra in Worker-adressen, tryck **Testa** och sedan **Spara**.
3. Lägg appen på hemskärmen: Android → menyn ⋮ → *Lägg till på startskärmen*. iPhone → Dela → *Lägg till på hemskärmen*.
4. Lägg till variabeln `ALLOWED_ORIGIN` i Workern med appens adress, t.ex. `https://yaqiin-studio.pages.dev`. Då svarar Workern bara din app och vägrar alla andra.

### 5. Inloggning (rekommenderat)
Lägg appen på Cloudflare Pages från ett privat GitHub-projekt och slå på Cloudflare Access, så kommer bara e-postadresser du godkänt in. Allt är gratis upp till 50 personer. Steg för steg finns i guiden "Skydda Yaqiin Studio med inloggning".

## Så använder du appen
1. **Vers & ljud:** välj sura, från/till vers (max 30 åt gången) och qari, eller **Egen ljudfil** om du vill använda en annan recitation. Tryck **Ladda verserna**.
2. **Bakgrund:** välj mall. Vill du ha riktiga videoklipp: välj **Videoklipp**, tryck på ett sökförslag eller skriv egna ord (engelska ger bäst träff), och tryck på klippen du vill ha. **✨ Välj åt mig** väljer automatiskt utifrån versens innebörd.
3. **Text:** typsnitt, storlek, översättning (svenska/engelska/ingen), placering, versnummer och vattenmärke.
4. Tryck **▶ Förhandsvisa** och sedan **⬇ Skapa video**. Håll skärmen på medan den spelas in. Spara eller dela direkt till Instagram/TikTok.

## Bra att veta
- **Inspelningen sker i realtid**, så 20 sekunders video tar ungefär 20 sekunder.
- **Filformat:** de flesta nyare mobiler ger MP4. Ger din webbläsare WebM fungerar det på YouTube och TikTok. Instagram vill ha MP4, och då kan du konvertera i CapCut.
- **Källor:** Koranens text och översättningar kommer från alquran.cloud, recitationerna från everyayah.com, mp3quran.net, Way2Quran och Quran.com, och klippen från Pexels/Pixabay. Synken för egen ljudfil använder modellen quran-recitation-align-onnx av ridloabelian (Apache-2.0), som laddas ner till mobilen första gången (26 MB) och körs där. Klippen får användas fritt enligt sajternas licenser, men det är snyggt att nämna fotografen. Appen visar namnen under fliken Export.
- **Kostnad:** Cloudflare Workers gratisnivå räcker gott för privat bruk. GitHub Pages är gratis.
- **Kontrollera alltid texten** innan du publicerar. Appen visar texten exakt som den kommer från källan, men det är du som ansvarar för det du lägger upp.

## Upphovsrätt
© 2026 Yaqiin Studio. Alla rättigheter förbehållna. Koden, utseendet och logotypen får inte kopieras, publiceras eller användas i andra appar utan skriftligt tillstånd. Material från andra (Koranens text, recitationer, videoklipp och synkmodellen) följer sina egna licenser, se *Källor* ovan.
