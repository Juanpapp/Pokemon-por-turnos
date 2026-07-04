// Motor de combate. NO toca el DOM: cada método devuelve una cola de
// eventos que battleUi.js reproduce. El azar es interno (Math.random),
// pero toda la aritmética vive en formulas.js (pura y testeable).
//
// Uso:
//   const c = new Combate({ party, rival });
//   let eventos = c.iniciar();
//   eventos = c.accion({ tipo: "mov", indice: 0 });   // cuando c.pendiente.tipo === "accion"
//   eventos = c.resolverCambio(i);                     // cuando "cambio"
//   eventos = c.resolverAprender(iReemplazo | null);   // cuando "aprender"
//   ... hasta que c.pendiente.tipo === "fin" (ver c.resultado)

import { MOVES } from "../data/moves.js";
import { ITEMS } from "../data/items.js";
import { eficacia } from "../data/types.js";
import {
  calcularDano, aciertaMovimiento, esCritico, multStage,
  intentoCaptura, expPorDerrota, lograHuir,
} from "./formulas.js";
import {
  especieDe, nombreDe, ganarExp, aprenderMovimiento, evolucionPorNivel,
} from "./pokemon.js";

const azar = () => Math.random();
const entre = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

const NOMBRE_ESTADO = {
  veneno: "envenenado", quemado: "quemado", paralizado: "paralizado",
  dormido: "dormido", congelado: "congelado",
};

function nuevoLado(pkm) {
  return {
    pkm,
    stages: { atk: 0, def: 0, spc: 0, spe: 0, precision: 0, evasion: 0 },
    volatiles: { confuso: 0, drenadoras: false, amedrentado: false, yaActuo: false },
  };
}

export class Combate {
  /**
   * party: instancias del jugador (se mutan: HP/PP/exp/estado persisten).
   * rival: { tipo:"salvaje", pokemon }
   *      | { tipo:"entrenador", nombre, equipo, ia:"aleatoria"|"lista", premio }
   * bolsa: referencia al objeto bolsa del jugador (se muta al usar objetos).
   */
  constructor({ party, rival, bolsa = {} }) {
    this.party = party;
    this.rival = rival;
    this.bolsa = bolsa;
    this.jugadorActivo = party.findIndex((p) => p.hpActual > 0);
    this.rivalActivo = 0;
    this.equipoRival = rival.tipo === "salvaje" ? [rival.pokemon] : rival.equipo;
    this.jug = nuevoLado(party[this.jugadorActivo]);
    this.riv = nuevoLado(this.equipoRival[0]);
    this.intentosHuida = 0;
    this.participantes = new Set([this.jugadorActivo]);
    this.aprendizajesPendientes = [];
    this.evolucionesPendientes = [];
    this.pendiente = { tipo: "accion" };
    this.resultado = null;
  }

  iniciar() {
    const ev = [];
    if (this.rival.tipo === "salvaje") {
      ev.push({ t: "msj", texto: `¡Un ${nombreDe(this.riv.pkm)} salvaje apareció!` });
    } else {
      ev.push({ t: "msj", texto: `¡${this.rival.nombre} quiere luchar!` });
      ev.push({ t: "msj", texto: `¡${this.rival.nombre} sacó a ${nombreDe(this.riv.pkm)}!` });
    }
    ev.push(this.evSprite("rival"));
    ev.push({ t: "msj", texto: `¡Adelante, ${nombreDe(this.jug.pkm)}!` });
    ev.push(this.evSprite("jugador"));
    return ev;
  }

  // ------------------------------------------------------------------ utils

  evSprite(lado) {
    const l = lado === "jugador" ? this.jug : this.riv;
    return {
      t: "sprite", lado, especie: l.pkm.especie, nombre: nombreDe(l.pkm),
      nivel: l.pkm.nivel, hpActual: l.pkm.hpActual, hpMax: l.pkm.hpMax,
      estado: l.pkm.estado,
    };
  }

  evHp(lado) {
    const l = lado === "jugador" ? this.jug : this.riv;
    return { t: "hp", lado, hpActual: l.pkm.hpActual, hpMax: l.pkm.hpMax };
  }

  speEfectiva(l) {
    let spe = l.pkm.stats.spe * multStage(l.stages.spe);
    if (l.pkm.estado === "paralizado") spe *= 0.25;
    return spe;
  }

