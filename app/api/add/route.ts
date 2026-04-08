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
const runUpdate = (sql: string, params: unknown[] = []): Promise<{ lastID: number; changes: number }> => {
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

// POST /api/add - 创建新任务
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, description, parent_id } = body;

    if (!title || typeof title !== 'string') {
      const response = NextResponse.json(
        { error: 'Title is required and must be a string' },
        { status: 400 }
      );
      return addCorsHeaders(response);
    }

    const result = await runUpdate(
      'INSERT INTO tasks (title, description, parent_id) VALUES (?, ?, ?)',
      [title, description || null, parent_id || null]
    );

    const [newTask] = await runQuery<Task>(
      'SELECT * FROM tasks WHERE id = ?',
      [result.lastID]
    );

    const response = NextResponse.json(newTask, { status: 201 });
    return addCorsHeaders(response);
  } catch (error) {
    console.error('Error creating task:', error);
    const response = NextResponse.json(
      { error: 'Failed to create task' },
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
