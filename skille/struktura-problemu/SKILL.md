---
name: struktura-problemu
description: >
  Szuka rozwiązania problemu przez analogię: sprowadza problem do gołej budowy,
  wysyła go do kilku podagentów, z których każdy w innej, losowo wybranej
  dziedzinie (biologia, lotnictwo, szpitale, sport, chemia, logistyka, ewolucja,
  algorytmy…) znajduje prawdziwy problem o tej samej budowie i trzy skrajnie
  różne sposoby, którymi go tam rozwiązano, a potem przenosi je na problem
  użytkownika. Na koniec ocenia wszystkie przeniesienia i podaje pięć
  najlepszych. Używaj, gdy użytkownik szuka rozwiązania problemu
  biznesowego, marketingowego, organizacyjnego albo życiowego i oczywiste rady
  nie wystarczą: „jak rozwiązać…”, „mam problem z…”, „nie wiem, co zrobić z…”,
  „szukam pomysłu na…”, „struktura problemu”, „rozwiązanie z innej dziedziny”,
  „analogia”, „kto już rozwiązał taki problem”, także gdy nie nazwie skilla.
  Nie używaj do pytań o fakty ani do błędów w kodzie o znanej przyczynie.
---

# Struktura problemu

Gdy pytasz AI wprost „jak rozwiązać mój problem”, dostajesz średnią z tego, co wszyscy już radzili. Ten skill robi inaczej. Prawie każdy problem ktoś już rozwiązał, tylko zwykle w innej dziedzinie, bo pozornie odległe problemy mają tę samą budowę. Skill zdziera z problemu szczegóły branży, szuka problemu o tej samej budowie w odległych dziedzinach i przenosi stamtąd sprawdzone rozwiązania.

Metodę niosą dwie rzeczy: podagenci pracują równolegle i nie widzą się nawzajem, a ocenianie dzieje się osobno, dopiero po zebraniu wszystkich wyników. Gdy pomieszasz te fazy, krytyk dusi pomysły, zanim się urodzą.

## Krok 1. Sprowadź problem do budowy

Zrób to sam, w głównej rozmowie. Z opisu użytkownika wypisz:

- **Cel:** czego chce osiągnąć.
- **Przeszkoda:** co mu przeszkadza.
- **Ograniczenia:** czego nie może zmienić (budżet, czas, ludzie, przepisy, cena).
- **Strony:** kto bierze udział i czego każda strona chce.
- **Sprzeczność:** jedno zdanie „Chcę X, ale wtedy Y”.

Potem zapisz to samo jeszcze raz słowami bez branży. Zamiast „klientka salonu fryzjerskiego” napisz „osoba, która zarezerwowała termin”. Zamiast „biuro rachunkowe” napisz „mały dostawca usługi”. Zamiast „reklamy w Google” napisz „płatne dotarcie do ludzi”. To ta wersja trafia do podagentów jako główny materiał. Słowa branżowe ciągną myślenie z powrotem do branży i do oczywistych rad.

Gdy w opisie brakuje czegoś, bez czego budowy nie da się ustalić (na przykład nie wiadomo, jaki jest cel), zapytaj użytkownika jednym pytaniem. W każdym innym przypadku ustal budowę sam i pokaż ją w wyniku.

## Krok 2. Wylosuj dziedziny

```bash
python3 ~/.claude/skills/struktura-problemu/scripts/losuj_dziedziny.py --ile 5
```

Domyślnie 5 dziedzin z 12. Losowanie jest po to, żeby ten sam problem puszczony drugi raz dał inne analogie. Jeśli użytkownik poda dziedziny sam, weź jego. Jeśli poprosi o więcej, losuj więcej (maks. 12). Opcja `--bez` pomija dziedziny, które użytkownik wyklucza. Pełna lista z punktami widzenia: `references/dziedziny.md`.

## Krok 3. Puść podagentów równolegle

Jeden podagent na jedną dziedzinę. Wszystkich wywołaj w jednej wiadomości, żeby szli naraz. Każdy dostaje zlecenie z `references/zlecenie-podagenta.md`, a w nim: budowę z kroku 1, opis użytkownika, swoją dziedzinę i jej punkt widzenia. Nie dawaj mu nic więcej: ani nazw innych dziedzin, ani cudzych wyników.

Każde wywołanie ma jawny model: `model: "opus"`. Szukanie trafnej analogii w odległej dziedzinie wymaga szerokiej wiedzy, a słabszy model częściej wymyśla problem, który brzmi dobrze, ale nie istnieje.

Podagent robi pięć rzeczy: zapisuje budowę własnymi słowami, układa bramki tak/nie, znajduje w swojej dziedzinie prawdziwy problem, który przechodzi przez wszystkie bramki, podaje trzy skrajnie różne rozwiązania tego problemu i przenosi każde na problem użytkownika. Zwraca JSON.