  vivosJugador() {
    return this.party.filter((p) => p.hpActual > 0).length;
  }

  // --------------------------------------------------------------- acciones

  accion(a) {
    if (this.pendiente.tipo !== "accion") return [];
    const ev = [];
    this.jug.volatiles.yaActuo = false;
    this.riv.volatiles.yaActuo = false;
    this.jug.volatiles.amedrentado = false;
    this.riv.volatiles.amedrentado = false;

    if (a.tipo === "huir") {
      if (this.rival.tipo !== "salvaje") {
        ev.push({ t: "msj", texto: "¡No puedes huir de un combate contra un entrenador!" });
        return ev;
      }
      this.intentosHuida += 1;
      if (lograHuir({
        speJugador: this.jug.pkm.stats.spe, speRival: this.riv.pkm.stats.spe,
        intentos: this.intentosHuida, azar: azar(),
      })) {
        ev.push({ t: "msj", texto: "¡Escapaste sin problemas!" });
        return this.terminar(ev, { tipo: "huida" });
      }
      ev.push({ t: "msj", texto: "¡No puedes escapar!" });
      this.turnoRival(ev);
      return this.finDeTurno(ev);
    }

    if (a.tipo === "ball") {
      ev.push(...this.usarBall(a.itemId));
      if (this.pendiente.tipo === "fin") return ev;
      this.turnoRival(ev);
      return this.finDeTurno(ev);
    }

    if (a.tipo === "objeto") {
      ev.push(...this.usarObjeto(a.itemId, a.objetivo));
      this.turnoRival(ev);
      return this.finDeTurno(ev);
    }

    if (a.tipo === "cambio") {
      ev.push(...this.cambiarJugador(a.indice));
      this.turnoRival(ev);
      return this.finDeTurno(ev);
    }

    // --- ambos eligen movimiento
    const movJug = this.movimientoJugador(a.indice);
    const movRiv = this.elegirMovimientoRival();
    const prioJug = MOVES[movJug.id].prioridad || 0;
    const prioRiv = MOVES[movRiv.id].prioridad || 0;
    let primeroJugador;
    if (prioJug !== prioRiv) primeroJugador = prioJug > prioRiv;
    else {
      const sj = this.speEfectiva(this.jug), sr = this.speEfectiva(this.riv);
      primeroJugador = sj === sr ? azar() < 0.5 : sj > sr;
    }

    const orden = primeroJugador
      ? [[this.jug, this.riv, movJug, "jugador"], [this.riv, this.jug, movRiv, "rival"]]
      : [[this.riv, this.jug, movRiv, "rival"], [this.jug, this.riv, movJug, "jugador"]];

    for (const [atacante, defensor, mov, lado] of orden) {
      if (atacante.pkm.hpActual <= 0 || defensor.pkm.hpActual <= 0) continue;
      this.ejecutarMovimiento(ev, atacante, defensor, mov, lado);
      if (this.chequearKOs(ev)) return ev; // el combate quedó en espera o terminó
    }
    return this.finDeTurno(ev);
  }

  /** El rival ataca en solitario (el jugador gastó el turno en otra cosa). */
  turnoRival(ev) {
    if (this.pendiente.tipo !== "accion") return;
    if (this.riv.pkm.hpActual <= 0 || this.jug.pkm.hpActual <= 0) return;
    const mov = this.elegirMovimientoRival();
    this.ejecutarMovimiento(ev, this.riv, this.jug, mov, "rival");
    this.chequearKOs(ev);
  }

  movimientoJugador(indice) {
    const movs = this.jug.pkm.movs;
    if (movs.every((m) => m.pp <= 0)) return { id: "struggle", pp: 1, ppMax: 1 };
    const m = movs[indice];
    return m && m.pp > 0 ? m : movs.find((x) => x.pp > 0);
  }

  elegirMovimientoRival() {
    const movs = this.riv.pkm.movs.filter((m) => m.pp > 0);
    if (!movs.length) return { id: "struggle", pp: 1, ppMax: 1 };
    const ia = this.rival.ia || "aleatoria";
    if (ia === "lista") {
      const daninos = movs.filter((m) => MOVES[m.id].poder > 0);
      if (daninos.length && azar() < 0.8) {
        let mejor = daninos[0], mejorPunt = -1;
        for (const m of daninos) {
          const def = MOVES[m.id];
          const stab = especieDe(this.riv.pkm).tipos.includes(def.tipo) ? 1.5 : 1;
          const punt = def.poder * stab * eficacia(def.tipo, especieDe(this.jug.pkm).tipos);
          if (punt > mejorPunt) { mejorPunt = punt; mejor = m; }
        }
        return mejor;
      }
    }
    return movs[Math.floor(azar() * movs.length)];
  }

