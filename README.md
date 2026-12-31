# Natural20

Rzuty kośćmi do Dungeons and Dragons na telefonie. Aplikacja PWA na GitHub Pages, działa w całości w przeglądarce, bez backendu i kont.

- kości k4, k6, k8, k10, k12, k20, a w osobnym arkuszu k2, k3 i k100 (do 100 kości naraz)
- dotknięcie dodaje kość, przytrzymanie dodaje lub odejmuje kolejne
- modyfikator, przewaga i utrudnienie, wyróżnienie naturalnej 20 i 1
- kości turlają się po ekranie (zwykły canvas 2D, bez WebGL)
- historia 100 rzutów z podziałem na dni, którą można wyłączyć w ustawieniach
- cztery motywy (Las, Lochy, Arkana, Grimuar), po polsku i angielsku
- zapisane zestawy rzutów (do 20), z przypinaniem do 4 na ekranie głównym
- dźwięk rzutu z nagrań (Kenney, CC0), gęstszy przy większej liczbie kości; sygnały naturalnej 20 i 1 oraz dźwięki akcji syntezowane w przeglądarce; wszystko działa offline
- ustawienia: dźwięk, szybkość animacji (pełna, szybka, wyłączona), zapamiętywanie kości, modyfikatorów i ostatniego rzutu, blokada wygaszania ekranu (tylko po HTTPS)
- instalacja na telefonie i tryb offline

## Przed pierwszym deployem

`slug` w [app.config.ts](app.config.ts) to teraz `Natural20`. **Nazwa repo na GitHubie musi być taka sama**, bo strona działa pod `/<slug>/`. `slug` to też klucz w localStorage, więc po wydaniu go nie zmieniaj. W repo ustaw **Settings → Pages → Source: GitHub Actions**.

## Uruchomienie

Potrzebny jest tylko Docker.

```sh
docker compose up --build
```

Aplikacja działa pod http://localhost:8080/Natural20/ i odświeża się po zmianie kodu. Na telefonie w tej samej sieci otwórz `http://<IP komputera>:8080/Natural20/`.

Po dodaniu nowej paczki uruchom kontener ponownie, a sam ją doinstaluje.

### Tryb offline lokalnie

Serwer deweloperski nie włącza trybu offline. Żeby go sprawdzić, uruchom build produkcyjny i otwórz http://localhost:4173/Natural20/:

```sh
docker compose run --rm -p 4173:4173 app sh -c "bun run build && bun run preview --host"
```

Na telefonie instalacja i tryb offline wymagają HTTPS, więc sprawdzisz je dopiero na GitHub Pages.

### Skrypty

Przy działającym kontenerze uruchamiaj je przez `docker compose exec app`, np. `docker compose exec app bun run test`.

| Skrypt               | Co robi                                              |
| -------------------- | ---------------------------------------------------- |
| `bun run test`       | testy, jednorazowo                                   |
| `bun run test:watch` | testy przy każdej zmianie                            |
| `bun run typecheck`  | sprawdzenie typów                                    |
| `bun run lint`       | ESLint                                               |
| `bun run format`     | formatowanie Prettierem                              |
| `bun run build`      | build produkcyjny do `dist/`                         |
| `bun run check`      | typy, lint, formatowanie, testy i build (to co w CI) |

Testy uruchamiaj przez `bun run test`. Samo `bun test` włącza wbudowany runner Buna zamiast Vitesta.

Podpowiedzi typów w edytorze wymagają paczek na hoście: `bun install`. Skrypty działają wtedy też bez kontenera, jeśli masz Node.js 24.

### Deploy

Push do `main` uruchamia typy, lint, formatowanie, testy i build. Jeśli wszystko przejdzie, aplikacja trafia na GitHub Pages. Czerwone testy blokują deploy.

## Instalacja na telefonie

W Chrome na Androidzie: menu **Zainstaluj aplikację**. W Safari na iPhonie: **Udostępnij → Do ekranu początkowego**.

Dane są tylko na telefonie. Na iPhonie aplikacja z ekranu głównego ma osobne dane niż Safari, więc instaluj przed wpisywaniem czegokolwiek. Eksportu danych nie ma, więc wyczyszczenie danych przeglądarki usuwa też zapisane zestawy i historię.

## Struktura projektu

```
app.config.ts          nazwa, slug, opis i kolor aplikacji
pwa.config.ts          manifest i cache offline
vite.config.ts         build, serwer deweloperski, testy
index.html             szkielet strony
public/                ikony
src/
  main.tsx             start: service worker, fonty, style, <App />
  App.tsx              układ ekranu, pula kości i rzut
  components/          elementy interfejsu i useHoldRepeat (przytrzymanie)
  audio/sounds.ts      wspólne klocki Web Audio
  audio/effects.ts     syntezowane krytyki i dźwięki akcji
  audio/throws.ts      rzut z nagrań
  audio/playUi.ts      dźwięk akcji w aplikacji, z uwzględnieniem wyciszenia
  audio/samples/       nagrania rzutów (licencja w License.txt)
  canvas/drawScene.ts  rysowanie kości
  lib/
    dice.ts            losowanie i reguły
    history.ts         walidacja i podział na dni
    presets.ts         zapisane zestawy rzutów: limity i walidacja
    geometry.ts        bryły i obroty
    scene.ts           ruch kości i zderzenia
    themes.ts          kolory kości dla motywów
  i18n/                en.json, pl.json, useTranslation i useDieName
  store/store.ts       dane w localStorage: język, motyw, ustawienia, pula, zestawy, ostatni rzut, historia
  styles/              tokens.css (kolory motywów) i app.css (reszta)
tests/                 testy, układ folderów jak w src/
.claude/               plan i mockup (poza gitem)
```

