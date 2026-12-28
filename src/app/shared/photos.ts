/**
 * Photographs of the Sri Ranganathaswamy Temple, Srirangam, from Wikimedia Commons (resized and recompressed).
 * These licences require the credit to stay visible wherever the pictures are used.
 */
export const PHOTOS = {
  hero: {
    by: 'simianwolverine',
    licence: 'CC BY 2.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/2.0',
    source:
      'https://commons.wikimedia.org/wiki/File:Ranganathaswamy_Temple,_Srirangam,_Trichy_Vaishnavism_India.jpg',
  },
  night: {
    by: 'Lodo from Moscow, Russia',
    licence: 'CC BY-SA 2.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/2.0',
    source:
      'https://commons.wikimedia.org/wiki/File:Ranganathaswamy_Temple,_Srirangam_(49997987601).jpg',
  },
  horses: {
    by: 'Haneeshkm',
    licence: 'CC BY-SA 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    source:
      'https://commons.wikimedia.org/wiki/File:Hall_of_1000_pillars_with_sculptures_of_riding_horses,_Ranganathaswamy_Temple,_Srirangam.jpg',
  },
  hall: {
    by: 'IM3847',
    licence: 'CC BY-SA 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    source: 'https://commons.wikimedia.org/wiki/File:Srirangam_Temple_11.jpg',
  },
  mandapam: {
    by: 'Jagavarad',
    licence: 'CC BY-SA 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    source:
      'https://commons.wikimedia.org/wiki/File:Sesharaya_Mandapam_at_Srirangam_Temple-_Nayaka_period.jpg',
  },
  gopuram: {
    by: 'Haneeshkm',
    licence: 'CC BY-SA 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    source:
      'https://commons.wikimedia.org/wiki/File:Ranganathaswamy_Temple,_Srirangam,_Tiruchirapalli.jpg',
  },
  vimana: {
    by: 'Frank Sinatra Jr Jr',
    licence: 'CC BY 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/4.0',
    source:
      'https://commons.wikimedia.org/wiki/File:Inner_gopuram_and_Pranavakara_Vimanam_of_the_Ranganathaswamy_Temple,_Srirangam.jpg',
  },
  colonnade: {
    by: 'Sankarjmc',
    licence: 'CC BY-SA 3.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
    source: 'https://commons.wikimedia.org/wiki/File:Hall_of_Thousand_Pillars.._2.jpg',
  },
} as const;
export type PhotoName = keyof typeof PHOTOS;
export const photoUrl = (name: PhotoName) => `images/${name}.jpg`;