  // ------------------------------------------------------- ejecutar un mov.

  ejecutarMovimiento(ev, atacante, defensor, movSlot, lado) {
    const pkm = atacante.pkm;
    const nombre = nombreDe(pkm);

    // --- impedimentos previos
    if (pkm.estado === "dormido") {
      pkm.turnosDormido -= 1;
      if (pkm.turnosDormido > 0) {
        ev.push({ t: "msj", texto: `${nombre} está profundamente dormido.` });
        return;
      }
      pkm.estado = null;
      ev.push({ t: "msj", texto: `¡${nombre} se despertó!` });
      ev.push({ t: "estado", lado, estado: null });
    }
    if (pkm.estado === "congelado") {
      if (azar() < 0.2) {
        pkm.estado = null;
        ev.push({ t: "msj", texto: `¡${nombre} se descongeló!` });
        ev.push({ t: "estado", lado, estado: null });
      } else {
        ev.push({ t: "msj", texto: `${nombre} está congelado y no puede moverse.` });
        return;
      }
    }
    if (atacante.volatiles.amedrentado) {
      ev.push({ t: "msj", texto: `¡${nombre} se amedrentó y no pudo moverse!` });
      return;
    }
    if (pkm.estado === "paralizado" && azar() < 0.25) {
      ev.push({ t: "msj", texto: `¡${nombre} está paralizado! ¡No se puede mover!` });
      return;
    }
    if (atacante.volatiles.confuso > 0) {
      atacante.volatiles.confuso -= 1;
      if (atacante.volatiles.confuso === 0) {
        ev.push({ t: "msj", texto: `¡${nombre} ya no está confuso!` });
      } else {
        ev.push({ t: "msj", texto: `${nombre} está confuso.` });
        if (azar() < 0.5) {
          const dano = calcularDano({
            nivel: pkm.nivel, poder: 40,
            ataque: pkm.stats.atk * multStage(atacante.stages.atk),
            defensa: pkm.stats.def * multStage(atacante.stages.def),
            stab: false, eficacia: 1, critico: false, azar: azar(),
          });
          pkm.hpActual = Math.max(0, pkm.hpActual - dano);
          ev.push({ t: "msj", texto: "¡Está tan confuso que se hirió a sí mismo!" });
          ev.push({ t: "golpe", lado });
          ev.push(this.evHp(lado));
          return;
        }
      }
    }

    const mov = MOVES[movSlot.id];
    movSlot.pp = Math.max(0, movSlot.pp - 1);
    atacante.volatiles.yaActuo = true;
    ev.push({ t: "msj", texto: `¡${nombre} usó ${mov.nombre}!` });

    // --- precisión
    if (!aciertaMovimiento({
      precision: mov.precision,
      stagePrecision: atacante.stages.precision,
      stageEvasion: defensor.stages.evasion,
      azar: azar(),
    })) {
      ev.push({ t: "msj", texto: "¡Pero falló!" });
      return;
    }

    const ladoDef = lado === "jugador" ? "rival" : "jugador";

    if (mov.categoria === "estado") {
      this.aplicarEfecto(ev, atacante, defensor, mov, lado, ladoDef, 0);
      return;
    }

    // --- daño
    const ef = mov.efecto?.tipo === "danofijo"
      ? 1
      : eficacia(mov.tipo, especieDe(defensor.pkm).tipos);
    if (ef === 0) {
      ev.push({ t: "msj", texto: `No afecta a ${nombreDe(defensor.pkm)}...` });
      return;
    }

    let golpes = 1;
    if (mov.efecto?.tipo === "multigolpe") golpes = entre(mov.efecto.min, mov.efecto.max);

    let danoTotal = 0;
    let critico = false;
    for (let g = 0; g < golpes && defensor.pkm.hpActual > 0; g++) {
      let dano;
      if (mov.efecto?.tipo === "danofijo") {
        const v = mov.efecto.valor;
        dano = v === "nivel" ? pkm.nivel
          : v === "mitad" ? Math.max(1, Math.floor(defensor.pkm.hpActual / 2))
          : v;
      } else {
        critico = esCritico({ altoCritico: mov.efecto?.tipo === "critico", azar: azar() });
        const esFisico = mov.categoria === "fisico";
        let ataque, defensa;
        if (critico) { // el crítico ignora stages (y la quemadura, como en Gen 1)
          ataque = esFisico ? pkm.stats.atk : pkm.stats.spc;
          defensa = esFisico ? defensor.pkm.stats.def : defensor.pkm.stats.spc;
        } else {
          ataque = esFisico
            ? pkm.stats.atk * multStage(atacante.stages.atk) * (pkm.estado === "quemado" ? 0.5 : 1)
            : pkm.stats.spc * multStage(atacante.stages.spc);
          defensa = esFisico
            ? defensor.pkm.stats.def * multStage(defensor.stages.def)
            : defensor.pkm.stats.spc * multStage(defensor.stages.spc);
        }
        dano = calcularDano({
          nivel: pkm.nivel, poder: mov.poder, ataque, defensa,
          stab: especieDe(pkm).tipos.includes(mov.tipo),
          eficacia: ef, critico, azar: azar(),
        });
      }
      defensor.pkm.hpActual = Math.max(0, defensor.pkm.hpActual - dano);
      danoTotal += dano;
    }

    ev.push({ t: "golpe", lado: ladoDef });
    ev.push(this.evHp(ladoDef));
    if (golpes > 1) ev.push({ t: "msj", texto: `¡Golpeó ${golpes} veces!` });
    if (critico) ev.push({ t: "msj", texto: "¡Un golpe crítico!" });
    if (ef > 1) ev.push({ t: "msj", texto: "¡Es súper eficaz!" });
    if (ef < 1) ev.push({ t: "msj", texto: "No es muy eficaz..." });

    // --- descongelar con fuego
    if (mov.tipo === "fuego" && defensor.pkm.estado === "congelado") {
      defensor.pkm.estado = null;
      ev.push({ t: "msj", texto: `¡${nombreDe(defensor.pkm)} se descongeló!` });
      ev.push({ t: "estado", lado: ladoDef, estado: null });
    }

    this.aplicarEfecto(ev, atacante, defensor, mov, lado, ladoDef, danoTotal);
  }

