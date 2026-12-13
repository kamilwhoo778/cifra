# Odosielanie faktúr a pripomienok

## Ako to funguje teraz

Faktúry a pripomienky odchádzajú z e-mailu používateľa, nie z Načas. Tlačidlo **Otvoriť v e-maile** otvorí jeho poštu s vyplnenou adresou, predmetom a textom. Text obsahuje odkaz na verejnú faktúru (`/faktura/…`), kde si klient pozrie faktúru, stiahne PDF a zaplatí cez QR. Na zariadeniach, ktoré vedia zdieľať súbory (iPhone, Android, Safari na Macu, Chrome na Windows), tlačidlo **Zdieľať PDF** pošle PDF priamo do Mailu, Gmailu alebo WhatsAppu. Pri pripomienke sa čas uloží vo chvíli, keď ju používateľ otvorí na odoslanie.

Na tento spôsob netreba doménu ani Resend. Odosielanie priamo z Načas cez Resend (nižšie) je v kóde pripravené (`sendInvoiceEmail`) a dá sa znova zapojiť, keď bude overená doména odosielateľa.

## Odosielanie cez Resend (po overení domény)

Úprava webu cez GitHub a Cloudflare Pages aktualizuje formulár v aplikácii. Server pre e-maily je samostatná funkcia Supabase `send-reminder`. Po zmene jej zdrojového kódu ju treba nasadiť aj do Supabase.

## Nasadenie

1. V [Resend](https://resend.com/domains) skontroluj, že doména odosielateľa má stav **Verified**. Skúšobná adresa `onboarding@resend.dev` umožňuje testovanie len na adresu vlastníka účtu Resend.
2. V správnom projekte Supabase otvor **Edge Functions → Secrets**. Over, či existuje `RESEND_API_KEY` s právom posielať e-maily. Do `REMINDER_FROM_EMAIL` patrí čistá adresa na overenej doméne, napríklad `faktury@tvoja-domena.sk`. Zobrazované meno doplní funkcia z profilu. Tajné hodnoty patria iba do Supabase.
3. Ak v databáze chýba stĺpec `invoices.reminder_sent_at`, spusti v SQL Editore obsah súboru [migrácie](supabase/migrations/20260806_payment_reminders.sql). Príkaz je opakovateľný.
4. V **Edge Functions** otvor existujúcu funkciu **send-reminder**. Nahraď súbor `index.ts` [novou verziou](supabase/functions/send-reminder/index.ts) a zvoľ **Deploy updates**. Ponechaj overovanie prihláseného používateľa. Alternatívou je nasadenie z koreňa projektu cez Supabase CLI.

```sh
supabase login
supabase link --project-ref qgmqnlanawwlhfnouofr
supabase functions deploy send-reminder
```

## Ako overiť doručenie

V aplikácii otvor vlastnú skúšobnú faktúru s vlastnou e-mailovou adresou. Vyber **Poslať e-mailom**, skontroluj adresu a prílohu a odošli. V Resend v časti **Emails** over stav **Delivered** a otvor PDF v doručenej pošte. Pre neuhradenú faktúru po splatnosti vyskúšaj aj **Viac → Poslať pripomienku**.

Aplikácia potvrdzuje prijatie správy poskytovateľom. Ak prijatie nepotvrdí, pred ďalším pokusom over stav v Resend, aby správa neodišla dvakrát. Pri chybe je možné stiahnuť PDF a otvoriť rozpísanú správu vo svojej e-mailovej aplikácii. PDF treba vtedy pridať ručne.

Prihlasovacie e-maily spravuje Supabase Auth osobitne. Interaktívna ukážka na úvode používa výlučne vzorové dáta.