Nowy motyw: wpis w `themes.ts`, blok `:root[data-theme="…"]` w `tokens.css` i nazwa w obu plikach JSON.

### Co gdzie trafia

| Co dodajesz                                     | Gdzie                                                |
| ----------------------------------------------- | ---------------------------------------------------- |
| element interfejsu                              | `src/components/NazwaKomponentu.tsx`                 |
| logika bez Reacta (liczenie, parsowanie, daty)  | `src/lib/nazwa.ts`                                   |
| dane, które mają przetrwać zamknięcie aplikacji | `src/store/store.ts`                                 |
| tekst widoczny dla użytkownika                  | `src/i18n/en.json` i `src/i18n/pl.json`              |
| kolor, zaokrąglenie                             | `src/styles/tokens.css`                              |
| wygląd komponentu                               | `src/styles/app.css`                                 |
| obrazek lub plik podawany bez zmian             | `public/`                                            |
| test                                            | `tests/`, np. `src/lib/x.ts` → `tests/lib/x.test.ts` |

## Zasady pisania

### Komponenty

- Funkcja strzałkowa, jeden komponent na plik, `export default`. Nazwa pliku taka jak komponentu (`PascalCase`).
- Propsy opisuje `type Props`. Callbacki nazywaj `onCoś`, a funkcje obsługi w środku `handleCoś`.
- Zmienne logiczne zaczynaj od `is` (`isSettingsOpen`).
- Komponent robi jedną rzecz. Obliczenia przenoś do `src/lib/`.
- Okna i formularze wysuwane buduj na `Sheet`. Renderuj je warunkowo (`{isOpen && <… />}`), wtedy ich stan zeruje się po zamknięciu.
- Potwierdzenia (np. usuwanie) rób przez `ConfirmDialog`, nie przez `window.confirm`.

### Logika

- W `src/lib/` są czyste funkcje: bez Reacta, store'a i DOM. Czas przyjmują jako argument.
- Liczby z regułami nazywaj stałymi (`MAX_DICE`, nie `100`).
- Błędy, których się spodziewasz, zwracaj jako wartość, nie rzucaj ich. Kod błędu niech będzie kluczem tłumaczenia:

  ```ts
  type Result = { ok: true; value: number } | { ok: false; error: "eEmpty" | "eNaN" };
  ```

### Stan

- Stan widoku (co jest otwarte, co wpisane w polu) trzymaj w `useState`.
- Dane trwałe trzymaj w Zustand. Pobieraj po jednym polu: `useStore((state) => state.lang)`.
- Wartości wyliczalnych nie zapisuj, licz je przy renderze.
- localStorage może zawierać cokolwiek. Nowe pole dodaj w czterech miejscach: `State`, `DEFAULT_STATE`, `readState` (walidacja) i `partialize`.
- Gdy zmienia się kształt zapisanych danych, podbij `STORAGE_VERSION` i dodaj `migrate`.

### Teksty i języki

- Żadnych napisów na sztywno w komponentach, także w `aria-label` i `placeholder`. Wszystko przez `t()`. Wyjątek to nazwa aplikacji.
- Klucz dodawaj od razu w obu plikach JSON. Test sprawdza, czy klucze i parametry się zgadzają.
- Parametry zapisuj jako `{nazwa}`: `t("welcome", { name })`.
- Daty i liczby formatuj przez `Intl` (`toLocaleDateString`, `toLocaleString`) według wybranego języka.
- Nowy język: plik JSON, typ `Lang` i warunek w `readState`, `LANGUAGE_NAMES` i `LOCALES`.

### Style

- Zwykły CSS, bez bibliotek. Kolory i zaokrąglenia tylko przez zmienne z `tokens.css`.
- Klasy według wzoru `blok`, `blok__element`, `blok--wariant`.
- Najpierw telefon: jedna kolumna do 440px, przyciski co najmniej 44px.
- Nie usuwaj obrysu `:focus-visible` ani obsługi `prefers-reduced-motion`.

### Dostępność

- Natywne elementy: `button`, `dialog`, `label`, `select`. Przycisk ma zawsze `type`.
- Przycisk z samą ikoną ma `aria-label`, przełącznik ma `aria-pressed`, grupa ma `role="group"` z etykietą.

### Testy

- Testuj to, co widzi użytkownik: szukaj po roli i nazwie (`getByRole`), klikaj przez `userEvent`.
- Opisy testów po angielsku, w formie zdania o zachowaniu (`"switches the language"`).
- Przed testem resetuj store: `useStore.setState(useStore.getInitialState(), true)`.
- Gdy wynik zależy od dzisiejszej daty, ustaw ją przez `vi.useFakeTimers` i dodaj strefę czasową w `vite.config.ts` (`env: { TZ: "Europe/Warsaw" }`).

### Kod i paczki

- TypeScript w trybie `strict`, bez `any`.
- Importy z `src/` przez alias `@/`. Sąsiednie pliki można importować względnie (`./`).
- Kod i nazwy po angielsku. Komentarze po polsku i tylko wtedy, gdy tłumaczą _dlaczego_.
- Wersje paczek przypięte: `bun add --exact nazwa`. Commituj `bun.lock`.
- Formatuje Prettier (120 znaków). Przed pushem `bun run check`.
