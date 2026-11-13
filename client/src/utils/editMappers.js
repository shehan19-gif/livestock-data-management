/*
 * editMappers.js — pure mapping functions for the Farm and Animal edit pages.
 *
 * farmToForm / animalToForm   : saved backend record → form values
 * buildFarmUpdate / buildAnimalUpdate : form values + original record →
 *                                        changed-fields-only request body
 *
 * These have no React and no side effects, so they can be tested on their own.
 * The animal gender/category/breed API values are imported from animalsApi.js
 * (ANIMAL_CONSTANTS is exported there).
 *
 * Candidates to extract later: none here yet — everything is purpose-built for edit.
 */

import { ANIMAL_CONSTANTS } from '../api/animalsApi';

const BREEDS = ['european', 'indian', 'local'];

const CATEGORIES = ['milking', 'heifers', 'femaleCalves', 'male'];

const FORM_CATEGORY_TO_API_CATEGORY = {
  milking: 'milking',
  heifers: 'heifers',
  femaleCalves: 'calf',
  male: 'male',
};

const API_CATEGORY_TO_FORM_CATEGORY = {
  milking: 'milking',
  heifers: 'heifers',
  calf: 'femaleCalves',
  male: 'male',
};

const API_GENDER_TO_FORM = { Male: 'male', Female: 'female' };
const API_CATEGORY_TO_FORM_VALUE = {
  Milking: 'milking',
  Heifers: 'heifers',
  Calf: 'femaleCalves',
  Male: 'male',
};

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

const trim = (v) => (v == null ? '' : String(v).trim());

const toIntOrBlank = (raw) => {
  if (raw === '' || raw === undefined || raw === null) return '';
  const n = Number(raw);
  return Number.isFinite(n) ? n : '';
};

export function normalizePhone(value) {
  const digits = String(value ?? '').replace(/\s+/g, '');
  return digits.startsWith('+94') ? '0' + digits.slice(3) : digits;
}

function isValidMongoId(id) {
  return /^[0-9a-fA-F]{24}$/.test(String(id ?? ''));
}

export function farmToForm(farm) {
  const counts = {
    cows: { milking: { european: '', indian: '', local: '' }, heifers: { european: '', indian: '', local: '' }, femaleCalves: { european: '', indian: '', local: '' }, male: { european: '', indian: '', local: '' } },
    buffalos: { milking: { european: '', indian: '', local: '' }, heifers: { european: '', indian: '', local: '' }, femaleCalves: { european: '', indian: '', local: '' }, male: { european: '', indian: '', local: '' } },
  };

  const animals = isObject(farm?.animals) ? farm.animals : {};
  for (const species of ['cows', 'buffalos']) {
    const speciesMatrix = animals[species];
    if (!isObject(speciesMatrix)) continue;
    for (const apiCat of Object.keys(speciesMatrix)) {
      const formCat = API_CATEGORY_TO_FORM_CATEGORY[apiCat];
      if (!formCat) continue;
      const breeds = speciesMatrix[apiCat];
      if (!isObject(breeds)) continue;
      for (const breed of Object.keys(breeds)) {
        if (!BREEDS.includes(breed)) continue;
        counts[species][formCat][breed] = toIntOrBlank(breeds[breed]);
      }
    }
  }

  return {
    farmerName: trim(farm?.farmerName),
    farmAddress: trim(farm?.address),
    contactNumber: trim(farm?.telephoneNumber),
    district: trim(farm?.district),
    dsDivision: trim(farm?.divisionalSecretariat),
    veterinaryDivision: trim(farm?.veterinaryDivision),
    gnDivision: trim(farm?.gsDivision),
    farmRegNumber: trim(farm?.farmRegNumber),
    nic: trim(farm?.nicNumber),
    counts,
  };
}
export function buildFarmUpdate(originalFarm, form, counts) {
  const changed = {};

  const plainFields = [
    ['farmerName', 'farmerName'],
    ['address', 'farmAddress'],
    ['telephoneNumber', 'contactNumber'],
    ['district', 'district'],
    ['divisionalSecretariat', 'dsDivision'],
    ['veterinaryDivision', 'veterinaryDivision'],
    ['gsDivision', 'gnDivision'],
  ];

  for (const [apiKey, formKey] of plainFields) {
    const originalValue = trim(originalFarm?.[apiKey]);
    let newValue = trim(form[formKey]);
    if (apiKey === 'telephoneNumber') {
      newValue = normalizePhone(newValue);
    }
    if (newValue !== originalValue) {
      changed[apiKey] = newValue === '' ? '' : newValue;
    }
  }

  const originalAnimals = isObject(originalFarm?.animals) ? originalFarm.animals : {};
  const newAnimals = buildAnimalsObject(counts);
  const animalsChanged = animalsObjectsDiffer(originalAnimals, newAnimals);
  if (animalsChanged) {
    changed.animals = newAnimals;
  }

  return Object.keys(changed).length > 0 ? changed : null;
}

