import type { Deck } from '../types.js';

import { animals } from './animals.js';
import { movies } from './movies.js';
import { celebrities } from './celebrities.js';
import { music } from './music.js';
import { food } from './food.js';
import { household } from './household.js';
import { sports } from './sports.js';
import { places } from './places.js';
import { tv } from './tv.js';
import { videogames } from './videogames.js';
import { history } from './history.js';
import { characters } from './characters.js';
import { jobs } from './jobs.js';
import { brands } from './brands.js';
import { superheroes } from './superheroes.js';
import { nature } from './nature.js';
import { actions } from './actions.js';

/**
 * The deck registry. Order here is the order decks appear in the picker.
 * The synthetic "Everything" deck is not listed — it is derived at query time.
 */
export const DECKS: Deck[] = [
  {
    slug: 'animals',
    name: 'Animals',
    emoji: '🐘',
    description: 'Creatures great, small and slimy.',
    words: animals,
  },
  {
    slug: 'movies',
    name: 'Movies',
    emoji: '🎬',
    description: 'Blockbusters, classics and guilty pleasures.',
    words: movies,
  },
  {
    slug: 'celebrities',
    name: 'Celebrities',
    emoji: '⭐',
    description: 'Faces from the red carpet and the talk show couch.',
    words: celebrities,
  },
  {
    slug: 'music',
    name: 'Music',
    emoji: '🎵',
    description: 'Bands, legends and the instruments they play.',
    words: music,
  },
  {
    slug: 'food',
    name: 'Food & Drink',
    emoji: '🍕',
    description: 'Everything you would happily order twice.',
    words: food,
  },
  {
    slug: 'household',
    name: 'Around the House',
    emoji: '🛋️',
    description: 'Ordinary objects that are surprisingly hard to describe.',
    words: household,
  },
  {
    slug: 'sports',
    name: 'Sports',
    emoji: '🏅',
    description: 'The games, the gear and the greats.',
    words: sports,
  },
  {
    slug: 'places',
    name: 'Places',
    emoji: '🗺️',
    description: 'Cities, countries and landmarks worth the trip.',
    words: places,
  },
  {
    slug: 'tv',
    name: 'TV Shows',
    emoji: '📺',
    description: 'Box sets, sitcoms and reality trainwrecks.',
    words: tv,
  },
  {
    slug: 'videogames',
    name: 'Video Games',
    emoji: '🎮',
    description: 'Consoles, franchises and the odd boss battle.',
    words: videogames,
  },
  {
    slug: 'history',
    name: 'History Makers',
    emoji: '📜',
    description: 'People and moments that changed everything.',
    words: history,
  },
  {
    slug: 'characters',
    name: 'Characters',
    emoji: '🎭',
    description: 'Cartoons, fairy tales and figures from fiction.',
    words: characters,
  },
  {
    slug: 'jobs',
    name: 'Jobs',
    emoji: '👷',
    description: 'What people do all day.',
    words: jobs,
  },
  {
    slug: 'brands',
    name: 'Brands',
    emoji: '🏷️',
    description: 'Logos you could draw from memory.',
    words: brands,
  },
  {
    slug: 'superheroes',
    name: 'Heroes & Villains',
    emoji: '🦸',
    description: 'Capes, masks and questionable motives.',
    words: superheroes,
  },
  {
    slug: 'nature',
    name: 'Nature & Science',
    emoji: '🌋',
    description: 'Weather, space, rocks and the odd dinosaur.',
    words: nature,
  },
  {
    slug: 'actions',
    name: 'Act It Out',
    emoji: '🤸',
    description: 'Things best mimed rather than described.',
    words: actions,
  },
];

export const DECKS_BY_SLUG = new Map(DECKS.map((deck) => [deck.slug, deck]));