  aplicarEfecto(ev, atacante, defensor, mov, lado, ladoDef, danoHecho) {
    const e = mov.efecto;
    if (!e) {
      if (mov.categoria === "estado") ev.push({ t: "msj", texto: "¡No tiene ningún efecto!" });
      return;
    }
    const esDanino = mov.categoria !== "estado";
    const prob = e.prob === undefined ? 100 : e.prob;
    const nombreAtq = nombreDe(atacante.pkm);
    const nombreDef = nombreDe(defensor.pkm);

    switch (e.tipo) {
      case "estado": {
        if (esDanino && defensor.pkm.hpActual <= 0) return;
        if (azar() * 100 >= prob) return;
        if (e.estado === "confuso") {
          if (defensor.volatiles.confuso > 0) {
            if (!esDanino) ev.push({ t: "msj", texto: "¡Pero falló!" });
            return;
          }
          defensor.volatiles.confuso = entre(2, 5);
          ev.push({ t: "msj", texto: `¡${nombreDef} está confuso!` });
          return;
        }
        if (defensor.pkm.estado) {
          if (!esDanino) ev.push({ t: "msj", texto: "¡Pero falló!" });
          return;
        }
        // inmunidades básicas por tipo
        const tiposDef = especieDe(defensor.pkm).tipos;
        if (e.estado === "veneno" && tiposDef.includes("veneno")) {
          if (!esDanino) ev.push({ t: "msj", texto: "¡Pero falló!" });
          return;
        }
        if (e.estado === "quemado" && tiposDef.includes("fuego")) return;
        if (e.estado === "congelado" && tiposDef.includes("hielo")) return;
        if (e.estado === "paralizado" && mov.tipo === "electrico" && tiposDef.includes("tierra")) return;
        defensor.pkm.estado = e.estado;
        if (e.estado === "dormido") defensor.pkm.turnosDormido = entre(1, 3) + 1;
        ev.push({ t: "msj", texto: `¡${nombreDef} está ${NOMBRE_ESTADO[e.estado]}!` });
        ev.push({ t: "estado", lado: ladoDef, estado: e.estado });
        return;
      }
      case "stage": {
        if (azar() * 100 >= prob) return;
        const objetivo = e.objetivo === "propio" ? atacante : defensor;
        const ladoObj = e.objetivo === "propio" ? lado : ladoDef;
        const antes = objetivo.stages[e.stat];
        const despues = Math.max(-6, Math.min(6, antes + e.cambio));
        if (antes === despues) {
          if (!esDanino) {
            ev.push({ t: "msj", texto: `¡Los stats de ${nombreDe(objetivo.pkm)} ya no pueden ${e.cambio > 0 ? "subir" : "bajar"} más!` });
          }
          return;
        }
        objetivo.stages[e.stat] = despues;
        const NOM = { atk: "Ataque", def: "Defensa", spc: "Especial", spe: "Velocidad", precision: "Precisión", evasion: "Evasión" };
        const verbo = e.cambio > 1 ? "subió mucho" : e.cambio === 1 ? "subió"
          : e.cambio < -1 ? "bajó mucho" : "bajó";
        ev.push({ t: "msj", texto: `¡${NOM[e.stat]} de ${nombreDe(objetivo.pkm)} ${verbo}!` });
        return;
      }
      case "curar": {
        const pkm = atacante.pkm;
        if (pkm.hpActual >= pkm.hpMax) {
          ev.push({ t: "msj", texto: "¡Pero falló!" });
          return;
        }
        pkm.hpActual = Math.min(pkm.hpMax, pkm.hpActual + Math.floor(pkm.hpMax * e.fraccion));
        ev.push({ t: "msj", texto: `¡${nombreAtq} recuperó salud!` });
        ev.push(this.evHp(lado));
        return;
      }
      case "descanso": {
        const pkm = atacante.pkm;
        if (pkm.hpActual >= pkm.hpMax) {
          ev.push({ t: "msj", texto: "¡Pero falló!" });
          return;
        }
        pkm.hpActual = pkm.hpMax;
        pkm.estado = "dormido";
        pkm.turnosDormido = 3;
        ev.push({ t: "msj", texto: `¡${nombreAtq} se durmió y recuperó toda su salud!` });
        ev.push(this.evHp(lado));
        ev.push({ t: "estado", lado, estado: "dormido" });
        return;
      }
      case "absorber": {
        if (danoHecho <= 0) return;
        const rec = Math.max(1, Math.floor(danoHecho * e.fraccion));
        atacante.pkm.hpActual = Math.min(atacante.pkm.hpMax, atacante.pkm.hpActual + rec);
        ev.push({ t: "msj", texto: `¡${nombreAtq} absorbió energía de ${nombreDef}!` });
        ev.push(this.evHp(lado));
        return;
      }
      case "drenadoras": {
        if (especieDe(defensor.pkm).tipos.includes("planta") || defensor.volatiles.drenadoras) {
          ev.push({ t: "msj", texto: "¡Pero falló!" });
          return;
        }
        defensor.volatiles.drenadoras = true;
        ev.push({ t: "msj", texto: `¡${nombreDef} fue infectado con drenadoras!` });
        return;
      }
      case "retroceso": {
        if (danoHecho <= 0) return;
        const r = Math.max(1, Math.floor(danoHecho * e.fraccion));
        atacante.pkm.hpActual = Math.max(0, atacante.pkm.hpActual - r);
        ev.push({ t: "msj", texto: `¡${nombreAtq} se hirió por el retroceso!` });
        ev.push({ t: "golpe", lado });
        ev.push(this.evHp(lado));
        return;
      }
      case "autodestruccion": {
        atacante.pkm.hpActual = 0;
        ev.push(this.evHp(lado));
        return;
      }
      case "amedrentar": {
        if (defensor.volatiles.yaActuo) return;
        if (azar() * 100 < prob) defensor.volatiles.amedrentado = true;
        return;
      }
      // "multigolpe", "danofijo" y "critico" se resuelven en ejecutarMovimiento
      default:
        return;
    }
  }

