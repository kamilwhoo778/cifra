# Načas

Rozbaľ celý archív a v jeho priečinku spusti `python3 prezentacia.py` (Windows `py prezentacia.py`). Stačí Python 3.9 alebo novší. Produkčné súbory sú pripravené v priečinku dist.

- [Slovenská verzia](http://127.0.0.1:8060/sk/)
- [Česká verzia](http://127.0.0.1:8060/)
- [Generátor QR platby](http://127.0.0.1:8060/sk/qr-platba/)
- [Vzor faktúry](http://127.0.0.1:8060/sk/vzor-faktury/)

## Priebeh ukážky

Pomalým posúvaním vysuň faktúru z obálky. Zastav sa pri skenovaní QR kódu a pokračuj po potvrdenie platby.

Pri ďalšom posúvaní sa otvorí notebook. Zastav sa pri otvorenom displeji. Ukážka sa prehrá sama za približne 15 sekúnd. Posun nadol ju zrýchli, pomalý posun nahor ju spomalí a rýchlejší pohyb nahor ju vráti späť. Tlačidlom pri nadpise kroku môžeš automatické prehrávanie pozastaviť, obnoviť alebo po skončení spustiť znova.

V editore uvidíš výber klienta, zadávanie položky, prepočet sumy, náhľad faktúry a odoslanie e-mailom. Na väčšej obrazovke môžeš medzi krokmi prechádzať aj kliknutím vľavo.

Ukážka používa vzorové údaje. Odoslanie, QR kód a platba sú ilustračné, nič sa neukladá ani neodosiela. Skutočný generátor otvoríš cez odkaz v cene alebo v pätičke. Pri zapnutom obmedzení pohybu je prezentácia statická.

Prihlásenie používa skutočnú službu a vyžaduje internet. Lokálny server nespúšťa Cloudflare Functions. Server ukončíš cez Ctrl+C. V priečinku ukazky sú aj videá pre mobil a počítač na prezentáciu bez pripojenia.
