export const areas = ['Ajoneuvon käsittely', 'Muiden huomioiminen', 'Liikennetilanteiden ennakointi ja hallinta', 'Oman toiminnan hallinta'] as const
export type Area = typeof areas[number]