  // -------------------------------------------------------------- fin turno

  finDeTurno(ev) {
    if (this.pendiente.tipo !== "accion") return ev;
    for (const [l, lado] of [[this.jug, "jugador"], [this.riv, "rival"]]) {
      const otro = l === this.jug ? this.riv : this.jug;
      const otroLado = lado === "jugador" ? "rival" : "jugador";
      if (l.pkm.hpActual <= 0) continue;
      if (l.pkm.estado === "veneno" || l.pkm.estado === "quemado") {
        const dano = Math.max(1, Math.floor(l.pkm.hpMax / 16));
        l.pkm.hpActual = Math.max(0, l.pkm.hpActual - dano);
        ev.push({ t: "msj", texto: `${nombreDe(l.pkm)} sufre por ${l.pkm.estado === "veneno" ? "el veneno" : "la quemadura"}.` });
        ev.push({ t: "golpe", lado });
        ev.push(this.evHp(lado));
      }
      if (l.volatiles.drenadoras && l.pkm.hpActual > 0 && otro.pkm.hpActual > 0) {
        const dano = Math.max(1, Math.floor(l.pkm.hpMax / 16));
        l.pkm.hpActual = Math.max(0, l.pkm.hpActual - dano);
        otro.pkm.hpActual = Math.min(otro.pkm.hpMax, otro.pkm.hpActual + dano);
        ev.push({ t: "msj", texto: `¡Las drenadoras absorben la energía de ${nombreDe(l.pkm)}!` });
        ev.push(this.evHp(lado));
        ev.push(this.evHp(otroLado));
      }
    }
    this.chequearKOs(ev);
    return ev;
  }

