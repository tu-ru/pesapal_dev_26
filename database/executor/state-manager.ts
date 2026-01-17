import type { Database } from '../storage/types';
import { createDatabase } from '../storage';
import type { ExecuteResult } from './types';
import type { Statement } from '../parser/types';

import { execute } from './execute';

export interface Session {
  db: Database;
  history: ExecuteResult[];
}

export function createSession(): Session {
  return {
    db: createDatabase(),
    history: []
  };
}

export function executeInSession(session: Session, statement: Statement): Session {
  const result = execute(statement, session.db);

  return {
    db: result.db || session.db, // Use updated db if provided
    history: [...session.history, result]
  };
}

export function getLastResult(session: Session): ExecuteResult | undefined {
  return session.history[session.history.length - 1];
}

export function resetSession(): Session {
  return createSession();
}
