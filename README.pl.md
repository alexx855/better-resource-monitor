<p align="center">
  <img src="https://better-resource-monitor.alexpedersen.dev/better-resource-monitor.gif" alt="Na pasku menu Maca widać pobieranie danych, a następnie dwa pomarańczowe ostrzeżenia o dużym obciążeniu CPU i o małej ilości wolnego miejsca." width="1039" height="43">
</p>

<p align="center">
  <img src="https://better-resource-monitor.alexpedersen.dev/icon.png" alt="Better Resource Monitor" width="84" height="84">
</p>

<h1 align="center">Better Resource Monitor</h1>

<p align="center">
  <strong>Użycie CPU, pamięci i GPU, prędkość sieci i wolne miejsce na dysku na pasku menu Maca.</strong>
</p>

<!-- README-LANG-START -->

<p align="center">
  <a href="README.md">English</a> •
  <a href="README.es.md">Español</a> •
  Polski •
  <a href="README.pt-br.md">Português (Brasil)</a> •
  <a href="README.zh-cn.md">简体中文</a>
</p>

<!-- README-LANG-END -->

<p align="center">
  <a href="https://apps.apple.com/app/better-resource-monitor/id6758237306" target="_blank"><img src="https://better-resource-monitor.alexpedersen.dev/badges/appstore-pl.webp" alt="Pobierz z Mac App Store" width="270" height="65"></a>
  <a href="https://github.com/alexx855/better-resource-monitor/releases" target="_blank"><img src="https://better-resource-monitor.alexpedersen.dev/badges/macos-pl.webp" alt="Pobierz wersję na macOS z GitHub Releases" width="270" height="65"></a>
</p>

<p align="center">
  <a href="https://github.com/alexx855/better-resource-monitor">Daj gwiazdkę na GitHubie</a>
</p>

<p align="center">
  <a href="#dlaczego-mam-te-dane-zawsze-pod-ręką">Przegląd</a> <span>•</span>
  <a href="#alerty">Alerty</a> <span>•</span>
  <a href="#instalacja">Instalacja</a> <span>•</span>
  <a href="#porównanie">Porównanie</a>
</p>

## Dlaczego mam te dane zawsze pod ręką

Miałem dość tego, że o braku miejsca na Macu dowiadywałem się dopiero w połowie kompilacji. Po pracy z agentami AI na dysku zostawały stare drzewa robocze Gita i kopie plików z kompilacji. Teraz widzę wolne miejsce na pasku menu. Gdy zostaje mniej niż **10 GB**, odczyt zmienia kolor na pomarańczowy.

- **Za dwie minuty zaczyna się wideorozmowa.** Jeśli Mac pobiera dane z prędkością 24 MB/s, sprawdź, czy możesz wstrzymać pobieranie aktualizacji.
- **Eksport filmu już się zakończył.** Obciążenie CPU nadal wynosi 94%? Otwórz Monitor aktywności i sprawdź, który proces zajmuje procesor.
- **Film zajmuje 12 GB, a na dysku masz 9,6 GB wolnego miejsca.** Przed kopiowaniem wybierz zewnętrzny dysk SSD w menu **Dysk** i sprawdź, czy film się na nim zmieści.

## Najczęściej zadawane pytania

### Czy aplikacja jest darmowa?

Tak. Better Resource Monitor jest darmowy, a jego kod źródłowy jest dostępny na licencji MIT. Wersja z Mac App Store i wersja pobrana bezpośrednio mają te same funkcje monitorowania. Różnią się sposobem aktualizacji.

### Czy aplikacja wysyła telemetrię lub zbiera dane o użytkowaniu?

Nie. Aplikacja działa offline, a odczyty pozostają na Twoim Macu.

### Jak aplikacja wpływa na czas pracy na baterii?

Aplikację zaprojektowano tak, by zużywała niewiele zasobów w tle. Wpływ na czas pracy na baterii zależy od modelu Maca i innych uruchomionych programów.

## Alerty

Gdy opcja **Pokaż kolory ostrzeżeń** jest włączona, ikona na pasku menu zmienia kolor na pomarańczowy, kiedy widoczne użycie CPU, pamięci lub GPU osiągnie **81%** albo gdy ilość wolnego miejsca na dysku spadnie poniżej **10 GB**. Wraca do normalnego wyglądu, gdy wskaźniki procentowe są poniżej 81%, a na dysku jest co najmniej 10 GB wolnego miejsca.

Ostrzeżenie o wolnym miejscu dotyczy dysku wybranego w podmenu **Dysk**. Domyślnie monitorowany jest dysk zawierający folder domowy użytkownika.

Alerty są wyłącznie wizualne. Prędkość sieci i ukryte wskaźniki ich nie wywołują. Próg jest stały, ale kolory ostrzeżeń można wyłączyć w menu na pasku.


## Instalacja

Pobierz aplikację z <a href="https://apps.apple.com/app/better-resource-monitor/id6758237306" target="_blank">Mac App Store</a> (z automatycznymi aktualizacjami) lub pobierz plik `.dmg` z <a href="https://github.com/alexx855/better-resource-monitor/releases" target="_blank">GitHub Releases</a> (bez automatycznych aktualizacji; każdą nową wersję trzeba pobrać i zainstalować ręcznie).

### Homebrew

```bash
brew tap alexx855/better-resource-monitor https://github.com/alexx855/better-resource-monitor
brew install --cask alexx855/better-resource-monitor/better-resource-monitor
```

`brew upgrade --cask better-resource-monitor` instaluje nowe wersje po aktualizacji definicji cask.

### Zgodność

Działa na Macach z procesorami Intel i Apple Silicon z systemem macOS Ventura 13 lub nowszym.

### Kompilacja ze źródeł

Potrzebujesz <a href="https://v2.tauri.app/start/prerequisites/" target="_blank">wymagań wstępnych Tauri v2</a> oraz <a href="https://pnpm.io/" target="_blank">pnpm</a>.

```bash
git clone https://github.com/alexx855/better-resource-monitor.git
cd better-resource-monitor
pnpm install
pnpm tauri build
```

Do testów lokalnych użyj `pnpm dev`. Niepodpisany pakiet macOS zbudowany lokalnie nie jest wspieraną wersją do instalacji.

Informacje o rozwoju i weryfikacji znajdziesz w [przewodniku dla współtwórców](https://github.com/alexx855/better-resource-monitor/blob/main/CONTRIBUTING.md).

## Porównanie

- [Better Resource Monitor vs iStat Menus](https://better-resource-monitor.alexpedersen.dev/pl/comparison/vs-istat-menus/)
- [Better Resource Monitor vs Stats](https://better-resource-monitor.alexpedersen.dev/pl/comparison/vs-stats/)
- [Better Resource Monitor vs Eul](https://better-resource-monitor.alexpedersen.dev/pl/comparison/vs-eul/)

## Podziękowania


- <a href="https://github.com/phosphor-icons" target="_blank">Phosphor Icons</a> - Zestaw ikon używany na pasku menu
- <a href="https://alexpedersen.dev/" target="_blank">Alex Pedersen</a> - Opiekun projektu