  /** Devuelve true si el combate quedó esperando algo o terminó. */
  chequearKOs(ev) {
    // --- rival debilitado
    if (this.riv.pkm.hpActual <= 0 && this.pendiente.tipo === "accion") {
      ev.push({ t: "msj", texto: `¡${nombreDe(this.riv.pkm)} se debilitó!` });
      ev.push({ t: "ko", lado: "rival" });
      this.repartirExp(ev);
      if (this.pendiente.tipo === "aprender") return true;
      const sigue = this.siguienteRival(ev);
      if (!sigue) {
        const premio = this.rival.tipo === "entrenador" ? this.rival.premio || 0 : 0;
        if (this.rival.tipo === "entrenador") {
          ev.push({ t: "msj", texto: `¡Has derrotado a ${this.rival.nombre}!` });
          if (premio) ev.push({ t: "msj", texto: `Ganaste ${premio} ₽ por la victoria.` });
        }
        this.terminar(ev, { tipo: "victoria", premio, evoluciones: this.evolucionesPendientes });
        return true;
      }
    }
    // --- jugador debilitado
    if (this.jug.pkm.hpActual <= 0 && this.pendiente.tipo === "accion") {
      ev.push({ t: "msj", texto: `¡${nombreDe(this.jug.pkm)} se debilitó!` });
      ev.push({ t: "ko", lado: "jugador" });
      if (this.vivosJugador() === 0) {
        ev.push({ t: "msj", texto: "¡No te quedan Pokémon en condiciones de luchar!" });
        this.terminar(ev, { tipo: "derrota" });
        return true;
      }
      this.pendiente = { tipo: "cambio" };
      ev.push({ t: "esperaCambio" });
      return true;
    }
    return this.pendiente.tipo !== "accion";
  }

  repartirExp(ev) {
    const vivos = [...this.participantes].filter((i) => this.party[i].hpActual > 0);
    if (!vivos.length) return;
    const exp = expPorDerrota({
      expYield: especieDe(this.riv.pkm).expYield,
      nivelEnemigo: this.riv.pkm.nivel,
      esEntrenador: this.rival.tipo === "entrenador",
      participantes: vivos.length,
    });
    for (const i of vivos) {
      const pkm = this.party[i];
      ev.push({ t: "msj", texto: `${nombreDe(pkm)} ganó ${exp} puntos de experiencia.` });
      const res = ganarExp(pkm, exp);
      for (const nivel of res.niveles) {
        ev.push({ t: "msj", texto: `¡${nombreDe(pkm)} subió al nivel ${nivel}!` });
        if (i === this.jugadorActivo) {
          ev.push(this.evSprite("jugador"));
        }
      }
      if (res.niveles.length) {
        const evo = evolucionPorNivel(pkm);
        if (evo && !this.evolucionesPendientes.some((e) => e.pkm === pkm)) {
          this.evolucionesPendientes.push({ pkm, a: evo.a });
        }
      }
      for (const ap of res.aprendizajes) {
        if (pkm.movs.length < 4) {
          aprenderMovimiento(pkm, ap.mov);
          ev.push({ t: "msj", texto: `¡${nombreDe(pkm)} aprendió ${MOVES[ap.mov].nombre}!` });
        } else {
          this.aprendizajesPendientes.push({ pkm, mov: ap.mov });
        }
      }
    }
    this.procesarAprendizajes(ev);
  }

