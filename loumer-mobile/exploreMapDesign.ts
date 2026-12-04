const positions = [
  {
    name: "Linha do Vale",
    color: "#ff9b80",
    coordinates: [
      [40.115, -8.222],
      [40.112, -8.22],
      [40.109, -8.226],
      [40.105, -8.223],
      [40.102, -8.228],
    ],
  },
  {
    name: "Curvas do Pinhal",
    color: "#98bcf3",
    coordinates: [
      [40.113, -8.205],
      [40.109, -8.203],
      [40.108, -8.211],
      [40.104, -8.207],
      [40.101, -8.212],
    ],
  },
  {
    name: "Pedra Solta",
    color: "#e8c175",
    coordinates: [
      [40.101, -8.216],
      [40.097, -8.218],
      [40.095, -8.213],
      [40.092, -8.218],
      [40.087, -8.218],
    ],
  },
];

export type ExploreMapProps = {
  index: number;
  onSelect: (index: number) => void;
  visible: number[];
};

export function mapSelection(message: unknown) {
  return typeof message === "string" && /^loumer-trail:[0-2]$/.test(message)
    ? Number(message.slice(-1))
    : null;
}

export function exploreMapHtml({
  index,
  visible,
}: Pick<ExploreMapProps, "index" | "visible">) {
  return `<!doctype html><html lang="pt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <link rel="stylesheet" href="https://unpkg.com/maplibre-gl@5.6.1/dist/maplibre-gl.css">
  <style>html,body,#map{height:100%;margin:0}body{background:#121c1d;color:#dfe9e3;font:14px system-ui}#map{background:#172021}.maplibregl-ctrl-group{background:#151c20!important}.maplibregl-ctrl-icon{filter:invert(1)}.maplibregl-ctrl-attrib{background:#151c20!important;color:#c6d1cf!important}.maplibregl-ctrl-attrib a{color:#f3baab!important}.marker{display:flex;align-items:center;gap:4px;padding:2px;border:0;background:transparent;color:inherit;cursor:pointer;font:600 10px system-ui;white-space:nowrap;min-height:28px}.dot{width:12px;height:12px;border:2px solid currentColor;box-sizing:border-box;background:#151c20;border-radius:50%;box-shadow:0 0 0 2px #151c20}.selected .dot{background:currentColor}.name{padding:3px 6px;border-radius:7px;background:#141d20;color:#fff4eb;border:1px solid #536064}#map-message{position:absolute;z-index:500;bottom:30px;left:8px;right:8px;padding:8px;background:#172021ee;border-radius:8px}#map-message[hidden]{display:none}</style></head>
  <body><div id="map" aria-label="Mapa e pistas de demonstração da Lousã"></div><div id="map-message" role="status">A carregar mapa. A lista de pistas está disponível abaixo.</div>
  <script src="https://unpkg.com/maplibre-gl@5.6.1/dist/maplibre-gl.js"></script>
  <script>
    const notice=document.getElementById('map-message');
    const tracks=${JSON.stringify(positions)};
    const indices=${JSON.stringify(visible)};
    const current=${JSON.stringify(index)};
    const select=(i)=>{const message='loumer-trail:'+i;if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(message);else parent.postMessage(message,'*');};
    try {
      const map=new maplibregl.Map({container:'map',style:'https://tiles.openfreemap.org/styles/dark',bounds:[[-8.23,40.085],[-8.199,40.117]],fitBoundsOptions:{padding:28,duration:0},attributionControl:{compact:true},scrollZoom:false,fadeDuration:0});
      map.addControl(new maplibregl.NavigationControl({showCompass:false}),'top-right');
      map.on('error',()=>{if(!notice.hidden) notice.textContent='Mapa base indisponível. Consulta a lista de pistas.';});
      for(const index of indices){
        const route=tracks[index];
        const marker=document.createElement('button');marker.type='button';marker.className='marker'+(index===current?' selected':'');marker.style.color=route.color;
        const dot=document.createElement('span');dot.className='dot';dot.setAttribute('aria-hidden','true');
        const label=document.createElement('span');label.className='name';label.textContent=route.name;
        marker.append(dot,label);marker.addEventListener('click',()=>select(index));
        new maplibregl.Marker({element:marker,anchor:'left',offset:[-8,0]}).setLngLat([...route.coordinates[0]].reverse()).addTo(map);
      }
      map.on('load',()=>{
        notice.hidden=true;
        map.addSource('demo-trails',{type:'geojson',data:{type:'FeatureCollection',features:indices.map(i=>({type:'Feature',properties:{color:tracks[i].color,active:i===current},geometry:{type:'LineString',coordinates:tracks[i].coordinates.map(([lat,lon])=>[lon,lat])}}))}});
        map.addLayer({id:'demo-trails',type:'line',source:'demo-trails',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':['get','color'],'line-width':['case',['get','active'],4,2.5],'line-opacity':['case',['get','active'],1,.7]}});
      });
    } catch {notice.textContent='Mapa indisponível neste dispositivo. Consulta a lista de pistas.';}
  </script></body></html>`;
}
