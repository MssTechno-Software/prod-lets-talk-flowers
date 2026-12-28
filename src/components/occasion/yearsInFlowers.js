// What each anniversary is called, and words for the card (YourYears).
// The names are the traditional ones used in Canada and the United States. Years without a name of their own are left out.
const GIFTS = {
  1: 'Paper', 2: 'Cotton', 3: 'Leather', 4: 'Flowers', 5: 'Wood', 6: 'Iron', 7: 'Wool', 8: 'Bronze', 9: 'Pottery', 10: 'Tin',
  11: 'Steel', 12: 'Silk', 13: 'Lace', 15: 'Crystal', 20: 'China', 25: 'Silver', 30: 'Pearl', 35: 'Coral', 40: 'Ruby',
  45: 'Sapphire', 50: 'Golden', 55: 'Emerald', 60: 'Diamond', 65: 'Blue Sapphire', 70: 'Platinum',
}; // prettier-ignore

const LINES = {
  first: ['One year, and you are still my favourite hello.'],
  blush: ['I would pick you again, every single time.', 'More of this, please. More of us.', 'Home is wherever you are.', 'You make ordinary days my favourite ones.'],
  red: ['After all this time, still you.', 'You are the best habit I have.', 'We built a life, and I love living in it.', 'You still make me look up when you walk in.', 'Thank you for every ordinary Tuesday.'],
  silver: ['So many years, and never enough of them.', 'Everything I am proud of, I did beside you.', 'Your hand still fits mine best.', 'Look at all we made from one yes.', 'You are my favourite story to tell.'],
  gold: ['Everything good in my life begins with you.', 'A lifetime, and I would ask for another.', 'Still dancing. Still you.', 'Thank you for growing old with me.'],
};

export const giftOf = (years) => GIFTS[years] ?? '';

export function ordinal(n) {
  const teen = n % 100 > 10 && n % 100 < 14;
  return `${n}${teen ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th')}`;
}

export function cardLine(years) {
  const lines = years === 1 ? LINES.first : years < 10 ? LINES.blush : years < 25 ? LINES.red : years < 50 ? LINES.silver : LINES.gold;
  return lines[years % lines.length];
}
