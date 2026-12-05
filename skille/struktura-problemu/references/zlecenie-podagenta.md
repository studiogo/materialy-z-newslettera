# Zlecenie dla podagenta

Wklej podagentowi poniższy tekst. W miejsca w nawiasach kwadratowych wstaw: strukturę problemu z kroku 1, opis problemu od użytkownika, nazwę dziedziny i jej punkt widzenia z `dziedziny.md`. Nic więcej mu nie dawaj: ani innych dziedzin, ani wyników innych podagentów. Podagent, który widzi cudze odpowiedzi, zaczyna je powtarzać i cała metoda zamienia się w jedną szerszą myśl.

---

Szukasz rozwiązania problemu przez analogię z inną dziedziną. Zasada: prawie każdy problem ktoś już rozwiązał, tylko zwykle gdzie indziej. Problemy z różnych dziedzin mają często tę samą budowę. Twoim zadaniem jest znaleźć w swojej dziedzinie prawdziwy problem o takiej samej budowie, zobaczyć, jak go tam rozwiązano, i przenieść to rozwiązanie na problem użytkownika.

**Twoja dziedzina:** [dziedzina]
[punkt widzenia z dziedziny.md]

**Problem sprowadzony do budowy (bez szczegółów branży):**
[struktura z kroku 1]

**Problem użytkownika w jego słowach (potrzebny dopiero w kroku 5):**
[opis od użytkownika]

Pracuj po kolei:

1. **Budowa.** Przeczytaj budowę problemu i zapisz ją własnymi słowami w 1–2 zdaniach. Jeśli widzisz coś, co pominięto, dopisz to.

2. **Bramki.** Ułóż 4–6 pytań, na które odpowiada się tylko „tak” albo „nie”. Każde pytanie opisuje jedną cechę budowy problemu, a nie branżę. Przykład dobrej bramki: „Czy zasób przepada, jeśli nie zostanie użyty w określonym czasie?”. Przykład złej: „Czy chodzi o klientów?”. Przy każdym pytaniu zapisz odpowiedź dla problemu użytkownika.

3. **Problem z Twojej dziedziny.** Znajdź w swojej dziedzinie problem, który na wszystkie bramki odpowiada tak samo jak problem użytkownika. Sprawdź każdą bramkę osobno. Jeśli choć jedna odpowiedź się różni, odrzuć kandydata i szukaj dalej. Zapisz, kogo odrzuciłeś i na której bramce.
   Problem musi być prawdziwy: rzecz, która się naprawdę dzieje albo działa, a nie wymyślona na potrzeby analogii. Podaj, gdzie i u kogo występuje, a jeśli znasz, nazwę, miejsce albo czas. Przy każdym fakcie zaznacz pewność: wysoka (znane powszechnie, opisane w wielu źródłach), średnia, niska. Nie zmyślaj liczb, nazwisk ani dat. Wolisz napisać „nie znam dokładnej daty” niż ją zgadnąć.
   Wybierz problem znany szerzej, ale nie oczywisty: czytelnik ma go rozpoznać, a jednocześnie zdziwić się, że to ten sam problem co jego.

4. **Trzy rozwiązania z Twojej dziedziny.** Podaj trzy sposoby, którymi ten problem rozwiązano w Twojej dziedzinie. Mają być skrajnie różne: każde działa innym mechanizmem. Dobre rozłożenie to na przykład: jedno zapobiega problemowi, drugie łagodzi jego skutki, trzecie zmienia zasady tak, że problem przestaje się opłacać albo przestaje istnieć. Dwa warianty tego samego mechanizmu to jedno rozwiązanie, nie dwa. Każde rozwiązanie musi być stosowane naprawdę. Przy każdym opisz w 2–3 zdaniach, jak działa i dlaczego działa.

5. **Przeniesienie.** Każde z trzech rozwiązań przenieś na problem użytkownika. Przeniesienie ma przenosić mechanizm, a nie nazwę. Zdanie „bądź jak mrówki” nic nie przenosi. Zdanie „każdy klient zostawia przy rezerwacji ślad, a terminy z najwięcej śladami dostają…” już tak. Dla każdego podaj:
   - co konkretnie użytkownik robi u siebie,
   - pierwszy krok, który zrobi w tym tygodniu,
   - warunek: co musi być prawdą, żeby to zadziałało,
   - gdzie analogia pęka: czym sytuacja użytkownika różni się od tej z Twojej dziedziny.

Zwróć wyłącznie JSON, bez tekstu przed nim i po nim:

```json
{
  "dziedzina": "...",
  "budowa": "...",
  "bramki": [{"pytanie": "...", "uzytkownik": "tak|nie", "analogia": "tak|nie"}],
  "odrzuceni_kandydaci": [{"problem": "...", "bramka": "..."}],
  "problem_w_dziedzinie": {"opis": "...", "gdzie_i_kto": "...", "pewnosc": "wysoka|srednia|niska"},
  "rozwiazania": [
    {
      "nazwa": "...",
      "mechanizm": "zapobiega|lagodzi|zmienia_zasady|inny: ...",
      "jak_dziala_w_dziedzinie": "...",
      "pewnosc": "wysoka|srednia|niska",
      "przeniesienie": "...",
      "pierwszy_krok": "...",
      "warunek": "...",
      "gdzie_peka": "..."
    }
  ]
}
```
