# Töwerland – Bildliste für die Bild-KI

Gehört zu [specs/games/toewerland.md](../../../specs/games/toewerland.md) (Abschnitt „Bilder mit
Bild-KI“). Hier steht jedes Bild, das Version 1.0 braucht: was darauf ist, wie groß es im Spiel
wird und welche Varianten es gibt. Dazu gibt es für jedes Bild einen **Bildauftrag** zum Kopieren
in die Bild-KI.

## So gehst du vor

1. **Reihenfolge:** Erst alle Bilder mit **P1**, dann **P2**, dann **P3**. Schon mit P1 sieht die
   Startinsel fertig aus; der Rest ersetzt nach und nach die Platzhalter.
2. **Bildauftrag zusammensetzen:** Immer den **Stilblock** (unten) kopieren und dahinter das
   **Motiv** des Bildes setzen. Die Aufträge sind auf Englisch, weil Bild-KIs damit am
   zuverlässigsten arbeiten.
3. **Varianten mit Bearbeiten erzeugen:** Für Winter-Varianten und Varianten b/c das fertige
   Sommerbild (Variante a) **als Vorlage hochladen** und nur den Änderungssatz schicken (steht beim
   Bild). So passen die Bilder zusammen. Kann deine Bild-KI keine Vorlage, den ganzen Auftrag
   nochmal schicken.
4. **Speichern:** Als PNG in `games/toewerland/art/roh/` mit dem Dateinamen aus der Liste, z. B.
   `wohnhaus-klein_a_sommer.png`. Schema: `<id>_<variante>_<jahreszeit>.png`; ohne Variante bzw.
   Jahreszeit fällt der Teil weg (`kurhaus_sommer.png`, `tex-watt-nass.png`).
5. **Fertig machen** übernimmt das Skript (`art-tools`): freistellen, pixelgenau verkleinern, auf
   die Farbpalette bringen, Maße prüfen, Sprite-Sheets bauen. Ein Bild, das nicht passt, meldet es
   mit Grund; dann bleibt der Platzhalter.

### Warum die Bilder nicht als „Pixel Art“ bestellt werden

Bild-KIs malen Pixel-Art mit ungleichmäßigen, verschwommenen „Pixeln“. Wir bestellen deshalb
**saubere, detaillierte Iso-Spielgrafik in groß** (1024 px) und das Skript macht daraus
**echte Pixelgrafik** in der Zielgröße, mit gleichem Pixelraster und gleicher Palette für alle
Bilder. Dadurch sieht alles wie aus einem Guss aus.

### Was die KI nicht machen muss

- **Schrift:** Schiffsnamen, Schilder und Zahlen setzt das Spiel selbst. In keinem Bild soll Text
  stehen.
- **Bodenübergänge:** Küstenkanten, Wegecken und Übergänge Düne/Wiese baut das Skript aus den
  Bodentexturen mit Masken. Bestellt werden nur die Texturen.
- **Gespiegelte Richtungen:** Schiffe und Figuren werden in 2 Richtungen bestellt, die anderen 2
  entstehen durch Spiegeln.

## Stilblock (vor jedes Motiv kopieren)

