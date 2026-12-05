#!/usr/bin/env python3
"""Losuje dziedziny dla podagentów skilla struktura-problemu (bez powtórzeń)."""
import argparse
import random

DZIEDZINY = [
    "inżynier sprzętu",
    "biologia",
    "logistyka",
    "projektowanie gier",
    "kolonia mrówek",
    "chemia",
    "lotnictwo",
    "sport",
    "szpitale",
    "służba zdrowia",
    "ewolucja",
    "algorytmy informatyczne",
]


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--ile", type=int, default=5, help="ile dziedzin wylosować (1-12, domyślnie 5)")
    p.add_argument("--bez", nargs="*", default=[], help="dziedziny do pominięcia")
    p.add_argument("--lista", action="store_true", help="wypisz wszystkie dziedziny i zakończ")
    a = p.parse_args()
    if a.lista:
        print("\n".join(DZIEDZINY))
        return
    pula = [d for d in DZIEDZINY if d not in a.bez]
    ile = max(1, min(a.ile, len(pula)))
    for d in random.SystemRandom().sample(pula, ile):
        print(d)


if __name__ == "__main__":
    main()
