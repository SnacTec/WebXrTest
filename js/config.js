// Zentrale Einstellungen für den Schneefall im Zimmer.
export const CONFIG = {
  snow: {
    count: 12000,     // Anzahl Schneeflocken
    radius: 8,        // Meter – Radius des Schneebereichs um dich herum
    height: 4,        // Meter – Flocken starten 4 m über dem Boden
    fallSpeed: 0.6,   // Meter pro Sekunde (mittlere Fallgeschwindigkeit)
    sway: 0.25,       // Stärke des seitlichen Taumelns
    size: 0.018,      // Flockengröße in Metern
    maxPixelSize: 48, // Obergrenze, damit Flocken direkt vor der Kamera nicht riesig werden
  },
  // Wird ohne erkannte Fläche platziert: Boden ≈ so weit unter der Kamera
  fallbackFloorBelowCamera: 1.4,
};
