# Brooklyn to Madison

A live 3D map of a drive from Brooklyn to Madison, with 26 cities on the way.

With your own Google Map Tiles API key it streams Google's Photorealistic 3D Tiles. Without one it shows open satellite pictures.

## Your key

The page asks for the key once and keeps it only in that browser. It is sent only to `tile.googleapis.com`. There is no key in this repository. Please never add one.

Limit the key to this site's address and to the Map Tiles API, and set a daily limit for root tileset requests in your Google Cloud project.

## Files

- `index.html`, `style.css`, `app.js`: the site. `app.js` is built from `src/`.
- `src/`: the code. Build it with `esbuild src/app.js --bundle --minify --format=esm --outfile=app.js`, using three 0.188.0 and 3d-tiles-renderer 0.5.5.
- `data/drive.json`: the road by the mile, cities and landmarks.
- `sample/`: the open satellite picture tiles.
- `draco/`: the mesh decoder that comes with three.js.

## Credits

- Drawn with [3DTilesRendererJS](https://github.com/NASA-AMMOS/3DTilesRendererJS) (Apache 2.0) and [three.js](https://github.com/mrdoob/three.js) (MIT). The Draco decoder is by Google (Apache 2.0).
- Roads and landmarks: Overture Maps Foundation and © OpenStreetMap contributors (ODbL).
- Satellite pictures: ESA WorldCover 2021 Sentinel-2 composite, CC BY 4.0, contains modified Copernicus Sentinel data (2021). Colors are matched to the kind of land.
- City aerial photos: US Geological Survey US Topo, from USDA NAIP, public domain.
- Heights: Terrain Tiles on AWS.

Nothing from Google Maps is stored here.