## Krok 4. Oceń wszystko, co wróciło

Dopiero teraz włączasz krytyka. Z 5 podagentów wraca 15 przeniesionych rozwiązań.

**Najpierw odsiej pułapki.** Pułapka to rozwiązanie, które wygląda dobrze, ale nie przejdzie zderzenia z rzeczywistością. Oznacz je jednym zdaniem powodu i wyłącz z rankingu:

- **analogia zmyślona albo niepewna:** problem albo rozwiązanie w dziedzinie ma pewność „niska” albo brzmi jak wymyślone na potrzeby analogii;
- **bramki się nie zgadzają:** podagent przyznał inną odpowiedź na którejś bramce, a mimo to poszedł dalej;
- **przeniesiona nazwa, nie mechanizm:** w przeniesieniu nie widać, co dokładnie użytkownik robi inaczej;
- **oczywista rada w przebraniu:** po zdjęciu analogii zostaje to, co AI dałoby na proste pytanie („wybierz niszę”, „proś o polecenia”, „bądź aktywny w mediach”);
- **wymaga czegoś, czego użytkownik nie ma:** budżetu, ludzi, danych albo uprawnień, które wykluczył w ograniczeniach.

**Potem oceń resztę** w trzech osiach od 0 do 10:

- **nowość (N):** jak daleko od rady, którą użytkownik dostałby, pytając wprost;
- **wykonalność (W):** czy użytkownik zrobi to swoimi siłami, w swoich ograniczeniach;
- **dopasowanie (D):** czy to naprawdę rusza jego przeszkodę, a nie problem obok.

Wynik = 0,35·N + 0,40·W + 0,25·D.

**Usuń dublety.** Jeśli dwie dziedziny dały ten sam mechanizm (na przykład zadatek z lotnictwa i zadatek ze szpitali), zostaw lepiej opisany i dopisz przy nim, że druga dziedzina doszła do tego samego. To dobry znak dla tego mechanizmu, nie powód do podwójnego miejsca w rankingu.

## Krok 5. Podaj pięć najlepszych

Pisz po polsku, prostym językiem: krótkie zdania, strona czynna, zwracasz się do użytkownika wprost. Układ:

1. **Budowa problemu.** Sprzeczność jednym zdaniem i 3–5 bramek z odpowiedziami. Użytkownik ma zobaczyć, że problem został zrozumiany, zanim przeczyta rozwiązania.
2. **Pięć rozwiązań**, od najwyżej ocenionego. Przy każdym:
   - tytuł jednym zdaniem i ocena `[N7 W8 D9]`;
   - **skąd:** dziedzina, prawdziwy problem tam i jak go rozwiązano (2–3 zdania, z pewnością, gdy nie jest wysoka);
   - **u Ciebie:** co robisz i pierwszy krok w tym tygodniu;
   - **warunek i gdzie pęka:** jedno zdanie.
3. **Odrzucone pułapki:** każda w jednej linii z powodem.
4. **Wylosowane dziedziny:** jedna linia. Gdy żadne rozwiązanie nie przekonuje, napisz to wprost i zaproponuj ponowne losowanie z innymi dziedzinami.

Wybierz też jedno rozwiązanie, które uważasz za najlepsze do sprawdzenia jako pierwsze, i powiedz dlaczego. Lista pięciu bez zdania, co robić najpierw, zostawia użytkownika z tym samym kłopotem co na starcie.

## Czego pilnować

- **Prawdziwość ponad efektowność.** Analogia z problemem, który nie istnieje, kompromituje całą metodę. Lepiej mniej rozwiązań niż jedno zmyślone. Fakty z podagentów (nazwiska, daty, liczby) to ich wiedza, nie sprawdzone źródło. Gdy wynik idzie do ludzi (mail, film, post), sprawdź fakty przed publikacją.
- **Szerokość naprawdę, nie na pokaz.** Jeśli wszystkie 15 rozwiązań to warianty „dawaj zniżkę” albo „przypominaj”, podagenci zakotwiczyli się w branży. Wtedy budowa z kroku 1 miała za dużo słów branżowych. Popraw ją i puść jeszcze raz.
- **Izolacja podagentów.** Gdy symulujesz pięć dziedzin po kolei w jednej rozmowie, każda następna widzi poprzednie i to już nie jest ta metoda. Używaj narzędzia Agent: każdy podagent dostaje czysty kontekst.

## Koszt

5 podagentów plus ocena w głównej rozmowie. Warto przy problemie, nad którym ktoś siedzi od dawna albo przy którym oczywiste rady już zawiodły. Przy prostym pytaniu odpowiedz wprost.
