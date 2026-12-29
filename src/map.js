// [left, right, back, front]. Both stairs and hall paths use these same rectangles.
export const paths = [
  [-27, 27, -5, 5],
  [-27, 27, 16, 26],
  [-27, 42, 37, 47],
  ...[-12, 12].flatMap((x) => [5, 26].map((z) => [x - 3, x + 3, z, z + 11])),
];
export const height = (x) => Math.max(0, Math.min(3, (x + 6) / 4));
export const flights = [
  [1, 10, -2.79, 4.42],
  [2, 9, 2.79, 4.42],
  [3, 8, 18.21, 4.42],
  [4, 7, 23.79, 4.42],
  [5, 6, 42, 10],
];
export const inside = (x, z) =>
  (Math.abs(x) >= 6 ||
    flights.some(([, , c, w]) => Math.abs(z - c) <= w / 2)) &&
  paths.some(([l, r, n, s]) => x >= l && x <= r && z >= n && z <= s);
export const bus = { x: -24, z: 43 };
export const pairs = [
  [1, 10],
  [2, 9],
  [3, 8],
  [4, 7],
  [5, 6],
];
export const doors = pairs
  .flatMap((pair, row) =>
    pair.map((id, side) => ({
      id,
      x: side ? 19 : -19,
      z: Math.floor(row / 2) * 21 + (row % 2 ? 4.5 : -4.5),
      south: !!(row % 2),
    })),
  )
  .concat({ id: 11, x: 36, z: 37.5, south: false });
export const doorOf = (id) => doors.find((d) => d.id === id);
export const missions = [1, 10, 7, 11];
export const spawn = { x: -24, z: 0 };

// Route across the nearest connecting aisle before pointing at a door on a different passage.
export function waypoint(p, d) {
  const side = p.x > 0 ? 1 : -1;
  const row = Math.round(p.z / 21) * 21,
    goal = Math.round(d.z / 21) * 21;
  const crossing = side * d.x < 0;
  let via = goal;
  if (Math.abs(row - p.z) > 5)
    return [
      side * 12,
      p.z < via ? Math.ceil(p.z / 21) * 21 : Math.floor(p.z / 21) * 21,
    ];
  if (row !== via) {
    if (Math.abs(p.x - side * 12) > 1.73) return [side * 12, row];
    return [side * 12, row + Math.sign(via - row) * 21];
  }
  if (crossing && Math.abs(p.x) > 4) {
    let flight = row === 42 ? 42 : row + (d.south ? 2.79 : -2.79);
    if (Math.abs(p.x) >= 6 && Math.abs(p.z - flight) > 1.92)
      return [side * 7.5, flight];
    return [-side * 12, flight];
  }
  if (Math.abs(p.x - d.x) > 4) return [d.x, goal];
  return null;
}
