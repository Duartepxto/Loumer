const positions = [
  [40.106, -8.222],
  [40.101, -8.21],
  [40.091, -8.221],
];

export function exploreMapUrl(index: number) {
  const [lat, lon] = positions[index] ?? positions[0];
  const query = new URLSearchParams({
    bbox: [lon - 0.034, lat - 0.021, lon + 0.034, lat + 0.021].join(","),
    layer: "mapnik",
    marker: `${lat},${lon}`,
  });
  return `https://www.openstreetmap.org/export/embed.html?${query}`;
}
