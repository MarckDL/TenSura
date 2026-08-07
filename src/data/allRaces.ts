import { evolvedRaces, evolvedRacesById } from "./evolvedRaces";
import { races, racesById } from "./races";

export const allRaces = [...races, ...evolvedRaces];

export const allRacesById = {
  ...racesById,
  ...evolvedRacesById,
};
