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
 * Falls back to non-transactional execution if transactions are not supported (standalone MongoDB)
 */
export async function withTransaction<T>(
  operation: (session: ClientSession | null, db: Db) => Promise<T>,
  options?: TransactionOptions
): Promise<T> {
  const client = await clientPromise;
  const db = client.db();
  const session = client.startSession();
  
  try {
    let result: T;
    
    const transactionOptions: any = {
      readConcern: { level: options?.readConcern || 'majority' },
      readPreference: options?.readPreference || 'primary',
    };
    
    if (options?.writeConcern) {
      transactionOptions.writeConcern = options.writeConcern;
    } else {
      transactionOptions.writeConcern = { w: 'majority' };
    }
    
    await session.withTransaction(async () => {
      result = await operation(session, db);
    }, transactionOptions);
    
    return result!;
  } catch (error: any) {
    // If transaction error is about replica set/mongos requirement, fall back to non-transactional
    if (error?.code === 20 || error?.codeName === 'IllegalOperation' || 
        (error?.message && (
          error.message.includes('replica set') || 
          error.message.includes('mongos') ||
          error.message.includes('Transaction numbers are only allowed')
        ))) {
      logger.warn('MongoDB transactions not supported (standalone instance). Falling back to non-transactional execution.', 'withTransaction');
      await session.endSession();
      // Retry without transaction
      return await operation(null, db);
    }
    
    // For other errors, log and re-throw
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
  operations: Array<(session: ClientSession | null, db: Db) => Promise<void>>,
  options?: TransactionOptions
): Promise<void> {
  await withTransaction(async (session, db) => {
    for (const operation of operations) {
      await operation(session, db);
    }
  }, options);
}