  procesarAprendizajes(ev) {
    if (this.aprendizajesPendientes.length) {
      const ap = this.aprendizajesPendientes[0];
      this.pendiente = { tipo: "aprender", pkm: ap.pkm, mov: ap.mov };
      ev.push({
        t: "esperaAprender", nombre: nombreDe(ap.pkm), mov: ap.mov,
        movsActuales: ap.pkm.movs.map((m) => m.id),
      });
    }
  }

  resolverAprender(indiceReemplazo) {
    if (this.pendiente.tipo !== "aprender") return [];
    const ap = this.aprendizajesPendientes.shift();
    const ev = [];
    if (indiceReemplazo === null) {
      ev.push({ t: "msj", texto: `${nombreDe(ap.pkm)} no aprendió ${MOVES[ap.mov].nombre}.` });
    } else {
      const olvidado = MOVES[ap.pkm.movs[indiceReemplazo].id].nombre;
      aprenderMovimiento(ap.pkm, ap.mov, indiceReemplazo);
      ev.push({ t: "msj", texto: `${nombreDe(ap.pkm)} olvidó ${olvidado} y aprendió ${MOVES[ap.mov].nombre}.` });
    }
    this.pendiente = { tipo: "accion" };
    this.procesarAprendizajes(ev);
    if (this.pendiente.tipo === "aprender") return ev;

    // retomar lo que quedó en pausa por el aprendizaje
    if (this.riv.pkm.hpActual <= 0) {
      const sigue = this.siguienteRival(ev);
      if (!sigue) {
        const premio = this.rival.tipo === "entrenador" ? this.rival.premio || 0 : 0;
        if (this.rival.tipo === "entrenador") {
          ev.push({ t: "msj", texto: `¡Has derrotado a ${this.rival.nombre}!` });
          if (premio) ev.push({ t: "msj", texto: `Ganaste ${premio} ₽ por la victoria.` });
        }
        this.terminar(ev, { tipo: "victoria", premio, evoluciones: this.evolucionesPendientes });
        return ev;
      }
    }
    if (this.jug.pkm.hpActual <= 0) this.chequearKOs(ev);
    return ev;
  }

  siguienteRival(ev) {
    const sig = this.equipoRival.findIndex((p) => p.hpActual > 0);
    if (sig === -1) return false;
    this.rivalActivo = sig;
    this.riv = nuevoLado(this.equipoRival[sig]);
    this.participantes = new Set([this.jugadorActivo]);
    ev.push({ t: "msj", texto: `¡${this.rival.nombre} sacó a ${nombreDe(this.riv.pkm)}!` });
    ev.push(this.evSprite("rival"));
    return true;
  }

  cambiarJugador(indice) {
    const ev = [];
    const nuevo = this.party[indice];
    if (!nuevo || nuevo.hpActual <= 0 || indice === this.jugadorActivo) return ev;
    ev.push({ t: "msj", texto: `¡Vuelve, ${nombreDe(this.jug.pkm)}!` });
    this.jugadorActivo = indice;
    this.jug = nuevoLado(nuevo);
    this.participantes.add(indice);
    ev.push({ t: "msj", texto: `¡Adelante, ${nombreDe(nuevo)}!` });
    ev.push(this.evSprite("jugador"));
    return ev;
  }

  resolverCambio(indice) {
    if (this.pendiente.tipo !== "cambio") return [];
    const nuevo = this.party[indice];
    if (!nuevo || nuevo.hpActual <= 0) return [];
    this.pendiente = { tipo: "accion" };
    const ev = [];
    this.jugadorActivo = indice;
    this.jug = nuevoLado(nuevo);
    this.participantes.add(indice);
    ev.push({ t: "msj", texto: `¡Adelante, ${nombreDe(nuevo)}!` });
    ev.push(this.evSprite("jugador"));
    return ev;
  }