function buildAnimalsObject(counts) {
  const animals = {};
  for (const species of ['cows', 'buffalos']) {
    const speciesMatrix = {};
    let hasFilled = false;
    for (const formCat of CATEGORIES) {
      const apiCat = FORM_CATEGORY_TO_API_CATEGORY[formCat];
      const breeds = {};
      let breedFilled = false;
      for (const breed of BREEDS) {
        const raw = counts[species]?.[formCat]?.[breed];
        const n = toIntOrBlank(raw);
        if (n !== '') {
          breeds[breed] = n;
          breedFilled = true;
          hasFilled = true;
        }
      }
      if (breedFilled) {
        speciesMatrix[apiCat] = breeds;
      }
    }
    if (hasFilled) {
      animals[species] = speciesMatrix;
    }
  }
  return animals;
}

function animalsObjectsDiffer(a, b) {
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) return true;
  for (const species of aKeys) {
    if (!bKeys.includes(species)) return true;
    const aCats = a[species];
    const bCats = b[species];
    const aCatKeys = Object.keys(aCats);
    const bCatKeys = Object.keys(bCats);
    if (aCatKeys.length !== bCatKeys.length) return true;
    for (const cat of aCatKeys) {
      if (!bCatKeys.includes(cat)) return true;
      const aBreeds = aCats[cat];
      const bBreeds = bCats[cat];
      const aBreedKeys = Object.keys(aBreeds);
      const bBreedKeys = Object.keys(bBreeds);
      if (aBreedKeys.length !== bBreedKeys.length) return true;
      for (const breed of aBreedKeys) {
        if (!bBreedKeys.includes(breed)) return true;
        if (aBreeds[breed] !== bBreeds[breed]) return true;
      }
    }
  }
  return false;
}

export function animalToForm(animal) {
  return {
    earMark: trim(animal?.earMark),
    name: trim(animal?.name),
    birthDate: trim(animal?.birthDate),
    gender: API_GENDER_TO_FORM[animal?.gender] ?? '',
    category: API_CATEGORY_TO_FORM_VALUE[animal?.category] ?? '',
    breed: animal?.breed === 'Hybrid' || animal?.breed === 'Local' ? animal.breed : '',
    breedDetail:
      animal?.breed === 'Hybrid' && (animal?.breedDetail === 'European' || animal?.breedDetail === 'Indian')
        ? animal.breedDetail
        : '',
  };
}

export function buildAnimalUpdate(originalAnimal, form) {
  const changed = {};

  const nameChanged = trim(form.name) !== trim(originalAnimal?.name);
  if (nameChanged) {
    changed.name = trim(form.name) === '' && trim(originalAnimal?.name) !== '' ? '' : trim(form.name);
  }

  if (form.birthDate !== trim(originalAnimal?.birthDate)) {
    changed.birthDate = form.birthDate === '' ? '' : form.birthDate;
  }

  const apiGender = ANIMAL_CONSTANTS.GENDER_TO_API[form.gender];
  if (apiGender && apiGender !== originalAnimal?.gender) {
    changed.gender = apiGender;
  }

  const apiCategory = ANIMAL_CONSTANTS.CATEGORY_TO_API[form.category];
  if (apiCategory && apiCategory !== originalAnimal?.category) {
    changed.category = apiCategory;
  }

  const newBreed = form.breed === 'Hybrid' || form.breed === 'Local' ? form.breed : '';
  const originalBreed = originalAnimal?.breed === 'Hybrid' || originalAnimal?.breed === 'Local' ? originalAnimal.breed : '';
  if (newBreed !== originalBreed) {
    changed.breed = newBreed;
    if (newBreed === 'Hybrid') {
      changed.breedDetail = form.breedDetail === '' ? '' : form.breedDetail;
    } else {
      changed.breedDetail = '';
    }
  } else if (newBreed === 'Hybrid' && trim(form.breedDetail) !== trim(originalAnimal?.breedDetail)) {
    changed.breedDetail = form.breedDetail === '' ? '' : form.breedDetail;
  }

  return Object.keys(changed).length > 0 ? changed : null;
}

export const GENDER_LABELS = { Male: 'Male', Female: 'Female' };

export const CATEGORY_LABELS = {
  Milking: 'Milking cow',
  Heifers: 'Heifers',
  Calf: 'Female calf (under a year old)',
  Male: 'Male animals',
};

export function breedLabel(breed, breedDetail) {
  if (breed === 'Hybrid' && breedDetail) {
    return `Hybrid (${breedDetail})`;
  }
  return breed || '—';
}

export function formatDateGB(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export const NIC_PATTERN = /^(\d{9,10}[VvXx]|\d{12})$/;

export function isValidCount(raw) {
  return raw === '' || raw === undefined || raw === null || /^\d+$/.test(String(raw));
}

export function hasAnyAnimalCount(counts) {
  for (const species of ['cows', 'buffalos']) {
    for (const cat of CATEGORIES) {
      for (const breed of BREEDS) {
        const raw = counts[species]?.[cat]?.[breed];
        if (raw !== '' && raw !== undefined && raw !== null && parseInt(raw, 10) > 0) {
          return true;
        }
      }
    }
  }
  return false;
}

export { isValidMongoId };

