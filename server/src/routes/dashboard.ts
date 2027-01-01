import { Router } from 'express';
import { getDb } from '../db/database.js';
import { authenticate } from '../middleware/auth.js';

export const dashboardRouter = Router();

dashboardRouter.get('/dashboard/summary', authenticate, (_req, res) => {
  const db = getDb();

  const productStats = db
    .prepare(
      `SELECT
        COUNT(*) as totalSkus,
        COALESCE(SUM(quantity_on_hand), 0) as totalUnits,
        COALESCE(SUM(quantity_on_hand * unit_cost), 0) as totalValue,
        SUM(CASE WHEN quantity_on_hand <= low_stock_threshold AND quantity_on_hand > 0 THEN 1 ELSE 0 END) as lowStockCount,
        SUM(CASE WHEN quantity_on_hand <= 0 THEN 1 ELSE 0 END) as outOfStockCount
      FROM products`
    )
    .get() as {
    totalSkus: number;
    totalUnits: number;
    totalValue: number;
    lowStockCount: number;
    outOfStockCount: number;
  };

  const sessionStats = db
    .prepare(
      `SELECT
        COUNT(*) as totalSessions,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as activeSessions,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completedSessions
      FROM stock_sessions`
    )
    .get() as {
    totalSessions: number;
    activeSessions: number;
    completedSessions: number;
  };

  const varianceStats = db
    .prepare(
      `SELECT
        COUNT(CASE WHEN counted_qty IS NOT NULL THEN 1 END) as totalCountedItems,
        COUNT(CASE WHEN counted_qty IS NOT NULL AND variance_qty = 0 THEN 1 END) as accurateItems,
        COALESCE(SUM(variance_value), 0) as netVarianceValue
      FROM stock_counts`
    )
    .get() as {
    totalCountedItems: number;
    accurateItems: number;
    netVarianceValue: number;
  };

  const accuracyRate =
    varianceStats.totalCountedItems > 0
      ? Number(((varianceStats.accurateItems / varianceStats.totalCountedItems) * 100).toFixed(1))
      : 100;

  const categoryBreakdown = db
    .prepare(
      `SELECT
        category,
        COUNT(*) as skuCount,
        COALESCE(SUM(quantity_on_hand), 0) as units,
        ROUND(COALESCE(SUM(quantity_on_hand * unit_cost), 0), 2) as value
      FROM products
      GROUP BY category
      ORDER BY value DESC`
    )
    .all();

  const lowStockItems = db
    .prepare(
      `SELECT id, sku, name, category, unit, quantity_on_hand, low_stock_threshold, unit_cost, location
       FROM products
       WHERE quantity_on_hand <= low_stock_threshold
       ORDER BY (quantity_on_hand / CASE WHEN low_stock_threshold = 0 THEN 1 ELSE low_stock_threshold END) ASC
       LIMIT 8`
    )
    .all();

  const recentSessions = db
    .prepare(
      `SELECT
        s.id, s.code, s.title, s.category_filter, s.status, s.started_at, s.completed_at,
        u.name as created_by_name,
        COUNT(c.id) as total_items,
        COUNT(c.counted_qty) as counted_items,
        ROUND(COALESCE(SUM(c.variance_value), 0), 2) as variance_value
      FROM stock_sessions s
      LEFT JOIN users u ON u.id = s.created_by
      LEFT JOIN stock_counts c ON c.session_id = s.id
      GROUP BY s.id
      ORDER BY s.started_at DESC
      LIMIT 6`
    )
    .all();

  const recentActivity = db
    .prepare(
      `SELECT id, user_name, action, entity_type, entity_id, details, created_at
       FROM audit_logs
       ORDER BY created_at DESC, id DESC
       LIMIT 10`
    )
    .all();

  res.json({
    kpis: {
      totalSkus: productStats.totalSkus || 0,
      totalUnits: Number((productStats.totalUnits || 0).toFixed(2)),
      totalValue: Number((productStats.totalValue || 0).toFixed(2)),
      lowStockCount: (productStats.lowStockCount || 0) + (productStats.outOfStockCount || 0),
      outOfStockCount: productStats.outOfStockCount || 0,
      activeSessions: sessionStats.activeSessions || 0,
      completedSessions: sessionStats.completedSessions || 0,
      accuracyRate,
      netVarianceValue: Number((varianceStats.netVarianceValue || 0).toFixed(2)),
    },
    categoryBreakdown,
    lowStockItems,
    recentSessions,
    recentActivity,
  });
});
