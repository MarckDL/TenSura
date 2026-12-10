import { endgameMaterialValues } from "./endgameEnemies";

export const materialSellValues: Record<string, number> = {
  "Gel de Slime": 2,
  "Oreja Goblin": 4,
  "Cuerno de Conejo": 5,
  "Membrana de Ala": 6,
  "Piel de Lobo": 8,
  "Hueso Antiguo": 10,
  "Escama Lizardman": 12,
  "Piel de Orc": 15,
  "Colmillo de Lobo": 25,
  "Seda de Araña": 7,
  "Veneno de Serpiente": 8,
  "Polvo de Polilla": 9,
  "Caparazón Acorazado": 11,
  "Colmillo de Hobgoblin": 13,
  "Cuerno de Ogro": 16,
  "Lanza Lizardman": 18,
  "Insignia Orca": 22,
  "Núcleo Ígneo": 50,
  "Núcleo de Orc Lord": 100,
  // Capítulos 8-10 (Falmuth, Laberinto, Carrion): valen más que los del capítulo 7 salvo el núcleo del Orc Lord.
  "Insignia de Falmuth": 28,
  "Placa de Acero Sagrado": 34,
  "Sello del Comandante": 120,
  "Fragmento de Piedra Mágica": 40,
  "Quitina del Laberinto": 45,
  "Núcleo de Zegion": 150,
  "Garra de Bestia": 52,
  "Pluma de Carrion": 58,
  "Colmillo de Phobio": 180,
  ...endgameMaterialValues, // capítulos 11-20
  "Hierba Hipokute": 3, // por debajo del precio de compra (8): sin bucle de dinero
  "Hierba Hipokute Fresca": 8,
};
