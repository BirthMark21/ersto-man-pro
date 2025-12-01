/**
 * Database transaction utilities for MongoDB
 * Ensures data consistency for multi-step operations
 */

import { MongoClient, ClientSession, Db } from 'mongodb';
import clientPromise from './mongodb';
import { logger } from './logger';

export interface TransactionOptions {
  readConcern?: 'local' | 'available' | 'majority' | 'snapshot' | 'linearizable';
  writeConcern?: { w: number | string; wtimeout?: number; j?: boolean };
  readPreference?: 'primary' | 'primaryPreferred' | 'secondary' | 'secondaryPreferred' | 'nearest';
}

/**
 * Execute a function within a MongoDB transaction
 */
export async function withTransaction<T>(
  operation: (session: ClientSession, db: Db) => Promise<T>,
  options?: TransactionOptions
): Promise<T> {
  const client = await clientPromise;
  const session = client.startSession();
  
  try {
    let result: T;
    
    await session.withTransaction(async () => {
      const db = client.db();
      result = await operation(session, db);
    }, {
      readConcern: { level: options?.readConcern || 'majority' },
      writeConcern: { w: options?.writeConcern?.w || 'majority', ...options?.writeConcern },
      readPreference: options?.readPreference || 'primary',
    });
    
    return result!;
  } catch (error) {
    logger.error('Transaction failed', 'withTransaction', error instanceof Error ? error : new Error(String(error)));
    throw error;
  } finally {
    await session.endSession();
  }
}

/**
 * Execute multiple operations atomically
 */
export async function executeAtomicOperations<T>(
  operations: Array<(session: ClientSession, db: Db) => Promise<void>>,
  options?: TransactionOptions
): Promise<void> {
  await withTransaction(async (session, db) => {
    for (const operation of operations) {
      await operation(session, db);
    }
  }, options);
}