  // ---------------------------------------------------------------- objetos

  usarBall(itemId) {
    const ev = [];
    const item = ITEMS[itemId];
    if (this.rival.tipo !== "salvaje") {
      ev.push({ t: "msj", texto: "¡No puedes capturar el Pokémon de un entrenador!" });
      return ev;
    }
    if (!this.bolsa[itemId]) return ev;
    this.bolsa[itemId] -= 1;
    const pkm = this.riv.pkm;
    const bonoEstado =
      pkm.estado === "dormido" || pkm.estado === "congelado" ? 2
      : pkm.estado ? 1.5 : 1;
    const { capturado, sacudidas } = intentoCaptura({
      hpMax: pkm.hpMax, hpActual: pkm.hpActual,
      catchRate: especieDe(pkm).catchRate,
      bonoBall: item.bono, bonoEstado, azar: azar(),
    });
    ev.push({ t: "msj", texto: `¡Lanzaste una ${item.nombre}!` });
    ev.push({ t: "captura", sacudidas, exito: capturado });
    if (capturado) {
      ev.push({ t: "msj", texto: `¡Genial! ¡${nombreDe(pkm)} fue capturado!` });
      this.terminar(ev, { tipo: "captura", pokemon: pkm });
    } else {
      const msjs = [
        "¡Oh no! ¡El Pokémon se escapó!",
        "¡Aah! ¡Casi lo tenías!",
        "¡Argh! ¡Estuvo tan cerca!",
        "¡Maldición! ¡Se liberó al último momento!",
      ];
      ev.push({ t: "msj", texto: msjs[sacudidas] });
    }
    return ev;
  }

  usarObjeto(itemId, objetivo) {
    const ev = [];
    const item = ITEMS[itemId];
    if (!item || !this.bolsa[itemId]) return ev;
    const pkm = this.party[objetivo ?? this.jugadorActivo];
    if (!pkm) return ev;
    const res = aplicarObjeto(item, pkm);
    if (!res.exito) {
      ev.push({ t: "msj", texto: res.mensaje });
      return ev;
    }
    this.bolsa[itemId] -= 1;
    ev.push({ t: "msj", texto: res.mensaje });
    if (pkm === this.jug.pkm) {
      ev.push(this.evHp("jugador"));
      ev.push({ t: "estado", lado: "jugador", estado: pkm.estado });
    }
    return ev;
  }

  terminar(ev, resultado) {
    this.resultado = resultado;
    this.pendiente = { tipo: "fin" };
    ev.push({ t: "fin", resultado });
    return ev;
  }
}

/**
 * Aplica un objeto de curación/revivir a una instancia (también sirve fuera
 * de combate). Devuelve { exito, mensaje }; NO descuenta de la bolsa.
 */
export function aplicarObjeto(item, pkm) {
  const nombre = nombreDe(pkm);
  if (item.tipo === "curarPS") {
    if (pkm.hpActual <= 0) return { exito: false, mensaje: `${nombre} está debilitado; necesitas un Revivir.` };
    if (pkm.hpActual >= pkm.hpMax) return { exito: false, mensaje: "No tendría ningún efecto." };
    const antes = pkm.hpActual;
    pkm.hpActual = Math.min(pkm.hpMax, pkm.hpActual + item.ps);
    return { exito: true, mensaje: `${nombre} recuperó ${pkm.hpActual - antes} PS.` };
  }
  if (item.tipo === "curarEstado") {
    if (pkm.hpActual <= 0 || !pkm.estado) return { exito: false, mensaje: "No tendría ningún efecto." };
    if (item.estado !== "*" && item.estado !== pkm.estado) {
      return { exito: false, mensaje: "No tendría ningún efecto." };
    }
    pkm.estado = null;
    pkm.turnosDormido = 0;
    return { exito: true, mensaje: `¡${nombre} se recuperó!` };
  }
  if (item.tipo === "revivir") {
    if (pkm.hpActual > 0) return { exito: false, mensaje: "No tendría ningún efecto." };
    pkm.hpActual = Math.max(1, Math.floor(pkm.hpMax * item.fraccion));
    return { exito: true, mensaje: `¡${nombre} revivió!` };
  }
  return { exito: false, mensaje: "No se puede usar ahora." };
}