> Isometric game asset for a cozy island town-building game, classic 2:1 isometric projection
> (camera looking down at about 30 degrees, from the south). Clean, detailed, hand-crafted look with
> crisp edges and flat, slightly textured shading, no blur, no depth of field. Soft daylight from
> the upper left, short soft shadows falling to the lower right, shadow only on the object itself,
> not on the background. Calm North Sea island palette: warm sand beige, dune-grass green and
> ochre, grey-blue sea, white walls, red-brown brick, dark slate or reed-thatch roofs, green or white
> window frames. Single object, centered, fully visible, filling about 80 percent of the image. Plain
> solid magenta background (#FF00FF) or transparent background. No text, no letters, no logos, no
> watermark, no frame, no people unless asked.

Für **Bodentexturen** stattdessen diesen Stilblock nehmen:

> Seamless tileable texture, viewed straight from above (top-down, not isometric), square image,
> evenly lit with no shadows and no perspective, no objects that cut the edges, no text, no
> watermark. Calm, natural North Sea island colors, crisp detail, slightly stylized like a
> hand-crafted game texture.

## Größen im Spiel

Eine Bodenkachel ist 128 × 64 Pixel (Raute). Ein Gebäude mit der Grundfläche B × T Kacheln ist im
Spiel `64 × (B + T)` Pixel breit; die Höhe hängt von den Geschossen ab (etwa 40 px je Geschoss).
Die Zielgrößen unten sind die Maße nach dem Verkleinern; bestellt wird immer groß (1024 px).
Menschen und Schiffe sind etwas größer als maßstabsgetreu, damit man sie erkennt.

## Übersicht

| Bereich           | Bildaufträge | Einzelbilder im Spiel¹ |
| ----------------- | -----------: | ---------------------: |
| A Boden & Wasser  |           32 |                     32 |
| B Natur           |           24 |                     24 |
| C Wege-Deko       |            8 |                      8 |
| D Wohnen & Ferien |           47 |                     47 |
| E Hafen           |           17 |                     21 |
| F Schiffe         |       32 (²) |                     62 |
| G Strand          |           14 |                     14 |
| H Fahrradverleih  |            6 |                      6 |
| I Wahrzeichen     |            5 |                      5 |
| J Menschen        |           19 |                    304 |
| K Oberfläche      |           38 |                     38 |
| **Summe**         |      **242** |                **561** |

¹ Einzelbilder nach dem Skript: Laufbilder der Figuren, gespiegelte Richtungen und
Animationsbilder einzeln gezählt.
² Bei 15 Schiffen: 12 von Norden-Frisia und 3 Töwi-Boote des Töwerland-Express (Werte geschätzt).

---

## A Boden und Wasser (Texturen, Stilblock „Bodentexturen“)

Das Skript macht aus jeder Textur Iso-Rauten und Übergänge. Animierte Wasser-Texturen bestehen aus
2 Bildern (`_f1`, `_f2`), die sich nur leicht unterscheiden (Bild 2 als Vorlage aus Bild 1).

### Land

- **`tex-wiese`** · P1 · Sommer + Winter
  Motiv: "short green meadow grass with a few tiny white and yellow wildflowers and small sandy
  patches."
  Winter: "same texture in winter: dull olive-brown grass with light frost."
- **`tex-salzwiese`** · P1 · Sommer + Winter
  Motiv: "salt marsh: low dense grey-green vegetation, sea lavender with small purple flowers, thin
  muddy channels."
  Winter: "same in winter: brownish, flattened, wet."
- **`tex-duene`** · P1 · Sommer + Winter
  Motiv: "white coastal dune sand densely covered with tufts of pale green marram grass, wind
  ripples in the sand between tufts."
  Winter: "same in winter: marram grass straw-yellow, a thin dusting of snow in the hollows."
- **`tex-grauduene`** (Graudüne) · P2 · Sommer + Winter
  Motiv: "grey dune: low mossy grey-green ground with lichen, small heather and crowberry patches."
  Winter: "same in winter: darker, brownish, light frost."
- **`tex-gebuesch`** · P2 · Sommer + Winter
  Motiv: "dense low coastal shrubs seen from above, sea buckthorn with silver-green leaves and
  scattered orange berries."
  Winter: "same in winter: bare grey-brown twigs, a few orange berries left."
- **`tex-strand-trocken`** · P1 · Sommer + Winter
  Motiv: "dry fine pale beach sand with soft wind ripples, a few tiny shells."
  Winter: "same, slightly greyer and wetter-looking, a little flotsam."
- **`tex-strand-nass`** · P1
  Motiv: "wet firm beach sand at the waterline, darker and shiny, thin shallow puddles reflecting
  the sky."
- **`tex-watt-trocken`** · P1
  Motiv: "dry tidal mudflat of the Wadden Sea, grey-brown sand-mud with fine ripple marks and small
  lugworm casts."
- **`tex-watt-nass`** · P1
  Motiv: "wet tidal mudflat, glossy grey-brown, ripple marks filled with thin water, lugworm casts."
- **`tex-watt-pfuetzen`** · P1
  Motiv: "tidal mudflat just before flooding: many connected shallow pools of water over grey-brown
  mud, sky reflections."
- **`tex-sandweg`** · P1
  Motiv: "compacted light sand path surface with shallow bicycle tire tracks and hoof prints."
- **`tex-pflaster`** · P1
  Motiv: "red-brown clay brick paving laid in a herringbone pattern, slightly worn, a little sand in
  the joints."
- **`tex-bohlenweg`** · P1
  Motiv: "weathered grey wooden boardwalk planks laid crosswise, small gaps with sand underneath."
- **`tex-baustelle`** · P2
  Motiv: "construction ground: raked bare sand and soil with a few stakes and string lines, no
  buildings."

### Wasser (2 Bilder je Textur für die Bewegung)

- **`tex-tiefwasser`** · P1 · `_f1`, `_f2`
  Motiv: "deep North Sea water, grey-blue with soft small waves and a few white specks."
  Bild 2: "same water, waves shifted slightly."
- **`tex-flachwasser`** · P1 · `_f1`, `_f2`
  Motiv: "shallow coastal water over sand, lighter green-grey-blue, faint sand ripples visible
  underneath, gentle ripples on the surface."
- **`tex-sehr-flach`** · P1 · `_f1`, `_f2`
  Motiv: "very shallow water, only a few centimeters deep, over mudflat, brown-grey ground clearly
  visible, light ripples."
- **`tex-priel`** · P1 · `_f1`, `_f2`
  Motiv: "tidal creek water, darker blue-grey with a gentle current, small swirls."
- **`tex-hammersee`** · P2 · `_f1`, `_f2`
  Motiv: "calm freshwater lake surface, dark blue-green, very small ripples, a few reed reflections."
- **`tex-brandung`** · P2 · `_f1`, `_f2`
  Motiv: "white sea foam and small breaking waves on blue-grey water, for the surf line along a
  beach."

Zählung: 14 Land + 6 Winter + 12 Wasser = **32**.

---

## B Natur (Objekte)

Alle 1 × 1 Kachel, Zielgröße 128 × 128 (Bäume 128 × 192).

- **`strandhafer`** · P1 · Var a, b, c
  Motiv: "a single clump of tall pale-green marram grass on a small mound of white sand."
  Var b/c: "same kind of clump, different shape and size."
- **`kiefer`** · P2 · Var a, b, c · Zielgröße 128 × 192
  Motiv: "a single windswept black pine tree, crooked trunk, dense dark-green crown leaning to the
  east."
- **`sanddorn`** · P1 · Var a, b, c · Sommer + Winter
  Motiv: "a single sea buckthorn bush, silver-green narrow leaves, clusters of bright orange
  berries."
  Winter: "same bush in winter, bare grey twigs with a few orange berries."
- **`laubbaum`** · P2 · Var a, b · Sommer + Winter · Zielgröße 128 × 192
  Motiv: "a single small wind-shaped deciduous tree (elder or birch), round light-green crown."
  Winter: "same tree in winter without leaves."
- **`heckenrose`** · P2 · Var a, b · Sommer + Winter
  Motiv: "a single low wild rose bush (Rosa rugosa) with pink flowers and dark-green leaves."
  Winter: "same bush in winter, bare twigs with red rose hips."
- **`moewe`** · P3 · Var a (sitzend), b (fliegend)
  Motiv a: "a single herring gull standing, seen from the side, small."
  Motiv b: "a single herring gull flying with spread wings, seen from above at an angle."
- **`seehund`** · P3 · Var a (liegend), b (Kopf hoch)
  Motiv: "a single harbor seal lying on a small sandbank, grey spotted fur."

Zählung: Strandhafer 3, Kiefer 3, Sanddorn 6, Laubbaum 4, Heckenrose 4, Möwe 2, Seehund 2 = **24**.

---

## C Wege-Deko

- **`strandaufgang`** · P1 · Richtung a (Weg nach Nordosten), b (nach Nordwesten) · 1 × 2 Kacheln,
  192 × 160
  Motiv: "a wooden beach access: a short boardwalk with simple handrails crossing over a small dune,
  stairs down to the beach on the far side."
- **`bank`** · P2 · Richtung a, b · 64 × 64
  Motiv: "a simple wooden park bench painted white, side view at an isometric angle."
- **`fahrradstaender`** · P2 · 96 × 64
  Motiv: "a short metal bicycle rack with three parked city bicycles in different colors."
- **`muelleimer`** · P2 · 48 × 64
  Motiv: "a small green metal litter bin on a post."
- **`wegweiser`** · P2 · 48 × 96
  Motiv: "a white wooden signpost with three blank arrow-shaped signs pointing in different
  directions, no text."
- **`zaun-pfosten`** · P3 · 64 × 64
  Motiv: "a short section of low wooden post-and-rope fence protecting a dune."

Zählung: 2 + 2 + 1 + 1 + 1 + 1 = **8**.

---

## D Wohnen und Ferien

Stil der Insel: **Friesenhäuser** aus rotem Backstein mit weißen Sprossenfenstern und grünen
Türen, manche mit **Reetdach**, dazu weiße **Bäderarchitektur**-Villen mit Balkonen und Erkern.
Höchstens 3 Geschosse. Winter-Varianten: Bild a/b/c als Vorlage, Änderungssatz „same building in
winter: thin layer of snow on the roof and window sills, garden bare, warm light in one window“.

### Wohnhäuser der Einheimischen

- **`wohnhaus-klein`** · P1 · Var a, b, c · Sommer + Winter · 1 × 1, 128 × 160 · 2 Zimmer
  Motiv a: "a small one-and-a-half-storey Frisian cottage of red brick, steep dark reed-thatch roof,
  white small-paned windows, green front door, tiny front garden with a low hedge."
  Var b: "…with a red clay tile roof instead of thatch and a small dormer."
  Var c: "…whitewashed brick walls, dark grey slate roof, blue door."
- **`wohnhaus-mittel`** · P1 · Var a, b, c · Sommer + Winter · 2 × 2, 256 × 256 · 4 Zimmer
  Motiv a: "a two-storey Frisian brick house with a gable facing front, red tile roof, white
  windows, a glass porch, garden with bench and clothesline."
  Var b: "…long low house with a reed-thatch roof and two dormers."
  Var c: "…white plastered house with a small wooden balcony and green shutters."
- **`wohnhaus-gross`** · P2 · Var a, b · Sommer + Winter · 2 × 2, 256 × 288 · 6 Zimmer
  Motiv a: "a three-storey white seaside villa in classic German spa architecture, decorative
  wooden balconies, a bay window, dark slate roof, small front garden with a fence."
  Var b: "…red brick villa with white trim and a corner tower roof."

### Ferienhäuser

- **`ferienhaus-klein`** · P2 · Var a, b, c · Sommer + Winter · 1 × 1, 128 × 160
  Motiv a: "a small modern holiday cottage, light wooden cladding, grey roof, large window, a deck
  with two deck chairs."
  Var b: "…pastel blue painted cottage with white trim."
  Var c: "…compact brick cottage with a large glass front."
- **`ferienhaus-mittel`** · P2 · Var a, b · Sommer + Winter · 2 × 2, 256 × 256
  Motiv a: "a two-storey holiday apartment house, white walls, several identical balconies, grey
  roof, bicycle shed."
  Var b: "…red brick with white balconies and a hedge around the garden."

### Hotels

- **`hotel-klein`** · P1 · Var a, b, c · Sommer + Winter · 2 × 2, 256 × 256 · 20 Betten
  Motiv a: "a small two-storey family hotel in Frisian red brick, white windows, a glass winter
  garden with café tables in front, a blank sign board."
  Var b: "…white spa-style building with a veranda."
  Var c: "…reed-thatch roof and a terrace with parasols."
- **`hotel-mittel`** · P2 · Var a, b · Sommer + Winter · 3 × 3, 384 × 320 · 60 Betten
  Motiv a: "a three-storey white seaside hotel with balconies on every floor, dark slate mansard
  roof, an entrance with a small canopy, terrace with chairs."
  Var b: "…L-shaped red brick hotel with white trim and a garden courtyard."
- **`hotel-gross`** · P2 · Var a, b · Sommer + Winter · 3 × 3, 384 × 352 · 150 Betten
  Motiv a: "a large three-storey grand hotel, white facade with rows of balconies, two wings, a
  central entrance with columns, flat terrace roof with a glass pavilion."
  Var b: "…modern style, wood and glass facade, green roof plants, still only three storeys."

### Bauphasen (für alle Gebäude gleich)

- **`bauphase-1x1`**, **`bauphase-2x2`**, **`bauphase-3x3`** · P2 · Stufe 1, 2
  Motiv Stufe 1: "construction site: a concrete foundation slab with stacked bricks, a cement mixer
  and a wheelbarrow, footprint size <1×1 | 2×2 | 3×3> tiles."
  Motiv Stufe 2: "the same site with brick walls half built and wooden scaffolding around them."

### Schild

- **`schild-zimmer-frei`** · P2 · 32 × 48
  Motiv: "a small blank white wooden sign on a post with a blue border, no text."
  (Den Text „Zimmer frei“ setzt das Spiel darauf.)

Zählung: Wohnhäuser 8 + 8 Winter, Ferienhäuser 5 + 5, Hotels 7 + 7, Bauphasen 6, Schild 1 =
**47**.

---

## E Hafen

Die Anleger sind große Bilder. Das Wasser darum herum zeichnet das Spiel (Tide), auf dem Bild ist
deshalb **nur ein schmaler Wasserrand** zu sehen.

- **`anleger-klein`** · P1 · Sommer + Winter · 2 × 3, 320 × 200
  Motiv: "a small ferry pier: a short wooden jetty on dark tarred piles leading from a stone quay
  into the water, bollards, one ship berth with black tires as fenders, a small floating pontoon
  with a gangway."
- **`anleger-mittel`** · P2 · Sommer + Winter · 3 × 5, 512 × 280
  Motiv: "a medium ferry harbor: a stone quay wall with two ship berths, a covered gangway, bollards,
  lamp posts, luggage carts on the quay."
- **`anleger-gross`** · P2 · Sommer + Winter · 4 × 8, 768 × 420
  Motiv: "a large ferry terminal quay with four ship berths, two covered passenger gangways, a long
  stone quay wall with bollards, luggage carts and a small crane for goods."
  Winter jeweils: "same pier in winter, wet stones, a little snow on the quay."
- **`wartehalle`** · P1 · Sommer + Winter · 2 × 2, 256 × 224
  Motiv: "a small harbor waiting hall: a single-storey brick building with a large glass front,
  benches inside visible, a flat roof with a white wooden clock tower without numbers."
- **`baggerschiff`** · P2 · Richtung weg (`_weg`) und her (`_her`), je 2 Bilder (`_f1` Schaufel
  oben, `_f2` Schaufel unten) · 256 × 192
  Motiv: "a small dredging ship with a crane arm and a grab bucket, red hull, white wheelhouse,
  muddy water around the bucket, seen with the bow pointing away from the viewer to the upper
  right." (`_her`: "…bow pointing towards the viewer to the lower right.")
- **`seezeichen`** · P1 · 1 × 1, 128 × 256
  Motiv: "a tall white historic wooden day-mark beacon on a small stone base at a harbor: an open
  timber lattice tower in a tall triangle shape with a dark ball on top."
  Hinweis: Bitte mit einem Foto des echten Seezeichens von Juist vergleichen – es soll daran
  erinnern, kein genauer Nachbau sein.
- **`tonne`** · P1 · Var rot, gruen · 48 × 64
  Motiv rot: "a single red cylindrical channel buoy floating in water." Grün: "a single green conical
  channel buoy floating in water."
- **`gepaeckwagen`** · P3 · Var a (leer), b (voll) · 64 × 48
  Motiv: "a small hand-pulled luggage cart with wooden sides." b: "…loaded with suitcases and
  bags."

Zählung: Anleger 3 + 3, Wartehalle 2, Baggerschiff 4, Seezeichen 1, Tonnen 2, Gepäckwagen 2 =
**17** Aufträge; mit Spiegelung des Baggerschiffs **21** Einzelbilder.

---

## F Schiffe

Für **jedes Personenschiff** der geprüften Liste zwei Bilder, die anderen Richtungen entstehen
durch Spiegeln. Das Spiel setzt den Namen auf den Rumpf. **Keine Logos, keine Reederei-Schrift.**
Größe je nach Schiffslänge, etwa 320 × 200 (lange Schiffe bis 384 × 224).

- **`schiff-<name>`** · Startschiff `schiff-inselexpress-1` P1, alle anderen P2 · `_weg`, `_her`
  Grundmotiv (für alle gleich, `<…>` aus der Tabelle unten einsetzen): "a <Länge> meter
  <Art> for the Wadden Sea, <Rumpf und Aufbau>, seen with the bow pointing away from the viewer
  to the upper right, a small white bow wave, no text, no logo."
  (`_her`: "…bow pointing towards the viewer to the lower right.")
  Die Schiffe sollen an die echten erinnern, aber keine exakten Nachbauten sein. Zielgröße nach
  Länge: bis 40 m 256 × 160, bis 60 m 320 × 200, darüber 384 × 224.

  | Datei-Name              | Länge | Art                          | Rumpf und Aufbau                                                                                                                                                                             |
  | ----------------------- | ----: | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `schiff-frisia-1`       |    64 | passenger ferry              | "flat-bottomed 1970s ferry, dark blue hull, white superstructure with two passenger decks of square windows, one dark funnel amidships, open sun deck at the rear"                           |
  | `schiff-frisia-2`       |    64 | passenger ferry              | "flat-bottomed 1970s ferry, dark blue hull, long white superstructure with two decks of windows, bridge at the front, one dark funnel, wide open rear deck with benches"                     |
  | `schiff-frisia-3`       |    74 | large modern passenger ferry | "modern ferry, dark blue hull, tall white superstructure with three decks and large panorama windows, raked bridge front, slim twin exhausts instead of a funnel, sun deck on top"           |
  | `schiff-frisia-4`       |    71 | large passenger ferry        | "2000s ferry, dark blue hull, white superstructure with three decks and long window bands, bridge on top deck, one short dark funnel, open upper sun deck"                                   |
  | `schiff-frisia-6`       |    55 | passenger ferry              | "classic 1960s ferry, dark blue hull, rounded white superstructure with two decks of portholes and windows, one dark funnel, open rear deck"                                                 |
  | `schiff-frisia-9`       |    57 | passenger ferry              | "1980s ferry with very shallow hull, dark blue hull, white boxy superstructure with two decks, bridge at the front, one dark funnel, open sun deck at the rear"                              |
  | `schiff-frisia-10`      |    36 | small passenger ferry        | "small 1970s excursion ferry, dark blue hull, white single-deck cabin with a row of windows, small bridge on top, short funnel, open rear deck"                                              |
  | `schiff-frisia-11`      |    35 | small passenger ferry        | "small 1960s excursion ferry, dark blue hull, white cabin with one deck of windows, small raised bridge, open sun deck with railings on the cabin roof"                                      |
  | `schiff-frisia-e1`      |    32 | electric catamaran ferry     | "modern catamaran with two slim dark blue hulls, sleek white enclosed cabin with large tinted windows, no funnel, small solar panels on the roof"                                            |
  | `schiff-inselexpress-1` |    20 | small fast passenger boat    | "small fast boat with a pointed dark blue hull, low white enclosed cabin with tinted windows, small wheelhouse at the front, no funnel, white wake"                                          |
  | `schiff-inselexpress-2` |    20 | small fast passenger boat    | "small fast boat like a sister ship, pointed dark blue hull, white enclosed cabin with a slightly longer window band, small wheelhouse, no funnel, white wake"                               |
  | `schiff-inselexpress-3` |    20 | small fast passenger boat    | "small fast boat, the newest sister ship, pointed dark blue hull, white enclosed cabin with a long panorama window band and a small open rear deck, small wheelhouse, no funnel, white wake" |
  | `schiff-toewi-1`        |    14 | small fast passenger boat    | "very small fast boat, short pointed hull in dark green, low white cabin with a few round-cornered windows, open bow deck, no funnel, white wake"                                            |
  | `schiff-toewi-2`        |    16 | small fast passenger boat    | "small fast boat, pointed dark green hull, white cabin with a window band and a small flybridge on top, no funnel, white wake"                                                               |
  | `schiff-toewi-3`        |    18 | small fast passenger boat    | "small fast catamaran-like boat, two slim dark green hulls, white enclosed cabin with tinted windows, small open rear deck, no funnel, white wake"                                           |

- **`bugwelle`** · P2 · `_f1`, `_f2` · 128 × 64
  Motiv: "white foamy bow wave and wake on grey-blue water, seen from above at an isometric angle,
  no ship."

Zählung bei 15 Schiffen: 30 + 2 = **32** Aufträge, mit Spiegelung **62** Einzelbilder.

---

## G Strand

Die Strandkörbe stehen mit der Öffnung zum Meer (Norden). Da man von Süden schaut, sieht man vor
allem ihre **Rückseite** – so ist es auch am echten Strand.

- **`strandkorb`** · P1 · Farbe blau-weiß (`_blau`), grün-weiß (`_gruen`) · offen (`_auf`), zu
  (`_zu`) · 48 × 56
  Motiv: "a single traditional German wicker beach chair (Strandkorb) with a striped <blue-white |
  green-white> canopy, seen from behind at an isometric angle, <canopy raised | closed with the
  front cover on>."
- **`strandkorbverleih`** · P1 · Sommer + Winter · 1 × 1, 128 × 144
  Motiv: "a small wooden beach hut for renting beach chairs, painted white and blue, a hatch open
  with a counter, a few spare beach chairs next to it."
  Winter: "same hut in winter, hatch closed with wooden shutters, no beach chairs."
- **`badeaufsicht`** · P1 · Sommer + Winter · 1 × 1, 128 × 224
  Motiv: "a lifeguard tower on stilts on the beach, white wooden hut on top with a small balcony, a
  red and yellow flag on a pole, a rescue buoy hanging on the side."
  Winter: "same tower in winter, closed, no flag."
- **`badeflagge`** · P2 · 32 × 64
  Motiv: "a single flag pole stuck in sand with a red-over-yellow swimming flag."
- **`strandmuschel`** · P3 · Var a, b · 48 × 40
  Motiv: "a small pop-up beach tent shelter in <orange | turquoise>, with a towel in front."
- **`sandburg`** · P3 · Var a, b · 48 × 40
  Motiv: "a small sandcastle with a moat, <a bucket and spade next to it | a small flag on top>."
- **`korblager`** · P2 · 1 × 1, 128 × 128
  Motiv: "beach chairs stacked closely together for winter storage, covered with a grey tarpaulin."

Zählung: Strandkörbe 4, Verleih 2, Badeaufsicht 2, Flagge 1, Muschel 2, Sandburg 2, Lager 1 =
**14**.

---

## H Fahrradverleih

- **`fahrradverleih`** · P1 · Var a, b · Sommer + Winter · 1 × 1, 128 × 144
  Motiv a: "a small bicycle rental shop: a single-storey wooden shed painted dark red with white
  trim, a wide open door, rows of rental city bicycles parked in front."
  Var b: "…white brick building with a large shop window and a bike rack with tandems and child
  trailers."
  Winter: "same shop in winter, fewer bicycles, door closed."
- **`raeder-abgestellt`** · P2 · Var a, b · 64 × 48
  Motiv: "<three | five> city bicycles leaning against each other, different colors."

Zählung: 2 + 2 + 2 = **6**.

---

## I Wahrzeichen

Angelehnt an die echten Bauwerke, **keine exakten Nachbauten**. Bitte jeweils mit Fotos
vergleichen.

- **`kurhaus`** · P2 · Sommer + Winter · 4 × 3, 448 × 384
  Motiv: "a grand white seaside spa hotel like a small castle, long symmetrical facade, three
  storeys, two round corner towers with dark pointed roofs, a central entrance with a wide terrace
  and steps facing the sea, rows of tall windows."
- **`wasserturm`** · P2 · Sommer + Winter · 1 × 1, 128 × 288
  Motiv: "a tall round historic water tower of red-brown brick with small arched windows, a wider
  top section with a viewing gallery and a dark conical roof."
- **`seezeichen`** steht schon unter E (Hafen).
- **`kurhaus-bauphase`** · P3 · 4 × 3, 448 × 320
  Motiv: "construction site of a large building with scaffolding all around, a tall crane and piles
  of materials, footprint 4 by 3 tiles."

Zählung: 2 + 2 + 1 = **5**.

---

## J Menschen

Jede Figur ist ein **Laufbild-Blatt**: 2 Richtungen (oben „weg“ = vom Betrachter weg nach rechts
oben, unten „her“ = zum Betrachter hin nach rechts unten) × 4 Laufbilder. Die beiden anderen
Richtungen entstehen durch Spiegeln. Im Spiel ist eine Figur nur etwa **16 × 24 Pixel** groß –
klare Farben und Umrisse sind wichtiger als Details.

Auftrag für jedes Blatt (Stilblock davor, dann):

> Character sprite sheet on a plain magenta background, a grid of 2 rows and 4 columns showing the
> same character: top row walking away from the viewer towards the upper right, bottom row walking
> towards the viewer to the lower right, 4 frames of a walk cycle per row, isometric view, full body,
> evenly spaced, identical size and proportions in every frame. The character: <Figur>.

| ID                   | Prio | <Figur>                                                                             |
| -------------------- | ---- | ----------------------------------------------------------------------------------- |
| `figur-einheim-mann` | P1   | "an islander man, about 50, dark blue fisherman's sweater, flat cap, grey trousers" |
| `figur-einheim-frau` | P1   | "an islander woman, about 40, yellow rain jacket, jeans, short brown hair"          |
| `figur-hafen`        | P1   | "a harbor worker in an orange high-visibility vest, dark overalls, rubber boots"    |
| `figur-kind`         | P2   | "a local child, about 8, red jacket, blue trousers, small backpack"                 |
| `figur-gast-koffer`  | P1   | "a tourist man pulling a wheeled suitcase, light shirt, beige shorts, sunglasses"   |
| `figur-gast-frau`    | P1   | "a tourist woman with a large beach bag, striped summer dress, sun hat"             |
| `figur-gast-kind`    | P2   | "a tourist child carrying a bucket and spade, swimsuit and t-shirt, cap"            |
| `figur-gast-senior`  | P2   | "an older tourist couple member, grey hair, light windbreaker, walking stick"       |
| `figur-rad-gast`     | P1   | "a tourist riding a city bicycle with a basket, light clothes" (Radfahrer-Blatt)    |
| `figur-rad-einheim`  | P2   | "an islander riding a sturdy bicycle with a crate on the rear rack, rain jacket"    |
| `figur-rad-kind`     | P3   | "a child riding a small bicycle, helmet"                                            |

**Winterkleidung** · P3 · für die 8 Fußgänger-Blätter je ein Winterblatt (altes Blatt als
Vorlage): "same character sheet, same poses, but dressed in a warm winter coat, scarf and hat".

Zählung: 8 Fußgänger + 3 Radfahrer + 8 Winter = **19** Blätter. Je Blatt 8 Bilder, mit Spiegelung
16 Einzelbilder → **304** Einzelbilder.

---

## K Oberfläche

Symbole für Bauleiste und Anzeigen, Zielgröße **64 × 64**, im Spiel auch auf 32 × 32. Eigener
Stilblock:

> Game user interface icon, simple and bold, isometric-ish small object on a transparent or plain
> magenta background, thick dark outline, bright friendly colors, readable at very small size, no
> text, no letters, no numbers.

- **Bauleiste** (P1 ohne Hinweis, sonst P2): `icon-weg-sand` (sandy path segment), `icon-weg-pflaster`
  (brick paving piece), `icon-weg-bohlen` (boardwalk piece), `icon-wohnhaus` (small brick house),
  `icon-ferienhaus` (holiday cottage with deck chair), `icon-hotel` (hotel building with a star),
  `icon-anleger` (wooden pier with bollard), `icon-wartehalle` (small hall with a clock),
  `icon-baggern` (excavator bucket with water drops), `icon-strand` (beach chair under the sun),
  `icon-strandkorb` (striped beach chair), `icon-badeaufsicht` (lifeguard tower),
  `icon-strandaufgang` (dune stairs), `icon-fahrrad` (bicycle), `icon-kurhaus` (white castle-like
  building, P2), `icon-wasserturm` (brick water tower, P2), `icon-natur` (marram grass clump),
  `icon-abriss` (bulldozer blade), `icon-schiff` (small ferry) – **19**
- **Steuerung:** `icon-fahrplan` (calendar page with a wave), `icon-pause` (two bars),
  `icon-tempo-1`, `icon-tempo-2`, `icon-tempo-3` (one, two, three arrows), `icon-menue` (three
  lines), `icon-minikarte` (folded map), `icon-bericht` (clipboard with a small chart), `icon-info`
  (round info badge without letters: a lighthouse symbol), `icon-feedback` (speech bubble) – **10**
- **Balken:** `icon-umwelt` (green leaf), `icon-charakter` (little Frisian house with a heart),
  `icon-einheimische` (two islanders, cap and jacket), `icon-gaeste` (suitcase with a sun),
  `icon-kasse` (coins) – **5** · P1
- **Tide:** `icon-hochwasser` (wave with an up arrow), `icon-niedrigwasser` (mudflat with a down
  arrow) – **2** · P1
- **Startseite und Laden:**
  - **`thumbnail`** · P1 · 16 : 9 · Motiv (normaler Stilblock, aber „no single object“): "a cozy
    isometric view of a small North Sea island village at a harbor: a white ferry at a wooden pier,
    red brick Frisian houses, a white spa hotel, beach chairs on a wide beach, dunes with marram
    grass, tidal flats with water channels, seagulls, sunny day." – Vorschaubild für die
    Startseite.
  - **`ladebild`** · P3 · 16 : 9 · Motiv: "the same island village seen from further away at low
    tide, wide view of the tidal flats." – **2**

Zählung: 19 + 10 + 5 + 2 + 2 = **38**.

---

## Farbpalette

Das Skript bringt alle Bilder auf eine gemeinsame Palette (`art/palette.json`, etwa 64 Farben).
Grundtöne:

| Gruppe   | Farben                                                      |
| -------- | ----------------------------------------------------------- |
| Sand     | helles Beige, Sandgelb, nasses Graubraun                    |
| Grün     | Dünengras-Hellgrün, Ocker, Salzwiesen-Graugrün, Kieferngrün |
| Wasser   | Nordsee-Graublau (3 Stufen), Priel-Dunkelblau, Schaumweiß   |
| Gebäude  | Backsteinrot, Weiß, Reet-Braun, Schiefergrau, Ziegelrot     |
| Akzente  | Fenster-Grün, Strandkorb-Blau, Signal-Rot/-Gelb, Orange     |
| Schatten | kühles Blaugrau (nie reines Schwarz)                        |

## Rechte an den Bildern

Die Bilder entstehen mit deiner Bild-KI. Bitte prüfe deren Nutzungsbedingungen, ob die Bilder in
einem öffentlichen Spiel verwendet werden dürfen. In den Aufträgen werden bewusst **keine anderen
Spiele, Marken, Firmen oder Künstler** genannt.
