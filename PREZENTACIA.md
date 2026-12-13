# Načas

Rozbaľ celý archív a v jeho priečinku spusti `python3 prezentacia.py` (Windows `py prezentacia.py`). Stačí Python 3.9 alebo novší. Produkčné súbory sú pripravené v priečinku dist.

- [Slovenská verzia](http://127.0.0.1:8060/sk/)
- [Česká verzia](http://127.0.0.1:8060/)
- [Generátor QR platby](http://127.0.0.1:8060/sk/qr-platba/)
- [Vzor faktúry](http://127.0.0.1:8060/sk/vzor-faktury/)

Keď sa na úvode zobrazí faktúra, ukážka sa prehrá raz. Tlačidlom vľavo ju môžeš pozastaviť a zopakovať. Kliknutím na názov kroku ho zobrazíš samostatne. Pri obmedzenom pohybe v systéme sa ukážka spustí len na vyžiadanie. V časti QR platba prepni krajinu. Prihlásenie používa skutočnú službu a vyžaduje internet. Server slúži na náhľad rozhrania a nespúšťa Cloudflare Functions. Pre prípad výpadku sú v priečinku ukazky snímky editora s ukážkovými údajmi. Server ukončíš cez Ctrl+C.
