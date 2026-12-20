# Projekt 23 · Nexus

## Pierwsze uruchomienie na Windows 11

1. Rozpakuj ZIP przez „Wyodrębnij wszystkie”. Wejdź do folderu enterprise-ai-knowledge-graph.
2. Kliknij dwukrotnie start_windows.bat. Potrzebujesz Pythona 3.12–3.14 i polecenia py. Pierwsze uruchomienie pobiera biblioteki.
3. Zostaw terminal otwarty. Gdy przeglądarka nie otworzy się automatycznie, skopiuj z terminala adres http://127.0.0.1 z numerem portu.
4. Na ekranie zobaczysz powiązania między firmami Lumen Studio i Delta Office. Sprawdź, gdzie spotykają się zielone strzałki. Na rachunek ACC-77 trafiło łącznie 20 910 zł.
5. Najedź na wpis w sekcji „Ścieżka dowodowa”. Zobacz, która strzałka zmienia kolor. Wspólny rachunek wymaga wyjaśnienia. Sam graf nie wskazuje jego właściciela.
6. Kliknij „Różnice płatności”. Porównaj FV-408 z TX-103. Różnica wynosi 1 840 zł.
7. Kliknij „Znajdź ścieżkę”. Wybierz Lumen Studio i Orion Design. Kliknij „Analizuj”. W danych przykładowych nie ma między nimi ścieżki.
8. Kliknij „Zapytaj graf”. Wpisz „Co łączy Anna Lis i Jan Maj?” i kliknij „Zapytaj”. Zobaczysz osiem relacji.
9. Kliknij „Eksportuj raport”. Raport JSON zawiera pełny graf, pytanie i wyniki. Korzystaj tylko z fikcyjnych danych. Odświeżenie karty przywraca przykład. Zakończ program przez Ctrl+C w terminalu.

## Ćwiczenie z danymi

Kliknij „Pobierz przykład”. Otwórz pobrany plik w VS Code. W pozycji TX-103 zmień cents z 800000 na 984000. To kwoty w groszach. Zapisz plik i wybierz „Wczytaj JSON”, a następnie „Różnice płatności”. Niedopłata powinna zniknąć. Wczytuj kopię przykładu, nie raport.

## Lokalna AI

Użyj Ollamy z projektu 20. Sprawdź modele w PowerShell poleceniem ollama list. Gdy modelu brakuje, wykonaj ollama pull qwen2.5:3b. Instalator jest na https://ollama.com/download/windows. Uruchom Ollamę, zaznacz „Dodaj podsumowanie AI” i ponów analizę. Do modelu trafiają pytanie, wynik i wybrane relacje. Porównaj odsyłacze z dowodami.

## Testy w terminalu VS Code

Po pierwszym uruchomieniu programu otwórz folder projektu w VS Code. Drugie polecenie wymaga działającej Ollamy i modelu Qwen.

```powershell
.\.venv\Scripts\python.exe -m unittest -v
.\.venv\Scripts\python.exe -m tests.live
```

## Dodatkowy wariant Neo4j

Potrzebujesz uruchomionego Docker Desktop w trybie kontenerów Linux. W PowerShell w folderze projektu wykonaj kolejno poniższe polecenia. Pierwsze tworzy losowe hasło do testowej bazy na czas sesji.

```powershell
$env:NEO4J_PASSWORD = [guid]::NewGuid().ToString("N")
docker compose up -d --wait --wait-timeout 220
.\.venv\Scripts\python.exe -m nexus.neo
```

Jeśli zobaczysz „Neo4j verified”, zapytanie Cypher i NetworkX wskazały te same firmy. Do panelu http://127.0.0.1:7474 zaloguj się jako neo4j. Hasło wyświetlisz w tym samym oknie PowerShell poleceniem $env:NEO4J_PASSWORD. Przykład zapytania znajdziesz w README.md. Polecenie docker compose down zatrzymuje i usuwa testowy kontener. Ten wariant analizuje wbudowany przykład niezależnie od panelu Nexus.
