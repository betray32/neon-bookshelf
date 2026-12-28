// Lo que pasaba en el mundo: año|hecho. Sirve para situar cualquier vida, también la de quienes tienen pocos datos.
export const MUNDO = `-776|Primeros Juegos Olímpicos de los que hay registro
-509|Nace la República romana
-480|Batalla de Salamina entre griegos y persas
-399|Atenas condena a muerte a Sócrates
-331|Alejandro Magno funda Alejandría
-221|Se unifica China bajo su primer emperador
-44|Asesinan a Julio César
79|El Vesubio sepulta Pompeya
105|Se perfecciona el papel en China
165|Una epidemia golpea al Imperio romano
313|Constantino autoriza el cristianismo
476|Cae el Imperio romano de Occidente
1215|El rey de Inglaterra firma la Carta Magna
1271|Marco Polo parte hacia China
1348|La peste negra recorre Europa
1455|Gutenberg imprime su Biblia
1492|Colón llega a América
1517|Lutero publica sus 95 tesis
1543|Copérnico pone al Sol en el centro
1571|Batalla de Lepanto
1605|Aparece la primera parte del Quijote
1610|Galileo descubre las lunas de Júpiter
1649|Ejecutan al rey Carlos I de Inglaterra
1666|El gran incendio de Londres
1687|Newton publica los Principia
1719|Se publica Robinson Crusoe
1751|Sale el primer tomo de la Enciclopedia
1755|Un terremoto destruye Lisboa
1776|Se independizan los Estados Unidos
1789|Comienza la Revolución francesa
1804|Haití se independiza
1810|Se inician las independencias en Hispanoamérica
1815|Napoleón pierde en Waterloo
1818|Se publica Frankenstein
1830|Parte el primer tren entre Liverpool y Mánchester
1839|Se presenta la fotografía en París
1848|Revoluciones en media Europa
1859|Darwin publica El origen de las especies
1861|Rusia termina con la servidumbre
1865|Fin de la guerra civil de Estados Unidos
1869|Se inaugura el canal de Suez
1876|Bell patenta el teléfono
1889|Se inaugura la torre Eiffel
1895|Los Lumière proyectan su cinematógrafo
1900|Freud publica La interpretación de los sueños
1905|Einstein publica la relatividad especial
1914|Estalla la Primera Guerra Mundial
1917|Revolución rusa
1922|Descubren la tumba de Tutankamón
1929|Quiebra la bolsa de Nueva York
1936|Empieza la guerra civil española
1939|Estalla la Segunda Guerra Mundial
1945|Hiroshima, y el fin de la guerra
1953|Se descubre la doble hélice del ADN
1957|El Sputnik inaugura la era espacial
1961|Se levanta el muro de Berlín
1969|Dos personas caminan sobre la Luna
1973|Golpe de Estado en Chile
1981|Sale a la venta el computador personal de IBM
1989|Cae el muro de Berlín
1991|Se abre al público la World Wide Web
2001|Atentados del 11 de septiembre
2007|Aparece el primer iPhone
2020|La pandemia detiene el mundo`.split('\n').map((f) => { const [a, texto] = f.split('|'); return { anio: Number(a), texto }; });

/** Hechos vividos por alguien, repartidos a lo largo de su vida y con la edad que tenía. */
export function vivio({ nace, muere }, cuantos = 6, hoy = new Date().getFullYear()) {
  if (nace == null) return [];
  const suyos = MUNDO.filter((x) => x.anio >= nace + 5 && x.anio <= (muere ?? Math.min(hoy, nace + 90)));
  if (suyos.length <= cuantos) return suyos.map((x) => ({ ...x, edad: x.anio - nace }));
  return Array.from({ length: cuantos }, (_, i) => suyos[Math.round(i * (suyos.length - 1) / (cuantos - 1))]).map((x) => ({ ...x, edad: x.anio - nace }));
}
