// Free photos from Unsplash (Unsplash License: free for commercial use, no attribution required), served from Unsplash's CDN.
// Replace with BK Motors' own photos any time — just change the URLs here.
const u = (id, w = 1200) => `https://images.unsplash.com/photo-${id}?w=${w}&q=70&auto=format&fit=crop`;

export const IMG = {
  hero: u('1568772585407-9361f9bf3a87', 1400),     // red sports bike
  scooterOrange: u('1554223789-df81106a45ed', 800),
  scooterBlue: u('1503434396599-58ba8a18d932', 800),
  scooterRed: u('1519750292352-c9fc17322ed7', 1400),
  mechanic: u('1636761358757-0a616eb9e17e', 800),
  workshop: u('1578474005126-89909099fed6', 1400),
  workshopBike: u('1604260324056-45f7c778754a', 1400),
  ride: u('1558981806-ec527fa84c39', 1400),
  rider: u('1606907568152-58fcb0a0a4e5', 1000),
  helmet: u('1590506995460-d0d9892b54da', 800),
  naked: u('1591637333184-19aa84b3e01f', 800),
  orangeBike: u('1609630875171-b1321377ee65', 1400),
  street: u('1558981403-c5f9899a28bc', 1400),
};
