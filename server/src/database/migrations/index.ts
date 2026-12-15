import { Baseline1796860800000 } from './1796860800000-Baseline.js';

// Every migration, oldest first. TypeORM runs the ones not yet recorded in the
// "Migrations" table, in timestamp order.
//
// Adding a migration:
//   1. npm --prefix server run migration:create -- src/database/migrations/AddWishlist
//   2. Write the SQL in up() (and the undo in down())
//   3. Import the class here and add it to the end of the list
// A unit test fails if a file in this folder is missing from the list.
export const migrations = [Baseline1796860800000];
