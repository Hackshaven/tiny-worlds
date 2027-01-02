// The way back on foot: a gold ring behind where you arrive, showing the walkable world. It is for places you walk around in.
// Rides that carry you along keep a button instead, because a ring stays where it is.
// scene: where to draw it. P, yaw: where you start and which way you face. ground(x, z): the height there. img: the picture inside.
// Gives back a function to call every frame with whether you are on foot.
window.RING = (scene, P, yaw, ground, img = 'way-out.webp') => {
  const T = THREE, r = 2.1, D = 7, x = P.x + Math.sin(yaw) * D, z = P.z + Math.cos(yaw) * D, g = new T.Group(), t = new T.TextureLoader().load(img);
  t.colorSpace = T.NoColorSpace;
  g.add(new T.Mesh(new T.CircleGeometry(r - .05, 48), new T.MeshBasicMaterial({ map: t, side: T.DoubleSide })), new T.Mesh(new T.TorusGeometry(r, .15, 10, 56), new T.MeshBasicMaterial({ color: new T.Color(1, .83, .3) })));
  g.position.set(x, ground(x, z) + r + .05, z); g.rotation.y = yaw + Math.PI; scene.add(g);
  const how = document.getElementById('how'); how.textContent += ' The gold ring behind you leads back.';
  let gone = 0;
  const near = on => { if (gone || !on || !window.stepOut) return; const a = P.x - x, b = P.z - z, s = Math.sin(yaw), c = Math.cos(yaw); if (Math.abs(a * s + b * c) < .7 && Math.abs(a * c - b * s) < r) { gone = 1; window.stepOut(); } };
  near.at = { x, z }; return near;
};
