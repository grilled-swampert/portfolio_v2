// Entry point: build the city model from data, start the game, wire up the interface.
import { districts } from "./data/districts.js";
import { buildings } from "./data/buildings.js";
import { projects } from "./data/projects.js";
import { profile } from "./data/profile.js";
import { buildCityModel } from "./game/world/cityModel.js";
import { createGame } from "./game/game.js";
import { initUI } from "./ui/app.js";

const model = buildCityModel({ districts, buildings, projects });
const ui = initUI({ model, profile });

createGame(model, document.getElementById("game"))
  .then((city) => {
    window.__nexus = city; // handy in the console
    ui.attachCity(city);
  })
  .catch((err) => {
    console.error(err);
    ui.cityFailed(err);
  });
