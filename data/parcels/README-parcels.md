# 見沼区6地区 筆（地番）GeoJSON データ仕様

さいたま市見沼区の蓮沼・大谷・風渡野・東門前・東宮下・新堤について、
土地1筆ごとの筆界（Polygon）と地番をGeoJSONで収めたデータです。
住所確認アプリ（https://nevrs.github.io/address-app/ ）など、
GeoJSONを読める地図アプリへそのまま取り込んで使うことを想定しています。
address-app リポジトリでは `data/parcels/` 配下に置いてあります。

## ファイル一覧

- `parcels-hasunuma.geojson` … さいたま市見沼区大字蓮沼（8,324筆）
- `parcels-otani.geojson` … さいたま市見沼区大字大谷（7,579筆）
- `parcels-fudono.geojson` … さいたま市見沼区大字風渡野（3,298筆）
- `parcels-higashimonzen.geojson` … さいたま市見沼区大字東門前（2,579筆）
- `parcels-higashimiyashita.geojson` … さいたま市見沼区大字東宮下・東宮下2丁目（3,628筆）
- `parcels-shinbank.geojson` … さいたま市見沼区大字新堤（1,319筆）
- `README-parcels.md` … この仕様書

各GeoJSONはFeatureCollectionで、1 Feature = 1筆です。
geometryは原則Polygon（外周リングのみ、穴なし）、座標はWGS84（EPSG:4326）の
[経度, 緯度]順です。リングは閉じていて、反時計回り（RFC 7946準拠）です。
座標の丸めで潰れた極小の筆だけ、geometryが代表点のPointになり、
properties.geometry_degenerate が true になります。
FeatureCollection直下の `metadata` に地区キー・地区名・筆数・座標の正確さ
（コードと日本語説明）・出典が入っています。ファイルサイズを抑えるため、
これらは各Featureのpropertiesには繰り返し入れていません
（風渡野・東門前・東宮下・新堤のファイルには各Featureにも入っています）。

## properties

| キー | 型 | 意味 |
| --- | --- | --- |
| area_name | string | 大字名など（例：大字蓮沼、大字大谷（元加田屋新田分）、東宮下2丁目） |
| address_label | string | 表示用ラベル（例：大字蓮沼 123-4） |
| chiban | string | 地番文字列（番地-枝番。例：123-4、枝番なしは 123。369-1W1 のような接尾辞付きもある） |
| honban | number \| null | 本番。数字で始まらない地番（道・水・無地番など）は null |
| edaban | number \| null | 枝番。枝番がない場合と数字で始まらない地番は null。接尾辞付き（369-1W1）は数字部分の 1 |
| chiban_parts | number[] \| null | 地番をハイフンで分けた数値配列（例：[123, 4]、347-1-1 は [347, 1, 1]、接尾辞は落とす） |
| is_numeric_chiban | boolean | 数字の地番かどうか。false は道・水・長狭物不明・無地番などの非地番ポリゴン |
| label_lon / label_lat | number | 地番ラベル表示用の代表点（経度・緯度、WGS84） |
| area_m2 | number | 筆の面積（㎡、概数） |
| geometry_degenerate | boolean | true の筆は geometry がPolygonでなく代表点のPoint |
| coordinate_accuracy | string | 座標の正確さのコード（下記） |

## 座標の正確さと位置ずれの注意（重要）

- `approximate_arbitrary`（蓮沼・風渡野・東門前・東宮下・新堤）:
  元の公図は実世界の座標を持たない任意座標系のため、境界・道路・建物と
  照合して概略で位置合わせしています。筆の位置が数十mずれることがあります。
- `mixed_public_and_approximate`（大谷）:
  南東部の一部は公共座標の図のため位置が正確ですが、それ以外は任意座標系の
  概略位置合わせで数十mずれることがあります。筆ごとにどちらかは
  元データに保持されていないため、大谷の全筆にこのコードを付けています。

地番は土地の筆の番号で、家屋そのものの番号ではありません。
1軒が複数筆にまたがる場合や、建物のない筆もあります。
番地の並び・枝番の確認用として使い、家の位置の特定には使わないでください。

同じ地番が複数の区域にある場合があります（大谷の大字大谷と元加田屋新田分、
東宮下の大字東宮下と東宮下2丁目）。検索では chiban だけでなく
area_name との組み合わせで扱ってください。

## 出典表示の文面

地図やアプリの画面・クレジット欄に、次の文面を表示してください。

> 出典：法務省「登記所備付地図データ」（2026年2月時点抽出、G空間情報センター配布）を加工して作成
> 位置合わせに総務省統計局「令和2年国勢調査町丁・字等別境界データ」と
> OpenStreetMapの道路・建物データを使用

## 取り込み例（Leaflet）

```js
fetch('data/parcels/parcels-hasunuma.geojson')
  .then(function (r) { return r.json(); })
  .then(function (gj) {
    L.geoJSON(gj, {
      style: { color: 'rgba(178,52,32,0.75)', weight: 1, fillOpacity: 0.07 },
      onEachFeature: function (f, layer) {
        layer.bindPopup(f.properties.address_label);
      }
    }).addTo(map);
  });
```

番地検索は properties.chiban（例："123-4"）の完全一致で引けます。
入力の全角数字や「123番4」「123の4」の正規化はアプリ側で行ってください。
