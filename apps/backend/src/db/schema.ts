import { sqliteTable, text, integer, uniqueIndex, index } from 'drizzle-orm/sqlite-core';
import { relations } from 'drizzle-orm';

export const drawings = sqliteTable(
  'drawings',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    region: text('region').notNull(),
    province: text('province').notNull(),
    date: text('date').notNull()
  },
  (table) => [
    uniqueIndex('idx_drawings_unique').on(table.region, table.province, table.date),
    index('idx_drawings_date').on(table.date),
    index('idx_drawings_region').on(table.region)
  ]
);

export const prizeResults = sqliteTable(
  'prize_results',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    drawingId: integer('drawing_id')
      .notNull()
      .references(() => drawings.id, { onDelete: 'cascade' }),
    prizeName: text('prize_name').notNull(),
    value: text('value').notNull()
  },
  (table) => [
    index('idx_prize_results_drawing').on(table.drawingId)
  ]
);

export const drawingsRelations = relations(drawings, ({ many }) => ({
  prizes: many(prizeResults)
}));

export const prizeResultsRelations = relations(prizeResults, ({ one }) => ({
  drawing: one(drawings, {
    fields: [prizeResults.drawingId],
    references: [drawings.id]
  })
}));

export type Drawing = typeof drawings.$inferSelect;
export type NewDrawing = typeof drawings.$inferInsert;
export type PrizeResult = typeof prizeResults.$inferSelect;
export type NewPrizeResult = typeof prizeResults.$inferInsert;
