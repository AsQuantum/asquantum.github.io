/* Element mechanics, numeric evidence and translation keys only. */
globalThis.OG_NOVA_ELEMENTS = [
  {
    "symbol": "H",
    "z": 1,
    "row": 1,
    "col": 1,
    "category": "non",
    "max": Infinity,
    "formula": "2^{L}",
    "cost": "H",
    "nameKey": "ELEMENT_H_NAME",
    "effectKey": "ELEMENT_H_EFFECT",
    "effectParams": {
      "FACTOR": 2
    }
  },
  {
    "symbol": "He",
    "z": 2,
    "row": 1,
    "col": 18,
    "category": "noble",
    "max": 10,
    "formula": "1+0.5L",
    "cost": "He",
    "nameKey": "ELEMENT_HE_NAME",
    "effectKey": "ELEMENT_HE_EFFECT",
    "observedCosts": {
      "1": 5,
      "2": 12,
      "3": 31,
      "5": 195
    },
    "effectParams": {
      "BASE": 1,
      "BONUS": 0.5
    }
  },
  {
    "symbol": "Li",
    "z": 3,
    "row": 2,
    "col": 1,
    "category": "alkali",
    "max": 5,
    "formula": "0.85^L;\\quad +4\\%\\times L",
    "cost": "Li",
    "nameKey": "ELEMENT_LI_NAME",
    "effectKey": "ELEMENT_LI_EFFECT",
    "observedCosts": {
      "0": 5,
      "2": 45,
      "4": 405
    },
    "effectParams": {
      "DECAY": 0.85,
      "ACCEL_PERCENT": 4
    }
  },
  {
    "symbol": "C",
    "z": 6,
    "row": 2,
    "col": 14,
    "category": "non",
    "max": Infinity,
    "formula": "2^{L}",
    "cost": "C",
    "nameKey": "ELEMENT_C_NAME",
    "effectKey": "ELEMENT_C_EFFECT",
    "effectParams": {
      "FACTOR": 2
    }
  },
  {
    "symbol": "N",
    "z": 7,
    "row": 2,
    "col": 15,
    "category": "non",
    "max": 5,
    "formula": "+0.01L",
    "cost": "N",
    "nameKey": "ELEMENT_N_NAME",
    "effectKey": "ELEMENT_N_EFFECT",
    "observedCosts": {
      "0": 8,
      "1": 24,
      "2": 72,
      "3": 216
    },
    "effectParams": {
      "SPEED_POINTS": 1
    }
  },
  {
    "symbol": "O",
    "z": 8,
    "row": 2,
    "col": 16,
    "category": "non",
    "max": 10,
    "formula": "1+0.1L",
    "cost": "O",
    "nameKey": "ELEMENT_O_NAME",
    "effectKey": "ELEMENT_O_EFFECT",
    "effectParams": {
      "BASE": 1,
      "BONUS": 0.1
    }
  },
  {
    "symbol": "Ne",
    "z": 10,
    "row": 2,
    "col": 18,
    "category": "noble",
    "max": 5,
    "formula": "(1+0.02L)^A",
    "cost": "Ne",
    "nameKey": "ELEMENT_NE_NAME",
    "effectKey": "ELEMENT_NE_EFFECT",
    "observedCosts": {
      "0": 25,
      "2": 225,
      "4": 2025
    },
    "effectParams": {
      "BASE": 1,
      "BONUS": 0.02
    }
  },
  {
    "symbol": "Na",
    "z": 11,
    "row": 3,
    "col": 1,
    "category": "alkali",
    "max": 5,
    "formula": "+0.02L",
    "cost": "Na",
    "observedCost": null,
    "nameKey": "ELEMENT_NA_NAME",
    "effectKey": "ELEMENT_NA_EFFECT",
    "effectParams": {
      "BONUS": 0.02
    }
  },
  {
    "symbol": "Mg",
    "z": 12,
    "row": 3,
    "col": 2,
    "category": "earth",
    "max": 5,
    "formula": "+2L",
    "cost": "Mg",
    "observedCost": null,
    "nameKey": "ELEMENT_MG_NAME",
    "effectKey": "ELEMENT_MG_EFFECT",
    "effectParams": {
      "SECONDS": 2
    }
  },
  {
    "symbol": "Al",
    "z": 13,
    "row": 3,
    "col": 13,
    "category": "post",
    "max": 5,
    "formula": "1-0.01L",
    "cost": "Al",
    "nameKey": "ELEMENT_AL_NAME",
    "effectKey": "ELEMENT_AL_EFFECT",
    "effectParams": {
      "BASE": 1,
      "REDUCTION": 0.01
    }
  },
  {
    "symbol": "Si",
    "z": 14,
    "row": 3,
    "col": 14,
    "category": "semi",
    "max": 5,
    "formula": "10^{2L}",
    "cost": "Si",
    "observedCost": null,
    "nameKey": "ELEMENT_SI_NAME",
    "effectKey": "ELEMENT_SI_EFFECT",
    "effectParams": {
      "BASE": 10,
      "EXPONENT": 2
    }
  },
  {
    "symbol": "S",
    "z": 16,
    "row": 3,
    "col": 16,
    "category": "non",
    "max": 5,
    "formula": "1-0.08L",
    "cost": "S",
    "observedCost": null,
    "nameKey": "ELEMENT_S_NAME",
    "effectKey": "ELEMENT_S_EFFECT",
    "effectParams": {
      "BASE": 1,
      "REDUCTION": 0.08
    }
  },
  {
    "symbol": "Cl",
    "z": 17,
    "row": 3,
    "col": 17,
    "category": "halogen",
    "max": 10,
    "formula": "(1+L)^2",
    "cost": "Cl",
    "nameKey": "ELEMENT_CL_NAME",
    "effectKey": "ELEMENT_CL_EFFECT",
    "effectParams": {
      "BASE": 1,
      "POWER": 2
    }
  },
  {
    "symbol": "Ar",
    "z": 18,
    "row": 3,
    "col": 18,
    "category": "noble",
    "max": 10,
    "formula": "1+0.05L",
    "cost": "Ar",
    "observedCost": null,
    "nameKey": "ELEMENT_AR_NAME",
    "effectKey": "ELEMENT_AR_EFFECT",
    "effectParams": {
      "BASE": 1,
      "BONUS": 0.05
    }
  },
  {
    "symbol": "K",
    "z": 19,
    "row": 4,
    "col": 1,
    "category": "alkali",
    "max": 5,
    "formula": "+0.04L",
    "cost": "K",
    "nameKey": "ELEMENT_K_NAME",
    "effectKey": "ELEMENT_K_EFFECT",
    "effectParams": {
      "ACCEL_PERCENT": 4
    }
  },
  {
    "symbol": "Ca",
    "z": 20,
    "row": 4,
    "col": 2,
    "category": "earth",
    "max": 5,
    "formula": "+0.02L",
    "cost": "Ca",
    "nameKey": "ELEMENT_CA_NAME",
    "effectKey": "ELEMENT_CA_EFFECT",
    "effectParams": {
      "EXPONENT": 0.02
    }
  },
  {
    "symbol": "Fe",
    "z": 26,
    "row": 4,
    "col": 8,
    "category": "transition",
    "max": Infinity,
    "formula": "1.5^{L}",
    "cost": "Fe",
    "nameKey": "ELEMENT_FE_NAME",
    "effectKey": "ELEMENT_FE_EFFECT",
    "observedCosts": {
      "1": 160,
      "4": 81920
    },
    "effectParams": {
      "FACTOR": 1.5
    }
  },
  {
    "symbol": "Ni",
    "z": 28,
    "row": 4,
    "col": 10,
    "category": "transition",
    "max": 4,
    "formula": "(R-39)^{0.5L}",
    "cost": "Ni",
    "nameKey": "ELEMENT_NI_NAME",
    "effectKey": "ELEMENT_NI_EFFECT",
    "effectParams": {
      "RECORD_OFFSET": 39,
      "EXPONENT": 0.5
    }
  },
  {
    "symbol": "Cu",
    "z": 29,
    "row": 4,
    "col": 11,
    "category": "transition",
    "max": 5,
    "formula": "L",
    "cost": "Cu",
    "nameKey": "ELEMENT_CU_NAME",
    "effectKey": "ELEMENT_CU_EFFECT",
    "effectParams": {}
  },
  {
    "symbol": "Ag",
    "z": 47,
    "row": 5,
    "col": 11,
    "category": "transition",
    "max": 5,
    "formula": "(1+Q)^{0.1L}",
    "cost": "Ag",
    "nameKey": "ELEMENT_AG_NAME",
    "effectKey": "ELEMENT_AG_EFFECT",
    "observedCosts": {
      "0": 10000,
      "1": 50000
    },
    "effectParams": {
      "BASE": 1,
      "EXPONENT": 0.1
    }
  },
  {
    "symbol": "Au",
    "z": 79,
    "row": 6,
    "col": 11,
    "category": "transition",
    "max": Infinity,
    "formula": "1+L",
    "cost": "Au",
    "nameKey": "ELEMENT_AU_NAME",
    "effectKey": "ELEMENT_AU_EFFECT",
    "effectParams": {
      "BASE": 1
    }
  },
  {
    "symbol": "U",
    "z": 92,
    "row": 7,
    "col": 3,
    "category": "actinide",
    "max": 10,
    "formula": "1+0.1L",
    "cost": "U",
    "nameKey": "ELEMENT_U_NAME",
    "effectKey": "ELEMENT_U_EFFECT",
    "effectParams": {
      "BASE": 1,
      "BONUS": 0.1
    }
  },
  {
    "symbol": "Nh",
    "z": 113,
    "row": 8,
    "col": 13,
    "category": "late",
    "max": null,
    "nameKey": "ELEMENT_NH_NAME"
  },
  {
    "symbol": "Fl",
    "z": 114,
    "row": 8,
    "col": 14,
    "category": "late",
    "max": null,
    "nameKey": "ELEMENT_FL_NAME"
  },
  {
    "symbol": "Mc",
    "z": 115,
    "row": 8,
    "col": 15,
    "category": "late",
    "max": null,
    "nameKey": "ELEMENT_MC_NAME"
  },
  {
    "symbol": "Lv",
    "z": 116,
    "row": 8,
    "col": 16,
    "category": "late",
    "max": null,
    "nameKey": "ELEMENT_LV_NAME"
  },
  {
    "symbol": "Ts",
    "z": 117,
    "row": 8,
    "col": 17,
    "category": "late",
    "max": null,
    "nameKey": "ELEMENT_TS_NAME"
  },
  {
    "symbol": "Og",
    "z": 118,
    "row": 8,
    "col": 18,
    "category": "late",
    "max": null,
    "nameKey": "ELEMENT_OG_NAME"
  }
];
