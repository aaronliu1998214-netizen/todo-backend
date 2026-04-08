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

// DELETE /api/deleteList - 删除任务
export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const { id } = body;

    if (!id || typeof id !== 'number') {
      const response = NextResponse.json(
        { error: 'Invalid task ID' },
        { status: 400 }
      );
      return addCorsHeaders(response);
    }

    const result = await runUpdate(
      'DELETE FROM tasks WHERE id = ?',
      [id]
    );

    if (result.changes === 0) {
      const response = NextResponse.json(
        { error: 'Task not found' },
        { status: 404 }
      );
      return addCorsHeaders(response);
    }

    const response = NextResponse.json({ message: 'Task deleted successfully' });
    return addCorsHeaders(response);
  } catch (error) {
    console.error('Error deleting task:', error);
    const response = NextResponse.json(
      { error: 'Failed to delete task' },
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
