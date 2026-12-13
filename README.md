# Agenda

## Gebruiken

Open https://agenda-schoolpulse.vercel.app en kies Instellingen → Account. Maak een account aan, bevestig je e-mailadres en log op ieder apparaat in met hetzelfde account. Inloggen kan met wachtwoord of e-maillink. Agenda, taken, categorieën en voorkeuren worden automatisch met je account gesynchroniseerd. De app opent op de huidige datum. Een nieuwe accountagenda begint leeg; een bestaande lokale agenda kun je via de aangeboden overzetknop of via een back-up in Instellingen overnemen.

Op iPhone: open de website in Safari, kies **Delen → Zet op beginscherm**. Op pc of schoollaptop: gebruik Chrome of kies de installatieoptie in het browsermenu als die beschikbaar is. Er is geen eigen domein nodig.

## Functies

- Dag-, week-, maand- en lijstweergave, afspraken, taken en categorieën met eigen kleur en icoon.
- Magister koppelen via een HTTPS- of webcal-feed per categorie. Losse lessen blijven beschikbaar; de weergave kan ze als één schoolblok tonen zonder pauzes als bezet te rekenen.
- De gekoppelde feed ververst bij het openen en iedere 15 minuten tijdens gebruik. Verplaatste en vervallen lessen worden verwerkt. Reeksen met herhaling en meerdaagse afspraken worden niet geïmporteerd. Er draait geen roosterupdate wanneer de app overal gesloten is.
- Benoemde, intrekbare beschikbaarheidslinks tonen alleen bezette tijden, zonder afspraaknamen. De links bevatten een momentopname en kunnen maximaal een jaar geldig zijn, na bevestiging.
- Vrienden uitnodigen met je accountnaam, delen per vriend en per categorie pauzeren of starten, samen vrije tijd zoeken en afspraakvoorstellen sturen. Alleen tijden worden gedeeld. Voorstellen zijn zichtbaar bij Meldingen; na acceptatie zien beide accounts de afspraak.
- Back-up exporteren en importeren via Instellingen. Google, Outlook en iCloud zijn nog geen actieve koppelingen.

## Accountopslag

De app synchroniseert iedere drie seconden. Wijzigingen worden per account lokaal bewaard bij tijdelijk verbindingsverlies en opnieuw geprobeerd. Wijzigingen aan verschillende onderdelen worden samengevoegd. Bij botsende wijzigingen kies je welke versie je wilt behouden; je kunt eerst een lokale kopie downloaden. De app biedt nog geen volledige offline start en geen systeem-pushmeldingen.

De database beveiligt werkruimtes per eigenaar. Vrienden en voorstellen worden via gecontroleerde serverroutes verwerkt. De serverkey hoort uitsluitend in de serveromgeving. Feedlinks worden met AES-GCM versleuteld en aan hun eigenaar gebonden; na rotatie van de serverkey moet je feeds opnieuw koppelen.

## Ontwikkelen

Google-aanmelding gebruikt dezelfde accountopslag als e-mailaanmelding. De knop **Doorgaan met Google** staat bij Inloggen en Account aanmaken. Activeer Google in Supabase met een Google OAuth-client van het type Web application. Gebruik `https://ldobtnbnwpjgblcbabcr.supabase.co/auth/v1/callback` als callback en de app-URL als toegestane oorsprong. Bewaar het client secret uitsluitend in Supabase. Zonder geactiveerde provider toont de knop een melding en blijven de andere inlogmethoden beschikbaar.

Gebruik Node.js 24 of hoger. Voer `npm ci` en `npm run dev` uit en open http://localhost:3000. `npm test` controleert kalender-, import- en synchronisatielogica; `npm run build` controleert de productiebuild.

Kopieer `.env.example` naar `.env.local` en stel de Supabase-URL, publishable key en serverkey in. Pas de SQL-migraties in `supabase/migrations` in volgorde toe. Bestaande installaties hebben ook `online_friends`, `calendar_feeds` en `workspace_revision` nodig. Configureer de e-mailcallbacks voor het app-adres en de lokale ontwikkeladressen; zie `supabase/config.toml` voor de relevante instellingen. Controleer bestaande beveiligingsinstellingen voordat je een volledige configuratie pusht.

Zonder Supabase werkt de lokale demo. Lokale vrienden, deellinks en voorstellen gebruiken de lokale server en de genegeerde map `.agenda-local`; gebruik dezelfde host en poort en twee aparte browserprofielen om dit te testen. Deze links werken alleen zolang die computer de app draait.

## Verificatie

Gecontroleerd met twee testaccounts: afscherming tussen accounts, synchronisatie in twee browsersessies, bescherming tegen gelijktijdige wijzigingen, vrienden uitnodigen en delen/pauzeren, voorstellen accepteren, deellinks aanmaken en intrekken, en Magister importeren, verversen en ontkoppelen. Installatie op fysieke schoollaptop en iPhone en aflevering van e-mail bij de eigen mailbox moeten op die apparaten worden gecontroleerd.
