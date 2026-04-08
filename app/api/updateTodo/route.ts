import { NextRequest, NextResponse } from 'next/server';
import sqlite3 from 'sqlite3';

// 添加 CORS 头
const addCorsHeaders = (response: NextResponse) => {
  response.headers.set('Access-Control-Allow-Origin', '*');
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type');
  return response;
};

// 数据库连接函数
const getDb = () => {
  return new sqlite3.Database('./todo.db');
};

// 任务类型定义
interface Task {
  id: number;
  title: string;
  description: string;
  status: 'pending' | 'completed';
  parent_id: number | null;
  created_at: string;
}

// 执行查询的辅助函数
const runQuery = <T>(sql: string, params: any[] = []): Promise<T[]> => {
  return new Promise((resolve, reject) => {
    const db = getDb();
    db.all(sql, params, (err, rows) => {
      db.close();
      if (err) {
        reject(err);
      } else {
        resolve(rows as T[]);
      }
    });
  });
};

// 执行修改操作的辅助函数
const runUpdate = (sql: string, params: any[] = []): Promise<{ lastID: number; changes: number }> => {
  return new Promise((resolve, reject) => {
    const db = getDb();
    db.run(sql, params, function(err) {
      db.close();
      if (err) {
        reject(err);
      } else {
        resolve({ lastID: this.lastID, changes: this.changes });
      }
    });
  });
};

// PATCH /api/updateTodo - 更新任务状态
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, status } = body;

    if (!id || typeof id !== 'number') {
      const response = NextResponse.json(
        { error: 'Invalid task ID' },
        { status: 400 }
      );
      return addCorsHeaders(response);
    }

    if (!status || !['pending', 'completed'].includes(status)) {
      const response = NextResponse.json(
        { error: 'Status must be either pending or completed' },
        { status: 400 }
      );
      return addCorsHeaders(response);
    }

    const result = await runUpdate(
      'UPDATE tasks SET status = ? WHERE id = ?',
      [status, id]
    );

    if (result.changes === 0) {
      const response = NextResponse.json(
        { error: 'Task not found' },
        { status: 404 }
      );
      return addCorsHeaders(response);
    }

    const [updatedTask] = await runQuery<Task>(
      'SELECT * FROM tasks WHERE id = ?',
      [id]
    );

    const response = NextResponse.json(updatedTask);
    return addCorsHeaders(response);
  } catch (error) {
    console.error('Error updating task:', error);
    const response = NextResponse.json(
      { error: 'Failed to update task' },
      { status: 500 }
    );
    return addCorsHeaders(response);
  }
}

// OPTIONS 方法处理 CORS 预检请求
export async function OPTIONS() {
  const response = NextResponse.json({});
  return addCorsHeaders(response);
}
